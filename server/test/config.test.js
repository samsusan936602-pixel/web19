import assert from 'node:assert/strict';
import test from 'node:test';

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
