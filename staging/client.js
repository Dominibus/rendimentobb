import config from './config.js';
import {initializeApp} from 'https://www.gstatic.com/firebasejs/12.1.0/firebase-app.js';
import {getAuth,signInWithCustomToken,onAuthStateChanged,signOut,browserSessionPersistence,setPersistence} from 'https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js';
import {getFirestore,doc,onSnapshot,setDoc,serverTimestamp} from 'https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js';
import {getPlanForScope} from './account-plan.js';
import {TERMS_VERSION,timestampMillis} from './subscription-offer.js';
import {CONTRACT_TERMS} from './contract-terms.js';

const $ = selector => document.querySelector(selector);
if(location.origin !== 'https://'+config.host) throw Error('Host staging errato');
const app = initializeApp(config), auth = getAuth(app), db = getFirestore(app);
await setPersistence(auth,browserSessionPersistence);
const report = message => $('#result').textContent = message;
$('#terms').textContent = [...CONTRACT_TERMS.terms,...(CONTRACT_TERMS.withdrawal||[])].map(row=>row.it).join('\n');
async function post(path,body,token){
  const res = await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json',
    ...(token ? {Authorization:'Bearer '+token} : {})},body:JSON.stringify(body)});
  const data = await res.json();
  if (!res.ok) throw Error(data.code || 'HTTP '+res.status);
  return data;
}
function run(fn){
  return async e=>{
    e.preventDefault();
    report('Verifica in corso…');
    try { await fn(e); } catch(error){ report(error.code || error.message); }
  };
}
$('form').onsubmit = run(async()=>{
  const access = $('#access').value;
  $('#access').value='';
  const {token} = await post('stage-login',{uid:$('#uid').value,access});
  await signInWithCustomToken(auth,token);
});
let unsubscribe, expiryTimer;
function displayPlan(uid,u){
  clearTimeout(expiryTimer);
  if(auth.currentUser?.uid!==uid)return;
  const now=Date.now();
  $('#state').textContent=JSON.stringify({uid,piano:getPlanForScope(u,true,now),
    pagamento:u.sandboxPlan,stato:u.sandboxSubscriptionStatus,disdetta:u.sandboxCancelAtPeriodEnd,
    evento:u.sandboxLastStripeEventId,abbonamento:u.sandboxSubscriptionId},null,2);
  // No snapshot is emitted when only time changes. Cap long waits below 2^31 ms.
  const remaining=timestampMillis(u.sandboxTrialEndsAt)-now;
  if(remaining>0)expiryTimer=setTimeout(()=>displayPlan(uid,u),Math.min(remaining,86400000));
}
onAuthStateChanged(auth,user=>{
  clearTimeout(expiryTimer);
  unsubscribe?.();
  $('fieldset').disabled = true;
  $('form').hidden = !!user;
  $('#accepted').checked = false;
  $('#state').textContent = user ? 'Lettura…' : 'Sessione assente';
  report('In attesa');
  if(!user)return;
  $('[data-action="trial"]').disabled=user.uid!=='rb-stage-trial';
  unsubscribe=onSnapshot(doc(db,'users',user.uid),{includeMetadataChanges:true},snap=>{
    clearTimeout(expiryTimer);
    $('fieldset').disabled = !snap.exists() || snap.metadata.fromCache;
    if ($('fieldset').disabled) { $('#state').textContent='Attesa dati server'; return; }
    displayPlan(user.uid,snap.data());
  },err=>{ clearTimeout(expiryTimer); $('#state').textContent='Dati non disponibili'; $('fieldset').disabled=true; report(err.code); });
});
$('#logout').onclick=run(()=>signOut(auth));
$('#probe').onclick=run(async()=>{
  const uid=auth.currentUser.uid, results=[];
  for(const scope of ['investor','pro']){
    try {
      await setDoc(doc(db,'users',uid,'probes',scope),{checkedAt:serverTimestamp()});
      results.push(scope+' consentito');
    }catch(error){
      if(error.code!=='permission-denied')throw error;
      results.push(scope+' negato');
    }
  }
  report(results.join('\n'));
});
for(const button of document.querySelectorAll('[data-plan],[data-action]')){
  button.onclick=run(async()=>{
    const {plan,action='checkout'}=button.dataset;
    const acceptedTerms=$('#accepted').checked;
    if(['checkout','trial'].includes(action) && !acceptedTerms)throw Error('Conferma le condizioni');
    const data=await post('create-checkout-session',{plan,action,acceptedTerms,termsVersion:TERMS_VERSION,locale:'it'},await auth.currentUser.getIdToken());
    if(data.url){
      const expected=action==='portal'?'https://billing.stripe.com':'https://checkout.stripe.com';
      if(new URL(data.url).origin!==expected)throw Error('Destinazione inattesa');
      location.assign(data.url);
    }else if(data.contract){
      const {plan,paymentStatus,liveMode,amountTotal,currency}=data.contract;
      report(JSON.stringify({plan,paymentStatus,liveMode,amountTotal,currency}));
    }else report('Scadenza '+data.trialEndsAt);
  });
}
