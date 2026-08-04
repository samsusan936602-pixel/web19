import assert from 'node:assert/strict';
import test from 'node:test';

import request from 'supertest';

import { createApp } from '../src/app.js';
import { createCatalogue } from '../src/catalog.js';

function makeApp() {
  const notifier = { calls: [], async sendPaidOrder(session) { this.calls.push(session); } };
  const processed = new Set();
  const paidSession = {
    id: 'cs_test_paid',
    payment_status: 'paid',
    status: 'complete',
    customer_details: { email: 'buyer@example.com' },
    line_items: { data: [{ description: 'Insert', quantity: 1, amount_total: 2999 }] },
    amount_total: 2999,
    currency: 'usd'
  };
  const stripe = {
    webhooks: {
      constructEvent(body, signature) {
        if (signature !== 'valid-signature') throw new Error('bad signature');
        return { id: 'evt_paid', type: 'checkout.session.completed', data: { object: { id: paidSession.id } } };
      }
    },
    checkout: {
      sessions: {
        async create(value) { return { ...value, client_secret: 'cs_test_secret' }; },
        async retrieve() { return paidSession; }
      }
    }
  };
  const app = createApp({
    stripe,
    config: { publicBaseUrl: 'https://dannyarvex.com', stripePublishableKey: 'pk_test_123', stripeWebhookSecret: 'whsec_test' },
    catalogue: createCatalogue([{ id: 'LV-001', name: 'Insert', price: 29.99, variants: [] }]),
    notifier,
    eventStore: {
      async claim(id) { if (processed.has(id)) return false; processed.add(id); return true; },
      async release(id) { processed.delete(id); }
    }
  });
  return { app, notifier };
}

test('checkout session ignores a browser supplied product price', async () => {
  const { app } = makeApp();
  const response = await request(app)
    .post('/api/checkout/session')
    .send({ items: [{ productId: 'LV-001', quantity: 1, price: 0.01, variants: {} }] });

  assert.equal(response.status, 201);
  assert.equal(response.body.clientSecret, 'cs_test_secret');
});

test('webhook rejects an invalid Stripe signature', async () => {
  const { app } = makeApp();
  const response = await request(app)
    .post('/api/stripe/webhook')
    .set('Stripe-Signature', 'invalid-signature')
    .set('Content-Type', 'application/json')
    .send('{}');

  assert.equal(response.status, 400);
});

test('duplicate paid Stripe events send only one support notification', async () => {
  const { app, notifier } = makeApp();
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const response = await request(app)
      .post('/api/stripe/webhook')
      .set('Stripe-Signature', 'valid-signature')
      .set('Content-Type', 'application/json')
      .send('{}');
    assert.equal(response.status, 200);
  }

  assert.equal(notifier.calls.length, 1);
});

test('a failed order notification leaves the event available for a Stripe retry', async () => {
  const { app, notifier } = makeApp();
  let attempt = 0;
  notifier.sendPaidOrder = async function sendPaidOrder(session) {
    attempt += 1;
    if (attempt === 1) throw new Error('Brevo unavailable');
    this.calls.push(session);
  };

  const first = await request(app).post('/api/stripe/webhook').set('Stripe-Signature', 'valid-signature').set('Content-Type', 'application/json').send('{}');
  const second = await request(app).post('/api/stripe/webhook').set('Stripe-Signature', 'valid-signature').set('Content-Type', 'application/json').send('{}');

  assert.equal(first.status, 500);
  assert.equal(second.status, 200);
  assert.equal(notifier.calls.length, 1);
});

test('session status exposes only purchase status fields', async () => {
  const { app } = makeApp();
  const response = await request(app).get('/api/checkout/session-status?session_id=cs_test_paid');

  assert.equal(response.status, 200);
  assert.deepEqual(Object.keys(response.body).sort(), ['amountTotal', 'currency', 'customerEmail', 'id', 'lineItems', 'paymentStatus', 'status']);
});

test('public configuration exposes the publishable key only', async () => {
  const { app } = makeApp();
  const response = await request(app).get('/api/public-config');

  assert.deepEqual(response.body, { stripePublishableKey: 'pk_test_123' });
});
