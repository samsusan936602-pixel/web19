import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('cart drawer is above its overlay so checkout remains clickable', async () => {
  const variables = await readFile(new URL('../css/variables.css', import.meta.url), 'utf8');
  const drawer = Number(variables.match(/--z-drawer:\s*(\d+)/)?.[1]);
  const overlay = Number(variables.match(/--z-overlay:\s*(\d+)/)?.[1]);

  assert.ok(Number.isFinite(drawer) && Number.isFinite(overlay));
  assert.ok(drawer > overlay, `drawer z-index ${drawer} must exceed overlay z-index ${overlay}`);
});

test('product and checkout pages version the z-index stylesheet', async () => {
  for (const file of ['product.html', 'checkout.html']) {
    const html = await readFile(new URL(`../${file}`, import.meta.url), 'utf8');
    assert.match(html, /css\/variables\.css\?v=20260917-checkout-fix/);
  }
});
