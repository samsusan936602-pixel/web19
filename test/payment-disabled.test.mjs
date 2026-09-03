import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = file => readFile(new URL(`../${file}`, import.meta.url), 'utf8');

test('checkout page presents gateway maintenance without loading Stripe', async () => {
  const html = await read('checkout.html');
  assert.match(html, /Payment gateway is being updated/);
  assert.doesNotMatch(html, /js\.stripe\.com/);
  assert.doesNotMatch(html, /stripe-checkout/);
});

test('checkout client renders a guest cart and never creates a payment session', async () => {
  const source = await read('js/pages/checkout.js');
  assert.match(source, /Storage\.getCart/);
  const html = await read('checkout.html');
  assert.match(html, /Your cart is empty/);
  assert.doesNotMatch(source, /api\/checkout\/session/);
  assert.doesNotMatch(source, /initEmbeddedCheckout/);
});

test('deployment no longer exposes the payment API', async () => {
  const nginx = await read('deploy/nginx/dannyarvex.com.conf');
  assert.doesNotMatch(nginx, /location \/api\//);
  assert.doesNotMatch(nginx, /127\.0\.0\.1:3000/);
});
