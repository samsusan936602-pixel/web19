import { randomUUID } from 'node:crypto';

import { shippingOptions } from './shipping.js';

export async function createSession(stripe, config, items) {
  const subtotal = items.reduce((total, item) => total + item.unitAmount * item.quantity, 0);

  return stripe.checkout.sessions.create({
    mode: 'payment',
    ui_mode: 'embedded',
    payment_method_types: ['card'],
    client_reference_id: randomUUID(),
    automatic_tax: { enabled: true },
    billing_address_collection: 'required',
    shipping_address_collection: { allowed_countries: ['US'] },
    shipping_options: shippingOptions(subtotal),
    return_url: `${config.publicBaseUrl}/order-success.html?session_id={CHECKOUT_SESSION_ID}`,
    line_items: items.map(item => ({
      quantity: item.quantity,
      price_data: {
        currency: 'usd',
        unit_amount: item.unitAmount,
        product_data: {
          name: item.name,
          metadata: {
            product_id: item.productId,
            variants: JSON.stringify(item.variants)
          }
        }
      }
    }))
  });
}
