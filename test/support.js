// Shared helpers: a frozen Italian clock and a fake GME server. No network.
import { clearPrices } from '../src/prices.js';
import { resetEdges } from '../src/devices/pun.js';

// 2026-01-15 11:30 Italian time (UTC+1): hour 11, "ora" 12.
export const NOW = new Date('2026-01-15T10:30:00Z');

export const xmlDay = (date, base = 100) =>
  `<?xml version="1.0"?><NewDataSet>${Array.from({ length: 24 }, (_, i) => {
    const pun = (base + i).toFixed(2).replace('.', ',');
    return `<Prezzi><Data>${date}</Data><Mercato>MGP</Mercato><Ora>${i + 1}</Ora><PUN>${pun}</PUN><NORD>${pun}</NORD><SUD>90,5</SUD></Prezzi>`;
  }).join('')}</NewDataSet>`;

/**
 * Freeze the clock and serve `days` ({ YYYYMMDD: xml }) as the GME source.
 * Days not in the map answer 404. Returns the list of requested URLs.
 */
export function fakeGme(t, days, { now = NOW, status } = {}) {
  t.mock.timers.enable({ apis: ['Date'], now });
  clearPrices();
  resetEdges();
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url) => {
    calls.push(String(url));
    const date = String(url).match(/(\d{8})/)?.[1];
    if (status) {
      return { status, ok: false, text: async () => '' };
    }
    const body = days[date];
    return body
      ? { status: 200, ok: true, text: async () => body }
      : { status: 404, ok: false, text: async () => '' };
  });
  return calls;
}
