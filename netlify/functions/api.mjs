// =========================================================
// Admin Panel server for Netlify (free hosting).
// Same addresses as the PHP version, so the website and the
// Admin Panel work the same on both kinds of hosting.
// Data is kept in Netlify Blobs (Netlify's built-in storage).
// Default login: admin / Admin@123  (change it in Admin Panel > Account)
// =========================================================
import { getStore } from '@netlify/blobs';
import crypto from 'node:crypto';

const DEFAULT_USER = 'admin';
const DEFAULT_PASS = 'Admin@123';
const TOKEN_HOURS = 8;
const MAX_UPLOAD_MB = 4.5; // Netlify limit for one upload
const ALLOWED = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'application/pdf': 'pdf' };

const data = () => getStore({ name: 'portfolio-data', consistency: 'strong' });
const media = () => getStore({ name: 'portfolio-media', consistency: 'strong' });

const json = (obj, status = 200) => new Response(JSON.stringify(obj), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store, max-age=0', 'x-content-type-options': 'nosniff' }
});
const fail = (msg, status = 400) => json({ ok: false, error: msg }, status);

function hashPassword(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  const h = crypto.scryptSync(pw, salt, 64).toString('hex');
  return `scrypt$${salt}$${h}`;
}
function checkPassword(pw, stored) {
  const [, salt, h] = String(stored).split('$');
  if (!salt || !h) return false;
  const a = crypto.scryptSync(pw, salt, 64);
  const b = Buffer.from(h, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
async function account() {
  let a = await data().get('admin', { type: 'json' });
  if (!a || !a.username || !a.hash) {
    a = { username: DEFAULT_USER, hash: hashPassword(DEFAULT_PASS), isDefault: true };
    await data().setJSON('admin', a);
  }
  return a;
}
async function secret() {
  let s = await data().get('secret', { type: 'json' });
  if (!s || !s.key) { s = { key: crypto.randomBytes(32).toString('hex') }; await data().setJSON('secret', s); }
  return s.key;
}
const b64u = (s) => Buffer.from(s).toString('base64url');
async function sig(user, exp, acct) {
  return crypto.createHmac('sha256', await secret()).update(`${user}|${exp}|${acct.hash.slice(-16)}`).digest('hex');
}
async function makeToken(acct) {
  const exp = Math.floor(Date.now() / 1000) + TOKEN_HOURS * 3600;
  return `${b64u(acct.username)}.${exp}.${await sig(acct.username, exp, acct)}`;
}
async function auth(req) {
  const t = req.headers.get('x-admin-token') || '';
  const [u, exp, s] = t.split('.');
  if (!u || !exp || !s) return null;
  const acct = await account();
  const user = Buffer.from(u, 'base64url').toString();
  if (Number(exp) < Date.now() / 1000 || user !== acct.username) return null;
  const good = await sig(user, Number(exp), acct);
  if (good.length !== s.length || !crypto.timingSafeEqual(Buffer.from(good), Buffer.from(s))) return null;
  return acct;
}
async function tooMany(ip) {
  const a = (await data().get('attempts', { type: 'json' })) || {};
  const r = a[ip];
  return r && r.count >= 5 && Date.now() / 1000 - r.time < 900;
}
async function noteAttempt(ip, ok) {
  const a = (await data().get('attempts', { type: 'json' })) || {};
  const now = Date.now() / 1000;
  for (const k of Object.keys(a)) if (now - a[k].time > 900) delete a[k];
  if (ok) delete a[ip]; else a[ip] = { count: ((a[ip] && a[ip].count) || 0) + 1, time: now };
  await data().setJSON('attempts', a);
}
function sniff(buf) {
  const b = new Uint8Array(buf.slice(0, 12));
  if (b[0] === 0xff && b[1] === 0xd8) return 'image/jpeg';
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return 'image/gif';
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45) return 'image/webp';
  if (b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46) return 'application/pdf';
  return '';
}


// ---------- AI Assistant (Google Gemini) ----------
const AI_DEFAULT_MODEL = 'gemini-flash-latest';
const AI_FALLBACK_MODELS = ['gemini-flash-latest', 'gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-2.5-flash', 'gemini-flash-lite-latest'];
const aiBase = () => (process.env.GEMINI_BASE || 'https://generativelanguage.googleapis.com').replace(/\/$/, '');
async function geminiCall(key, model, payload) {
  const models = [...new Set([model, ...AI_FALLBACK_MODELS])];
  for (const m of models) {
    let r, data;
    try {
      r = await fetch(`${aiBase()}/v1beta/models/${encodeURIComponent(m)}:generateContent`, {
        method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(payload)
      });
      data = await r.json().catch(() => ({}));
    } catch { return { ok: false, error: 'Could not reach Gemini.' }; }
    if (r.status === 404) continue;
    if (!r.ok) {
      const msg = (data.error && data.error.message) || '';
      if (r.status === 400 && /api key/i.test(msg)) return { ok: false, error: 'The Gemini key is not valid (key sahi nahi hai). Check it in ⚙ settings.' };
      if (r.status === 403) return { ok: false, error: 'The Gemini key is not allowed (key band hai). Create a new key at aistudio.google.com/apikey.' };
      if (r.status === 429) return { ok: false, error: 'Gemini free limit reached for now (free limit poori ho gayi). Please wait a minute and try again.' };
      return { ok: false, error: `Gemini error (${r.status})${msg ? ': ' + msg.slice(0, 120) : ''}` };
    }
    const parts = (((data.candidates || [])[0] || {}).content || {}).parts || [];
    const text = parts.map((p) => p.text || '').join('').trim();
    if (!text) return { ok: false, error: 'Gemini gave an empty answer. Please ask again.' };
    return { ok: true, text, model: m };
  }
  return { ok: false, error: 'No Gemini model answered. Check the key in ⚙ settings.' };
}

export default async (req, context) => {
  const url = new URL(req.url);
  const path = url.pathname;
  const ip = context.ip || 'unknown';

  try {
    // Uploaded images / PDFs
    if (path.startsWith('/uploads/')) {
      const key = decodeURIComponent(path.slice('/uploads/'.length));
      const item = await media().getWithMetadata(key, { type: 'arrayBuffer' });
      if (!item) return new Response('Not found', { status: 404 });
      return new Response(item.data, { headers: { 'content-type': item.metadata.type || 'application/octet-stream', 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } });
    }

    if (path === '/api/content.php') {
      let c = await data().get('content', { type: 'json' });
      if (!c) {
        const r = await fetch(new URL('/data/content.json', url.origin));
        if (!r.ok) return fail('No content yet', 404);
        c = await r.json();
      }
      return json(c);
    }

    if (path === '/api/login.php') {
      if (req.method !== 'POST') return fail('Method not allowed', 405);
      if (await tooMany(ip)) return fail('Too many wrong tries. Please wait 15 minutes and try again.', 429);
      const { username = '', password = '' } = await req.json().catch(() => ({}));
      const acct = await account();
      const ok = String(username).trim() === acct.username && checkPassword(String(password), acct.hash);
      await noteAttempt(ip, ok);
      if (!ok) { await new Promise((r) => setTimeout(r, 600)); return fail('Wrong username or password.', 401); }
      return json({ ok: true, token: await makeToken(acct), username: acct.username, isDefault: !!acct.isDefault });
    }

    const acct = await auth(req);
    if (!acct) return fail('Your login has expired. Please log in again.', 401);

    if (path === '/api/session.php') return json({ ok: true, username: acct.username, isDefault: !!acct.isDefault, server: 'netlify' });

    if (path === '/api/save.php') {
      if (req.method !== 'POST') return fail('Method not allowed', 405);
      const raw = await req.text();
      if (raw.length > 5 * 1024 * 1024) return fail('Content is too large.', 413);
      let body; try { body = JSON.parse(raw); } catch { return fail('The content looks broken, nothing was saved.'); }
      const content = body && body.content;
      if (!content || typeof content !== 'object' || !content.home || !content.projects || !content.services) return fail('The content looks broken, nothing was saved.');
      content.updatedAt = new Date().toISOString();
      const prev = await data().get('content', { type: 'json' });
      if (prev) await data().setJSON('backup-' + Date.now(), prev);
      await data().setJSON('content', content);
      // keep the last 20 backups
      const { blobs } = await data().list({ prefix: 'backup-' });
      const old = blobs.map((b) => b.key).sort();
      while (old.length > 20) await data().delete(old.shift());
      return json({ ok: true, updatedAt: content.updatedAt });
    }

    if (path === '/api/upload.php') {
      if (req.method !== 'POST') return fail('Method not allowed', 405);
      const form = await req.formData().catch(() => null);
      const file = form && form.get('file');
      if (!file || typeof file === 'string') return fail('Upload failed. Please try again.');
      if (file.size > MAX_UPLOAD_MB * 1024 * 1024) return fail(`The file is larger than ${MAX_UPLOAD_MB} MB.`);
      const buf = await file.arrayBuffer();
      const type = sniff(buf);
      if (!ALLOWED[type]) return fail('Only JPG, PNG, WEBP, GIF images or PDF files can be uploaded.');
      const base = (String(file.name || 'file').replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40).replace(/^-|-$/g, '')) || 'file';
      const name = `${base}-${crypto.randomBytes(4).toString('hex')}.${ALLOWED[type]}`;
      await media().set(name, buf, { metadata: { type } });
      return json({ ok: true, url: 'uploads/' + name, type });
    }

    if (path === '/api/account.php') {
      if (req.method !== 'POST') return fail('Method not allowed', 405);
      const { currentPassword = '', newUsername, newPassword = '' } = await req.json().catch(() => ({}));
      if (!checkPassword(String(currentPassword), acct.hash)) { await new Promise((r) => setTimeout(r, 600)); return fail('Your current password is not correct.', 403); }
      const user = String(newUsername || acct.username).trim();
      if (!/^[A-Za-z0-9_.@-]{3,40}$/.test(user)) return fail('Username: 3 to 40 letters or numbers (no spaces).');
      if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) return fail('New password: at least 8 characters, with letters and numbers.');
      if (newPassword === DEFAULT_PASS) return fail('Please choose a password different from the default one.');
      const next = { username: user, hash: hashPassword(newPassword), isDefault: false };
      await data().setJSON('admin', next);
      return json({ ok: true, token: await makeToken(next), username: user });
    }

    if (path === '/api/ai.php') {
      const s = (await data().get('ai', { type: 'json' })) || {};
      if (req.method === 'GET') return json({ ok: true, configured: !!s.key, model: s.model || AI_DEFAULT_MODEL, last4: s.key ? s.key.slice(-4) : '' });
      if (req.method !== 'POST') return fail('Method not allowed', 405);
      const body = await req.json().catch(() => ({}));
      if (body.action === 'settings') {
        const key = String(body.apiKey || '').trim() || s.key || '';
        const model = String(body.model || '').trim() || AI_DEFAULT_MODEL;
        if (!/^[A-Za-z0-9_-]{20,200}$/.test(key)) return fail('This does not look like an API key. Copy the whole key from AI Studio.');
        if (!/^[A-Za-z0-9._-]{3,60}$/.test(model)) return fail('The model name is not valid.');
        const t = await geminiCall(key, model, { contents: [{ role: 'user', parts: [{ text: 'Reply with: OK' }] }], generationConfig: { maxOutputTokens: 10 } });
        if (!t.ok) return fail(t.error);
        await data().setJSON('ai', { key, model: t.model || model });
        return json({ ok: true, model: t.model || model });
      }
      if (body.action === 'remove') { await data().delete('ai'); return json({ ok: true }); }
      if (body.action === 'chat') {
        if (!s.key) return fail('Gemini is not connected yet.');
        const contents = (Array.isArray(body.messages) ? body.messages : []).slice(-12)
          .map((m) => ({ role: m && m.role === 'model' ? 'model' : 'user', parts: [{ text: String((m && m.text) || '').trim().slice(0, 4000) }] }))
          .filter((m) => m.parts[0].text);
        if (!contents.length) return fail('Please type a question.');
        const payload = { contents, generationConfig: { temperature: 0.4, maxOutputTokens: 900 } };
        const system = String(body.system || '').slice(0, 40000);
        if (system) payload.systemInstruction = { parts: [{ text: system }] };
        const r = await geminiCall(s.key, s.model || AI_DEFAULT_MODEL, payload);
        if (!r.ok) return fail(r.error, 502);
        if (r.model && r.model !== s.model) await data().setJSON('ai', { ...s, model: r.model });
        return json({ ok: true, text: r.text });
      }
      return fail('Unknown action.');
    }

    return fail('Not found', 404);
  } catch (e) {
    console.error(e);
    return fail('Server error. Please try again.', 500);
  }
};

export const config = {
  path: ['/api/content.php', '/api/login.php', '/api/session.php', '/api/save.php', '/api/upload.php', '/api/account.php', '/api/ai.php', '/uploads/*']
};
