// Shared, table-based email design for user confirmations, admin leads and host alerts.
export const escapeEmailHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
export function buildBrandedEmail({lang='it',title,intro='',rows=[],note='',ctaLabel,ctaURL,secondaryLabel='',secondaryURL='',eyebrow='RendimentoBB',footer=''}) {
  const esc=escapeEmailHTML;
  const safeURL=value=>/^(https:\/\/|mailto:)/i.test(String(value||''))?esc(value):'https://rendimentobb.it/';
  const rowHTML=rows.map(([label,value])=>`<tr><th align="left" scope="row" style="padding:12px;border-bottom:1px solid #dce6df;color:#536960;font-size:13px;font-weight:500;width:42%;vertical-align:top;">${esc(label)}</th><td style="padding:12px;border-bottom:1px solid #dce6df;color:#142b25;font-size:14px;font-weight:600;vertical-align:top;word-break:break-word;overflow-wrap:anywhere;">${esc(value).replace(/\n/g,'<br>')}</td></tr>`).join('');
  const html=`<!doctype html><html lang="${lang==='en'?'en':'it'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:0;background:#f5f7f3;font-family:Arial,Helvetica,sans-serif;color:#142b25;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f5f7f3;"><tr><td align="center" style="padding:24px 12px;"><table role="presentation" width="600" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;background:#fff;border:1px solid #dce6df;border-radius:20px;"><tr><td style="padding:24px;background:#142b25;border-radius:20px 20px 0 0;"><a href="https://rendimentobb.it/" style="font-size:22px;color:#fff;text-decoration:none;font-weight:700;">Rendimento<span style="color:#83d9b5;">BB</span></a><div style="margin-top:8px;font-size:12px;color:#c4d7ca;">${esc(eyebrow)}</div></td></tr><tr><td style="padding:24px;"><h1 style="margin:0 0 14px;font-size:25px;line-height:1.3;color:#142b25;">${esc(title)}</h1><p style="margin:0 0 22px;font-size:14px;color:#536960;line-height:1.65;">${esc(intro)}</p>${rows.length?`<table width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;background:#f8faf6;">${rowHTML}</table>`:''}${note?`<p style="padding:16px;background:#edf5ee;border-left:3px solid #087f5b;border-radius:8px;font-size:13px;line-height:1.7;color:#28493b;">${esc(note)}</p>`:''}${ctaLabel?`<p style="margin:24px 0 12px;"><a href="${safeURL(ctaURL)}" style="display:inline-block;background:#087f5b;color:#fff;text-decoration:none;padding:14px 20px;border-radius:10px;font-size:14px;font-weight:700;">${esc(ctaLabel)}</a></p>`:''}${secondaryLabel?`<p style="font-size:13px;"><a href="${safeURL(secondaryURL)}" style="color:#087f5b;">${esc(secondaryLabel)}</a></p>`:''}<p style="margin:24px 0 0;font-size:12px;color:#536960;line-height:1.65;">${esc(footer|| (lang==='en'?'Generated from the data submitted to RendimentoBB.':'Generata dai dati inviati a RendimentoBB.'))}</p></td></tr><tr><td style="padding:18px 24px;border-top:1px solid #dce6df;font-size:11px;color:#536960;line-height:1.6;"><a href="https://rendimentobb.it/privacy.html" style="color:#536960;">Privacy</a> · <a href="https://rendimentobb.it/contact.html" style="color:#536960;">${lang==='en'?'Contact':'Contatti'}</a><br>RendimentoBB · rendimentobb.it</td></tr></table></td></tr></table></body></html>`;
  const text=[title,intro,...rows.map(([label,value])=>`${label}: ${value}`),note,ctaLabel?`${ctaLabel}: ${ctaURL}`:'',secondaryLabel?`${secondaryLabel}: ${secondaryURL}`:'',footer,'https://rendimentobb.it/privacy.html'].filter(Boolean).join('\n\n');
  return {html,text};
}
// Resend can resolve with an error object rather than reject the Promise.
export async function sendCheckedEmail(client,payload,options) {
  // Keep explicit headers for clients that forward request options directly.
  // Clone its authenticated headers so concurrent sends never share a key.
  let requestOptions=options;
  if(options?.idempotencyKey && client.headers){
    const headers=new Headers(client.headers);
    headers.set('Idempotency-Key',options.idempotencyKey);
    requestOptions={...options,headers};
  }
  const result=await client.emails.send(payload,requestOptions);
  if(result?.error || !result?.data?.id)throw new Error(result?.error?.message || 'email_not_accepted');
  return result.data.id;
}
