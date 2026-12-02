# Gatherly voice token server

Deploy this repository as a Render **Web Service**.

## Render settings
- Runtime: Node
- Build command: `npm install`
- Start command: `npm start`

## Environment variables
Add these in Render → your service → Environment:

- `LIVEKIT_API_KEY` — your LiveKit API key
- `LIVEKIT_API_SECRET` — its matching API secret
- `SUPABASE_URL` — `https://mvrbaewabruauklkoyre.supabase.co`
- `SUPABASE_ANON_KEY` — your Supabase publishable key

Never put the LiveKit API secret in app.js or share it in chat.

After Render deploys, its service URL will look like:
`https://your-service-name.onrender.com`

Set the frontend token endpoint to:
`https://your-service-name.onrender.com/api/livekit-token`

Set `LIVEKIT_URL` in app.js to the `wss://...livekit.cloud` URL shown in LiveKit Cloud.

The updated app.js sends the signed-in Supabase access token to this server.
