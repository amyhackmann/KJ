# KJ Party relay helper

Gives phones short-lived Cloudflare TURN credentials so they can connect to the Karaoke Screen/TV on any network.

1. Cloudflare dashboard → Realtime → TURN Server → Create. Copy the Key ID and the API token (shown once).
2. In this folder: `npm install`
3. `npx wrangler secret put TURN_KEY_ID` (paste the Key ID)
4. `npx wrangler secret put TURN_KEY_API_TOKEN` (paste the token)
5. `npx wrangler deploy`

Check: https://kjrelay.amyhackmannconsulting.com opened from the KJ Party site returns `iceServers`.
Cost: first 1,000 GB a month free; KJ Party only relays small room messages (videos come straight from YouTube).
