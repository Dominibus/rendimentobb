import {getPlanForScope} from '../js/account-plan.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing';
import {initializeApp,deleteApp} from 'firebase/app';
import {getAuth,connectAuthEmulator,signInWithCustomToken} from 'firebase/auth';
import {getFirestore,connectFirestoreEmulator,doc,setDoc,getDoc,serverTimestamp} from 'firebase/firestore';
import admin from 'firebase-admin';
import Stripe from 'stripe';
import {TERMS_VERSION,OFFERS} from '../js/subscription-offer.js';
import {getStripePrices} from '../lib/stripe-plan-config.js';

if(!/^127\.0\.0\.1:\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST||'')) throw Error('Local emulator required');
if(!/^127\.0\.0\.1:\d+$/.test(process.env.FIREBASE_AUTH_EMULATOR_HOST||'')) throw Error('Local Auth emulator required');
const root=fileURLToPath(new URL('../',import.meta.url));
const out=mkdtempSync(tmpdir()+'/rb-billing-')+'/app';
execFileSync(process.execPath,['staging/build.mjs','rb-stg-demo','rb-stg-demo.vercel.app','1:123:web:abcd','AIza'+'a'.repeat(35),out],{cwd:root});
symlinkSync(resolve(root,'node_modules'),out+'/node_modules','dir');
Object.assign(process.env,{STRIPE_SECRET_KEY:'sk_test_offline',STRIPE_WEBHOOK_SECRET:'whsec_offline',
  VERCEL_ENV:'preview',BASE_URL:'https://rb-stg-demo.vercel.app'});
const projectId='demo-rendimentobb-security';
const prices=getStripePrices();
const stripe=new Stripe(process.env.STRIPE_SECRET_KEY);
const {login,checkout}=await import(out+'/runtime.js');
process.env.RB_STAGE_ACCESS='offline-only'.repeat(4);
const {default:webhook}=await import(out+'/handlers/stripe-webhook.js');
const response=()=>({setHeader(){},status(code){this.code=code;return this;},json(data){this.data=data;return this;}});
test('signed sandbox lifecycle and actual staging rules',async t=>{
  const env=await initializeTestEnvironment({projectId,firestore:{rules:readFileSync(root+'staging/firestore.rules','utf8')}});
  const app=admin.initializeApp({projectId});
  t.after(async()=>{await env.cleanup();await app.delete();});
  const db=admin.firestore();
  for(const [slot,plan] of [['investor','investor'],['pro','pro'],['annual','pro_yearly'],['trial','trial']]){
    await t.test(plan,async ctx=>{
      const uid='rb-stage-'+slot, email=uid+'@example.com';
      assert.equal((await login({body:{uid,access:'wrong'}},response())).code,403);
      const {data:{token}}=await login({body:{uid,access:process.env.RB_STAGE_ACCESS}},response());
      const web=initializeApp({projectId,apiKey:'offline'},slot);
      ctx.after(()=>deleteApp(web));
      const auth=getAuth(web);
      connectAuthEmulator(auth,'http://'+process.env.FIREBASE_AUTH_EMULATOR_HOST,{disableWarnings:true});
      const {user}=await signInWithCustomToken(auth,token);
      const idToken=await user.getIdToken();
      const verified=await admin.auth().verifyIdToken(idToken,true);
      assert.equal(verified.uid,uid);
      assert.equal(verified.email,email);
      assert.equal(verified.rbStage,true);
      const client=getFirestore(web);
      connectFirestoreEmulator(client,'127.0.0.1',Number(process.env.FIRESTORE_EMULATOR_HOST.split(':')[1]));
      const probe=scope=>setDoc(doc(client,'users',uid,'probes',scope),{checkedAt:serverTimestamp()});
      await assertFails(probe('investor'));
      await assertFails(setDoc(doc(client,'users',uid),{sandboxPlan:'pro'}));
      await assertFails(getDoc(doc(client,'users',slot==='trial'?'rb-stage-investor':'rb-stage-trial')));
      await assertFails(getDoc(doc(env.authenticatedContext(uid).firestore(),'users',uid)));

      const call=action=>checkout({method:'POST',headers:{authorization:'Bearer '+idToken},
        body:{action,plan,acceptedTerms:true,termsVersion:TERMS_VERSION}},response());
      if(slot==='trial'){
        assert.equal((await call('trial')).code,200);
        assert.equal((await call('trial')).code,409);
        await assertSucceeds(probe('investor'));
        await assertFails(probe('pro'));
        const ref=db.doc('users/'+uid);
        const account=(await ref.get()).data();
        const duration=30*86400000;
        const end=account.sandboxTrialEndsAt.toMillis();
        assert.equal(end-account.sandboxTrialStartedAt.toMillis(),duration);
        assert.equal(getPlanForScope(account,true,end-1),'investor');
        assert.equal(getPlanForScope(account,true,end),'free');
        // Move only the emulator fixture, then let request.time cross the deadline.
        const deadline=Date.now()+5000;
        await ref.update({
          sandboxTrialStartedAt:new Date(deadline-duration),
          sandboxTrialEndsAt:new Date(deadline)
        });
        await assertSucceeds(probe('investor'));
        await new Promise(resolve=>setTimeout(resolve,deadline-Date.now()+250));
        await assertFails(probe('investor'));
        await assertFails(probe('pro'));
        const expired=(await getDoc(doc(client,'users',uid))).data();
        assert.equal(getPlanForScope(expired,true),'free');
        assert.equal((await call('trial')).code,409);
        assert.equal((await ref.get()).data().sandboxTrialEndsAt.toMillis(),deadline);
        return;
      }
      assert.equal((await call('trial')).code,403);
      const price={id:prices[plan],active:true,product:{active:true},livemode:false,currency:'eur',
        unit_amount:OFFERS[plan].amount*100,billing_scheme:'per_unit',
        recurring:{interval:OFFERS[plan].interval,interval_count:1,usage_type:'licensed'}};
      const subscription={id:'sub_'+slot,customer:'cus_'+slot,metadata:{uid},status:'active',items:{data:[{price}]}};
      let session;
      ctx.mock.method(Object.getPrototypeOf(stripe.prices),'retrieve',async()=>price);
      ctx.mock.method(Object.getPrototypeOf(stripe.checkout.sessions),'create',async params=>{
        assert.equal(params.line_items[0].price,price.id);
        return session={...params,id:'cs_test_'+slot,livemode:false,url:'https://checkout.stripe.com/fixture',
          status:'open',customer:subscription.customer,subscription:subscription.id,line_items:{data:[{price}]},
          amount_total:price.unit_amount,currency:'eur'};
      });
      ctx.mock.method(Object.getPrototypeOf(stripe.checkout.sessions),'retrieve',async()=>session);
      ctx.mock.method(Object.getPrototypeOf(stripe.subscriptions),'retrieve',async()=>subscription);
      assert.equal((await call('checkout')).code,200);
      session.status='complete';
      session.payment_status='paid';
      const send=async(type,object,created,corrupt=false)=>{
        const payload=JSON.stringify({id:'evt_'+slot+created,created,type,livemode:false,data:{object}});
        const signature=stripe.webhooks.generateTestHeaderString({payload,secret:process.env.STRIPE_WEBHOOK_SECRET});
        const res=response();
        await webhook({method:'POST',headers:{'stripe-signature':signature},
          async *[Symbol.asyncIterator](){yield Buffer.from(payload+(corrupt?' ':''));}},res);
        assert.equal(res.code,corrupt?400:200);
      };
      await send('checkout.session.completed',{...session,id:'cs_test_obsolete'},1);
      await assertFails(probe('investor'));
      await send('checkout.session.completed',session,1,true);
      await assertFails(probe('investor'));
      await send('checkout.session.completed',session,1);
      await send('checkout.session.completed',session,1);
      await assertSucceeds(probe('investor'));
      await (plan==='investor'?assertFails:assertSucceeds)(probe('pro'));
      ctx.mock.method(Object.getPrototypeOf(stripe.billingPortal.sessions),'create',async params=>{
        assert.equal(params.customer,subscription.customer);
        assert.equal(params.return_url,process.env.BASE_URL+'/#pricing');
        return {url:'https://billing.stripe.com/fixture'};
      });
      assert.equal((await call('portal')).data.url,'https://billing.stripe.com/fixture');
      const contract=(await call('contract')).data.contract;
      assert.equal(contract.liveMode,false);
      assert.equal(contract.amountTotal,price.unit_amount);
      assert.equal(contract.receiptAttempts,0);
      const invoice={customer:subscription.customer,subscription:subscription.id};
      subscription.status='past_due';
      await send('invoice.payment_failed',invoice,2);
      assert.equal((await getDoc(doc(client,'users',uid))).data().sandboxSubscriptionStatus,'past_due');
      subscription.status='active';
      subscription.latest_invoice={...invoice,status:'paid',amount_paid:price.unit_amount,
        lines:{data:[{price,amount:price.unit_amount}]}};
      await send('invoice.paid',invoice,3);
      assert.equal((await getDoc(doc(client,'users',uid))).data().sandboxSubscriptionStatus,'active');
      subscription.cancel_at_period_end=true;
      await send('customer.subscription.updated',subscription,4);
      assert.equal((await getDoc(doc(client,'users',uid))).data().sandboxCancelAtPeriodEnd,true);
      await assertSucceeds(probe('investor'));
      await send('customer.subscription.deleted',{...subscription,status:'canceled'},5);
      await send('customer.subscription.updated',subscription,6);
      await assertFails(probe('investor'));
      await assertFails(probe('pro'));
      const data=(await getDoc(doc(client,'users',uid))).data();
      assert.equal(data.sandboxPlan,'free');
      assert.equal(data.plan,'free');
      assert.equal(data.sandboxSubscriptionStatus,'canceled');
    });
  }
});
