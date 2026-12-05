// The star chart itself: twelve named systems on a 3600x2400 field, each with
// planets, a station or a hazard, plus two systems hidden until a beacon
// discovery reveals them. Generation is seeded, so one seed always deals the
// same chart; the home system is always "Meridian Gate" at the chart's west.

import { MAP, WORLD } from './config.js';

const SYSTEM_NAMES = [
  'Meridian Gate', 'Vela Ember', 'Kestrel Reach', 'Ivoine Deep', 'Tessellate',
  'Harborlight', 'Cinder Veil', 'Ostrom Field', 'Pale Choir', 'Lantern Row',
  'Sable Drift', 'Aurora Shelf', 'The Long Quiet', 'Ember Choir',
];
const HIDDEN_NAMES = ['Whisper Vault', 'The Hollow Star'];
const PLANET_NAMES = [
  'Aurel', 'Bex', 'Cald', 'Dorne', 'Eris', 'Fenn', 'Gallow', 'Hale', 'Iris',
  'Jove', 'Kern', 'Lyra', 'Mira', 'Ness', 'Orin', 'Pell', 'Quill', 'Rook',
  'Sable', 'Tarn', 'Ursa', 'Vex', 'Wren', 'Yara', 'Zed',
];

/** Kinds of site a system can hold; each kind surveys differently. */
export const SITE_KIND = {
  ROCK: 'rock',
  OCEAN: 'ocean',
  GAS: 'gas',
  ICE: 'ice',
  DESERT: 'desert',
  STATION: 'station',
  DERELICT: 'derelict',
  ANOMALY: 'anomaly',
  BEACON: 'beacon',
};

const PLANET_KINDS = [
  SITE_KIND.ROCK, SITE_KIND.OCEAN, SITE_KIND.GAS, SITE_KIND.ICE, SITE_KIND.DESERT,
];

/** Build a fresh chart from `rng`. Returns { systems, fields, nebulae, stars, home }. */
export function buildChart(rng) {
  const systems = [];
  const usedNames = new Set();
  const placed = [];

  function farEnough(x, y) {
    for (const p of placed) {
      const dx = p.x - x;
      const dy = p.y - y;
      if (dx * dx + dy * dy < MAP.minSystemGap * MAP.minSystemGap) return false;
    }
    return true;
  }

  function placeSystem(name, hidden) {
    let x = 0;
    let y = 0;
    for (let tries = 0; tries < 400; tries += 1) {
      x = rng.range(240, WORLD.width - 240);
      y = rng.range(240, WORLD.height - 240);
      if (farEnough(x, y)) break;
    }
    placed.push({ x, y });
    const system = { name, x, y, hidden: !!hidden, charted: false, sites: [] };
    systems.push(system);
    return system;
  }

  // Home first, at the west edge, with a trade station beside it.
  const home = placeSystem(SYSTEM_NAMES[0], false);
  home.sites.push(makeSite(rng, home, SITE_KIND.STATION, 'Meridian Depot', 0, 0, usedNames));

  for (let i = 1; i < MAP.systems; i += 1) {
    const system = placeSystem(SYSTEM_NAMES[i], false);
    const count = rng.pick(MAP.planetsPerSystem);
    for (let s = 0; s < count; s += 1) {
      system.sites.push(makeSite(rng, system, rng.pick(PLANET_KINDS), null, s, count, usedNames));
    }
    // One in three systems hides something special instead of a plain planet.
    const roll = rng.next();
    if (roll < 0.22) system.sites.push(makeSite(rng, system, SITE_KIND.DERELICT, null, count, count + 1, usedNames));
    else if (roll < 0.38) system.sites.push(makeSite(rng, system, SITE_KIND.ANOMALY, null, count, count + 1, usedNames));
    else if (roll < 0.5) system.sites.push(makeSite(rng, system, SITE_KIND.BEACON, null, count, count + 1, usedNames));
  }

  // Hidden systems: no marker until a beacon discovery reveals them.
  for (const name of HIDDEN_NAMES) {
    const system = placeSystem(name, true);
    const count = rng.int(2, 3);
    for (let s = 0; s < count; s += 1) {
      system.sites.push(makeSite(rng, system, rng.pick(PLANET_KINDS), null, s, count, usedNames));
    }
    system.sites.push(makeSite(rng, system, SITE_KIND.ANOMALY, null, count, count + 1, usedNames));
  }

  // Asteroid fields and nebulae drift between systems — never on top of one,
  // so a system is always reachable without ploughing through rocks.
  const fields = [];
  for (let i = 0; i < MAP.asteroidFields; i += 1) {
    let fx = 0;
    let fy = 0;
    let fr = 0;
    for (let tries = 0; tries < 200; tries += 1) {
      fx = rng.range(300, WORLD.width - 300);
      fy = rng.range(300, WORLD.height - 300);
      fr = rng.range(130, 210);
      let clear = true;
      for (const system of systems) {
        if (Math.hypot(system.x - fx, system.y - fy) < fr + 320) { clear = false; break; }
      }
      if (clear) break;
    }
    fields.push({ x: fx, y: fy, radius: fr, rocks: makeRocks(rng, 14, fr) });
  }
  const nebulae = [];
  for (let i = 0; i < MAP.nebulae; i += 1) {
    nebulae.push({
      x: rng.range(300, WORLD.width - 300),
      y: rng.range(300, WORLD.height - 300),
      radius: rng.range(180, 280),
    });
  }

  // Background stars: fixed points of light, three depths.
  const stars = [];
  for (let i = 0; i < 340; i += 1) {
    stars.push({
      x: rng.range(0, WORLD.width),
      y: rng.range(0, WORLD.height),
      size: rng.pick([1, 1, 1, 2, 2, 3]),
      twinkle: rng.range(0, Math.PI * 2),
    });
  }

  return { systems, fields, nebulae, stars, home };
}

/** One site orbiting its system star, at a ring slot around the star. */
function makeSite(rng, system, kind, name, slot, total, usedNames) {
  const angle = (slot / Math.max(total, 1)) * Math.PI * 2 + rng.range(-0.4, 0.4);
  const orbit = 90 + slot * 62 + rng.range(-14, 14);
  let siteName = name;
  if (!siteName) {
    const unused = PLANET_NAMES.filter((candidate) => !usedNames.has(candidate));
    if (unused.length > 0) {
      siteName = rng.pick(unused);
    } else {
      // The chart holds more sites than names: reuse a name with a survey number.
      siteName = `${rng.pick(PLANET_NAMES)}-${usedNames.size + 1}`;
    }
    usedNames.add(siteName);
  }
  return {
    name: siteName,
    kind,
    x: system.x + Math.cos(angle) * orbit,
    y: system.y + Math.sin(angle) * orbit,
    radius: kind === SITE_KIND.GAS ? rng.int(26, 34) : kind === SITE_KIND.STATION ? 20 : rng.int(15, 24),
    system,
    surveyed: false,
    scanned: false,
    discovered: kind === SITE_KIND.STATION,
  };
}

/** Rocks inside one asteroid field, as offsets from the field centre, kept inside its radius. */
function makeRocks(rng, count, fieldRadius) {
  const rocks = [];
  for (let i = 0; i < count; i += 1) {
    const angle = rng.range(0, Math.PI * 2);
    const dist = rng.range(0.1, 1) * fieldRadius * 0.85;
    rocks.push({
      dx: Math.cos(angle) * dist,
      dy: Math.sin(angle) * dist,
      r: rng.int(7, 15),
      spin: rng.range(-0.6, 0.6),
      phase: rng.range(0, Math.PI * 2),
    });
  }
  return rocks;
}

/** The nearest site to (x, y) within `maxDist`, or null. */
export function nearestSite(chart, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const system of chart.systems) {
    if (system.hidden && !system.revealed) continue;
    for (const site of system.sites) {
      const dx = site.x - x;
      const dy = site.y - y;
      const d = Math.hypot(dx, dy);
      if (d < bestD) {
        bestD = d;
        best = site;
      }
    }
  }
  return best;
}

/** The nearest system centre to (x, y). */
export function nearestSystem(chart, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const system of chart.systems) {
    if (system.hidden && !system.revealed) continue;
    const d = Math.hypot(system.x - x, system.y - y);
    if (d < bestD) {
      bestD = d;
      best = system;
    }
  }
  return best;
}
