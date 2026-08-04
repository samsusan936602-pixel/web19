import assert from 'node:assert/strict';
import test from 'node:test';

import { createSession } from '../src/checkout.js';
import { shippingOptions } from '../src/shipping.js';

test('standard shipping is free only above $75 of merchandise', () => {
  assert.equal(shippingOptions(7500)[0].shipping_rate_data.fixed_amount.amount, 699);
  assert.equal(shippingOptions(7501)[0].shipping_rate_data.fixed_amount.amount, 0);
});

test('createSession builds a US-only embedded USD Checkout Session with automatic tax', async () => {
  const stripe = { checkout: { sessions: { create: async value => ({ ...value, client_secret: 'cs_test_secret' }) } } };
  const session = await createSession(stripe, { publicBaseUrl: 'https://dannyarvex.com' }, [
    { productId: 'LV-001', name: 'Insert', quantity: 1, unitAmount: 2999, variants: {} }
  ]);

  assert.equal(session.mode, 'payment');
  assert.equal(session.ui_mode, 'embedded');
  assert.deepEqual(session.payment_method_types, ['card']);
  assert.equal(session.automatic_tax.enabled, true);
  assert.deepEqual(session.shipping_address_collection.allowed_countries, ['US']);
  assert.equal(session.line_items[0].price_data.currency, 'usd');
  assert.match(session.return_url, /order-success\.html\?session_id=\{CHECKOUT_SESSION_ID\}/);
});
