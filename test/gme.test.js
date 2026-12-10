import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fetchDay, italianIso, italianNow, nextDay, parsePrices } from '../src/gme.js';
import { normalizeConfig } from '../src/config.js';
import { xmlDay } from './support.js';

test('parsePrices reads XML with decimal commas and converts to EUR/kWh', () => {
  const rows = parsePrices(xmlDay('20260101'));
  assert.equal(rows.length, 24);
  assert.equal(rows[0].ora, 1);
  assert.equal(rows[0].pun, 0.1);
  assert.equal(rows[0].zones.SUD, 0.0905);
});

test('parsePrices reads thousands separators and ignores other markets', () => {
  const xml =
    '<Prezzi><Mercato>MI1</Mercato><Ora>1</Ora><PUN>5,0</PUN></Prezzi>' +
    '<Prezzi><Mercato>MGP</Mercato><Ora>2</Ora><PUN>1.234,50</PUN></Prezzi>';
  const rows = parsePrices(xml);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].pun, 1.2345);
});

test('parsePrices reads a JSON array, in any key case', () => {
  const rows = parsePrices(
    JSON.stringify([
      { Ora: 2, pun: '110,0', nord: 120 },
      { Ora: 1, PUN: 100 },
    ]),
  );
  assert.deepEqual(
    rows.map((r) => [r.ora, r.pun]),
    [
      [1, 0.1],
      [2, 0.11],
    ],
  );
  assert.equal(rows[1].zones.NORD, 0.12);
});

test('parsePrices returns no row for a page without prices', () => {
  assert.deepEqual(parsePrices('<html><body>Not found</body></html>'), []);
});

test('Italian time follows the daylight saving rules', () => {
  assert.deepEqual(italianNow(new Date('2026-01-15T22:30:00Z')), { date: '20260115', hour: 23 });
  assert.deepEqual(italianNow(new Date('2026-07-15T22:30:00Z')), { date: '20260716', hour: 0 });
  assert.equal(italianIso('20260115', 0), '2026-01-14T23:00:00.000Z');
  assert.equal(italianIso('20260715', 0), '2026-07-14T22:00:00.000Z');
  assert.equal(nextDay('20261231'), '20270101');
});

test('fetchDay builds the address from the date and handles 404 and errors', async () => {
  const urls = [];
  const answer =
    (status, body = '') =>
    async (url) => {
      urls.push(url);
      return { status, ok: status < 400, text: async () => body };
    };
  const config = normalizeConfig({ data_url: 'https://example.org/{date}/prices.xml' });
  assert.equal((await fetchDay(config, '20260101', answer(200, xmlDay('20260101')))).length, 24);
  assert.equal(urls[0], 'https://example.org/20260101/prices.xml');
  assert.equal(await fetchDay(config, '20260101', answer(404)), null);
  assert.equal(await fetchDay(config, '20260101', answer(200, 'nothing')), null);
  await assert.rejects(fetchDay(config, '20260101', answer(500)), /HTTP 500/);
});
