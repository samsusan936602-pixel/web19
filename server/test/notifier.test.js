import assert from 'node:assert/strict';
import test from 'node:test';

import { createNotifier } from '../src/notifier.js';

test('notifier sends a paid order with the recipient and shipping destination', async () => {
  let request;
  const notifier = createNotifier({
    apiKey: 'brevo-test-key',
    supportEmail: 'support@dannyarvex.com',
    fetchFn: async (_url, options) => {
      request = options;
      return { ok: true };
    }
  });

  await notifier.sendPaidOrder({
    id: 'cs_test_1',
    customer_details: { email: 'buyer@example.com' },
    shipping_details: { name: 'Buyer Name', address: { line1: '1 Main St', city: 'Denver', state: 'CO', postal_code: '80202' } },
    line_items: { data: [{ quantity: 2, description: 'Insert', amount_total: 5998 }] },
    shipping_cost: { amount_total: 699 },
    total_details: { amount_tax: 510 },
    amount_total: 7207,
    currency: 'usd'
  });

  const body = JSON.parse(request.body);
  assert.deepEqual(body.to, [{ email: 'support@dannyarvex.com' }]);
  assert.match(body.htmlContent, /Buyer Name/);
  assert.match(body.htmlContent, /Shipping: \$6\.99/);
});
