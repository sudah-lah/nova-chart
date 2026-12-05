// NOVA CHART — every tuning number and colour in one place.
// The world is a 3600x2400 star chart; the camera follows the ship and the
// renderer scales the 1280x720 logical view to the window, so no rule below
// depends on the screen size.

export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 3600, height: 2400 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** One mission day lasts this many real seconds of play. */
export const DAY_SECONDS = 40;
/** The charter ends after this many mission days. */
export const MISSION_DAYS = 12;

export const SHIP = {
  radius: 14,
  thrust: 260,
  maxSpeed: 340,
  turnRate: 3.4,
  drag: 0.35,
  fuelBurnPerSecond: 1.6,
  hull: 100,
  fuelMax: 100,
  scanRadius: 420,
  surveyRadius: 90,
  surveySeconds: 2.5,
};

export const ECONOMY = {
  fuelPrice: 2,
  fuelUnit: 10,
  repairPrice: 3,
  repairUnit: 10,
  sampleValue: 10,
  discoveryBonus: 25,
  systemBonus: 50,
  scanFuelCost: 2,
  rescueFuelPenalty: 15,
};

export const MAP = {
  systems: 12,
  minSystemGap: 520,
  planetsPerSystem: [1, 2, 2, 3],
  hiddenSystems: 2,
  asteroidFields: 4,
  nebulae: 3,
  stations: 2,
};

export const PALETTE = {
  backdrop: '#05070f',
  deepSpace: '#0a0e1e',
  star: '#e8ecff',
  starDim: '#8b93b8',
  ship: '#ffd166',
  shipGlow: '#ff9f1c',
  thrust: '#ff7b2f',
  planetRock: '#c98a5e',
  planetOcean: '#4fa8e0',
  planetGas: '#e0a44f',
  planetIce: '#bfe3f2',
  planetDesert: '#d9b380',
  station: '#7ee081',
  anomaly: '#c77dff',
  hazard: '#ef476f',
  nebula: '#5e548e',
  fuel: '#ffd166',
  hull: '#06d6a0',
  text: '#eef1f5',
  muted: '#8b93a3',
  panel: 'rgba(13, 18, 36, 0.88)',
  panelEdge: '#2a3352',
  logGood: '#7ee081',
  logWarn: '#ffd166',
  logBad: '#ef476f',
  route: 'rgba(255, 209, 102, 0.55)',
  scanRing: 'rgba(126, 224, 129, 0.8)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'nova-chart.best';
