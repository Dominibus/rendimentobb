import { timingSafeEqual } from 'node:crypto';

export function validTarget(project, host) {
  return /^rb-stg-[a-z0-9-]{2,22}[a-z0-9]$/.test(project) &&
    /^rb-stg-[a-z0-9-]+\.vercel\.app$/.test(host);
}

export function isolated(env, host, target) {
  const project = env.FIREBASE_PROJECT_ID;
  return validTarget(project,host) && project === target.projectId && host === target.host &&
    env.VERCEL_ENV === 'preview' && env.BASE_URL === 'https://' + host &&
    env.FIREBASE_CLIENT_EMAIL === 'rb-billing@' + project + '.iam.gserviceaccount.com' &&
    env.FIREBASE_PRIVATE_KEY?.startsWith('-----BEGIN PRIVATE KEY-----') &&
    env.STRIPE_SECRET_KEY?.startsWith('sk_test_') &&
    env.STRIPE_WEBHOOK_SECRET?.startsWith('whsec_') &&
    env.RB_STAGE_ACCESS?.length >= 32 &&
    !['ADMIN_KEY','RESEND_API_KEY','ADMIN_OPS_ALERTS_ENABLED','CRON_SECRET',
      'GOOGLE_APPLICATION_CREDENTIALS','GOOGLE_CLOUD_PROJECT','GCLOUD_PROJECT',
      'FIREBASE_CONFIG','FIRESTORE_EMULATOR_HOST','FIREBASE_AUTH_EMULATOR_HOST',
      'RB_INVESTOR_TRIAL_PAUSED'].some(key => env[key] !== undefined);
}

export function authorized(value, secret) {
  const input = Buffer.from(typeof value === 'string' ? value : '');
  const expected = Buffer.from(secret);
  return input.length === expected.length && timingSafeEqual(input, expected);
}

export const synthetic = uid => typeof uid === 'string' && /^rb-stage-(investor|pro|annual|trial)$/.test(uid);
