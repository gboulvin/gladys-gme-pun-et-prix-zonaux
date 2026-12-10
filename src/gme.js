// -----------------------------------------------------------------------------
// GME day-ahead market (MGP) prices: download and parsing.
//
// The GME publishes, for each day, one row per hour with the PUN (national
// single price) and the price of each market zone, in EUR/MWh. Gladys works in
// EUR/kWh, so every price is divided by 1000 here, once.
// -----------------------------------------------------------------------------

const ROME = 'Europe/Rome';
const ZONE_KEYS = ['NORD', 'CNOR', 'CSUD', 'SUD', 'CALA', 'SICI', 'SARD'];

const partsFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: ROME,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function romeParts(date) {
  const p = Object.fromEntries(partsFormat.formatToParts(date).map((x) => [x.type, x.value]));
  return {
    year: Number(p.year),
    month: Number(p.month),
    day: Number(p.day),
    hour: Number(p.hour),
  };
}

/** Italian calendar day (YYYYMMDD) and hour (0-23) of an instant. */
export function italianNow(date = new Date()) {
  const { year, month, day, hour } = romeParts(date);
  return { date: ymd(year, month, day), hour };
}

function ymd(year, month, day) {
  return `${year}${String(month).padStart(2, '0')}${String(day).padStart(2, '0')}`;
}

/** The Italian day after a YYYYMMDD day. */
export function nextDay(dateStr) {
  const d = new Date(
    Date.UTC(
      Number(dateStr.slice(0, 4)),
      Number(dateStr.slice(4, 6)) - 1,
      Number(dateStr.slice(6)) + 1,
    ),
  );
  return ymd(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

/** ISO 8601 instant of an Italian day and hour (daylight saving included). */
export function italianIso(dateStr, hour) {
  const y = Number(dateStr.slice(0, 4));
  const m = Number(dateStr.slice(4, 6));
  const d = Number(dateStr.slice(6));
  const wall = Date.UTC(y, m - 1, d, hour);
  // Offset of Rome at that instant: the wall clock read back minus the instant.
  const back = romeParts(new Date(wall));
  const readBack = Date.UTC(back.year, back.month - 1, back.day, back.hour);
  return new Date(wall - (readBack - wall)).toISOString();
}

/** Italian formatting uses a decimal comma: "112,45" or "1.112,45". */
function toNumber(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value !== 'string' || value.trim() === '') {
    return null;
  }
  const text = value.trim();
  const normalized = text.includes(',') ? text.replace(/\./g, '').replace(',', '.') : text;
  const n = Number(normalized);
  return Number.isFinite(n) ? n : null;
}

function toRow(record) {
  const keyed = Object.fromEntries(Object.entries(record).map(([k, v]) => [k.toUpperCase(), v]));
  const market = keyed.MERCATO;
  if (typeof market === 'string' && market.toUpperCase() !== 'MGP') {
    return null;
  }
  const hourNumber = toNumber(keyed.ORA ?? keyed.HOUR);
  const pun = toNumber(keyed.PUN);
  if (!Number.isInteger(hourNumber) || hourNumber < 1 || hourNumber > 25 || pun === null) {
    return null;
  }
  const zones = {};
  for (const zone of ZONE_KEYS) {
    const price = toNumber(keyed[zone]);
    if (price !== null) {
      zones[zone] = price / 1000;
    }
  }
  return { ora: hourNumber, pun: pun / 1000, zones };
}

function xmlRecords(text) {
  return [...text.matchAll(/<Prezzi>([\s\S]*?)<\/Prezzi>/gi)].map(([, body]) =>
    Object.fromEntries([...body.matchAll(/<(\w+)>([^<]*)<\/\1>/g)].map(([, k, v]) => [k, v])),
  );
}

function jsonRecords(text) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    return [];
  }
  const list = Array.isArray(parsed) ? parsed : (parsed.data ?? parsed.prices ?? parsed.Prezzi);
  return Array.isArray(list) ? list.filter((r) => r && typeof r === 'object') : [];
}

/**
 * Parse a day of prices, XML or JSON. Resolves the hourly rows sorted by hour
 * ("ora" 1 is 00:00-01:00 Italian time), prices in EUR/kWh; empty when the text
 * holds no price.
 */
export function parsePrices(text) {
  const body = String(text).trim();
  const records = body.startsWith('<') ? xmlRecords(body) : jsonRecords(body);
  const rows = records.map(toRow).filter(Boolean);
  return rows.sort((a, b) => a.ora - b.ora);
}

/**
 * Download one day. Resolves the rows, or `null` when the day is not
 * published (yet): tomorrow's prices only appear around 13:00 Italian time.
 */
export async function fetchDay(config, dateStr, fetchImpl = globalThis.fetch) {
  const url = config.data_url.replaceAll('{date}', dateStr);
  const response = await fetchImpl(url, {
    headers: { Accept: 'application/xml, application/json, text/xml' },
    signal: AbortSignal.timeout(20_000),
  });
  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error(`GME source answered HTTP ${response.status}`);
  }
  const rows = parsePrices(await response.text());
  return rows.length > 0 ? rows : null;
}
