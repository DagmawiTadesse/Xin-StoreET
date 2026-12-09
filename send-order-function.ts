// Supabase Edge Function: send-order
// Holds the Telegram token privately and forwards order messages.
// Secrets to set (Supabase > Edge Functions > Secrets, or CLI):
//   TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, ALLOWED_ORIGIN (your site, e.g. https://yourshop.com)

const cors = (origin: string) => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
});

Deno.serve(async (req) => {
  const allowed = Deno.env.get("ALLOWED_ORIGIN") ?? "*";
  const headers = cors(allowed);
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers });

  try {
    const { text } = await req.json();
    if (typeof text !== "string" || !text.trim() || text.length > 3500) {
      return new Response("Bad request", { status: 400, headers });
    }
    const token = Deno.env.get("TELEGRAM_BOT_TOKEN");
    const chatId = Deno.env.get("TELEGRAM_CHAT_ID");
    if (!token || !chatId) return new Response("Not configured", { status: 500, headers });

    const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML" }),
    });
    return new Response(r.ok ? "sent" : "telegram error", { status: r.ok ? 200 : 502, headers });
  } catch {
    return new Response("Bad request", { status: 400, headers });
  }
});
