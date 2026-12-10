// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and registered by
// index.js with `gladys.onSceneAction(key, ...)`.
//
// Scene TRIGGERS are the other direction: they are fired by the device, see
// src/devices/pun.js. A scene action never fires a scene event itself: a scene
// bound to that event would loop through the integration.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { refreshPrices } from './devices/pun.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Refresh the prices now and hand the current ones to the following actions.
  async refresh_prices(gladys, { config }) {
    logger.info('Scene action refresh_prices');
    const snapshot = await refreshPrices(gladys, config, { events: false });
    return {
      pun_price: Math.round(snapshot.pun * 1e5) / 1e5,
      zone_price: Math.round(snapshot.zone * 1e5) / 1e5,
      hour: snapshot.hour,
    };
  },
};
