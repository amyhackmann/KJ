// KJ Party relay helper: hands out short-lived Cloudflare TURN credentials so phones
// can reach the Karaoke Screen/TV even when Wi-Fi or mobile networks block direct links.
// Open https://kjrelay.amyhackmannconsulting.com/check in a browser to test it (shows no secrets).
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
    const url = new URL(req.url);
    // ?cb=name answers as a script (works even where the browser blocks a cross-site fetch)
    const cb = /^[A-Za-z_$][\w$.]{0,40}$/.test(url.searchParams.get('cb') || '') ? url.searchParams.get('cb') : '';
    const referer = req.headers.get('Referer') || '';
    const site = origin || (ALLOWED.find(a => referer === a || referer.startsWith(a + '/')) || '');
    const reply = (obj, status = 200) => cb
      ? new Response(`${cb}(${JSON.stringify(obj)});`, { headers: { ...cors, 'Content-Type': 'application/javascript' } })
      : new Response(JSON.stringify(obj), { status, headers: cors });
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    const check = url.pathname === '/check';
    if (!check && !ALLOWED.includes(site)) return reply({ error: 'origin' }, 403);
    try {
      // trim: a value pasted on Windows can carry a hidden line break
      const id = String(env.TURN_KEY_ID || '').trim();
      const token = String(env.TURN_KEY_API_TOKEN || '').trim();
      if (!id || !token) return reply({ error: 'missing secret', id: !!id, token: !!token }, 500);
      const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(id)}/credentials/generate-ice-servers`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ttl: 21600 }),
      });
      const text = await r.text();
      let j = null;
      try { j = JSON.parse(text); } catch {}
      if (!r.ok || !j) return reply({ error: 'turn', status: r.status, detail: text.slice(0, 200) }, 502);
      const servers = Array.isArray(j.iceServers) ? j.iceServers : j.iceServers ? [j.iceServers] : [];
      if (check) return reply({ ok: true, servers: servers.length, idLength: id.length, tokenLength: token.length });
      return reply({ iceServers: servers });
    } catch (e) {
      return reply({ error: 'worker', detail: String(e && e.message || e).slice(0, 200) }, 500);
    }
  },
};
