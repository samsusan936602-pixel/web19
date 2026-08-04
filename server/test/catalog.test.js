import assert from 'node:assert/strict';
import test from 'node:test';

import { createCatalogue } from '../src/catalog.js';

const catalogue = createCatalogue([
  {
    id: 'LV-001',
    name: 'Insert',
    price: 29.99,
    variants: [{ name: 'Color', options: ['Black', 'Gray'] }]
  }
]);

test('priceCart takes unit amounts from the catalogue instead of the browser', () => {
  assert.deepEqual(
    catalogue.priceCart([{ productId: 'LV-001', quantity: 2, price: 0.01, variants: { Color: 'Black' } }]),
    [{ productId: 'LV-001', name: 'Insert', quantity: 2, unitAmount: 2999, variants: { Color: 'Black' } }]
  );
});

test('priceCart rejects a catalogue variant that was not selected', () => {
  assert.throws(
    () => catalogue.priceCart([{ productId: 'LV-001', quantity: 1, variants: { Color: 'Red' } }]),
    /Invalid value/
  );
});
