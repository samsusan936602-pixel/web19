# Payment operations

## Deployment

Existing static catalogue storefront uses an isolated Node 22 service, `dannyarvex-orders`, listening only on `127.0.0.1:4300`. Nginx proxies `/api/payments/` and `/api/health`. No Next.js conversion was necessary. Server files reside under `/opt/dannyarvex-orders/current`, outside the document root; the product catalogue resides alongside each server release in `data/products.json`.

Credentials exist only in `/etc/dannyarvex/payments.env` (root, 0600). Orders, event queue, notification queue and nonce fingerprints live outside releases in `/var/lib/dannyarvex-payments` (service account, 0700). Event log contains only timestamp, event type, transaction reference, order reference, response code, amount and status. Private order records contain the delivery details needed for fulfilment; neither records nor logs contain card numbers, security codes or complete gateway responses.

Backups: `/root/dannyarvex-backups/20260928-payments/` contains previous web release pointer and Nginx configuration. Restore the pointer and backed-up Nginx configuration, then run `nginx -t` before reloading to roll back. Disable the new service if reverting the payment API. Do not revert to any historical Stripe deployment.

## Payment flow

The browser gets a same-site HttpOnly guest session, requests trusted catalogue pricing, submits contact/delivery details to create a unique 20-character invoice, then tokenizes card details directly with the official Accept.js library. Only opaque data is sent to the payment service. Invoice lifetime is 15 minutes. No public ZEN token is needed for this gateway path.

The service uses `authCaptureTransaction`. USD only, zero tax, standard shipping $6.99/free only above $75 before discounts, express $14.99, overnight $29.99. VAULT10 is revalidated server-side. All catalogue items are purchasable; default options are made explicit in the order summary.

Atomic order state and consumed nonce fingerprints prevent concurrent/replayed submissions. An uncertain transport result stays locked pending verification rather than permitting another charge. A valid webhook or transaction-details lookup must match invoice, amount and currency before confirming capture. Authorization, capture pending settlement, settlement, review, void and refund are distinct statuses. Settlement does not prove bank payout.

Webhook: `/api/payments/webhook`; raw-body HMAC-SHA512, constant-time comparison, invalid signature 401. Real gateway ping proved the signature key must be used as literal text bytes, although its representation contains hex characters. Decoding it to binary caused a real ping to fail. Do not change this based only on the key's appearance. Valid callbacks are durably queued before 200; processing and email happen asynchronously.

Notifications for other websites on the same merchant account do not create orders in this site. Refunds link through the original transaction ID. Retry queues survive restart. Review unknown orders in the merchant dashboard using the invoice; never manually retry a charge until its original outcome is known.

## Script inventory and review

Checkout executes only `/js/utils/storage.js`, `/js/pages/checkout.js`, and `https://js.authorize.net/v1/Accept.js`. Its CSP disallows inline scripts, eval and objects; connections/frames are restricted to this site and the payment gateway. Google Fonts supplies HTTPS stylesheet/font assets only. No analytics or unrelated widgets are on checkout. The normal-page header's inline handlers are deliberately absent from the payment form.

Review any script/CSP change in Git and re-run payment tests and browser checks before deployment. Existing historical docs are retained as history, not deployed. Current code must never include private credentials. Configuration names are documented in code, not their values.

## Validation and remaining operator checks

`npm --prefix server test`, `npm --prefix server run build`, and `node --test test/*.mjs` cover business rules, replay protection, signature verification and retired-route protection. This JavaScript service's build checks syntax; it does not constitute TypeScript type checking. Run `node --env-file=/etc/dannyarvex/payments.env scripts/verify-gateway.mjs` from the server directory for credential/live-mode/public-key checks; never print the environment.

Real merchant API validation has shown live mode, USD and a configured processor. Merchant dashboard settings for processing enabled, mandatory form fields, card-not-present enablement and AFDS rules still require account-owner review. A card-free integration test cannot prove a bank authorization, capture, settlement or payout.

The historical Brevo key returned HTTP 401. It was removed from the active environment; email jobs remain queued until a valid `BREVO_API_KEY` is securely configured. This does not block gateway requests. Do not claim order email delivery until a real delivery is verified.

The merchant explicitly deferred email delivery during this deployment. Checkout origins are allowlisted for the canonical host, www alias and source-scan hostname so the scan host exercises the same application. Final web release is `/var/www/dannyarvex.com/releases/20260928-payments-final`; final application release is `/opt/dannyarvex-orders/releases/20260928-payments-final/server`.

Existing SSH access was used; no temporary cloud/firewall rule was added. Alternative management access and cloud security-group management were not verified, so closing SSH would risk lockout. Those controls remain an operator follow-up, not a completed change. No PCI compliance claim is made.
