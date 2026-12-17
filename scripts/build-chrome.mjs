// Prepares a Chrome-compatible copy of the extension in dist/chrome.
// The only difference from the Firefox build is the manifest:
// - remove the Firefox-only "browser_specific_settings" block
// - add "minimum_chrome_version" (world: "MAIN" content scripts need Chrome 111+)
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const OUT = "dist/chrome";
// Everything besides manifest.json that ships in the extension.
const FILES = ["src", "icons"];

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

for (const f of FILES) cpSync(f, `${OUT}/${f}`, { recursive: true });

const manifest = JSON.parse(readFileSync("manifest.json", "utf8"));
delete manifest.browser_specific_settings;
manifest.minimum_chrome_version = "111";
writeFileSync(`${OUT}/manifest.json`, JSON.stringify(manifest, null, 2) + "\n");

console.log(`Chrome extension prepared in ${OUT}`);
