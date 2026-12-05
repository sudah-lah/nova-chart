// The ship's economy: fuel, credits, samples, hull and the mission clock.
// Every number here is a decision: thrust burns fuel, fuel costs credits,
// samples are the score that matters, and the clock never stops.

import { ECONOMY, SHIP, MISSION_DAYS } from './config.js';

/** A fresh resource state at the start of a charter. */
export function createResources() {
  return {
    fuel: SHIP.fuelMax,
    fuelMax: SHIP.fuelMax,
    credits: 60,
    samples: 0,
    hull: SHIP.hull,
    hullMax: SHIP.hull,
    day: 1,
    dayProgress: 0,
    discoveries: 0,
    systemsCharted: 0,
    stranded: false,
  };
}

/** Burn fuel for `seconds` of thrust; returns the fuel actually burned. */
export function burnFuel(res, seconds) {
  const burn = Math.min(res.fuel, SHIP.fuelBurnPerSecond * seconds);
  res.fuel -= burn;
  if (res.fuel <= 0) res.stranded = true;
  return burn;
}

/** Spend `amount` credits; false when the player cannot afford it. */
export function spendCredits(res, amount) {
  if (res.credits < amount) return false;
  res.credits -= amount;
  return true;
}

/** Buy `units` of fuel at the depot price; returns units actually bought. */
export function buyFuel(res, units) {
  const price = ECONOMY.fuelPrice * units;
  const room = res.fuelMax - res.fuel;
  const canBuy = Math.min(units, room, Math.floor(res.credits / ECONOMY.fuelPrice));
  if (canBuy <= 0) return 0;
  res.credits -= ECONOMY.fuelPrice * canBuy;
  res.fuel += canBuy;
  return canBuy;
}

/** Repair `units` of hull at the depot price; returns hull actually repaired. */
export function buyRepairs(res, units) {
  const room = res.hullMax - res.hull;
  const canBuy = Math.min(units, room, Math.floor(res.credits / ECONOMY.repairPrice));
  if (canBuy <= 0) return 0;
  res.credits -= ECONOMY.repairPrice * canBuy;
  res.hull += canBuy;
  return canBuy;
}

/** Scoop fuel from a gas giant; free, but it takes a moment in the clouds. */
export function scoopFuel(res, seconds) {
  const gained = Math.min(res.fuelMax - res.fuel, 14 * seconds);
  res.fuel += gained;
  if (res.fuel > 0) res.stranded = false;
  return gained;
}

/** Add a survey's haul to the resources. */
export function addSurveyHaul(res, samples, credits) {
  res.samples += samples;
  res.credits += credits;
  res.discoveries += 1;
}

/** Advance the mission clock by `seconds`; returns true when the charter ends. */
export function advanceClock(res, seconds, daySeconds) {
  res.dayProgress += seconds;
  while (res.dayProgress >= daySeconds) {
    res.dayProgress -= daySeconds;
    res.day += 1;
  }
  return res.day > MISSION_DAYS;
}

/** The final score: samples matter most, then credits, discoveries, systems. */
export function finalScore(res) {
  return (
    res.samples * ECONOMY.sampleValue +
    res.credits +
    res.discoveries * ECONOMY.discoveryBonus +
    res.systemsCharted * ECONOMY.systemBonus
  );
}

/** A rank title for a final score, shown on the debrief screen. */
export function rankTitle(score) {
  if (score >= 1400) return 'Master Cartographer';
  if (score >= 1000) return 'Star Charting Ace';
  if (score >= 700) return 'Seasoned Surveyor';
  if (score >= 400) return 'Journeyman Pilot';
  return 'Rookie of the Void';
}
