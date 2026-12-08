// KJ Party relay helper: hands out short-lived Cloudflare TURN credentials so phones
// can reach the Karaoke Screen/TV even when Wi-Fi or mobile networks block direct links.
const ALLOWED = ['https://kj.amyhackmannconsulting.com', 'https://amyhackmann.github.io'];
export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin': ALLOWED.includes(origin) ? origin : ALLOWED[0],
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Cache-Control': 'no-store',
      'Content-Type': 'application/json',
    };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (!ALLOWED.includes(origin)) return new Response('{"error":"origin"}', { status: 403, headers: cors });
    const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${env.TURN_KEY_ID}/credentials/generate-ice-servers`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.TURN_KEY_API_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ttl: 21600 }),
    });
    if (!r.ok) return new Response(JSON.stringify({ error: 'turn', status: r.status }), { status: 502, headers: cors });
    const j = await r.json();
    return new Response(JSON.stringify({ iceServers: j.iceServers }), { headers: cors });
  },
};
