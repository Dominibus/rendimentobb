import test from "node:test";
import assert from "node:assert/strict";
import { getStripePrices } from "../lib/stripe-plan-config.js";

test("Stripe keys select matching live and sandbox price maps", () => {
  const live = getStripePrices({ STRIPE_SECRET_KEY: "sk_live_placeholder" });
  const sandbox = getStripePrices({ STRIPE_SECRET_KEY: "sk_test_placeholder" });
  assert.equal(live.investor, "price_1TASiWCHMfsTxRqQTQqRzkg0");
  assert.equal(sandbox.investor, "price_1UKvZKCSiGxuH6mMqyRJdpNI");
  assert.equal(sandbox.pro, "price_1UKvgACSiGxuH6mMfGsJTnZd");
  assert.equal(sandbox.pro_yearly, "price_1UKvgXCSiGxuH6mMGWWO0uvf");
  assert.equal(new Set(Object.values(sandbox)).size, 3);
  assert.deepEqual(
    Object.values(live).filter(price => Object.values(sandbox).includes(price)),
    []
  );
});

test("Stripe rejects unknown key modes", () => {
  assert.throws(() => getStripePrices({ STRIPE_SECRET_KEY: "" }), /Unrecognized/);
  assert.throws(() => getStripePrices({ STRIPE_SECRET_KEY: "rk_test_placeholder" }), /Unrecognized/);
});

import { assertStripeEventMode } from "../lib/stripe-plan-config.js";
test("webhooks reject cross-mode events and test keys in production",()=>{
  assert.doesNotThrow(()=>assertStripeEventMode({livemode:true},{STRIPE_SECRET_KEY:"sk_live_example",VERCEL_ENV:"production"}));
  assert.doesNotThrow(()=>assertStripeEventMode({livemode:false},{STRIPE_SECRET_KEY:"sk_test_example",VERCEL_ENV:"preview"}));
  assert.throws(()=>assertStripeEventMode({livemode:false},{STRIPE_SECRET_KEY:"sk_live_example"}));
  assert.throws(()=>assertStripeEventMode({livemode:true},{STRIPE_SECRET_KEY:"sk_test_example"}));
  assert.throws(()=>assertStripeEventMode({livemode:false},{STRIPE_SECRET_KEY:"sk_test_example",VERCEL_ENV:"production"}));
  assert.throws(()=>assertStripeEventMode({},{STRIPE_SECRET_KEY:"sk_live_example"}));
});

test("checkout price configuration refuses test keys on production",()=>{
 assert.throws(()=>getStripePrices({STRIPE_SECRET_KEY:"sk_test_example",VERCEL_ENV:"production"}));
});

import {matchesOffer} from '../lib/stripe-plan-config.js';
test('Stripe catalogue must match active EUR offers before checkout', async()=>{
  for(const [plan,unit_amount,interval] of [['investor',1900,'month'],['pro',2900,'month'],['pro_yearly',19900,'year']]){
    const recurring={interval,interval_count:1,usage_type:'licensed'};
    const price={id:'fixture',active:true,product:{active:true},livemode:false,unit_amount,currency:'eur',billing_scheme:'per_unit',recurring};
    const check=changes=>matchesOffer({prices:{retrieve:async()=>({...price,...changes})}},plan,'fixture',false);
    assert.equal(await check({}),true);
    for(const changes of [{active:false},{product:null},{livemode:true},{unit_amount:0},{currency:'usd'},{recurring:{...recurring,interval_count:2}},{recurring:null}]){
      assert.equal(await check(changes),false);
    }
  }
});

import Stripe from 'stripe';
test('Stripe SDK verifies raw bytes and rejects altered test events offline', () => {
  const stripe = new Stripe('sk_test_offline');
  const secret = 'whsec_offline_fixture';
  const payload = JSON.stringify({livemode:false,type:'invoice.paid'});
  const header = stripe.webhooks.generateTestHeaderString({payload,secret});
  const verify = body => stripe.webhooks.constructEvent(Buffer.from(body),header,secret);
  assert.equal(verify(payload).livemode,false);
  assert.throws(()=>verify(payload+' '), /signature/i);
});
