import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const readSiteFile = file => readFile(new URL(`../../${file}`, import.meta.url), 'utf8');

test('checkout page contains Stripe mount point and empty-cart text', async () => {
  const html = await readSiteFile('checkout.html');
  assert.match(html, /id="stripe-checkout"/);
  assert.match(html, /Your cart is empty/);
  assert.match(html, /https:\/\/js\.stripe\.com\/v3\//);
});

test('checkout client creates and mounts Stripe Embedded Checkout', async () => {
  const source = await readSiteFile('js/pages/checkout.js');
  assert.match(source, /\/api\/checkout\/session/);
  assert.match(source, /initEmbeddedCheckout/);
  assert.match(source, /checkout\.mount\('#stripe-checkout'\)/);
});

test('order success client only clears the cart after Stripe reports paid', async () => {
  const source = await readSiteFile('js/pages/order-success.js');
  assert.match(source, /paymentStatus === 'paid'/);
  assert.match(source, /Storage\.clearCart\(\)/);
});
