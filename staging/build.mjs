import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {firebaseConfig as production} from '../js/firebase-config.js';
import {validTarget} from './isolation.js';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const [projectId,host,appId,apiKey,destination] = process.argv.slice(2);
if (apiKey === production.apiKey || appId?.split(':')[1] === production.messagingSenderId ||
    !validTarget(projectId,host) || !/^1:\d+:web:[a-f0-9]+$/.test(appId) ||
    !/^AIza[\w-]{35}$/.test(apiKey) || !destination) {
  throw Error('Expected rb-stg-… project, rb-stg-….vercel.app alias, Firebase web appId, web apiKey, NEW external directory');
}
const out = resolve(destination);
if(out === root || out.startsWith(root+'/')) throw Error('Use an external directory');
mkdirSync(out);
for (const dir of ['public','api','handlers','lib','js']) mkdirSync(join(out,dir));
const write = (path,content) => writeFileSync(join(out,path),content);
const copy = (path,to=path) => copyFileSync(join(root,path),join(out,to));
for (const path of ['package.json','package-lock.json','js/account-plan.js','js/contract-terms.js',
  'js/sales-policy.js','js/subscription-offer.js','lib/account-subscription-service.js',
  'lib/stripe-period.js','lib/stripe-entitlements.js','lib/stripe-plan-config.js',
  'lib/stripe-subscription-binding.js','lib/stripe-checkout-guard.js']) copy(path);
for (const path of ['runtime.js','isolation.js','event-scope.js']) copy('staging/'+path,path);
copy('staging/index.html.in','public/index.html');
copy('staging/client.js','public/client.js');
for (const path of ['account-plan.js','subscription-offer.js','contract-terms.js']) copy('js/'+path,'public/'+path);
write('target.js','export default '+JSON.stringify({projectId,host})+';');
write('public/config.js','export default '+JSON.stringify({projectId,host,appId,apiKey,authDomain:projectId+'.firebaseapp.com'})+';');
copy('api/create-checkout-session.js','handlers/create-checkout-session.js');
// Remove delivery capability entirely. Keep contract creation and signature verification.
const webhook = readFileSync(join(root,'api/stripe-webhook.js'),'utf8');
const start = webhook.indexOf('        try { await deliverSubscriptionConfirmation(');
const end = webhook.indexOf('\n      }',start);
if (start < 0 || end < 0) throw Error('Review webhook delivery boundary');
const isolated = (webhook.slice(0,start)+webhook.slice(end))
  .replace(/^import .*from '(?:resend|\.\.\/lib\/subscription-confirmation.js)';$/gm,'');
if (/resend|deliverSubscriptionConfirmation/i.test(isolated)) throw Error('Mail not isolated');
const marker = 'const db =\n      getFirestore();';
if (isolated.split(marker).length!==2 || isolated.indexOf(marker)<isolated.indexOf('assertStripeEventMode(event)')) {
  throw Error('Review webhook signature and database boundary');
}
write('handlers/stripe-webhook.js', "import {belongsToStage} from '../event-scope.js';\n" +
  isolated.replace(marker, marker+`
    if (!await belongsToStage(db,event)) return res.status(200).json({ignored:true});`));
for(const [path,name] of Object.entries({'stage-login':'login','create-checkout-session':'checkout','stripe-webhook':'webhook'})){
  write('api/'+path+'.js',`import {protect,${name}} from '../runtime.js';
${name==='webhook'?'export const config = {api:{bodyParser:false}};':''}
export default protect(${name});
`);
}
write('vercel.json',JSON.stringify({outputDirectory:'public',headers:[{source:'/(.*)',headers:[
  {key:'X-Robots-Tag',value:'noindex, nofollow, noarchive'},
  {key:'Referrer-Policy',value:'strict-origin-when-cross-origin'},
  {key:'X-Frame-Options',value:'DENY'},
  {key:'Cache-Control',value:'no-store'}
]}]}));
