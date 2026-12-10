import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { PUN_PRICES_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { fakeGme, xmlDay } from './support.js';

const gladys = createFakeGladys();
const config = normalizeConfig();
const widget = WIDGETS[PUN_PRICES_WIDGET];
const getContent = () =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config });
const both = { 20260115: xmlDay('20260115'), 20260116: xmlDay('20260116', 50) };

test('the content is rendered exactly as sent', async (t) => {
  fakeGme(t, both);
  assert.deepEqual(validateWidgetContent(await getContent()), []);
});

test('the content is valid before tomorrow is published', async (t) => {
  fakeGme(t, { 20260115: xmlDay('20260115') });
  assert.deepEqual(validateWidgetContent(await getContent()), []);
});

test('the content stays valid when the prices cannot be read', async (t) => {
  fakeGme(t, {}, { status: 500 });
  const content = await getContent();
  assert.deepEqual(validateWidgetContent(content), []);
  assert.ok(content.components.some((c) => c.type === 'status' && c.items[0].color === 'danger'));
});

test('the live tiles reference features the integration publishes', async (t) => {
  fakeGme(t, both);
  const featureIds = new Set(
    buildDiscoveredDevices(gladys, config).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tiles = (await getContent()).components.filter((c) => c.device_feature);
  assert.ok(tiles.length >= 2);
  for (const tile of tiles) {
    assert.ok(featureIds.has(tile.device_feature), `unknown feature ${tile.device_feature}`);
  }
});

test('the chart carries the 24 hours of the day', async (t) => {
  fakeGme(t, both);
  const chart = (await getContent()).components.find((c) => c.type === 'chart');
  assert.equal(chart.series[0].points.length, 24);
});

test('the refresh button publishes the states and answers a short toast', async (t) => {
  fakeGme(t, both);
  const fresh = createFakeGladys();
  const button = (await getContent()).components.find((c) => c.type === 'button');
  const message = await widget.action(fresh, {
    actionKey: button.action.key,
    params: {},
    settings: {},
    config,
  });
  for (const lang of ['en', 'fr', 'de', 'es']) {
    assert.ok(message[lang] && message[lang].length <= 200);
  }
  assert.ok(fresh.fake.states.length > 0);
  assert.equal(fresh.fake.sceneEvents.length, 0);
});

test('an unknown widget action fails, so the user sees the error', async () => {
  await assert.rejects(
    widget.action(gladys, { actionKey: 'unknown', params: {}, settings: {}, config }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
