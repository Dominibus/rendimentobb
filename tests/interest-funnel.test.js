import test from 'node:test';
import assert from 'node:assert/strict';
import {interestCounts} from '../js/admin-management-view.js';
import {publicEventPayload,publicLinkEvent} from '../js/public-measurement.js';
test('interest summary excludes tests, expired, unknown and future records',()=>{
 const row={environment:'live',state:'recorded',plan:'pro',createdAt:10,expiresAt:50};
 assert.deepEqual(interestCounts([{}, {plan:'investor'}, {environment:'test'}, {expiresAt:20}, {createdAt:21}, {state:'unverified'}, {plan:'constructor'}].map(x=>({...row,...x})),20),{investor:1,pro:1,pro_yearly:0});
});
test('price selection and acknowledgement are separate fixed events',()=>{
 const base='https://www.rendimentobb.it/plans.html';
 for(const plan of ['investor','pro','pro_yearly']){
  const link='/plan-interest.html?plan='+plan;
  assert.equal(publicLinkEvent(link+'&plan=pro',base),null);
  const event=publicLinkEvent(link+'&email=test@example.test',base);
  assert.deepEqual(event,{name:'plan_interest_click',params:{plan}});
  for(const name of [event.name,'plan_interest_submitted'])assert.deepEqual(publicEventPayload(name,{plan,email:'test@example.test'}),{plan,language:'it'});
 }
 assert.equal(publicLinkEvent('/plan-interest.html?plan=unknown',base),null);
});
