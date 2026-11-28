// Email sending over HTTPS (Railway blocks outgoing SMTP, so no SMTP here).
// Two providers work:
//   - Brevo (https://brevo.com): BREVO_API_KEY + EMAIL_FROM. Free plan, 300 emails a day, and the sender can be a single
//     confirmed address (for example a Gmail address), so no own domain is needed.
//   - Resend (https://resend.com): RESEND_API_KEY + EMAIL_FROM. Needs an own domain confirmed in Resend to email anyone.
// EMAIL_FROM is "Name <address>" or just "address". Brevo is used when both keys are set.
// Without a provider, nothing is sent: the email is only written to the server log so the team can test locally.
export const emailProvider = () => {
  if (!process.env.EMAIL_FROM) return null;
  if (process.env.BREVO_API_KEY) return 'brevo';
  if (process.env.RESEND_API_KEY) return 'resend';
  return null;
};
export const emailConfigured = () => !!emailProvider();

export const outbox = []; // last few emails, for automated tests and local debugging (never exposed over HTTP)

export function parseFrom(from) {
  const m = /^\s*(.*?)\s*<\s*([^<>\s]+@[^<>\s]+)\s*>\s*$/.exec(from || '');
  if (m) return { name: m[1].replace(/^"|"$/g, '') || undefined, email: m[2] };
  return { email: String(from || '').trim() };
}

/**
 * Send one email. `text` is always sent; `html` is optional. `headers` can carry List-Unsubscribe for news emails.
 * Never throws: answers { sent: true } or { sent: false, error? }.
 */
export async function sendEmail({ to, subject, text, html, headers }) {
  outbox.push({ to, subject, text, html, headers, at: new Date().toISOString() });
  if (outbox.length > 20) outbox.shift();
  const provider = emailProvider();
  if (!provider) {
    if (process.env.NODE_ENV !== 'test') console.log(`[email not configured] To: ${to} | ${subject}\n${text}\n`);
    return { sent: false };
  }
  try {
    let res;
    if (provider === 'brevo') {
      const sender = parseFrom(process.env.EMAIL_FROM);
      res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': process.env.BREVO_API_KEY, 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          sender, to: [{ email: to }], subject, textContent: text,
          ...(html ? { htmlContent: html } : {}), ...(headers ? { headers } : {}),
          ...(process.env.EMAIL_REPLY_TO ? { replyTo: parseFrom(process.env.EMAIL_REPLY_TO) } : {}),
        }),
      });
    } else {
      res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM, to, subject, text, ...(html ? { html } : {}), ...(headers ? { headers } : {}),
          ...(process.env.EMAIL_REPLY_TO ? { reply_to: process.env.EMAIL_REPLY_TO } : {}),
        }),
      });
    }
    if (!res.ok) {
      console.error(`Email provider error (${provider})`, res.status, await res.text().catch(() => ''));
      return { sent: false, error: true };
    }
    return { sent: true };
  } catch (e) {
    console.error(`Email provider unreachable (${provider})`, e?.message || e);
    return { sent: false, error: true };
  }
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * A simple, mobile-friendly HTML email in the Erasquest colours (navy text, warm cream, mojo-red button).
 * blocks: [{ p: 'text' } | { button: { label, url } } | { h: 'heading' } | { small: 'text' } | { list: ['a', 'b'] }]
 */
const linkify = (h) => h.replace(/https?:\/\/[^\s<]+/g, (u) => `<a href="${u}" style="color:#1d2b4f">${u}</a>`);

export function htmlEmail({ appName, preheader = '', blocks, footer = '', logoUrl = '' }) {
  const body = blocks.map((b) => {
    if (b.h) return `<h2 style="margin:22px 0 8px;font-size:18px;color:#1d2b4f">${esc(b.h)}</h2>`;
    if (b.button) return `<p style="margin:20px 0"><a href="${esc(b.button.url)}" style="display:inline-block;background:${b.button.dark ? '#1d2b4f' : '#d9452b'};color:#ffffff;text-decoration:none;font-weight:700;padding:13px 22px;border-radius:12px">${esc(b.button.label)}</a></p>`;
    if (b.list) return `<ol style="margin:8px 0 8px 20px;padding:0">${b.list.map((x) => `<li style="margin:6px 0">${esc(x)}</li>`).join('')}</ol>`;
    if (b.html) return `<p style="margin:10px 0">${b.html}</p>`; // trusted, already-escaped markup only
    if (b.small) return `<p style="margin:10px 0;font-size:13px;color:#5b6478">${linkify(esc(b.small))}</p>`;
    return `<p style="margin:10px 0">${esc(b.p)}</p>`;
  }).join('\n');
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#fbf5ea;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1d2b4f;font-size:16px;line-height:1.5">
<span style="display:none;max-height:0;overflow:hidden">${esc(preheader)}</span>
<div style="max-width:520px;margin:0 auto;padding:24px 18px">
${logoUrl
    ? `<div style="text-align:center;margin:4px 0 14px"><img src="${esc(logoUrl)}" width="240" alt="${esc(appName)} · Las Palmas" style="width:240px;max-width:80%;height:auto;border:0"></div>`
    : `<div style="font-weight:800;font-size:22px;letter-spacing:.5px;margin-bottom:12px">${esc(appName)}</div>`}
<div style="background:#ffffff;border-radius:16px;padding:22px 20px">${body}</div>
<p style="font-size:12px;color:#5b6478;margin:16px 4px">${footer}</p>
</div></body></html>`;
}
export { esc as escapeHtml };
