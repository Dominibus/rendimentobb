const LIVE_PRICES = Object.freeze({
  investor: "price_1TASiWCHMfsTxRqQTQqRzkg0",
  pro: "price_1TCcaCCHMfsTxRqQBVjFHVRo",
  pro_yearly: "price_1TCccSCHMfsTxRqQie5FtqqC"
});

const TEST_PRICES = Object.freeze({
  investor: "price_1UKvZKCSiGxuH6mMqyRJdpNI",
  pro: "price_1UKvgACSiGxuH6mMfGsJTnZd",
  pro_yearly: "price_1UKvgXCSiGxuH6mMGWWO0uvf"
});

export function getStripePrices(env = process.env) {
  const secretKey = env.STRIPE_SECRET_KEY || "";
  const testMode = secretKey.startsWith("sk_test_");
  const liveMode = secretKey.startsWith("sk_live_");
  if (!testMode && !liveMode) {
    throw new Error("Unrecognized Stripe key mode");
  }

  if(testMode && env.VERCEL_ENV === "production"){
    throw new Error("Test Stripe keys are not allowed in production");
  }

  const prices = testMode ? TEST_PRICES : LIVE_PRICES;

  if (Object.values(prices).some(id => !/^price_[A-Za-z0-9]+$/.test(id || ""))) {
    throw new Error("Stripe prices are not configured for this environment");
  }
  if (new Set(Object.values(prices)).size !== 3) {
    throw new Error("Stripe plans must have distinct prices");
  }
  return Object.freeze(prices);
}

export function assertStripeEventMode(event, env = process.env){
  const secretKey = env.STRIPE_SECRET_KEY || "";
  const expectedLiveMode = secretKey.startsWith("sk_live_");
  if(!expectedLiveMode && !secretKey.startsWith("sk_test_")){
    throw new Error("Unrecognized Stripe key mode");
  }
  if(typeof event?.livemode !== "boolean" || event.livemode !== expectedLiveMode){
    throw new Error("Stripe event mode does not match this environment");
  }
  if(env.VERCEL_ENV === "production" && !expectedLiveMode){
    throw new Error("Test payments must not update production entitlements");
  }
}

import { OFFERS } from '../js/subscription-offer.js';

// Check before reserving a checkout attempt. No remote call during the live pause.
export async function matchesOffer(stripe, plan, priceId, liveMode) {
  if (!Object.hasOwn(OFFERS, plan)) return false;
  const offer = OFFERS[plan];
  const price = await stripe.prices.retrieve(priceId, { expand: ['product'] });
  return price.id === priceId && price.livemode === liveMode &&
    price.active === true && price.product?.active === true &&
    price.currency === 'eur' && price.unit_amount === offer.amount * 100 &&
    price.billing_scheme === 'per_unit' && !price.transform_quantity &&
    price.recurring?.interval === offer.interval && price.recurring.interval_count === 1 &&
    price.recurring.usage_type === 'licensed';
}
