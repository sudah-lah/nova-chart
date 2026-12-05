// The world: one charter from launch to debrief. It owns the chart, the ship,
// the resources and the log, and advances them all one fixed step at a time.
// A step takes the player's thrust and actions and returns event flags, so
// the main loop can play sounds and announcements without knowing the rules.

import { DAY_SECONDS, MISSION_DAYS, SHIP, ECONOMY, STEP } from './config.js';
import { createRandom } from './random.js';
import { buildChart, nearestSite, nearestSystem, SITE_KIND } from './map.js';
import { createShip, setWaypoint, stepShip, fireScan, scanRadius } from './ship.js';
import { siteNote, scanHint, SITE_VALUE } from './planets.js';
import {
  createResources, burnFuel, buyFuel, buyRepairs, scoopFuel,
  addSurveyHaul, advanceClock, finalScore,
} from './resources.js';
import { createLog, addLog, LOG_KIND } from './log.js';
import { ACTION_SCAN, ACTION_SURVEY, ACTION_BUY_FUEL, ACTION_BUY_REPAIR } from './input.js';

export const EVENT_SURVEYED = 1;
export const EVENT_SCANNED = 2;
export const EVENT_HURT = 4;
export const EVENT_OVER = 8;
export const EVENT_REVEALED = 16;
export const EVENT_TRADE = 32;

/** A fresh charter on a chart built from `rng`. */
export function createWorld(rng) {
  const world = {
    rng,
    chart: null,
    ship: null,
    res: null,
    log: null,
    state: null,
    invulnerable: 0,
    rescueTimer: 0,
    scoopAnnounced: false,
  };
  resetWorld(world);
  return world;
}

/** Reset the charter to launch day, keeping the same chart seed. */
export function resetWorld(world) {
  world.chart = buildChart(world.rng);
  const home = world.chart.home;
  world.ship = createShip(home.x + 90, home.y + 40);
  world.res = createResources();
  world.log = createLog();
  world.invulnerable = 0;
  world.rescueTimer = 0;
  world.scoopAnnounced = false;
  world.state = {
    chart: world.chart,
    ship: world.ship,
    res: world.res,
    log: world.log,
    time: 0,
    over: false,
    endReason: null,
    score: 0,
    nearSite: null,
    nearStation: null,
    inNebula: false,
    scanHintText: null,
  };
}

/** Is the ship inside any nebula? Nebulae drag the ship and hide the stars. */
function nebulaAt(chart, x, y) {
  for (const nebula of chart.nebulae) {
    const dx = nebula.x - x;
    const dy = nebula.y - y;
    if (dx * dx + dy * dy < nebula.radius * nebula.radius) return nebula;
  }
  return null;
}

/** Is the ship inside an asteroid field? Returns the field or null. */
function fieldAt(chart, x, y) {
  for (const field of chart.fields) {
    const dx = field.x - x;
    const dy = field.y - y;
    if (dx * dx + dy * dy < field.radius * field.radius) return field;
  }
  return null;
}

function chartSystemIfNew(world) {
  const system = nearestSystem(world.chart, world.ship.x, world.ship.y);
  if (!system || system.charted) return;
  const d = Math.hypot(system.x - world.ship.x, system.y - world.ship.y);
  if (d > 220) return;
  system.charted = true;
  world.res.systemsCharted += 1;
  world.res.credits += 20;
  addLog(world.log, world.res.day, LOG_KIND.GOOD, `Charted ${system.name}. +20 credits from the charter office.`);
}

function completeSurvey(world, site) {
  const res = world.res;
  const value = SITE_VALUE[site.kind];
  site.surveyed = true;
  site.discovered = true;
  addSurveyHaul(res, value.samples, value.credits);
  addLog(world.log, res.day, LOG_KIND.GOOD, `${site.name} surveyed: ${siteNote(site, world.rng)} (+${value.samples} samples, +${value.credits} cr)`);
  if (site.kind === SITE_KIND.BEACON) {
    const hidden = world.chart.systems.find((s) => s.hidden && !s.revealed);
    if (hidden) {
      hidden.revealed = true;
      addLog(world.log, res.day, LOG_KIND.GOOD, `Beacon decoded! A hidden system appears on the chart: ${hidden.name}.`);
      return EVENT_SURVEYED | EVENT_REVEALED;
    }
  }
  if (site.kind === SITE_KIND.DERELICT) {
    res.fuelMax += 25;
    res.fuel = res.fuelMax;
    addLog(world.log, res.day, LOG_KIND.GOOD, 'Derelict refit: salvaged tanks fitted. Fuel capacity +25, tanks full.');
  }
  return EVENT_SURVEYED;
}

/**
 * Advance the charter one fixed step. `input` is { thrust, actions, click }.
 * Returns event flags for the frame.
 */
export function stepWorld(world, dt, input) {
  const state = world.state;
  const ship = world.ship;
  const res = world.res;
  let events = 0;
  if (state.over) return events;

  state.time += dt;
  // Attract mode (the title screen): the stars twinkle and nothing else runs.
  if (input.attract) return events;
  if (world.invulnerable > 0) world.invulnerable -= dt;
  state.invulnerableNow = world.invulnerable > 0;

  // The clock never stops: when day 12 ends, the charter is over.
  if (advanceClock(res, dt, DAY_SECONDS)) {
    state.over = true;
    state.endReason = 'time';
    state.score = finalScore(res);
    addLog(world.log, res.day, LOG_KIND.INFO, 'Charter complete. The office tallies your survey.');
    return EVENT_OVER;
  }

  // Mouse click: set an autopilot waypoint (world coordinates come in ready).
  if (input.click) setWaypoint(ship, input.click.x, input.click.y);

  // Thrust burns fuel; an empty tank strands the ship until rescue.
  const thrusting = stepShip(ship, dt, input.thrust, res.fuel <= 0);
  if (thrusting) burnFuel(res, dt);
  if (res.fuel <= 0 && !res.stranded) {
    res.stranded = true;
    addLog(world.log, res.day, LOG_KIND.BAD, 'Fuel empty! The ship drifts. A rescue tug is on its way.');
  }
  if (res.stranded) {
    world.rescueTimer += dt;
    if (world.rescueTimer > 4) {
      world.rescueTimer = 0;
      res.stranded = false;
      res.fuel = 30;
      ship.x = world.chart.home.x + 90;
      ship.y = world.chart.home.y + 40;
      ship.vx = 0;
      ship.vy = 0;
      const fee = Math.min(res.credits, ECONOMY.rescueFuelPenalty);
      res.credits -= fee;
      res.day = Math.min(MISSION_DAYS, res.day + 1);
      addLog(world.log, res.day, LOG_KIND.WARN, `Rescue tug towed you home. Fee ${fee} credits, one day lost.`);
    }
  }

  // Nebula drag: heavy going, and the stars go dim.
  const nebula = nebulaAt(world.chart, ship.x, ship.y);
  state.inNebula = !!nebula;
  if (nebula) {
    ship.vx *= 1 - 0.6 * dt;
    ship.vy *= 1 - 0.6 * dt;
  }

  // Asteroid fields: a rock hit costs hull and knocks the ship sideways.
  const field = fieldAt(world.chart, ship.x, ship.y);
  if (field && world.invulnerable <= 0) {
    for (const rock of field.rocks) {
      const rx = field.x + rock.dx;
      const ry = field.y + rock.dy;
      const d = Math.hypot(rx - ship.x, ry - ship.y);
      if (d < rock.r + SHIP.radius) {
        res.hull -= 8;
        world.invulnerable = 1.5;
        ship.vx += ((ship.x - rx) / Math.max(d, 1)) * 220;
        ship.vy += ((ship.y - ry) / Math.max(d, 1)) * 220;
        addLog(world.log, res.day, LOG_KIND.BAD, 'Hull strike in the asteroid field! −8 hull.');
        events |= EVENT_HURT;
        if (res.hull <= 0) {
          res.hull = 0;
          state.over = true;
          state.endReason = 'hull';
          state.score = finalScore(res);
          addLog(world.log, res.day, LOG_KIND.BAD, 'Hull breached. The charter ends here.');
          return events | EVENT_OVER;
        }
        break;
      }
    }
  }

  // Nearby sites: chart systems, scoop gas giants, watch the survey hold.
  const near = nearestSite(world.chart, ship.x, ship.y, 220);
  state.nearSite = near;
  state.nearStation = near && near.kind === SITE_KIND.STATION ? near : null;
  chartSystemIfNew(world);

  if (near && near.kind === SITE_KIND.GAS && Math.hypot(near.x - ship.x, near.y - ship.y) < 130) {
    const gained = scoopFuel(res, dt);
    if (gained > 0 && !world.scoopAnnounced) {
      world.scoopAnnounced = true;
      addLog(world.log, res.day, LOG_KIND.INFO, 'Scooping atmosphere from the gas giant — tanks filling.');
    }
  } else {
    world.scoopAnnounced = false;
  }

  // Survey: hold E beside an unsurveyed site and keep the ship slow and close.
  if (input.actions & ACTION_SURVEY) {
    if (near && !near.surveyed && near.kind !== SITE_KIND.STATION) {
      ship.surveyTarget = near;
      ship.surveyProgress = 0;
    }
  }
  if (ship.surveyTarget) {
    const site = ship.surveyTarget;
    const d = Math.hypot(site.x - ship.x, site.y - ship.y);
    const speed = Math.hypot(ship.vx, ship.vy);
    if (site.surveyed || d > SHIP.surveyRadius + site.radius || speed > 90) {
      ship.surveyTarget = null;
      ship.surveyProgress = 0;
    } else {
      ship.surveyProgress += dt;
      if (ship.surveyProgress >= SHIP.surveySeconds) {
        ship.surveyTarget = null;
        ship.surveyProgress = 0;
        events |= completeSurvey(world, site);
      }
    }
  }

  // Scan pulse: reveals a hint for every site it touches, costs a little fuel.
  if (input.actions & ACTION_SCAN) {
    if (res.fuel >= ECONOMY.scanFuelCost) {
      res.fuel -= ECONOMY.scanFuelCost;
      fireScan(ship);
      let touched = 0;
      for (const system of world.chart.systems) {
        if (system.hidden && !system.revealed) continue;
        for (const site of system.sites) {
          const d = Math.hypot(site.x - ship.x, site.y - ship.y);
          if (d < SHIP.scanRadius && !site.scanned) {
            site.scanned = true;
            touched += 1;
          }
        }
      }
      state.scanHintText = near ? scanHint(near) : null;
      events |= EVENT_SCANNED;
      if (touched > 0) addLog(world.log, res.day, LOG_KIND.INFO, `Scan pulse: ${touched} site${touched > 1 ? 's' : ''} resolved on the scope.`);
    }
  }

  // Trade at the depot: F buys fuel, R buys repairs.
  if (state.nearStation) {
    if (input.actions & ACTION_BUY_FUEL) {
      const bought = buyFuel(res, ECONOMY.fuelUnit);
      if (bought > 0) {
        events |= EVENT_TRADE;
        addLog(world.log, res.day, LOG_KIND.INFO, `Bought ${bought} fuel for ${bought * ECONOMY.fuelPrice} credits.`);
      }
    }
    if (input.actions & ACTION_BUY_REPAIR) {
      const fixed = buyRepairs(res, ECONOMY.repairUnit);
      if (fixed > 0) {
        events |= EVENT_TRADE;
        addLog(world.log, res.day, LOG_KIND.INFO, `Hull patched +${fixed} for ${fixed * ECONOMY.repairPrice} credits.`);
      }
    }
  }

  return events;
}

/** The scan ring's current radius for the renderer (0 when idle). */
export function currentScanRadius(world) {
  return scanRadius(world.ship);
}

export { STEP };
