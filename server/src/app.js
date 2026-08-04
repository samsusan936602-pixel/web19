import express from 'express';

import { CheckoutValidationError } from './catalog.js';
import { createSession } from './checkout.js';

const PAID_EVENT_TYPES = new Set([
  'checkout.session.completed',
  'checkout.session.async_payment_succeeded'
]);

function statusPayload(session) {
  return {
    id: session.id,
    status: session.status,
    paymentStatus: session.payment_status,
    customerEmail: session.customer_details?.email || null,
    amountTotal: session.amount_total,
    currency: session.currency,
    lineItems: (session.line_items?.data || []).map(item => ({
      description: item.description,
      quantity: item.quantity,
      amountTotal: item.amount_total,
      currency: session.currency
    }))
  };
}

export function createApp({ stripe, config, catalogue, notifier, eventStore }) {
  const app = express();

  app.post('/api/stripe/webhook', express.raw({ type: 'application/json' }), async (request, response) => {
    let event;
    try {
      event = stripe.webhooks.constructEvent(
        request.body,
        request.headers['stripe-signature'],
        config.stripeWebhookSecret
      );
    } catch {
      return response.status(400).json({ message: 'Invalid webhook signature' });
    }

    if (!PAID_EVENT_TYPES.has(event.type)) {
      return response.sendStatus(200);
    }

    let claimed = false;
    try {
      const session = await stripe.checkout.sessions.retrieve(event.data.object.id, {
        expand: ['line_items', 'payment_intent']
      });
      if (session.payment_status !== 'paid') {
        return response.sendStatus(200);
      }
      claimed = await eventStore.claim(event.id);
      if (!claimed) return response.sendStatus(200);
      await notifier.sendPaidOrder(session);
      return response.sendStatus(200);
    } catch {
      if (claimed) await eventStore.release(event.id);
      return response.status(500).json({ message: 'Webhook processing failed' });
    }
  });

  app.use(express.json({ limit: '32kb' }));

  app.get('/api/health', (_request, response) => response.json({ ok: true }));

  app.get('/api/public-config', (_request, response) => {
    response.set('Cache-Control', 'no-store');
    response.json({ stripePublishableKey: config.stripePublishableKey });
  });

  app.post('/api/checkout/session', async (request, response, next) => {
    try {
      const trustedItems = catalogue.priceCart(request.body.items);
      const session = await createSession(stripe, config, trustedItems);
      response.status(201).json({ clientSecret: session.client_secret });
    } catch (error) {
      next(error);
    }
  });

  app.get('/api/checkout/session-status', async (request, response, next) => {
    if (typeof request.query.session_id !== 'string' || !request.query.session_id.startsWith('cs_')) {
      return response.status(400).json({ message: 'Invalid session ID' });
    }

    try {
      const session = await stripe.checkout.sessions.retrieve(request.query.session_id, { expand: ['line_items'] });
      response.set('Cache-Control', 'no-store');
      return response.json(statusPayload(session));
    } catch (error) {
      return next(error);
    }
  });

  app.use((error, _request, response, _next) => {
    if (error instanceof CheckoutValidationError) {
      return response.status(400).json({ message: error.message });
    }
    console.error('Payment API error', { type: error.type, code: error.code, message: error.message });
    return response.status(500).json({ message: 'Unable to process request' });
  });

  return app;
}
