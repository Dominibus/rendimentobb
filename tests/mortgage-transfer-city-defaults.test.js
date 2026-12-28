import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read = p => readFileSync(new URL('../'+p,import.meta.url),'utf8');
const html = read('tool/index.html');
const cityBoot = html.slice(html.indexOf('/* ================= CITY LOAD ================= */'),html.indexOf('/* ================= UPGRADE TRIGGER ================= */'));
const app = read('js/app.js');
function mount({imported=false,pending=false,query='',savedCity='volla'}={}) {
 const events=[],calls=[],values=new Map();
 const fields = { 'market-city':{value:''},priceNight:{value:'100.00'},occupancy:{value:'70'} };
 const storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
 if(pending)storage.setItem('rb_mortgage_scenario_v1','pending');
 const ctx=vm.createContext({window:{location:{search:query},rbImportedMortgage:imported?{}:null},document:{getElementById:id=>fields[id],addEventListener:(name,fn)=>events.push(fn)},localStorage:{getItem:k=>k==='selected_city'?savedCity:null},sessionStorage:storage,URLSearchParams,applyMarketData(city){calls.push(city);fields.priceNight.value='92';fields.occupancy.value='65';}});
 vm.runInContext(cityBoot,ctx);
 return {fields,calls,run:()=>events.forEach(fn=>fn())};
}
for(const options of [{imported:true},{pending:true},{imported:true,query:'?city=napoli'},{pending:true,query:'?city=napoli'},{},{savedCity:'roma'},{query:'?city=napoli&price=100000&night=100&occ=70'},{query:'?city=napoli&price=invalid'},{query:'?city=napoli&from=candidate'},{query:'?city=napoli&propertyMode=owned'},{query:'?city=volla'},{query:'?city=napoli&city=roma'}]) test('no implicit financial overwrite: '+JSON.stringify(options),()=>{
 const h=mount(options);h.run();assert.deepEqual(h.calls,[]);assert.equal(h.fields.priceNight.value,'100.00');assert.equal(h.fields.occupancy.value,'70');
});
test('intentional single city example remains available without applying prior locality',()=>{
 const h=mount({query:'?city=napoli'});h.run();assert.deepEqual(h.calls,['napoli']);assert.equal(h.fields['market-city'].value,'napoli');
});
test('reproduced public workflow preserves 25550 EUR at 70% after the old city loader',()=>{
 const fields=new Map(),values=new Map(),events=[];
 const node=id=>{if(!fields.has(id))fields.set(id,{value:'',hidden:true,setCustomValidity(){},closest:()=>({setAttribute(){}})});return fields.get(id);};
 node('occupancy').value='70';
 node('market-city').value='napoli';
 values.set('tool_city','volla');
 const storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
 const context=vm.createContext({URLSearchParams,Number,Intl,Event:class{},localStorage:{getItem:()=> 'volla',removeItem(){}},sessionStorage:storage,window:{firebaseReady:true,currentUser:null,currentCity:'volla',location:{pathname:'/tool/',search:''}},selectedCity:'volla',document:{getElementById:node,addEventListener:(_,fn)=>events.push(fn)},locationInput:null,updateMortgageTransferSummary(){},applyMarketData(){node('priceNight').value='92';node('occupancy').value='65';}});
 vm.runInContext(read('js/investment-journey.js'),context);context.RBInvestmentJourney.write(storage,{amount:60000,years:20,rate:4,income:25550},null);
 vm.runInContext(app.slice(app.indexOf('function getValueOrDefault('),app.indexOf('window.calculate = async function(')),context);
 vm.runInContext(app.slice(app.indexOf('function applySelectedMortgage(){'),app.indexOf('function updateMortgageTransferSummary()')),context);
 vm.runInContext(cityBoot,context);
 context.applySelectedMortgage();events.forEach(fn=>fn());
 assert.equal(node('priceNight').value,'100.00');assert.equal(node('occupancy').value,'70');assert.equal(context.getValueOrDefault('priceNight',0)*365*.7,25550);
 assert.equal(context.window.currentCity,'');assert.equal(context.selectedCity,'');assert.equal(node('market-city').value,'');assert.equal(storage.getItem('tool_city'),null);
});

for(const [location, example, expected] of [['', '', ''], ['   ', '', ''], ['Volla (NA)', 'napoli', 'volla (na)'], ['Napoli (NA)', '', 'napoli'], ['', 'roma', 'roma']]) test('resolve current scenario location '+JSON.stringify([location,example]),()=>{
 const ctx=vm.createContext({});
 vm.runInContext(app.slice(app.indexOf('function mapLocationToCity('),app.indexOf('const locationInput = document.getElementById("custom-location");')),ctx);
 assert.equal(ctx.resolveToolScenarioCity(location,example),expected);
});
