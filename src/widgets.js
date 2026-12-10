// -----------------------------------------------------------------------------
// Dashboard widget "PUN prices" (declared in the manifest `widgets`).
//
// Declarative content rendered by the Gladys core: live tiles bound to the
// device features, the hourly curve of the day, the cheapest and priciest
// hours, and a refresh button.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { FEATURE, refreshPrices } from './devices/pun.js';
import { italianIso } from './gme.js';
import { getSnapshot } from './prices.js';

const logger = createLogger({ name: 'widgets' });

export const PUN_PRICES_WIDGET = 'pun_prices';
const ACTIONS = { REFRESH: 'refresh' };

const text = (en, fr, de, es) => ({ en, fr, de, es });
const eurMwh = (pricePerKwh) => `${(pricePerKwh * 1000).toFixed(1)} €/MWh`;
const hourLabel = (ora) => `${String(ora - 1).padStart(2, '0')}:00`;

export const WIDGETS = {
  [PUN_PRICES_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${PUN_PRICES_WIDGET}`);
      const ids = gladys.externalIds('gme-pun', 'mgp-italy');
      const components = [
        {
          type: 'value',
          label: text('PUN now', 'PUN actuel', 'PUN aktuell', 'PUN actual'),
          icon: 'zap',
          device_feature: ids.feature(FEATURE.PUN),
        },
        {
          type: 'value',
          label: text('Zone price', 'Prix de zone', 'Zonenpreis', 'Precio de zona'),
          icon: 'map-pin',
          device_feature: ids.feature(FEATURE.ZONE),
        },
      ];

      let snapshot = null;
      try {
        snapshot = await getSnapshot(config);
      } catch (error) {
        logger.warn(`Widget without prices: ${error.message}`);
      }

      if (!snapshot) {
        components.push({
          type: 'status',
          items: [
            {
              label: text('Prices', 'Prix', 'Preise', 'Precios'),
              value: text('Unavailable', 'Indisponibles', 'Nicht verfügbar', 'No disponibles'),
              color: WIDGET_COLORS.DANGER,
            },
          ],
        });
      } else {
        components.push({
          type: 'chart',
          title: text("Today's PUN", 'PUN du jour', 'PUN heute', 'PUN de hoy'),
          unit: '€/kWh',
          chart_type: 'stepline',
          now_marker: true,
          series: [
            {
              name: 'PUN',
              points: snapshot.today.map((row) => ({
                t: italianIso(snapshot.date, row.ora - 1),
                v: Math.round(row.pun * 1e5) / 1e5,
              })),
            },
          ],
        });
        const { cheapest, priciest } = snapshot.todaySummary;
        const tomorrow = snapshot.tomorrowSummary;
        components.push({
          type: 'status',
          items: [
            {
              label: text(
                'Cheapest hour',
                'Heure la moins chère',
                'Günstigste Stunde',
                'Hora más barata',
              ),
              value: `${hourLabel(cheapest.ora)} · ${eurMwh(cheapest.pun)}`,
              icon: 'trending-down',
              color: WIDGET_COLORS.SUCCESS,
            },
            {
              label: text(
                'Priciest hour',
                'Heure la plus chère',
                'Teuerste Stunde',
                'Hora más cara',
              ),
              value: `${hourLabel(priciest.ora)} · ${eurMwh(priciest.pun)}`,
              icon: 'trending-up',
              color: WIDGET_COLORS.WARNING,
            },
            {
              label: text('Tomorrow', 'Demain', 'Morgen', 'Mañana'),
              value: tomorrow
                ? text(
                    `Published, avg ${eurMwh(tomorrow.average)}`,
                    `Publiés, moy. ${eurMwh(tomorrow.average)}`,
                    `Veröffentlicht, Ø ${eurMwh(tomorrow.average)}`,
                    `Publicado, media ${eurMwh(tomorrow.average)}`,
                  )
                : text('Not yet', 'Pas encore', 'Noch nicht', 'Aún no'),
              icon: 'calendar',
              color: tomorrow ? WIDGET_COLORS.INFO : WIDGET_COLORS.NEUTRAL,
            },
          ],
        });
      }

      components.push({
        type: 'button',
        label: text(
          'Refresh prices',
          'Actualiser les prix',
          'Preise aktualisieren',
          'Actualizar precios',
        ),
        icon: 'refresh-cw',
        style: 'secondary',
        action: { key: ACTIONS.REFRESH },
      });
      // Live tiles follow the device states; the computed rows change hourly.
      return { ttl_seconds: 900, components };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${PUN_PRICES_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        // No scene event from a button: see src/scenes.js.
        await refreshPrices(gladys, config, { events: false });
        return text(
          'Prices refreshed.',
          'Prix actualisés.',
          'Preise aktualisiert.',
          'Precios actualizados.',
        );
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
