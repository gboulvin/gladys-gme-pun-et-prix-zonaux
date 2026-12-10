// -----------------------------------------------------------------------------
// Price store: keeps the downloaded days and derives what the device, the
// scenes and the widget show. Prices are EUR/kWh.
// -----------------------------------------------------------------------------

import { fetchDay, italianNow, nextDay } from './gme.js';

// date (YYYYMMDD) -> rows. A day is downloaded once: published prices never
// change. A day that is not published is NOT cached, it is asked again.
const days = new Map();

/** Forget everything (config change: the source may be another one). */
export function clearPrices() {
  days.clear();
}

async function loadDay(config, dateStr) {
  if (!days.has(dateStr)) {
    const rows = await fetchDay(config, dateStr);
    if (rows) {
      days.set(dateStr, rows);
    }
  }
  return days.get(dateStr) ?? null;
}

const zonePrice = (row, zone) => (zone === 'PUN' ? row.pun : (row.zones[zone] ?? row.pun));
const avg = (values) => values.reduce((s, v) => s + v, 0) / values.length;

/** Cheapest / most expensive hour of a day, and its average (PUN). */
export function summarize(rows) {
  const byPrice = [...rows].sort((a, b) => a.pun - b.pun);
  return {
    cheapest: byPrice[0],
    priciest: byPrice.at(-1),
    average: avg(rows.map((r) => r.pun)),
  };
}

/**
 * Load today (and tomorrow when published) and derive the current snapshot.
 * Throws when today cannot be read: callers decide how to tell the user.
 */
export async function getSnapshot(config, now = new Date()) {
  const { date, hour } = italianNow(now);
  const today = await loadDay(config, date);
  if (!today) {
    throw new Error(`No GME price published for ${date}`);
  }
  const tomorrowDate = nextDay(date);
  const tomorrow = await loadDay(config, tomorrowDate).catch(() => null);
  // Keep memory bounded: only today and tomorrow are ever needed.
  for (const key of days.keys()) {
    if (key !== date && key !== tomorrowDate) {
      days.delete(key);
    }
  }
  const find = (rows, h) => rows?.find((r) => r.ora === h + 1);
  const current = find(today, hour);
  if (!current) {
    throw new Error(`No GME price for hour ${hour} of ${date}`);
  }
  const next = hour < 23 ? find(today, hour + 1) : find(tomorrow, 0);
  return {
    date,
    hour,
    tomorrowDate,
    today,
    tomorrow,
    current,
    pun: current.pun,
    zone: zonePrice(current, config.zone),
    next: next ? next.pun : null,
    todaySummary: summarize(today),
    tomorrowSummary: tomorrow ? summarize(tomorrow) : null,
  };
}
