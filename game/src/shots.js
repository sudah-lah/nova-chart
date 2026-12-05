// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh charter, steered by a simple autopilot (fly to
// the nearest unsurveyed site, scan on the way, survey beside it, refuel at
// the depot when the tanks run low), so every frame is what a real game
// looks like and the same seed always gives the same frame.

import { STEP, MISSION_DAYS } from './config.js';
import { stepWorld, EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { ACTION_SCAN, ACTION_SURVEY, ACTION_BUY_FUEL } from './input.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 48;
const END_LIMIT_SECONDS = MISSION_DAYS * 40 + 30;

/** The nearest unsurveyed site the pilot can fly to, or null. */
function nextTarget(world) {
  const ship = world.ship;
  let best = null;
  let bestD = Infinity;
  for (const system of world.chart.systems) {
    if (system.hidden && !system.revealed) continue;
    for (const site of system.sites) {
      if (site.surveyed || site.kind === 'station') continue;
      const d = Math.hypot(site.x - ship.x, site.y - ship.y);
      if (d < bestD) {
        bestD = d;
        best = site;
      }
    }
  }
  return best;
}

/** Distance from a point to a line segment. */
function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - x1) * dx + (py - y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = x1 + t * dx;
  const cy = y1 + t * dy;
  return Math.hypot(px - cx, py - cy);
}

/** The first asteroid field the straight path from `from` to `to` would cross, or null. */
function blockingField(chart, from, to) {
  for (const field of chart.fields) {
    if (distToSegment(field.x, field.y, from.x, from.y, to.x, to.y) < field.radius + 70) return field;
  }
  return null;
}

/**
 * A waypoint around a field: perpendicular to the path, on the side away
 * from the field centre, one field radius clear of the rocks.
 */
function detourPoint(from, to, field) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  const px = -dy / len;
  const py = dx / len;
  const mx = (from.x + to.x) / 2;
  const my = (from.y + to.y) / 2;
  const side = (field.x - mx) * px + (field.y - my) * py >= 0 ? -1 : 1;
  return {
    x: Math.max(60, Math.min(3540, field.x + px * side * (field.radius + 90))),
    y: Math.max(60, Math.min(2340, field.y + py * side * (field.radius + 90))),
  };
}

/** One autopilot decision for this step: thrust, actions and a waypoint. */
function autopilot(world) {
  const ship = world.ship;
  const res = world.res;
  const input = { thrust: null, actions: 0, click: null };

  // Refuel at the depot when the tanks run low.
  const depot = world.chart.home.sites[0];
  const depotD = Math.hypot(depot.x - ship.x, depot.y - ship.y);
  if (res.fuel < 30 && depotD > 120) {
    input.click = { x: depot.x, y: depot.y };
    return input;
  }
  if (res.fuel < 30 && depotD <= 120 && res.credits >= 20) {
    input.actions |= ACTION_BUY_FUEL;
    return input;
  }

  // Hold still while a survey runs.
  if (ship.surveyTarget) return input;

  const target = nextTarget(world);
  if (!target) return input;
  const d = Math.hypot(target.x - ship.x, target.y - ship.y);
  if (d < 80) {
    input.actions |= ACTION_SURVEY;
    return input;
  }
  if (d < 380 && !target.scanned) input.actions |= ACTION_SCAN;
  if (!ship.target) {
    // Steer around asteroid fields instead of ploughing through them.
    const blocker = blockingField(world.chart, ship, target);
    input.click = blocker ? detourPoint(ship, target, blocker) : { x: target.x, y: target.y };
  }
  return input;
}

/**
 * Set `world` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      stepWorld(world, STEP, { thrust: null, actions: 0, click: null, attract: true });
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  for (let i = 0; i < limit / STEP; i += 1) {
    if (world.state.over) break;
    const events = stepWorld(world, STEP, autopilot(world));
    if (events & EVENT_OVER) break;
  }
  return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
