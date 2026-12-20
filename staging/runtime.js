import admin from 'firebase-admin';
import { isolated, authorized, synthetic } from './isolation.js';
import target from './target.js';

export function protect(handler) {
  return async (req,res) => {
    res.setHeader('Cache-Control','no-store');
    if (!isolated(process.env, req.headers.host, target)) return res.status(503).json({code:'ISOLATION'});
    if (req.method !== 'POST') return res.status(405).end();
    try {
      if (!admin.apps.length) {
        const projectId = process.env.FIREBASE_PROJECT_ID;
        admin.initializeApp({ projectId, credential:admin.credential.cert({
          projectId, clientEmail:process.env.FIREBASE_CLIENT_EMAIL,
          privateKey:process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g,'\n')
        }) });
      }
      if (admin.app().options.projectId !== target.projectId) throw Error();
      return await handler(req,res);
    } catch {
      return res.status(500).json({code:'STAGING_ERROR'});
    }
  };
}

export async function login(req,res) {
  const {uid,access} = req.body || {};
  if (!synthetic(uid) || !authorized(access, process.env.RB_STAGE_ACCESS)) {
    return res.status(403).json({code:'ACCESS'});
  }
  const auth = admin.auth();
  const email = uid+'@example.com';
  const user = await auth.getUser(uid).catch(error => {
    if (error.code !== 'auth/user-not-found') throw error;
    return auth.createUser({uid,email,emailVerified:true});
  });
  if (user.disabled || !user.emailVerified || user.email !== email) throw Error();
  const ref = admin.firestore().collection('users').doc(uid);
  await admin.firestore().runTransaction(async tx => {
    const profile = await tx.get(ref);
    if (!profile.exists) tx.create(ref,{email,plan:'free',role:'user',sandboxPlan:'free'});
    else if (profile.data().email !== email || profile.data().role !== 'user') throw Error();
  });
  return res.json({token:await auth.createCustomToken(uid,{rbStage:true})});
}

export async function checkout(req,res) {
  const token = /^Bearer (\S+)$/.exec(req.headers.authorization || '')?.[1];
  const user = token && await admin.auth().verifyIdToken(token,true).catch(()=>null);
  if (!user?.rbStage || !synthetic(user.uid) || user.email !== user.uid+'@example.com') {
    return res.status(403).json({code:'ACCESS'});
  }
  if(req.body?.action==='trial' && user.uid!=='rb-stage-trial'){
    return res.status(403).json({code:'USE_TRIAL_ACCOUNT'});
  }
  return (await import('./handlers/create-checkout-session.js')).default(req,res);
}

export async function webhook(req,res) {
  return (await import('./handlers/stripe-webhook.js')).default(req,res);
}
