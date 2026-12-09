const crypto = require('crypto');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  const { CODE_SECRET } = process.env;
  if (!CODE_SECRET) return res.status(500).json({ error: 'Server is not set up yet.' });

  const body = req.body || {};
  const email = String(body.email || '').trim().toLowerCase();
  const code = String(body.code || '').trim();

  let t;
  try { t = JSON.parse(Buffer.from(String(body.token || ''), 'base64url').toString()); }
  catch (e) { return res.status(400).json({ error: 'Invalid request. Please ask for a new code.' }); }

  if (!t || t.e !== email) return res.status(400).json({ error: 'Invalid request. Please ask for a new code.' });
  if (Date.now() > Number(t.x)) return res.status(400).json({ error: 'This code has expired. Please ask for a new one.' });
  if (!/^\d{6}$/.test(code)) return res.status(400).json({ error: 'Enter the 6-digit code.' });

  const expected = crypto.createHmac('sha256', CODE_SECRET).update(`${email}|${code}|${t.x}`).digest();
  const given = Buffer.from(String(t.h || ''), 'hex');
  const ok = given.length === expected.length && crypto.timingSafeEqual(given, expected);
  if (!ok) return res.status(400).json({ error: 'Wrong code. Please try again.' });

  return res.status(200).json({ ok: true });
};
