import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const src=readFileSync('js/dashboard.js','utf8');
test('renovation distinguishes a missing expense from zero in both languages',()=>{
 const code=src.slice(src.indexOf('window.updateRenovationSummary ='),src.indexOf('window.openRenovationPlanner ='));
 for(const english of [false,true]){
  const summary={},field={value:''},close={setAttribute(k,v){this[k]=v;}};
  const ctx={window:{},t:(it,en)=>english?en:it,formatCurrency:n=>n+' EUR',calculateRenovationMetrics:()=>({actualSpent:0,plannedTotal:200}),
   document:{getElementById:id=>({'renovation-summary':summary,'renovation-close':close})[id],querySelectorAll:()=>[field]}};
  vm.runInNewContext(code,ctx);
  ctx.window.updateRenovationSummary();
  assert.equal(close['aria-label'],english?'Close':'Chiudi');
  assert.ok(summary.innerHTML.includes(english?'No expenses entered':'Nessuna spesa inserita'));
  field.value='0';ctx.window.updateRenovationSummary();
  assert.match(summary.innerHTML,/\(1\/1\)/);
  assert.match(summary.innerHTML,/>0 EUR</);
 }
});
test('assistant readiness unlocks only the waiting buttons',()=>{
 const code=src.slice(src.indexOf('window.addEventListener?.("rb:pms-autopilot-ready"'),src.indexOf('function renderPMSPortalAlerts('));
 const btn={disabled:true,'aria-busy':'true',removeAttribute(k){delete this[k];}};
 let ready;
 vm.runInNewContext(code,{window:{addEventListener:(event,fn)=>{ready=fn;}},document:{querySelectorAll:selector=>selector==='[data-wait-autopilot]'?[btn]:[]}});
 ready();assert.equal(btn.disabled,false);assert.equal(btn['aria-busy'],undefined);
});
