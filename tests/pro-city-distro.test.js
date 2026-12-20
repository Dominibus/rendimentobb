import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
test('Insights counts the displayed scenarios, including missing cities, and clears old data',()=>{
 const src=readFileSync('js/dashboard.js','utf8');
 const html=readFileSync('dashboard/index.html','utf8');
 assert.match(html,/id="city-distribution-chart"/);
 assert.doesNotMatch(html,/Performance vs market|most profitable B&B investments are concentrated/);
 const container={appendChild(el){this.total=el.textContent;}};
 let chart,disposed=false;
 class Chart{
   static getChart(){return chart;}
   constructor(ctx,config){chart=this;this.data=config.data;}
   destroy(){disposed=true;}
 }
 const ctx={Chart,t:(it,en)=>en,document:{createElement:()=>({}),getElementById:id=>id==='city-distribution-chart'?container:{getContext:()=>({})}}};
 vm.runInNewContext(src.slice(src.indexOf('function renderCityDistribution('),src.indexOf('// CASHFLOW PROJECTION CHART')),ctx);
 ctx.renderCityDistribution([{city:'Roma'},{city:'Roma'},{}]);
 assert.deepEqual([...chart.data.labels],['Roma','City unspecified']);
 assert.deepEqual([...chart.data.datasets[0].data],[2,1]);
 assert.equal(container.total,'Total scenarios: 3');
 ctx.renderCityDistribution([]);
 assert.equal(disposed,true);
 assert.equal(container.innerHTML,'');
});
