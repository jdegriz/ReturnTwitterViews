// Runs in the page's own JS context (world: "MAIN") so it can see the
// responses of X's internal API calls. It never modifies requests or
// responses — it only reads them and forwards tweet view counts to the
// isolated content script via window.postMessage.
(() => {
  "use strict";

  const MSG_TAG = "__return_twitter_views__";
  const API_RE = /\/i\/api\/(graphql|2)\//;

  /** Recursively collect { id -> viewCount } from any API payload. */
  function collectViews(root) {
    const found = {};
    const stack = [root];
    while (stack.length) {
      const node = stack.pop();
      if (!node || typeof node !== "object") continue;

      if (
        typeof node.rest_id === "string" &&
        node.views &&
        typeof node.views === "object" &&
        node.views.count != null
      ) {
        found[node.rest_id] = String(node.views.count);
      }

      for (const key in node) {
        const v = node[key];
        if (v && typeof v === "object") stack.push(v);
      }
    }
    return found;
  }

  function publish(data) {
    let views;
    try {
      views = collectViews(data);
    } catch {
      return;
    }
    if (Object.keys(views).length) {
      window.postMessage({ tag: MSG_TAG, views }, window.location.origin);
    }
  }

  function handleText(text) {
    if (!text || (text[0] !== "{" && text[0] !== "[")) return;
    try {
      publish(JSON.parse(text));
    } catch {
      /* not JSON */
    }
  }

  // --- XMLHttpRequest (what X's web client mostly uses) ---
  const XHR = XMLHttpRequest.prototype;
  const origOpen = XHR.open;
  const origSend = XHR.send;

  XHR.open = function (method, url, ...rest) {
    try {
      this.__rtvUrl = String(url);
    } catch {
      this.__rtvUrl = "";
    }
    return origOpen.call(this, method, url, ...rest);
  };

  XHR.send = function (...args) {
    if (this.__rtvUrl && API_RE.test(this.__rtvUrl)) {
      this.addEventListener("load", () => {
        try {
          if (this.responseType === "json") publish(this.response);
          else if (this.responseType === "" || this.responseType === "text")
            handleText(this.responseText);
        } catch {
          /* ignore */
        }
      });
    }
    return origSend.apply(this, args);
  };

  // --- fetch (fallback, in case some calls use it) ---
  const origFetch = window.fetch;
  window.fetch = function (input, init) {
    const p = origFetch.call(this, input, init);
    try {
      const url = typeof input === "string" ? input : input && input.url;
      if (url && API_RE.test(url)) {
        p.then((res) => res.clone().text().then(handleText)).catch(() => {});
      }
    } catch {
      /* ignore */
    }
    return p;
  };
})();
