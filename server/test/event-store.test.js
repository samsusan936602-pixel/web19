import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { createEventStore } from '../src/event-store.js';

test('event store persists processed event IDs', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'dannyarvex-events-'));
  const filePath = join(directory, 'events.json');
  try {
    const store = createEventStore(filePath);
    assert.equal(await store.has('evt_1'), false);
    await store.add('evt_1');
    assert.equal(await createEventStore(filePath).has('evt_1'), true);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('event store lets only the first webhook claim an event', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'dannyarvex-events-'));
  const filePath = join(directory, 'events.json');
  try {
    const store = createEventStore(filePath);
    assert.equal(await store.claim('evt_1'), true);
    assert.equal(await store.claim('evt_1'), false);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('event store can release a failed event for Stripe to retry', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'dannyarvex-events-'));
  const filePath = join(directory, 'events.json');
  try {
    const store = createEventStore(filePath);
    await store.claim('evt_1');
    await store.release('evt_1');
    assert.equal(await store.claim('evt_1'), true);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
