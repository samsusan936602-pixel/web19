# Stripe embedded checkout design

## Goal

Turn the existing static LensVault checkout into a real, USD-only embedded Stripe Checkout flow for US shipments. Product price, permitted variants, shipping, tax, payment collection, and paid-order notification must be trustworthy and server-controlled.

## Chosen architecture: catalogue-verified Checkout Sessions

1. The browser reads its local cart only to submit product IDs, quantities, and selected variants to `POST /api/checkout/session`.
2. The Node API reloads `data/products.json`, verifies every product ID, validates each selected variant, bounds quantities, and discards browser-supplied prices, discounts, tax, shipping, and totals.
3. The API creates a Stripe Checkout Session using `mode: payment` and `ui_mode: embedded`, returning only the session `client_secret`.
4. Stripe Embedded Checkout collects the customer's email, US shipping address, tax information, and card/payment details. The site never receives card data.
5. Stripe redirects the customer to `/order-success.html?session_id={CHECKOUT_SESSION_ID}` after payment or an authentication return; the success page calls a read-only session-status endpoint to show paid/pending status.
6. A signature-verified Stripe webhook is the source of truth. For successful payments it retrieves the expanded Session and sends a full paid-order notification to `support@dannyarvex.com` through Brevo. Fulfilment remains manual.

## Checkout Session rules

- Currency: `usd` only.
- Shipping address: `shipping_address_collection.allowed_countries = ['US']`.
- Tax: `automatic_tax.enabled = true`; Stripe uses the collected shipping address for tax calculation.
- Shipping choices (matching the existing site policy):
  - Standard: $6.99, free only when pre-tax merchandise subtotal is greater than $75.
  - Express: $14.99.
  - Overnight: $29.99.
- The Session has a server-generated client reference ID, product/SKU metadata, and return URL at `https://dannyarvex.com/order-success.html?session_id={CHECKOUT_SESSION_ID}`.
- Dynamic payment methods are left to Stripe Dashboard configuration. No card details, Stripe secret key, Brevo key, or tax amount is accepted from the browser.

## Server API

### `POST /api/checkout/session`

Input: `{ items: [{ productId, quantity, variants }] }`.

Output: `{ clientSecret }`.

Failure: typed `400` errors for malformed carts, products that do not exist, invalid quantities, unavailable variants, or a cart that exceeds configured limits. Errors do not expose Stripe internals.

### `GET /api/checkout/session-status?session_id=...`

Returns a constrained, customer-safe view of the Stripe Session: payment status, customer email, totals, and ordered line items. It never reports a purchase as paid solely because the browser returned from Stripe.

### `POST /api/stripe/webhook`

Consumes the raw request body and verifies `Stripe-Signature` using `STRIPE_WEBHOOK_SECRET`. It handles `checkout.session.completed` and `checkout.session.async_payment_succeeded`, retrieves the Session with line items, and sends a single paid-order email to the support mailbox. The event ID is persisted in a small on-server idempotency store before sending, so webhook retries do not cause duplicate fulfilment emails.

## Frontend changes

- Replace the existing customer/address/payment form and fake `placeOrder` behavior with an embedded Stripe container on `/checkout.html`.
- Retain the existing right-hand order summary, but mark tax as calculated by Stripe and render the final paid totals from the Session status page.
- If local storage has no cart items, show `Your cart is empty` in the checkout area with a browse-products action.
- Load `https://js.stripe.com/v3/` directly and use only `STRIPE_PUBLISHABLE_KEY` in browser configuration.
- Add `/order-success.html`, which clears local cart storage only after Stripe reports the Session as paid and displays a paid/pending message and order reference.

## Deployment and secrets

Node runs as a dedicated systemd service behind Nginx at `/api/`. Its environment file is readable only by root and contains:

- `STRIPE_SECRET_KEY` — newly rotated live Stripe secret key.
- `STRIPE_WEBHOOK_SECRET` — endpoint signing secret generated after Stripe webhook setup.
- `STRIPE_PUBLISHABLE_KEY` — safe to expose in the client configuration.
- `BREVO_API_KEY` — newly rotated Brevo API key for transactional order notifications.
- `SUPPORT_EMAIL=support@dannyarvex.com`.
- `PUBLIC_BASE_URL=https://dannyarvex.com`.

The original Stripe live secret and Brevo API key are considered exposed because they were pasted into chat; they must be rotated before production deployment.

## Stripe Dashboard prerequisites

1. Enable Stripe Tax and add the business tax registration/nexus information required for US sales.
2. Configure the intended payment methods in Stripe Dashboard.
3. Create a live webhook endpoint at `https://dannyarvex.com/api/stripe/webhook` for `checkout.session.completed` and `checkout.session.async_payment_succeeded`, then provide its signing secret through a secure secret channel.

## Verification

- Unit tests prove server-side product re-pricing rejects tampered browser prices and invalid variants.
- Unit tests cover shipping threshold boundaries and USD-only Session construction.
- Webhook tests prove invalid signatures are rejected and duplicate event IDs do not issue a second notification.
- Stripe CLI / test mode validates embedded payment completion, automatic tax calculation, address restriction, success-page status, and a single support notification.
- Before live activation, complete a small live test order and verify Stripe Dashboard, support notification, and manual fulfilment data agree.

## Explicit non-goals

- Inventory reservation or stock decrement.
- Customer accounts and order-history portal.
- Automated fulfilment, label generation, refunds, or exchanges.
- International shipping.
