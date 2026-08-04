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
  stripe: new Stripe(config.stripeSecretKey),
  config,
  catalogue: createCatalogue(products),
  notifier: createNotifier({ apiKey: config.brevoApiKey, supportEmail: config.supportEmail }),
  eventStore: createEventStore(config.eventStorePath)
});

app.listen(config.port, '127.0.0.1', () => {
  console.log(`DANNY ARVEX payments API listening on ${config.port}`);
});
