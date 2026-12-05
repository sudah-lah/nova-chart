// What a site is worth and what it says when you find it. Every discovery
// is written for this game alone: a short field note, a sample yield and a
// credit bounty, plus the chain effects that change the next move — a beacon
// reveals a hidden system, a derelict refits the ship, a gas giant refuels it.

import { SITE_KIND } from './map.js';

const PLANET_NOTES = {
  rock: [
    'Basalt plains under a thin sky. Core samples show heavy metals worth a fortune back home.',
    'A cratered rock with exposed veins of iridium. The drill crew will love this one.',
    'Dust storms scour the ridges, but the mineral survey is off the charts.',
  ],
  ocean: [
    'A world ocean with no land in sight. Plankton blooms glow green at the terminator.',
    'Shallow seas hide reef structures that read as artificial on the sounder.',
    'Tidal pools full of strange chemistry — the lab wants a full sample set.',
  ],
  gas: [
    'Bands of amber cloud race around the giant. Scooping here tops off the tanks.',
    'Lightning storms the size of continents flicker in the cloud decks below.',
    'The upper atmosphere is rich in helium-3. A scoop run pays for itself.',
  ],
  ice: [
    'A frozen ocean under a cracked shell. Something warm moves beneath the ice.',
    'Geysers of bright vapour vent from the south pole on a strict schedule.',
    'The ice cores hold bubbles of an atmosphere that never existed here.',
  ],
  desert: [
    'Dunes like frozen waves, and a riverbed that ran dry a million years ago.',
    'Glass fields where lightning fused the sand — and something buried under it.',
    'Ancient wind-carved arches guard a valley full of fossilised shells.',
  ],
};

const SPECIAL_NOTES = {
  station: 'Meridian Depot: fuel, repairs and a warm meal. The charter office pays out here.',
  derelict: 'A silent ark, cold for a century. Its holds are intact — and its fuel cells still charge.',
  anomaly: 'The instruments disagree with themselves. Whatever this is, it rewrites the textbooks.',
  beacon: 'An ancient beacon, still pulsing. Its signal carries coordinates the charts never had.',
};

/** Sample yield and credit bounty for a site kind. */
export const SITE_VALUE = {
  rock: { samples: 3, credits: 40 },
  ocean: { samples: 4, credits: 50 },
  gas: { samples: 2, credits: 30 },
  ice: { samples: 4, credits: 55 },
  desert: { samples: 3, credits: 45 },
  station: { samples: 0, credits: 0 },
  derelict: { samples: 5, credits: 120 },
  anomaly: { samples: 6, credits: 150 },
  beacon: { samples: 2, credits: 80 },
};

/** The field note a survey writes into the log for a site. */
export function siteNote(site, rng) {
  if (site.kind === SITE_KIND.STATION) return SPECIAL_NOTES.station;
  if (site.kind === SITE_KIND.DERELICT) return SPECIAL_NOTES.derelict;
  if (site.kind === SITE_KIND.ANOMALY) return SPECIAL_NOTES.anomaly;
  if (site.kind === SITE_KIND.BEACON) return SPECIAL_NOTES.beacon;
  const notes = PLANET_NOTES[site.kind] || PLANET_NOTES.rock;
  return rng.pick(notes);
}

/**
 * What a scan pulse reveals about a site before you survey it: a one-line
 * hint of what waits there, so the player can choose where to spend fuel.
 */
export function scanHint(site) {
  switch (site.kind) {
    case SITE_KIND.GAS:
      return 'Gas giant — scoop fuel here';
    case SITE_KIND.STATION:
      return 'Trade depot — fuel and repairs';
    case SITE_KIND.DERELICT:
      return 'Derelict ark — high value, unknown risk';
    case SITE_KIND.ANOMALY:
      return 'Anomaly — readings off the scale';
    case SITE_KIND.BEACON:
      return 'Ancient beacon — carries coordinates';
    case SITE_KIND.OCEAN:
      return 'Ocean world — rich biosamples';
    case SITE_KIND.ICE:
      return 'Ice world — deep samples';
    case SITE_KIND.DESERT:
      return 'Desert world — mineral survey';
    default:
      return 'Rocky world — mineral survey';
  }
}

/** A short display name for a site kind, used by the HUD and the log. */
export function kindLabel(kind) {
  switch (kind) {
    case SITE_KIND.GAS: return 'Gas giant';
    case SITE_KIND.STATION: return 'Depot';
    case SITE_KIND.DERELICT: return 'Derelict';
    case SITE_KIND.ANOMALY: return 'Anomaly';
    case SITE_KIND.BEACON: return 'Beacon';
    case SITE_KIND.OCEAN: return 'Ocean world';
    case SITE_KIND.ICE: return 'Ice world';
    case SITE_KIND.DESERT: return 'Desert world';
    default: return 'Rocky world';
  }
}
