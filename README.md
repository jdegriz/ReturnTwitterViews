# Return Twitter Views

Return Twitter Views brings back view counts in the X (Twitter) timeline on Firefox and Chrome.
The counter appears after the Like button and matches the surrounding controls (like it was before the latest Twitter update). Hover over
the count to see the exact number.

## Install

Get the latest published version for your browser:

- [Firefox — Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/return-twitter-views/)
- [Chrome — Chrome Web Store](https://chromewebstore.google.com/detail/return-twitter-views/bglnkmleilchajkldpflajkmjjjgdlnm)

## When view counts appear

The extension can only show counts that X sends to the page. It skips the main tweet on
its detail page and action bars that already have a native analytics link.

## How it works

1. `src/interceptor.js` reads X's existing `fetch` and XHR responses from
   `/i/api/graphql/…` and `/i/api/2/…` without modifying requests or responses.
2. It passes tweet IDs (`rest_id`) and view counts (`views.count`) to `src/content.js`.
3. The content script matches IDs to visible tweets and updates counters as you scroll.

**Privacy:** The extension keeps tweet IDs and counts in memory for the lifetime of the page.
It makes no network requests of its own and saves nothing to persistent storage.

## Install for development

For the npm commands below, install Node.js 20+ (`.nvmrc` selects Node.js 24)
and run `npm ci` once from the project root.

### Firefox 140+ (Firefox for Android 142+)

On desktop, open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on…**,
and select the project's `manifest.json`. This works without Node.js or a build.
Alternatively, `npm start` launches a fresh Firefox profile with the extension loaded.

### Chrome 111+

1. Run `npm run build:chrome`.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select `dist/chrome/`.

After editing the source, rebuild for Chrome, reload the extension in your browser,
and refresh any open X tabs.

## Validate and package

| Command | Purpose |
| --- | --- |
| `npm run lint` | Validate the extension with `web-ext`. |
| `npm run build` | Package the Firefox extension. |
| `npm run build:chrome` | Prepare `dist/chrome/` and package the Chrome extension. |

Both builds write ZIP files to `web-ext-artifacts/`. The Chrome filename ends in `-chrome.zip`.
