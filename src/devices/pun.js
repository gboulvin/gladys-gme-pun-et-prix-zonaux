// -----------------------------------------------------------------------------
// Device: GME – PUN. Four read-only price sensors (EUR/kWh), refreshed by
// polling, plus the two scene triggers the prices feed.
//
// The platform id is fixed: the GME has one national market, so there is one
// device per integration (zone and source are settings, not identities).
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { getSnapshot } from '../prices.js';

const DEVICE_TYPE = 'gme-pun';
const logger = createLogger({ name: DEVICE_TYPE });

const PLATFORM_DEVICE_ID = 'mgp-italy';

// Feature keys are forever: users' history and dashboards hang on them.
export const FEATURE = {
  PUN: 'pun',
  ZONE: 'zone_price',
  AVERAGE: 'pun_average_today',
  NEXT: 'pun_next_hour',
};

// Scene trigger keys, as declared in the manifest `scene_triggers`.
export const PUN_BELOW_THRESHOLD_TRIGGER = 'pun_below_threshold';
export const TOMORROW_PRICES_TRIGGER = 'tomorrow_prices_published';

// Night = the cheap hours (23:00-07:00 Italian time), day = the rest.
export const periodOf = (hour) => (hour >= 23 || hour < 7 ? 'night' : 'day');

const round = (n) => Math.round(n * 1e5) / 1e5;

function priceFeature(ids, key, name) {
  return {
    name,
    external_id: ids.feature(key),
    category: DEVICE_FEATURE_CATEGORIES.CURRENCY,
    type: DEVICE_FEATURE_TYPES.CURRENCY.DECIMAL,
    unit: DEVICE_FEATURE_UNITS.EURO,
    min: -1,
    max: 10,
    read_only: true,
    has_feedback: false,
    keep_history: true,
  };
}

// What the previous poll saw, to fire triggers on the EDGE only (the core
// admits 300 events/minute per integration). Lost on restart: the first poll
// after a restart can fire again once.
let wasBelow;
let announcedTomorrow;

/** Forget the edge state (tests). */
export function resetEdges() {
  wasBelow = undefined;
  announcedTomorrow = undefined;
}

/**
 * Refresh the prices and publish the four states.
 * `events: false` skips the scene triggers: a scene action that refreshes must
 * never fire an event, a scene bound to it would loop through us.
 */
export async function refreshPrices(gladys, config, { events = true } = {}) {
  const snapshot = await getSnapshot(config);
  const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
  const states = [
    { device_feature_external_id: ids.feature(FEATURE.PUN), state: round(snapshot.pun) },
    { device_feature_external_id: ids.feature(FEATURE.ZONE), state: round(snapshot.zone) },
    {
      device_feature_external_id: ids.feature(FEATURE.AVERAGE),
      state: round(snapshot.todaySummary.average),
    },
  ];
  if (snapshot.next !== null) {
    states.push({
      device_feature_external_id: ids.feature(FEATURE.NEXT),
      state: round(snapshot.next),
    });
  }
  await gladys.publishStates(states);

  if (events) {
    await fireEvents(gladys, config, snapshot);
  }
  return snapshot;
}

async function fireEvents(gladys, config, snapshot) {
  const below = config.threshold > 0 && snapshot.pun < config.threshold;
  if (below && wasBelow === false) {
    logger.info('PUN went below the threshold');
    await gladys.publishSceneEvent(PUN_BELOW_THRESHOLD_TRIGGER, {
      period: periodOf(snapshot.hour),
      price: round(snapshot.pun),
      hour: snapshot.hour,
    });
  }
  wasBelow = below;

  // The first poll after a start only records what is there: tomorrow's
  // prices were probably announced before the restart.
  const seen = snapshot.tomorrowSummary ? snapshot.tomorrowDate : null;
  const isNew = announcedTomorrow !== undefined && seen !== null && seen !== announcedTomorrow;
  announcedTomorrow = seen;
  if (isNew) {
    logger.info('Tomorrow prices published');
    const { cheapest, priciest, average } = snapshot.tomorrowSummary;
    await gladys.publishSceneEvent(TOMORROW_PRICES_TRIGGER, {
      min_price: round(cheapest.pun),
      max_price: round(priciest.pun),
      average_price: round(average),
    });
  }
}

export const punDevice = {
  key: DEVICE_TYPE,

  // Scene triggers this device fires (checked against the manifest by tests).
  sceneTriggers: [PUN_BELOW_THRESHOLD_TRIGGER, TOMORROW_PRICES_TRIGGER],

  deviceExternalId(gladys) {
    return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).device;
  },

  buildDevice(gladys) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    return {
      name: 'GME – PUN',
      external_id: ids.device,
      // The poll frequency is read once, at creation: the user's own interval
      // is applied by the poll dispatcher (createPoller).
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        priceFeature(ids, FEATURE.PUN, 'PUN (EUR/kWh)'),
        priceFeature(ids, FEATURE.ZONE, 'Zone price (EUR/kWh)'),
        priceFeature(ids, FEATURE.AVERAGE, 'PUN average today (EUR/kWh)'),
        priceFeature(ids, FEATURE.NEXT, 'PUN next hour (EUR/kWh)'),
      ],
    };
  },

  // Manifest actions owned by this device (button in the Configuration screen).
  actions: {
    async test_source(gladys, { config }) {
      logger.info('Action test_source -> live request to the GME source');
      const { current, pun, date } = await getSnapshot(config);
      const price = (pun * 1000).toFixed(2);
      return {
        en: `GME source OK: ${price} EUR/MWh now (${date}, hour ${current.ora}).`,
        fr: `Source GME OK : ${price} EUR/MWh actuellement (${date}, heure ${current.ora}).`,
        de: `GME-Quelle OK: ${price} EUR/MWh aktuell (${date}, Stunde ${current.ora}).`,
        es: `Fuente GME OK: ${price} EUR/MWh ahora (${date}, hora ${current.ora}).`,
      };
    },
  },

  async onPoll(gladys, config) {
    logger.info('Polling GME prices...');
    await refreshPrices(gladys, config);
  },
};
