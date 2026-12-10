import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig keeps valid user values and coerces form strings', () => {
  const config = normalizeConfig({ zone: 'sud', poll_frequency: '600', threshold: '0.05' });
  assert.equal(config.zone, 'SUD');
  assert.equal(config.poll_frequency, 600);
  assert.equal(config.threshold, 0.05);
});

test('normalizeConfig falls back to the defaults for invalid values', () => {
  const config = normalizeConfig({
    zone: 'MARS',
    poll_frequency: 5,
    threshold: -1,
    data_url: 'http://insecure.example/{date}',
  });
  assert.deepEqual(config, DEFAULT_CONFIG);
});

test('normalizeConfig accepts a custom https source', () => {
  const url = 'https://example.org/{date}.json';
  assert.equal(normalizeConfig({ data_url: url }).data_url, url);
});
