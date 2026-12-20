import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {getPlanForScope} from '../js/account-plan.js';
import {timestampMillis,TERMS_VERSION} from '../js/subscription-offer.js';

test('staging display expires without a snapshot and drops timers on logout',()=>{
  let login,snapshot,now=Date.UTC(2026,0,1);
  const timers=new Map(), state={},auth={currentUser:{uid:'rb-stage-trial'}};
  const source=readFileSync(new URL('../staging/client.js',import.meta.url),'utf8');
  const handlers=source.slice(source.indexOf('let unsubscribe'),source.indexOf("$('#logout')"));
  vm.runInNewContext(handlers,{getPlanForScope,timestampMillis,auth,db:{},doc:()=>({}),
    onAuthStateChanged:(_,fn)=>login=fn,onSnapshot:(_,opts,fn)=>{snapshot=fn;return ()=>{};},
    $:key=>key==='#state'?state:{},report(){},Date:{now:()=>now},
    setTimeout(fn,ms){timers.set(fn,ms);return fn;},clearTimeout(fn){timers.delete(fn);}});
  login(auth.currentUser);
  const day=86400000,start=now;
  const emit=()=>snapshot({exists:()=>true,metadata:{fromCache:false},data:()=>({
    sandboxTrialStartedAt:new Date(start),sandboxTrialEndsAt:new Date(start+30*day),
    sandboxTrialTermsVersion:TERMS_VERSION})});
  emit();
  for(let i=0;i<30;i++){
    assert.equal(JSON.parse(state.textContent).piano,'investor');
    assert.equal(timers.size,1);
    const [[fn,ms]]=[...timers];
    assert.equal(ms,day);
    now+=ms;fn();
  }
  assert.equal(JSON.parse(state.textContent).piano,'free');
  assert.equal(timers.size,0);
  now=start;emit();login(null);
  assert.equal(timers.size,0);
  assert.equal(state.textContent,'Sessione assente');
});
