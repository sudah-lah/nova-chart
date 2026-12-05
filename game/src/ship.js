// The survey ship: thrust with inertia and drift, a mouse-click autopilot
// that steers itself to a waypoint, and a survey hold that keeps the ship
// still beside a site while its instruments work.

import { SHIP, WORLD } from './config.js';

/** A fresh ship, parked beside the home depot with full tanks. */
export function createShip(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    thrusting: false,
    target: null,
    surveyTarget: null,
    surveyProgress: 0,
    scooping: false,
    scanPulse: 0,
    scanPulseMax: 0,
  };
}

/** Point the autopilot at a world position (or null to cut it). */
export function setWaypoint(ship, x, y) {
  ship.target = x === null ? null : { x, y };
}

/** The autopilot's steering: turn toward the waypoint, thrust when aligned. */
function autopilotThrust(ship, dt) {
  if (!ship.target) return { ax: 0, ay: 0 };
  const dx = ship.target.x - ship.x;
  const dy = ship.target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 24) {
    ship.target = null;
    return { ax: 0, ay: 0 };
  }
  const wanted = Math.atan2(dy, dx);
  let diff = wanted - ship.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const turn = Math.max(-SHIP.turnRate * dt, Math.min(SHIP.turnRate * dt, diff));
  ship.angle += turn;
  const aligned = Math.abs(diff) < 0.35;
  const speed = Math.hypot(ship.vx, ship.vy);
  const braking = dist < 140 && speed > 60;
  if (aligned && !braking) {
    return { ax: Math.cos(ship.angle) * SHIP.thrust, ay: Math.sin(ship.angle) * SHIP.thrust };
  }
  return { ax: 0, ay: 0 };
}

/**
 * Advance the ship one fixed step. `thrust` is {x, y} in -1..1 from the keys,
 * or null when the autopilot flies. Returns true while the main engine burns.
 */
export function stepShip(ship, dt, thrust, outOfFuel) {
  let ax = 0;
  let ay = 0;
  ship.thrusting = false;
  if (outOfFuel) {
    ship.target = null;
  } else if (thrust) {
    ax = thrust.x * SHIP.thrust;
    ay = thrust.y * SHIP.thrust;
    if (ax !== 0 || ay !== 0) {
      ship.angle = Math.atan2(ay, ax);
      ship.thrusting = true;
    }
  } else {
    const auto = autopilotThrust(ship, dt);
    ax = auto.ax;
    ay = auto.ay;
    ship.thrusting = ax !== 0 || ay !== 0;
  }
  ship.vx += ax * dt;
  ship.vy += ay * dt;
  // Drag keeps the top speed in check and makes the drift feel weighty.
  const drag = Math.exp(-SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(24, Math.min(WORLD.width - 24, ship.x));
  ship.y = Math.max(24, Math.min(WORLD.height - 24, ship.y));
  if (ship.scanPulse > 0) ship.scanPulse = Math.max(0, ship.scanPulse - dt);
  return ship.thrusting;
}

/** Fire a scan pulse: a ring that grows out from the ship. */
export function fireScan(ship) {
  ship.scanPulse = 0;
  ship.scanPulseMax = 1.1;
  ship.scanPulse = ship.scanPulseMax;
}

/** The scan ring's current radius, or 0 when no pulse is running. */
export function scanRadius(ship) {
  if (ship.scanPulse <= 0) return 0;
  const t = 1 - ship.scanPulse / ship.scanPulseMax;
  return SHIP.scanRadius * (0.2 + 0.8 * t);
}
