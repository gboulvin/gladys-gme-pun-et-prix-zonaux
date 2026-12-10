// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the `config_schema` of
// the manifest. This module provides the defaults and normalizes the received
// object, so the rest of the code never deals with `undefined`.
// -----------------------------------------------------------------------------

// Price zones published by the GME on the day-ahead market (MGP). 'PUN' means
// "no zone": the national single price is used for the zone sensor too.
export const ZONES = ['PUN', 'NORD', 'CNOR', 'CSUD', 'SUD', 'CALA', 'SICI', 'SARD'];

// The GME serves one file per day; `{date}` is replaced with YYYYMMDD. It is a
// setting, not a constant, so a change of address does not need a release.
export const DEFAULT_DATA_URL =
  'https://www.mercatoelettrico.org/It/WebServerDataStore/MGP_Prezzi/{date}MGPPrezzi.xml';

// Defaults: they MUST stay consistent with the `default` values declared in the
// `config_schema` of the manifest (checked by test/manifest.test.js).
export const DEFAULT_CONFIG = {
  zone: 'NORD',
  data_url: DEFAULT_DATA_URL,
  // Seconds between two refreshes. Gladys polls at most once a minute: slower
  // intervals are applied by skipping polls (see createPoller).
  poll_frequency: 900,
  // EUR/kWh under which the "PUN below threshold" trigger fires; 0 disables it.
  threshold: 0.1,
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const zone = String(raw.zone ?? DEFAULT_CONFIG.zone).toUpperCase();
  const url = String(raw.data_url ?? '').trim();
  const poll = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  const threshold = Number(raw.threshold ?? DEFAULT_CONFIG.threshold);
  return {
    zone: ZONES.includes(zone) ? zone : DEFAULT_CONFIG.zone,
    // Only https: the address comes from a form, and nothing sensitive is sent.
    data_url: url.startsWith('https://') ? url : DEFAULT_CONFIG.data_url,
    poll_frequency: Number.isFinite(poll) && poll >= 60 ? poll : DEFAULT_CONFIG.poll_frequency,
    threshold: Number.isFinite(threshold) && threshold >= 0 ? threshold : DEFAULT_CONFIG.threshold,
  };
}
