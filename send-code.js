const nodemailer = require('nodemailer');
const crypto = require('crypto');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  const { GMAIL_USER, GMAIL_APP_PASSWORD, CODE_SECRET } = process.env;
  if (!GMAIL_USER || !GMAIL_APP_PASSWORD || !CODE_SECRET) {
    return res.status(500).json({ error: 'Server is not set up yet (missing environment variables).' });
  }

  const body = req.body || {};
  const email = String(body.email || '').trim().toLowerCase();
  const name = String(body.name || '').replace(/[^\p{L}\p{N} .'-]/gu, '').slice(0, 40);
  if (!/^[a-z0-9._%+-]+@gmail\.com$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid Gmail address.' });
  }

  const code = String(crypto.randomInt(100000, 1000000));
  const exp = Date.now() + 10 * 60 * 1000; // 10 minutes
  const h = crypto.createHmac('sha256', CODE_SECRET).update(`${email}|${code}|${exp}`).digest('hex');

  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD }
    });
    await transporter.sendMail({
      from: `"Xin Store ET" <${GMAIL_USER}>`,
      to: email,
      subject: `Your Xin Store ET code: ${code}`,
      text: `Hello${name ? ' ' + name : ''},\n\nYour Xin Store ET verification code is ${code}.\nIt expires in 10 minutes.\n\nIf you did not request this, you can ignore this email.`
    });
  } catch (err) {
    return res.status(500).json({ error: 'Could not send the email. Please try again.' });
  }

  const token = Buffer.from(JSON.stringify({ e: email, x: exp, h })).toString('base64url');
  return res.status(200).json({ token });
};
