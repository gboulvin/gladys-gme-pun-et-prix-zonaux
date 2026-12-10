import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  DEVICE_BLUEPRINTS,
  buildDiscoveredDevices,
  createPoller,
  findBlueprintByDevice,
} from '../src/devices/index.js';
import {
  FEATURE,
  PUN_BELOW_THRESHOLD_TRIGGER,
  TOMORROW_PRICES_TRIGGER,
  periodOf,
  punDevice,
} from '../src/devices/pun.js';
import { normalizeConfig } from '../src/config.js';
import { NOW, fakeGme, xmlDay } from './support.js';

const config = normalizeConfig();
const TODAY = '20260115';
const TOMORROW = '20260116';

const stateOf = (gladys, key) =>
  gladys.fake.states.findLast(
    (s) => s.device_feature_external_id === gladys.externalIds('gme-pun', 'mgp-italy').feature(key),
  )?.state;

test('Gladys accepts the discovery payload, with every column it needs', async () => {
  const gladys = createFakeGladys();
  const devices = buildDiscoveredDevices(gladys, config);
  await gladys.publishDiscoveredDevices(devices);
  assert.equal(gladys.fake.discoveredDevices.length, 1);
  for (const feature of devices[0].features) {
    assert.ok(feature.name && Number.isFinite(feature.min) && Number.isFinite(feature.max));
    assert.ok(feature.min <= feature.max);
    assert.equal(feature.read_only, true);
    assert.equal(feature.has_feedback, false);
  }
  assert.equal(devices[0].features.length, 4);
});

test('external ids are unique and routed back to their blueprint', () => {
  const gladys = createFakeGladys();
  const ids = DEVICE_BLUEPRINTS.map((bp) => bp.deviceExternalId(gladys));
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(findBlueprintByDevice(gladys, { external_id: ids[0] }), punDevice);
  assert.equal(findBlueprintByDevice(gladys, { external_id: 'nope' }), undefined);
});

test('onPoll publishes the PUN, the zone price, the average and the next hour', async (t) => {
  fakeGme(t, { [TODAY]: xmlDay(TODAY) });
  const gladys = createFakeGladys();
  await punDevice.onPoll(gladys, normalizeConfig({ zone: 'SUD' }));
  assert.equal(stateOf(gladys, FEATURE.PUN), 0.111);
  assert.equal(stateOf(gladys, FEATURE.ZONE), 0.0905);
  assert.equal(stateOf(gladys, FEATURE.AVERAGE), 0.1115);
  assert.equal(stateOf(gladys, FEATURE.NEXT), 0.112);
});

test('the zone price falls back to the PUN for the "PUN only" setting', async (t) => {
  fakeGme(t, { [TODAY]: xmlDay(TODAY) });
  const gladys = createFakeGladys();
  await punDevice.onPoll(gladys, normalizeConfig({ zone: 'PUN' }));
  assert.equal(stateOf(gladys, FEATURE.ZONE), stateOf(gladys, FEATURE.PUN));
});

test('a source that cannot be read fails the poll and publishes nothing', async (t) => {
  fakeGme(t, {}, { status: 500 });
  const gladys = createFakeGladys();
  await assert.rejects(punDevice.onPoll(gladys, config), /HTTP 500/);
  assert.equal(gladys.fake.states.length, 0);
});

test('pun_below_threshold fires on the edge only, with declared data', async (t) => {
  fakeGme(t, { [TODAY]: xmlDay(TODAY) });
  const gladys = createFakeGladys();
  const low = normalizeConfig({ threshold: 0.2 });
  // The first poll after a start has no previous state: it fires nothing yet
  // when the price is already below... it records it.
  await punDevice.onPoll(gladys, normalizeConfig({ threshold: 0.05 }));
  assert.equal(gladys.fake.sceneEvents.length, 0, 'above the threshold: no event');
  await punDevice.onPoll(gladys, low);
  assert.equal(gladys.fake.sceneEvents.length, 1, 'crossing fires once');
  await punDevice.onPoll(gladys, low);
  assert.equal(gladys.fake.sceneEvents.length, 1, 'staying below fires nothing');
  const [event] = gladys.fake.sceneEvents;
  assert.equal(event.key, PUN_BELOW_THRESHOLD_TRIGGER);
  assert.deepEqual(event.data, { period: 'day', price: 0.111, hour: 11 });
});

test('a threshold of 0 disables the trigger', async (t) => {
  fakeGme(t, { [TODAY]: xmlDay(TODAY) });
  const gladys = createFakeGladys();
  await punDevice.onPoll(gladys, normalizeConfig({ threshold: 5 }));
  await punDevice.onPoll(gladys, normalizeConfig({ threshold: 0 }));
  await punDevice.onPoll(gladys, normalizeConfig({ threshold: 0 }));
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('tomorrow_prices_published fires when tomorrow appears, once', async (t) => {
  const days = { [TODAY]: xmlDay(TODAY) };
  fakeGme(t, days);
  const gladys = createFakeGladys();
  await punDevice.onPoll(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 0);
  days[TOMORROW] = xmlDay(TOMORROW, 50);
  await punDevice.onPoll(gladys, config);
  await punDevice.onPoll(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 1);
  const [event] = gladys.fake.sceneEvents;
  assert.equal(event.key, TOMORROW_PRICES_TRIGGER);
  assert.deepEqual(event.data, { min_price: 0.05, max_price: 0.073, average_price: 0.0615 });
});

test('the next hour of 23:00 is the first hour of tomorrow', async (t) => {
  fakeGme(
    t,
    { [TODAY]: xmlDay(TODAY), [TOMORROW]: xmlDay(TOMORROW, 50) },
    { now: new Date('2026-01-15T22:30:00Z') },
  );
  const gladys = createFakeGladys();
  await punDevice.onPoll(gladys, config);
  assert.equal(stateOf(gladys, FEATURE.PUN), 0.123);
  assert.equal(stateOf(gladys, FEATURE.NEXT), 0.05);
});

test('periodOf splits the night (23h-7h) from the day', () => {
  assert.deepEqual([23, 0, 6, 7, 12].map(periodOf), ['night', 'night', 'night', 'day', 'day']);
});

test('the poller reads at the interval of the config and retries a failure', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  const gladys = createFakeGladys();
  const device = { external_id: punDevice.deviceExternalId(gladys) };
  let reads = 0;
  let fail = true;
  t.mock.method(punDevice, 'onPoll', async () => {
    reads += 1;
    if (fail) {
      throw new Error('boom');
    }
  });
  const poll = createPoller();
  const cfg = normalizeConfig({ poll_frequency: 600 });
  await assert.rejects(poll(gladys, device, cfg));
  fail = false;
  assert.equal(await poll(gladys, device, cfg), true, 'retried right away');
  t.mock.timers.tick(60_000);
  assert.equal(await poll(gladys, device, cfg), false, 'too early');
  t.mock.timers.tick(540_000);
  assert.equal(await poll(gladys, device, cfg), true);
  assert.equal(reads, 3);
  assert.equal(await poll(gladys, { external_id: 'x' }, cfg), false);
});

test('the test_source action reports the price in four languages', async (t) => {
  fakeGme(t, { [TODAY]: xmlDay(TODAY) });
  const gladys = createFakeGladys();
  const message = await punDevice.actions.test_source(gladys, { config });
  for (const lang of ['en', 'fr', 'de', 'es']) {
    assert.match(message[lang], /111\.00/);
  }
});
