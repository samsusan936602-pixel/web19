const REQUIRED_KEYS = [
  'STRIPE_SECRET_KEY',
  'STRIPE_PUBLISHABLE_KEY',
  'STRIPE_WEBHOOK_SECRET',
  'BREVO_API_KEY',
  'SUPPORT_EMAIL',
  'PUBLIC_BASE_URL'
];

export function readConfig(env = process.env) {
  for (const key of REQUIRED_KEYS) {
    if (!env[key]) {
      throw new Error(`Missing required environment variable: ${key}`);
    }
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
