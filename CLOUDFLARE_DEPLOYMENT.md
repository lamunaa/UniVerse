# UniVerse on Cloudflare Pages

## University directory fix

The complete `data/world_universities.json` file is now imported at build time by
`server/worldDirectory.ts`. The new Pages Function at
`functions/api/universities/search.ts` serves `GET /api/universities/search` and
uses the same `searchGlobalDirectory` implementation as the local Express server.
This means the static Pages deployment no longer depends on `server.ts` being
started for university search. Pagination remains capped at 50 records per request,
while `total` reports the filtered result count and `totalDirectoryCount` reports
the full directory size.

## Cloudflare Pages settings

- Framework preset: **Vite**
- Build command: `npm run build`
- Build output directory: `dist`
- Root directory: `/`
- Do not set a Node/Express start command for Pages. Pages Functions are deployed
  automatically from the root `functions/` directory.

You can also deploy with Wrangler after building: `npx wrangler pages deploy dist`.

## Important: other API routes

The existing `server.ts` still contains Express handlers for Gemini-powered reports,
field tools, coach chat, and photo lookup. Cloudflare Pages does not run that Express
server automatically. This patch migrates the university search endpoint responsible
for the 200-record directory issue. Those other endpoints need their own Pages
Function implementations before those server-backed features can run entirely on
Pages. Keep `GEMINI_API_KEY` as a Cloudflare Pages secret when those functions are
ported; never put it in frontend environment variables.
