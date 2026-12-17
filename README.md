# Return Twitter Views

Firefox extension that shows the view count on every tweet in the X/Twitter timeline again.

## How it works

X's web app still receives each tweet's view count from its internal GraphQL API
(`views: { count: "…" }` on every tweet object); the timeline just no longer displays it.
This extension:

1. `src/interceptor.js` runs in the page context and passively reads responses from
   `/i/api/graphql/…` (XHR and fetch). It never modifies requests or responses.
2. It extracts `rest_id → views.count` for every tweet (including quoted and retweeted ones) and
   sends it to the content script.
3. `src/content.js` adds a 📊 counter to each tweet's action bar (after the like button).
   Hover it to see the exact number.

No network requests of its own, no data stored or sent anywhere.

## Install (development)

- Quick: open `about:debugging#/runtime/this-firefox` → **Load Temporary Add-on…** → pick `manifest.json`.
- Or: `npm install && npm start` (launches a fresh Firefox profile with the extension loaded).

Requires Firefox 140+ (Firefox for Android 142+).

## Permanent install

Firefox release builds only allow signed add-ons. Run `npm run build`, then upload the zip from
`web-ext-artifacts/` to https://addons.mozilla.org/developers/ as an **unlisted** add-on to get it signed
(or use Firefox Developer Edition/Nightly with `xpinstall.signatures.required = false`).
