import test from 'node:test';
import assert from 'node:assert/strict';
import { Resend } from 'resend';
import { sendCheckedEmail } from '../lib/email-templates.js';

test('Resend preserves reply address and isolates concurrent delivery keys offline', async t => {
  const client = new Resend('re_test_only');
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const body = JSON.parse(init.body);
    requests.push([body.subject, body.reply_to, new Headers(init.headers).get('Idempotency-Key')]);
    return Response.json({ id: body.subject });
  });
  const ids = await Promise.all(['one', 'two'].map(subject => sendCheckedEmail(client, {
    from: 'sender@example.test', to: ['recipient@example.test'], subject,
    text: 'Example', replyTo: 'support@example.test'
  }, { idempotencyKey: 'key-' + subject })));
  assert.deepEqual(ids, ['one', 'two']);
  assert.deepEqual(requests.sort(), ids.map(id => [id, 'support@example.test', 'key-' + id]));
});
