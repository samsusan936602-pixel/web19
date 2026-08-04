# Stripe Embedded Checkout Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the simulated checkout with a USD-only embedded Stripe Checkout that re-prices the server-side catalogue, calculates US tax and shipping through Stripe, and notifies support only after a verified successful payment.

**Architecture:** An Express API running privately on the EC2 instance reads `data/products.json` as the catalogue authority and creates `ui_mode: 'embedded'` Checkout Sessions. Nginx proxies `/api/` to the API. A raw-body, signature-verified Stripe webhook retrieves the paid session and sends one full order notification through Brevo while a JSON idempotency store prevents duplicate emails.

**Tech Stack:** Node.js 22, Express 5, Stripe Node SDK 20, Node built-in test runner, Stripe.js, Nginx, systemd, Brevo Transactional Email API.

---

## Planned file structure

- Create: `server/package.json` — runtime and test scripts.
- Create: `server/src/config.js` — validated environment configuration.
- Create: `server/src/catalog.js` — re-price and variant validation from `data/products.json`.
- Create: `server/src/shipping.js` — USD shipping options and threshold rule.
- Create: `server/src/notifier.js` — Brevo order-notification sender.
- Create: `server/src/event-store.js` — durable webhook event-id idempotency store.
- Create: `server/src/app.js` — HTTP routes and Stripe webhook wiring.
- Create: `server/src/server.js` — production server bootstrap.
- Create: `server/test/*.test.js` — unit and route tests.
- Modify: `checkout.html` — embedded Checkout mount and retained order summary.
- Modify: `js/pages/checkout.js` — server session request, Stripe mount, empty-cart state.
- Create: `order-success.html` and `js/pages/order-success.js` — payment-status return page.
- Create: `deploy/systemd/dannyarvex-payments.service` — API service.
- Create: `deploy/nginx/dannyarvex.com.conf` replacement — `/api/` reverse proxy and static site.
- Create: `deploy/env/dannyarvex-payments.env.example` — secret names only, no values.

### Task 1: Create the Node service foundation

**Files:**
- Create: `server/package.json`
- Create: `server/src/config.js`
- Test: `server/test/config.test.js`

- [ ] **Step 1: Write a failing environment-validation test**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readConfig } from '../src/config.js';

test('readConfig rejects a missing Stripe webhook secret', () => {
  assert.throws(
    () => readConfig({
      STRIPE_SECRET_KEY: 'sk_test_123',
      STRIPE_PUBLISHABLE_KEY: 'pk_test_123',
      BREVO_API_KEY: 'xkeysib-test',
      SUPPORT_EMAIL: 'support@dannyarvex.com',
      PUBLIC_BASE_URL: 'https://dannyarvex.com'
    }),
    /STRIPE_WEBHOOK_SECRET/
  );
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm --prefix server test -- config.test.js`

Expected: failure because `server/src/config.js` does not exist.

- [ ] **Step 3: Add Node metadata and the minimal config module**

```json
{
  "name": "dannyarvex-payments",
  "private": true,
  "type": "module",
  "engines": { "node": ">=22" },
  "scripts": { "test": "node --test" },
  "dependencies": { "express": "^5.1.0", "stripe": "^20.0.0" },
  "devDependencies": { "supertest": "^7.1.1" }
}
```

```js
const required = [
  'STRIPE_SECRET_KEY', 'STRIPE_PUBLISHABLE_KEY', 'STRIPE_WEBHOOK_SECRET',
  'BREVO_API_KEY', 'SUPPORT_EMAIL', 'PUBLIC_BASE_URL'
];

export function readConfig(env = process.env) {
  for (const key of required) {
    if (!env[key]) throw new Error(`Missing required environment variable: ${key}`);
  }
  return {
    stripeSecretKey: env.STRIPE_SECRET_KEY,
    stripePublishableKey: env.STRIPE_PUBLISHABLE_KEY,
    stripeWebhookSecret: env.STRIPE_WEBHOOK_SECRET,
    brevoApiKey: env.BREVO_API_KEY,
    supportEmail: env.SUPPORT_EMAIL,
    publicBaseUrl: env.PUBLIC_BASE_URL.replace(/\/$/, ''),
    port: Number(env.PORT || 3000),
    eventStorePath: env.EVENT_STORE_PATH || '/var/lib/dannyarvex-payments/processed-events.json'
  };
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npm --prefix server install && npm --prefix server test -- config.test.js`

Expected: one passing test.

- [ ] **Step 5: Commit**

```bash
git add server/package.json server/package-lock.json server/src/config.js server/test/config.test.js
git commit -m "feat: add payment service configuration"
```

### Task 2: Make the server catalogue authoritative

**Files:**
- Create: `server/src/catalog.js`
- Test: `server/test/catalog.test.js`

- [ ] **Step 1: Write failing re-pricing and variant-validation tests**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCatalogue } from '../src/catalog.js';

const catalogue = createCatalogue([{ id: 'LV-001', name: 'Insert', price: 29.99,
  variants: [{ name: 'Color', options: ['Black', 'Gray'] }] }]);

test('re-prices items from the catalogue instead of browser price', () => {
  assert.deepEqual(catalogue.priceCart([{ productId: 'LV-001', quantity: 2, price: 0.01,
    variants: { Color: 'Black' } }]), [{ productId: 'LV-001', name: 'Insert',
    quantity: 2, unitAmount: 2999, variants: { Color: 'Black' } }]);
});

test('rejects a variant absent from the product catalogue', () => {
  assert.throws(() => catalogue.priceCart([{ productId: 'LV-001', quantity: 1,
    variants: { Color: 'Red' } }]), /Invalid value/);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm --prefix server test -- catalog.test.js`

Expected: failure because `createCatalogue` is not exported.

- [ ] **Step 3: Implement catalogue re-pricing**

```js
export function createCatalogue(products) {
  const byId = new Map(products.map(product => [product.id, product]));
  return {
    priceCart(items) {
      if (!Array.isArray(items) || items.length === 0) throw new Error('Cart is empty');
      return items.map(({ productId, quantity, variants = {} }) => {
        const product = byId.get(productId);
        if (!product) throw new Error(`Unknown product: ${productId}`);
        if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) throw new Error('Invalid quantity');
        const definitions = new Map((product.variants || []).map(definition => [definition.name, definition.options]));
        for (const [name, value] of Object.entries(variants)) {
          if (!definitions.has(name) || !definitions.get(name).includes(value)) throw new Error(`Invalid value for ${name}`);
        }
        for (const name of definitions.keys()) if (!variants[name]) throw new Error(`Missing variant: ${name}`);
        return { productId: product.id, name: product.name, quantity, unitAmount: Math.round(product.price * 100), variants };
      });
    }
  };
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm --prefix server test -- catalog.test.js`

Expected: two passing tests.

- [ ] **Step 5: Commit**

```bash
git add server/src/catalog.js server/test/catalog.test.js
git commit -m "feat: validate checkout carts against catalogue"
```

### Task 3: Build shipping and Checkout Session construction

**Files:**
- Create: `server/src/shipping.js`
- Create: `server/src/checkout.js`
- Test: `server/test/checkout.test.js`

- [ ] **Step 1: Write failing tests for shipping and trusted Session fields**

```js
test('makes standard shipping free only above the $75 merchandise threshold', () => {
  assert.equal(shippingOptions(7500)[0].shipping_rate_data.fixed_amount.amount, 699);
  assert.equal(shippingOptions(7501)[0].shipping_rate_data.fixed_amount.amount, 0);
});

test('creates an embedded USD Session with US address collection and automatic tax', async () => {
  const stripe = { checkout: { sessions: { create: async value => value } } };
  const session = await createSession(stripe, { publicBaseUrl: 'https://dannyarvex.com' }, [
    { productId: 'LV-001', name: 'Insert', quantity: 1, unitAmount: 2999, variants: {} }
  ]);
  assert.equal(session.ui_mode, 'embedded');
  assert.equal(session.currency, undefined);
  assert.equal(session.automatic_tax.enabled, true);
  assert.deepEqual(session.shipping_address_collection.allowed_countries, ['US']);
  assert.match(session.return_url, /order-success\.html\?session_id=\{CHECKOUT_SESSION_ID\}/);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm --prefix server test -- checkout.test.js`

Expected: failure because the shipping and Session modules do not exist.

- [ ] **Step 3: Implement fixed USD shipping and embedded Session creation**

```js
export function shippingOptions(subtotal) {
  const fixed = (name, amount) => ({ shipping_rate_data: { type: 'fixed_amount', display_name: name,
    fixed_amount: { amount, currency: 'usd' } } });
  return [fixed('Standard shipping', subtotal > 7500 ? 0 : 699), fixed('Express shipping', 1499), fixed('Overnight shipping', 2999)];
}
```

```js
import { randomUUID } from 'node:crypto';
import { shippingOptions } from './shipping.js';

export async function createSession(stripe, config, items) {
  const subtotal = items.reduce((sum, item) => sum + item.unitAmount * item.quantity, 0);
  return stripe.checkout.sessions.create({
    mode: 'payment', ui_mode: 'embedded', automatic_tax: { enabled: true },
    client_reference_id: randomUUID(),
    billing_address_collection: 'required', shipping_address_collection: { allowed_countries: ['US'] },
    shipping_options: shippingOptions(subtotal),
    return_url: `${config.publicBaseUrl}/order-success.html?session_id={CHECKOUT_SESSION_ID}`,
    line_items: items.map(item => ({ quantity: item.quantity, price_data: { currency: 'usd', unit_amount: item.unitAmount,
      product_data: { name: item.name, metadata: { product_id: item.productId, variants: JSON.stringify(item.variants) } } }))
  });
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm --prefix server test -- checkout.test.js`

Expected: threshold and Session-field assertions pass.

- [ ] **Step 5: Commit**

```bash
git add server/src/shipping.js server/src/checkout.js server/test/checkout.test.js
git commit -m "feat: create trusted embedded Stripe sessions"
```

### Task 4: Add API routes and an idempotent webhook

**Files:**
- Create: `server/src/event-store.js`
- Create: `server/src/notifier.js`
- Create: `server/src/app.js`
- Create: `server/src/server.js`
- Test: `server/test/webhook.test.js`

- [ ] **Step 1: Write failing webhook tests**

```js
import request from 'supertest';
import { createApp } from '../src/app.js';

test('rejects a webhook without a valid Stripe signature', async () => {
  const response = await request(app).post('/api/stripe/webhook').set('Stripe-Signature', 'bad').send('{}');
  assert.equal(response.status, 400);
});

test('sends one notification for duplicated successful events', async () => {
  await deliverCompletedEvent();
  await deliverCompletedEvent();
  assert.equal(notifier.calls.length, 1);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm --prefix server test -- webhook.test.js`

Expected: failure because `createApp` does not exist.

- [ ] **Step 3: Implement raw-body verification, notification, and durable event IDs**

```js
import express from 'express';
import { createSession } from './checkout.js';

export function createApp({ stripe, config, catalogue, notifier, eventStore }) {
  const app = express();
app.post('/api/stripe/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  let event;
  try { event = stripe.webhooks.constructEvent(req.body, req.headers['stripe-signature'], config.stripeWebhookSecret); }
  catch { return res.status(400).json({ message: 'Invalid webhook signature' }); }
  if (!['checkout.session.completed', 'checkout.session.async_payment_succeeded'].includes(event.type)) return res.sendStatus(200);
  if (await eventStore.has(event.id)) return res.sendStatus(200);
  const session = await stripe.checkout.sessions.retrieve(event.data.object.id, { expand: ['line_items', 'payment_intent'] });
  if (session.payment_status !== 'paid') return res.sendStatus(200);
  await notifier.sendPaidOrder(session);
  await eventStore.add(event.id);
  return res.sendStatus(200);
});

app.use(express.json({ limit: '32kb' }));
app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.get('/api/public-config', (_req, res) => res.json({ stripePublishableKey: config.stripePublishableKey }));
app.post('/api/checkout/session', async (req, res, next) => {
  try {
    const trustedItems = catalogue.priceCart(req.body.items);
    const session = await createSession(stripe, config, trustedItems);
    res.status(201).json({ clientSecret: session.client_secret });
  } catch (error) { next(error); }
});
app.use((error, _req, res, _next) => {
  const validation = /^(Cart is empty|Unknown product|Invalid quantity|Invalid value|Missing variant)/.test(error.message);
  res.status(validation ? 400 : 500).json({ message: validation ? error.message : 'Unable to start checkout' });
});
return app;
}
```

```js
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export function createEventStore(filePath) {
  mkdirSync(dirname(filePath), { recursive: true });
  if (!existsSync(filePath)) writeFileSync(filePath, '[]', { mode: 0o600 });
  const ids = new Set(JSON.parse(readFileSync(filePath, 'utf8')));
  return {
    async has(id) { return ids.has(id); },
    async add(id) {
      ids.add(id);
      writeFileSync(filePath, JSON.stringify([...ids]), { mode: 0o600 });
    }
  };
}
```

```js
// server/src/server.js
import { readFile } from 'node:fs/promises';
import Stripe from 'stripe';
import { createApp } from './app.js';
import { createCatalogue } from './catalog.js';
import { readConfig } from './config.js';
import { createEventStore } from './event-store.js';
import { createNotifier } from './notifier.js';

const config = readConfig();
const products = JSON.parse(await readFile(new URL('../../data/products.json', import.meta.url), 'utf8'));
const app = createApp({
  stripe: new Stripe(config.stripeSecretKey), config, catalogue: createCatalogue(products),
  notifier: createNotifier({ apiKey: config.brevoApiKey, supportEmail: config.supportEmail }),
  eventStore: createEventStore(config.eventStorePath)
});
app.listen(config.port, '127.0.0.1');
```

```js
export function createNotifier({ apiKey, supportEmail }) {
  return { async sendPaidOrder(session) {
    const response = await fetch('https://api.brevo.com/v3/smtp/email', { method: 'POST', headers: {
      'api-key': apiKey, 'content-type': 'application/json'
    }, body: JSON.stringify({ sender: { email: 'support@dannyarvex.com', name: 'DANNY ARVEX Orders' },
      to: [{ email: supportEmail }], subject: `Paid order ${session.id}`, htmlContent: formatOrderHtml(session) }) });
    if (!response.ok) throw new Error(`Brevo notification failed: ${response.status}`);
  }};
}

function formatOrderHtml(session) {
  const escapeHtml = value => String(value || '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const items = session.line_items.data.map(item => `<li>${item.quantity} × ${escapeHtml(item.description)}: $${(item.amount_total / 100).toFixed(2)}</li>`).join('');
  const address = session.shipping_details?.address || session.customer_details?.address || {};
  const destination = [session.shipping_details?.name, address.line1, address.line2, `${address.city || ''} ${address.state || ''} ${address.postal_code || ''}`.trim()].filter(Boolean).map(escapeHtml).join('<br>');
  return `<h1>Paid order ${escapeHtml(session.id)}</h1><p>Customer: ${escapeHtml(session.customer_details?.email)}</p><p>Ship to:<br>${destination}</p><ul>${items}</ul><p>Shipping: $${((session.shipping_cost?.amount_total || 0) / 100).toFixed(2)}<br>Tax: $${((session.total_details?.amount_tax || 0) / 100).toFixed(2)}<br>Total: $${(session.amount_total / 100).toFixed(2)} ${escapeHtml(session.currency?.toUpperCase())}</p>`;
}
```

- [ ] **Step 4: Run the webhook tests to verify they pass**

Run: `npm --prefix server test -- webhook.test.js`

Expected: invalid signatures return 400 and duplicate events produce one notification.

- [ ] **Step 5: Commit**

```bash
git add server/src/event-store.js server/src/notifier.js server/src/app.js server/src/server.js server/test/webhook.test.js
git commit -m "feat: notify support from verified Stripe webhooks"
```

### Task 5: Mount embedded Checkout and handle its return page

**Files:**
- Modify: `checkout.html`
- Modify: `js/pages/checkout.js`
- Create: `order-success.html`
- Create: `js/pages/order-success.js`
- Test: `server/test/session-status.test.js`

- [ ] **Step 1: Write a failing status-route test**

```js
test('returns only safe status fields for a Stripe Session', async () => {
  const response = await request(app).get('/api/checkout/session-status?session_id=cs_test_123');
  assert.equal(response.status, 200);
  assert.deepEqual(Object.keys(response.body).sort(), ['amountTotal', 'currency', 'customerEmail', 'id', 'lineItems', 'paymentStatus', 'status']);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm --prefix server test -- session-status.test.js`

Expected: failure because the status route is absent.

- [ ] **Step 3: Add the session-status route and Stripe mount logic**

```js
app.get('/api/checkout/session-status', async (req, res) => {
  const session = await stripe.checkout.sessions.retrieve(req.query.session_id, { expand: ['line_items'] });
  res.json({ id: session.id, status: session.status, paymentStatus: session.payment_status,
    customerEmail: session.customer_details?.email || null, amountTotal: session.amount_total,
    currency: session.currency, lineItems: session.line_items.data.map(item => ({ description: item.description,
      quantity: item.quantity, amountTotal: item.amount_total, currency: session.currency })) });
});
```

```js
async function mountEmbeddedCheckout() {
  // Keep the existing right-hand cart/total summary, but remove all custom
  // contact, address, payment, and "Place order" controls from the left column.
  // Its tax row reads "Calculated securely by Stripe"; do not retain the old 2.9% estimate.
  renderOrderSummary(Storage.getCart().items);
  const response = await fetch('/api/checkout/session', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items: Storage.getCart().items.map(({ productId, quantity, variants }) => ({ productId, quantity, variants })) }) });
  if (!response.ok) throw new Error((await response.json()).message || 'Unable to start checkout');
  const { clientSecret } = await response.json();
  const { stripePublishableKey } = await fetch('/api/public-config').then(response => response.json());
  const stripe = Stripe(stripePublishableKey);
  const checkout = await stripe.initEmbeddedCheckout({ clientSecret });
  checkout.mount('#stripe-checkout');
}
```

```js
// js/pages/order-success.js (regular, non-module browser script)
(async function () {
  const sessionId = new URLSearchParams(location.search).get('session_id');
  if (!sessionId) return renderOrderResult({ paymentStatus: 'unavailable' });
  const response = await fetch(`/api/checkout/session-status?session_id=${encodeURIComponent(sessionId)}`);
  const status = await response.json();
  if (status.paymentStatus === 'paid') Storage.clearCart();
  renderOrderResult(status); // shows paid / processing / failed without exposing payment details
}());
```

- [ ] **Step 4: Replace simulated form controls with the Stripe container**

```html
<section id="checkoutEmpty" hidden><h2>Your cart is empty</h2><a class="btn btn-primary" href="shop.html">Browse Products</a></section>
<section id="stripeCheckoutSection"><div id="stripe-checkout"></div></section>
<script src="https://js.stripe.com/v3/"></script>
```

Load Stripe.js before `js/pages/checkout.js`; keep all existing shared utility/component scripts in their current order.

- [ ] **Step 5: Run route tests and browser smoke check**

Run: `npm --prefix server test -- session-status.test.js && curl -fsS https://dannyarvex.com/checkout.html | grep 'stripe-checkout'`

Expected: test passes and checkout markup contains the Stripe mount point.

- [ ] **Step 6: Commit**

```bash
git add checkout.html js/pages/checkout.js order-success.html js/pages/order-success.js server/src/app.js server/test/session-status.test.js
git commit -m "feat: mount embedded Stripe checkout"
```

### Task 6: Deploy the API securely

**Files:**
- Create: `deploy/systemd/dannyarvex-payments.service`
- Create: `deploy/env/dannyarvex-payments.env.example`
- Modify: `deploy/nginx/dannyarvex.com.conf`

- [ ] **Step 1: Add deployment files**

```ini
[Service]
User=dannyarvex
Group=dannyarvex
WorkingDirectory=/var/www/dannyarvex.com/current
EnvironmentFile=/etc/dannyarvex/payments.env
ExecStart=/usr/bin/node server/src/server.js
Restart=on-failure
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ReadWritePaths=/var/lib/dannyarvex-payments
```

```nginx
location /api/ {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
}

location = /checkout {
    rewrite ^ /checkout.html last;
}
```

- [ ] **Step 2: Install dependencies and create secret directory permissions**

Run:

```bash
sudo useradd --system --home /opt/dannyarvex/payments --shell /usr/sbin/nologin dannyarvex
sudo install -d -o dannyarvex -g dannyarvex /var/lib/dannyarvex-payments
sudo install -d -m 0700 /etc/dannyarvex
sudo install -m 0600 -o root -g root deploy/env/dannyarvex-payments.env /etc/dannyarvex/payments.env
```

Before this step, complete Task 7 steps 1–3 so that the replacement keys and live webhook signing secret are available. The Stripe Dashboard permits creation of a webhook endpoint before the service is enabled; use the final production URL shown there.

Install Node 22, deploy the release that contains both the static site and `server/`, then install production dependencies from the live release path:

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs
cd /var/www/dannyarvex.com/current/server && sudo -u dannyarvex npm ci --omit=dev
```

Every later site release must retain `server/`, `data/products.json`, and `server/package-lock.json`; after changing the `current` release symlink, rerun `npm ci --omit=dev` in its `server/` directory and restart `dannyarvex-payments`.

- [ ] **Step 3: Enable service and validate reverse proxy**

Run:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now dannyarvex-payments
sudo nginx -t && sudo systemctl reload nginx
curl -fsS https://dannyarvex.com/api/health
```

Expected: health endpoint returns `{"ok":true}` and Nginx remains active.

- [ ] **Step 4: Commit deployment manifests**

```bash
git add deploy/systemd/dannyarvex-payments.service deploy/env/dannyarvex-payments.env.example deploy/nginx/dannyarvex.com.conf
git commit -m "ops: deploy Stripe payment service"
```

### Task 7: Configure Stripe and test end-to-end before live activation

**Files:**
- Modify: `docs/superpowers/specs/2026-08-04-stripe-embedded-checkout-design.md` only if the live test exposes a design conflict.

- [ ] **Step 1: Rotate exposed live keys**

In Stripe Dashboard, rotate the exposed secret key. In Brevo, rotate the exposed API key. Store only the replacements in `/etc/dannyarvex/payments.env`.

- [ ] **Step 2: Configure Stripe Tax and payment methods**

In Stripe Dashboard, enable Stripe Tax, complete US tax registrations for the business, and enable the intended payment methods. The server does not hard-code card brands.

- [ ] **Step 3: Create and secure the live webhook endpoint**

Create `https://dannyarvex.com/api/stripe/webhook` with events `checkout.session.completed` and `checkout.session.async_payment_succeeded`; store the generated `whsec_...` in the environment file.

- [ ] **Step 4: Run an isolated test-mode checkout**

Run: `stripe listen --forward-to https://dannyarvex.com/api/stripe/webhook`

Use test card `4242 4242 4242 4242`, a future expiry date, any CVC, and US ZIP `90210`.

Expected: embedded form completes, return page reports paid, Stripe Tax calculates a tax amount when configured, and support receives exactly one order notification.

- [ ] **Step 5: Verify rejection and boundary cases**

Run these checks with the browser or API client:

```text
empty cart -> "Your cart is empty"
non-US address -> rejected by Stripe checkout
browser-supplied price mutation -> server re-prices from products.json
$74.99 merchandise -> $6.99 standard shipping
$75.00 merchandise -> $6.99 standard shipping
$75.01 merchandise -> free standard shipping
duplicated signed webhook -> one notification
invalid webhook signature -> HTTP 400
```

- [ ] **Step 6: Run a small live order and reconcile**

Confirm the Stripe Dashboard payment, the order email at `support@dannyarvex.com`, the shipping selection, tax, and product lines agree before accepting normal customer traffic.

- [ ] **Step 7: Record validation without an empty commit**

Run: `git status --short`

Expected: no production source change is created solely by dashboard validation. Commit only a real corrective change if the checks expose a defect.
