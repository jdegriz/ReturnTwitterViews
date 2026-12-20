// Isolated-world content script: keeps the tweetId -> views map and renders
// a view counter into each tweet's action bar.
(() => {
  "use strict";

  const MSG_TAG = "__return_twitter_views__";
  const viewsById = new Map();

  const compact = new Intl.NumberFormat(navigator.language || "en", {
    notation: "compact",
    maximumFractionDigits: 1,
  });
  const full = new Intl.NumberFormat(navigator.language || "en");

  window.addEventListener("message", (e) => {
    if (e.source !== window || !e.data || e.data.tag !== MSG_TAG) return;
    const views = e.data.views;
    if (!views || typeof views !== "object") return;
    let changed = false;
    for (const [id, count] of Object.entries(views)) {
      if (!/^\d+$/.test(id) || !/^\d+$/.test(String(count))) continue;
      if (viewsById.get(id) !== count) {
        viewsById.set(id, count);
        changed = true;
      }
    }
    if (changed) scheduleScan();
  });

  /** The main tweet id of an <article>: the first status permalink wrapping a <time>. */
  function getTweetId(article) {
    const time = article.querySelector("a[href*='/status/'] time");
    const href = time && time.closest("a")?.getAttribute("href");
    const m = href && href.match(/\/status\/(\d+)/);
    return m ? m[1] : null;
  }

  /** The tweet whose page we're on already shows its views natively. */
  function isFocalTweet(id) {
    const m = location.pathname.match(/\/status\/(\d+)/);
    return m && m[1] === id;
  }

  /** The action bar belonging to the main tweet (last role=group with a reply button). */
  function getActionBar(article) {
    const groups = article.querySelectorAll("[role='group']");
    for (let i = groups.length - 1; i >= 0; i--) {
      if (groups[i].querySelector("[data-testid='reply']")) return groups[i];
    }
    return null;
  }

  const SVG_NS = "http://www.w3.org/2000/svg";
  function buildIcon() {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", "M8.75 21V3h2v18h-2zM18 21V8.5h2V21h-2zM4 21l.004-10h2L6 21H4zm9.248 0v-7h2v7h-2z");
    svg.appendChild(path);
    return svg;
  }

  function buildCounter(count) {
    const el = document.createElement("div");
    el.className = "rtv-views";
    el.appendChild(buildIcon());
    const span = document.createElement("span");
    el.appendChild(span);
    updateCounter(el, count);
    return el;
  }

  const FONT_PROPS = ["fontFamily", "fontSize", "fontWeight", "lineHeight", "letterSpacing", "fontFeatureSettings", "fontVariantNumeric"];

  /**
   * Copy typography and colour from X's own counters in the same action bar, so
   * the number uses X's font (set per text element, not inherited) and theme colour.
   */
  function matchNativeStyle(el, bar, article) {
    const buttons = bar.querySelectorAll("[data-testid='reply'], [data-testid='retweet'], [data-testid='unretweet'], [data-testid='like'], [data-testid='unlike']");

    // A native count number: a leaf <span> with text inside one of the buttons.
    let numberRef = null;
    for (const b of buttons) {
      numberRef = [...b.querySelectorAll("span")].find((s) => !s.children.length && s.textContent.trim());
      if (numberRef) break;
    }
    const span = el.querySelector("span");
    if (numberRef) {
      const cs = getComputedStyle(numberRef);
      for (const p of FONT_PROPS) span.style[p] = cs[p];
    } else {
      // Tweet has no counts at all: at least borrow the font family from the tweet text.
      const text = article.querySelector("[data-testid='tweetText']") || article.querySelector("[data-testid='User-Name'] span");
      if (text) span.style.fontFamily = getComputedStyle(text).fontFamily;
    }

    // Colour of the (non-highlighted) reply icon = the theme's secondary text colour.
    const replyIcon = bar.querySelector("[data-testid='reply'] svg");
    if (replyIcon) {
      const style = getComputedStyle(replyIcon);
      el.style.color = style.color;
      const icon = el.querySelector("svg");
      icon.style.width = style.width;
      icon.style.height = style.height;
    }
  }

  function updateCounter(el, count) {
    const n = Number(count);
    el.dataset.count = count;
    el.querySelector("span").textContent = compact.format(n);
    el.title = `${full.format(n)} views`;
    el.setAttribute("aria-label", `${full.format(n)} views`);
  }

  function processArticle(article) {
    const id = getTweetId(article);
    const bar = getActionBar(article);
    if (!bar) return;

    let counter = bar.querySelector(":scope > .rtv-views");

    // X virtualises the timeline and reuses <article> nodes, so always re-check the id.
    if (!id || isFocalTweet(id) || bar.querySelector("a[href$='/analytics']")) {
      counter?.remove();
      return;
    }

    const count = viewsById.get(id);
    if (count == null) {
      counter?.remove();
      return;
    }

    if (!counter) {
      counter = buildCounter(count);
      matchNativeStyle(counter, bar, article);
      // Place it before the bookmark/share cluster (i.e. right after the like button).
      const like = bar.querySelector("[data-testid='like'], [data-testid='unlike']");
      const likeSlot = like && [...bar.children].find((c) => c.contains(like));
      if (likeSlot) {
        const style = getComputedStyle(likeSlot);
        if (Number(style.flexGrow) > 0) counter.style.flex = style.flex;
      }
      if (likeSlot && likeSlot.nextSibling) bar.insertBefore(counter, likeSlot.nextSibling);
      else bar.appendChild(counter);
    } else if (counter.dataset.count !== count) {
      updateCounter(counter, count);
    }
  }

  let scanQueued = false;
  function scheduleScan() {
    if (scanQueued) return;
    scanQueued = true;
    requestAnimationFrame(() => {
      scanQueued = false;
      document.querySelectorAll("article[data-testid='tweet']").forEach(processArticle);
    });
  }

  function start() {
    new MutationObserver(scheduleScan).observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["href"],
    });
    scheduleScan();
  }

  if (document.body) start();
  else document.addEventListener("DOMContentLoaded", start, { once: true });
})();
