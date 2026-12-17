import {createHash} from 'node:crypto';
import {synthetic} from './isolation.js';
import {invoiceSubscriptionId} from './lib/stripe-period.js';

// Called only after Stripe signature and livemode checks. A sandbox account can
// contain sessions from an older deployment. Ignore those before provider reads.
export async function belongsToStage(db,event){
  const item=event.data.object;
  if(event.type==='checkout.session.completed'){
    const uid=item.client_reference_id;
    if(!synthetic(uid) || item.metadata?.uid!==uid || !item.id?.startsWith('cs_test_')) return false;
    const key=createHash('sha256').update('test:'+uid).digest('hex');
    const lock=await db.collection('_stripe_checkouts').doc(key).get();
    return lock.exists && lock.data().sessionId===item.id;
  }
  const id=event.type.startsWith('invoice.') ? invoiceSubscriptionId(item) : item.id;
  if(typeof id!=='string' || !id.startsWith('sub_')) return false;
  const profiles=await db.collection('users').where('sandboxSubscriptionId','==',id).limit(2).get();
  const customer=typeof item.customer==='string'?item.customer:item.customer?.id;
  return profiles.size===1 && synthetic(profiles.docs[0].id) &&
    Boolean(customer) && profiles.docs[0].data().sandboxStripeCustomerId===customer;
}
