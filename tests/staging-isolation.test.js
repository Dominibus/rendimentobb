import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,readdirSync,symlinkSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {isolated,authorized,synthetic,validTarget} from '../staging/isolation.js';
import {firebaseConfig} from '../js/firebase-config.js';

const projectId='rb-stg-demo',host='rb-stg-demo.vercel.app',target={projectId,host};
const env={VERCEL_ENV:'preview',BASE_URL:'https://'+host,FIREBASE_PROJECT_ID:projectId,
  FIREBASE_CLIENT_EMAIL:'rb-billing@'+projectId+'.iam.gserviceaccount.com',
  FIREBASE_PRIVATE_KEY:'-----BEGIN PRIVATE KEY-----fixture',
  STRIPE_SECRET_KEY:'sk_test_fixture',STRIPE_WEBHOOK_SECRET:'whsec_fixture',RB_STAGE_ACCESS:'x'.repeat(40)};

test('staging rejects missing, shared, production and inconsistent configuration',()=>{
  assert.equal(isolated(env,host,target),true);
  for(const name of Object.keys(env))assert.ok(!isolated({...env,[name]:undefined},host,target),name);
  for(const override of [{VERCEL_ENV:'production'},{STRIPE_SECRET_KEY:'sk_live_fixture'},
    {BASE_URL:'https://www.rendimentobb.it'},{FIREBASE_PROJECT_ID:firebaseConfig.projectId},
    {FIREBASE_CLIENT_EMAIL:'other@example.com'},{RB_STAGE_ACCESS:'short'},
    ...['RESEND_API_KEY','ADMIN_KEY','CRON_SECRET','ADMIN_OPS_ALERTS_ENABLED',
      'FIREBASE_CONFIG','GOOGLE_APPLICATION_CREDENTIALS','FIRESTORE_EMULATOR_HOST',
      'FIREBASE_AUTH_EMULATOR_HOST'].map(key=>({[key]:'present'}))]){
    assert.ok(!isolated({...env,...override},host,target),Object.keys(override)[0]);
  }
  assert.ok(!isolated(env,'rb-stg-other.vercel.app',target));
  assert.ok(!validTarget(firebaseConfig.projectId,host));
  assert.ok(!validTarget(projectId,'www.rendimentobb.com'));
  assert.ok(!validTarget(projectId,host+'.example.com'));
  assert.ok(authorized(env.RB_STAGE_ACCESS,env.RB_STAGE_ACCESS));
  assert.ok(!authorized('y'.repeat(40),env.RB_STAGE_ACCESS));
  assert.ok(!synthetic('customer'));
  assert.ok(!synthetic('rb-stage-admin'));
});

test('generated Preview exposes only the intended routes and fails closed before SDK init',async()=>{
  const root=fileURLToPath(new URL('../',import.meta.url));
  const out=mkdtempSync(tmpdir()+'/rb-isolation-')+'/app';
  const build=(appId,key)=>execFileSync(process.execPath,['staging/build.mjs',projectId,host,appId,key,out],{cwd:root,stdio:'pipe'});
  const appId='1:123:web:abcd',key='AIza'+'a'.repeat(35);
  assert.throws(()=>build(firebaseConfig.appId,key));
  assert.throws(()=>build(appId,firebaseConfig.apiKey));
  build(appId,key);
  const read=path=>readFileSync(out+'/'+path,'utf8');
  assert.equal(JSON.parse(read('vercel.json')).crons,undefined);
  assert.deepEqual(readdirSync(out+'/api').sort(),['create-checkout-session.js','stage-login.js','stripe-webhook.js']);
  assert.doesNotMatch(read('handlers/stripe-webhook.js'),/resend|deliverSubscriptionConfirmation/i);
  assert.match(read('api/stripe-webhook.js'),/bodyParser:false/);
  assert.equal(read('handlers/create-checkout-session.js'),readFileSync(root+'api/create-checkout-session.js','utf8'));
  for(const file of readdirSync(out+'/public')){
    const source=read('public/'+file);
    assert.ok(!source.includes(firebaseConfig.apiKey));
    assert.doesNotMatch(source,/PRIVATE_KEY|STRIPE_SECRET|RB_STAGE_ACCESS|firebase-init\.js|googletagmanager/);
  }
  symlinkSync(root+'node_modules',out+'/node_modules','dir');
  for(const file of readdirSync(out+'/api')){
    const handler=(await import(out+'/api/'+file)).default;
    const res={setHeader(){},status(code){this.code=code;return this;},json(data){this.data=data;}};
    await handler({method:'POST',headers:{host:'www.rendimentobb.it'}},res);
    assert.equal(res.code,503);
    assert.equal(res.data.code,'ISOLATION');
  }
});
