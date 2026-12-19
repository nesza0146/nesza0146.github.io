# nesza

A one-page Next.js profile with a winter video, Discord presence and an optional SQLite session counter. The root index.html and _next folder are generated for GitHub Pages. Edit the source in app/ and config.ts.

## Local development

Use Node 24 and npm on Linux, macOS or WSL.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. For a production check run `npm run build && npm start`. This binds to loopback. Rebuild before switching from the Pages export to server mode.

## Personalize

Edit config.ts and rebuild. Empty displayName and username use Discord. Empty social URLs hide those links. Use HTTPS links. Badge icons are sword, snow and star. The original Warsaw clock, Telegram link, favicon and music are retained. Music starts muted. Use /wybryki.mp3 for the alternate track or an empty string to disable music. Enable videoAudio only for a replacement video with sound and no separate music. The provided clip is silent. The mobile and desktop copies are H.264 with fast start. The poster is a frame from the upload.

The configured Discord account must be tracked by Lanyard. The client makes a REST request, subscribes over WebSocket and reconciles every minute. When data is unavailable the site uses its own title and favicon. No simulated activity ships with the profile.

## Full deployment with the counter

Run one Node instance with a persistent writable filesystem. Use a TLS reverse proxy and replace the example origin in both commands with the real public origin, without a trailing slash.

```sh
docker build --build-arg NEXT_PUBLIC_SITE_URL=https://bio.example.org -t nesza .
docker run -d --name nesza --restart unless-stopped -p 127.0.0.1:3000:3000 \
  -e SITE_ORIGIN=https://bio.example.org -e TRUST_PROXY=1 \
  -v nesza-views:/data nesza
```

Only enable TRUST_PROXY when the trusted proxy overwrites X-Real-IP with the actual client IP and direct access is blocked. For nginx use `proxy_set_header X-Real-IP $remote_addr; ` and forward Host. Otherwise leave TRUST_PROXY unset to use the socket address. For a non-Docker server set DATA_DIR to a persistent directory (default ./data), NEXT_PUBLIC_SITE_URL before the build and SITE_ORIGIN at runtime. Keep the database outside public/. Back up views.sqlite using SQLite's backup facility.

POST /api/views requires the configured Origin and X-Profile header. An HttpOnly session cookie prevents recounting refreshes. The server expires idle session records after 24 hours. Short-lived keyed IP hashes limit requests per minute to 60 and reject new sessions after 10 requests from the same IP in that minute. Clearing cookies can start a new session. This measures sessions, not individuals. Check by refreshing, opening a private window and restarting the server with the same volume.

## GitHub Pages

For branch publishing select main and the repository root. Run `npm run publish-pages` after source changes and commit the regenerated files including .nojekyll. The expected static export warning concerns the disabled API. Pages has no Node process or SQLite storage, so this build hides the counter. Discord, Spotify and local music work directly in the browser. The full server build includes the counter automatically.

