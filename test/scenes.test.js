import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { normalizeConfig } from '../src/config.js';
import { fakeGme, xmlDay } from './support.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const keysOf = (list) => (list ?? []).map((entry) => entry.key);

test('refresh_prices returns the declared outputs and fires no scene event', async (t) => {
  fakeGme(t, { 20260115: xmlDay('20260115'), 20260116: xmlDay('20260116', 50) });
  const gladys = createFakeGladys();
  const outputs = await SCENE_ACTIONS.refresh_prices(gladys, {
    fields: {},
    config: normalizeConfig({ zone: 'SUD' }),
  });
  assert.deepEqual(outputs, { pun_price: 0.111, zone_price: 0.0905, hour: 11 });
  const declared = keysOf(manifest.scene_actions.find((a) => a.key === 'refresh_prices').outputs);
  for (const key of Object.keys(outputs)) {
    assert.ok(declared.includes(key), `output "${key}" is not declared`);
  }
  assert.ok(gladys.fake.states.length > 0, 'the states are published too');
  assert.equal(gladys.fake.sceneEvents.length, 0, 'an action never fires an event');
});

test('refresh_prices fails the action when the prices are unavailable', async (t) => {
  fakeGme(t, {});
  await assert.rejects(
    SCENE_ACTIONS.refresh_prices(createFakeGladys(), { fields: {}, config: normalizeConfig() }),
    /No GME price/,
  );
});
