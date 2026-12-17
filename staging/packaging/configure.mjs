// Public Firebase Web config only. No Firebase Admin credentials used at build time.
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {validTarget} from './isolation.js';
import target from './target.js';
const {projectId,host}=target;
const {STAGE_APP_ID:appId,STAGE_WEB_KEY:apiKey,VERCEL_ENV:mode}=process.env;
if (mode !== 'preview' || !validTarget(projectId,host) ||
    projectId !== 'rb-stg-rendimentobb' || host !== 'rb-stg-rendimentobb.vercel.app') {
  throw Error('Expected the dedicated staging Preview.');
}
if (!/^1:\d+:web:[a-f0-9]+$/.test(appId) || !/^AIza[\w-]{35}$/.test(apiKey) ||
    appId.split(':')[1] === '123' || apiKey === 'AIza'+'a'.repeat(35)) {
  throw Error('Set STAGE_APP_ID and STAGE_WEB_KEY from the staging Web app.');
}
const hash=value=>createHash('sha256').update(value).digest('hex');
if(hash(apiKey)==='c1911161efb29e63d90a7d07557321703c16dff26dd51bde7ae062a18d59be78' || hash(appId.split(':')[1])==='f89f557522e2b1542cf3e7f2b7da0ee51b0dfe872516eca408ece3e8f36eaeef') {
  throw Error('Production configuration rejected.');
}
writeFileSync(new URL('./public/config.js',import.meta.url),
  'export default '+JSON.stringify({projectId,host,appId,apiKey,authDomain:projectId+'.firebaseapp.com'})+';');
