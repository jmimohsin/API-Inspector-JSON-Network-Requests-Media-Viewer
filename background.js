if (typeof importScripts === "function") importScripts("bridge-policy.js");
const SITE = "https://coders-hub.com";
const PAGES = {
  json: `${SITE}/tools/json/json-viewer`,
  xml: `${SITE}/tools/converters/xml-formatter-validator`,
  csv: `${SITE}/tools/converters/csv-viewer-editor`,
  html: `${SITE}/tools/html-css/html-live-preview`,
  request: `${SITE}/tools/api/http-request-builder`,
  play: `${SITE}/tools/video/online-video-player`,
  support: `${SITE}/support`,
};

const IMAGE_RE = /\.(png|jpe?g|gif|webp|avif|svg|bmp|ico)(\?|$)/i;
const VIDEO_RE = /\.(m3u8|mpd|mp4|webm|mov|m4v)(\?|$)/i;
const AUDIO_RE = /\.(mp3|wav|ogg|flac|m4a|aac)(\?|$)/i;
const MEDIA_RE = new RegExp(
  `${IMAGE_RE.source}|${VIDEO_RE.source}|${AUDIO_RE.source}`,
  "i",
);

const MAX_PER_TAB = 150;
const bridgeActive = new Set();

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.type !== "apiBridge") return false;
  const policy = globalThis.CodersHubBridgePolicy;
  if (!policy.trustedSender(sender)) {
    sendResponse({ ok: false, error: "Bridge is restricted to Coders Hub's top-level page." });
    return false;
  }
  void (async () => {
    const settings = await chrome.storage.local.get("bridgeEnabled");
    if (msg.action === "ping") return { ok: true, enabled: settings.bridgeEnabled === true, version: chrome.runtime.getManifest().version };
    if (settings.bridgeEnabled !== true) throw new Error("Enable the HTTP bridge in the API Inspector popup first.");
    if (msg.action !== "request") throw new Error("Unsupported bridge action.");
    const tabId = sender.tab.id;
    if (bridgeActive.has(tabId)) throw new Error("A bridge request is already running in this tab.");
    const { url, init, follow, binary, maxResponseBytes } = policy.validateRequest(msg.request);
    bridgeActive.add(tabId);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25000);
    // Redirect hops of this worker's own fetches (tabId -1), so redirect
    // tracing works without any server relay.
    const redirectEvents = [];
    const ownOrigin = self.location.origin;
    const onRedirect = (details) => {
      const from = details.initiator || details.originUrl || "";
      if (details.tabId === -1 && from.startsWith(ownOrigin)) redirectEvents.push(details);
    };
    if (follow && chrome.webRequest?.onBeforeRedirect) {
      chrome.webRequest.onBeforeRedirect.addListener(onRedirect, { urls: ["<all_urls>"], tabId: -1 }, ["responseHeaders"]);
    }
    const started = Date.now();
    try {
      const response = await fetch(url, { ...init, signal: controller.signal });
      const ttfbMs = Date.now() - started;
      if (Number(response.headers.get("content-length") || 0) > maxResponseBytes) {
        await response.body?.cancel();
        throw new Error(`Response exceeds the ${binary ? 50 : 5} MiB limit.`);
      }
      const reader = response.body?.getReader();
      const chunks = [];
      let size = 0;
      if (reader) {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          size += value.byteLength;
          if (size > maxResponseBytes) { await reader.cancel(); throw new Error(`Response exceeds the ${binary ? 50 : 5} MiB limit.`); }
          chunks.push(value);
        }
      }
      const bytes = new Uint8Array(size);
      let offset = 0;
      for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
      const totalMs = Date.now() - started;
      let body;
      if (binary) {
        // Small batches avoid exceeding JS argument limits on binary media.
        const parts = [];
        for (let i = 0; i < bytes.length; i += 32768) parts.push(String.fromCharCode(...bytes.subarray(i, i + 32768)));
        body = btoa(parts.join(""));
      } else body = new TextDecoder().decode(bytes);
      const base = { status: response.status, statusText: response.statusText,
        headers: [...response.headers.entries()], body, size, ...(binary ? { bodyEncoding: "base64" } : {}) };
      if (!follow) return { ok: true, response: base };
      // Rebuild this request's chain from the captured hops.
      const redirects = [];
      let current = url;
      let previous = started;
      for (let i = 0; i < 20; i++) {
        const hop = redirectEvents.find((event) => event.url === current && !redirects.includes(event));
        if (!hop) break;
        const header = (hop.responseHeaders || []).find((h) => h.name.toLowerCase() === "server");
        redirects.push(hop);
        hop.summary = { url: hop.url, status: hop.statusCode, statusText: (hop.statusLine || "").replace(/^HTTP\/\S+\s+\d+\s*/, ""),
          location: hop.redirectUrl, ms: Math.max(0, Math.round(hop.timeStamp - previous)), ...(header?.value ? { server: header.value } : {}) };
        previous = hop.timeStamp;
        current = hop.redirectUrl;
      }
      return { ok: true, response: { ...base, finalUrl: response.url || url, redirected: response.redirected,
        redirects: redirects.map((hop) => hop.summary), ttfbMs, totalMs } };
    } finally {
      clearTimeout(timer); bridgeActive.delete(tabId);
      if (follow && chrome.webRequest?.onBeforeRedirect) chrome.webRequest.onBeforeRedirect.removeListener(onRedirect);
    }
  })().then(sendResponse, (error) => sendResponse({ ok: false,
    error: error.name === "AbortError" ? "Request timed out after 25 seconds; it was not retried." : `${error.message} No automatic retry. Redirects, certificates, permissions or browser restrictions may block this request.` }));
  return true;
});

// tabId -> [{id, url, method, type, kind, status, mime, time}]
const calls = new Map();
let counter = 0;

async function badge(tabId, n) {
  if (!Number.isInteger(tabId) || tabId < 0) return;
  try {
    await chrome.action.setBadgeText({ tabId, text: n ? String(Math.min(n, 999)) : "" });
    await chrome.action.setBadgeBackgroundColor({ tabId, color: "#e04a32" });
  } catch (error) {
    // A queued request/navigation event may outlive its browser tab.
    if (/No tab with id|Invalid tab ID/i.test(error?.message || "")) calls.delete(tabId);
    else console.warn("API Inspector could not update its toolbar count.", error);
  }
}

/** Fine-grained content kind: decides which Coders Hub tool opens the link. */
function contentKind(url, resourceType, mime) {
  const m = (mime || "").toLowerCase();
  if (IMAGE_RE.test(url) || m.startsWith("image/")) return "image";
  if (VIDEO_RE.test(url) || m.startsWith("video/")) return "video";
  if (AUDIO_RE.test(url) || m.startsWith("audio/")) return "audio";
  if (m.includes("json") || /\.json(\?|$)/i.test(url)) return "json";
  if (m.includes("xml") || /\.(xml|rss|atom|svg)(\?|$)/i.test(url)) return "xml";
  if (m.includes("csv") || /\.csv(\?|$)/i.test(url)) return "csv";
  if (m.includes("html") || /\.(html?|php)(\?|$)/i.test(url)) return "html";
  if (m.startsWith("text/")) return "text";
  if (resourceType === "websocket") return "other";
  return "unknown";
}


/** Coarse filter bucket shown in the popup. */
function bucket(kind) {
  if (kind === "json") return "JSON";
  if (kind === "xml" || kind === "csv" || kind === "html") return "DOC";
  if (kind === "image" || kind === "video" || kind === "audio") return "MEDIA";
  return "OTHER";
}

/** Tool target for a content kind. */
function targetFor(kind) {
  if (kind === "image") return "image";
  if (kind === "video" || kind === "audio") return "play";
  if (kind === "xml") return "xml";
  if (kind === "csv") return "csv";
  if (kind === "html") return "html";
  if (kind === "json") return "json";
  if (kind === "text" || kind === "other") return "browser";
  return "request";
}


function add(details) {
  const tabId = details.tabId;
  if (tabId < 0) return;
  const rt = details.type;
  const isApi = rt === "xmlhttprequest" || rt === "fetch" || rt === "websocket";
  const isMedia = rt === "media" || rt === "image" || MEDIA_RE.test(details.url);
  if (!isApi && !isMedia) return;
  if (/\.ts(\?|$)/i.test(details.url)) return; // skip HLS segments
  const list = calls.get(tabId) || [];
  if (list.some((c) => c.url === details.url && c.method === details.method)) return;
  const kind = contentKind(details.url, rt, "");
  list.unshift({
    id: ++counter,
    url: details.url,
    method: details.method || "GET",
    resourceType: rt,
    kind,
    certain: kind !== "unknown",
    type: bucket(kind),
    target: targetFor(kind),
    status: null,
    mime: "",
    time: Date.now(),
  });

  calls.set(tabId, list.slice(0, MAX_PER_TAB));
  void badge(tabId, calls.get(tabId).length);
}

chrome.webRequest.onBeforeRequest.addListener(add, { urls: ["<all_urls>"] });

chrome.webRequest.onCompleted.addListener(
  (details) => {
    const list = calls.get(details.tabId);
    if (!list) return;
    const hit = list.find((c) => c.url === details.url && c.status === null);
    if (!hit) return;
    hit.status = details.statusCode;
    const ct = (details.responseHeaders || []).find(
      (h) => h.name.toLowerCase() === "content-type",
    );
    hit.mime = ct ? ct.value : "";
    hit.kind = contentKind(details.url, details.type, hit.mime);
    hit.certain = hit.kind !== "unknown" && hit.kind !== "text";
    hit.type = bucket(hit.kind);
    hit.target = targetFor(hit.kind);
  },
  { urls: ["<all_urls>"] },
  ["responseHeaders"],
);

chrome.tabs.onUpdated.addListener((tabId, info) => {
  if (info.status === "loading" && info.url) {
    calls.delete(tabId);
    void badge(tabId, 0);
  }
});

chrome.tabs.onRemoved.addListener((tabId) => calls.delete(tabId));

function toCurl(call) {
  return `curl -X ${call.method} '${call.url}'`;
}

/** Detects the kind from a short body sample when the MIME type is vague. */
function kindFromBody(sample) {
  const s = sample.trim();
  if (!s) return "unknown";
  if (/^<(!doctype html|html\b)/i.test(s)) return "html";
  if (s.startsWith("{") || s.startsWith("[")) return "json";
  if (s.startsWith("<?xml") || s.startsWith("<")) return "xml";
  const firstLine = s.split(/\r?\n/)[0] || "";
  if (firstLine.includes(",") && !firstLine.includes(" ".repeat(4))) return "csv";
  return "unknown";
}

const sniffCache = new Map(); // url -> kind

/**
 * Sniffs the real response content type (headers, then body) so a URL that
 * looks like an API call but serves HTML/XML/CSV lands in the right tool.
 */
async function sniffKind(url, fallback) {
  if (sniffCache.has(url)) return sniffCache.get(url);
  try {
    const res = await fetch(url, { credentials: "include", redirect: "follow" });
    const mime = (res.headers.get("content-type") || "").toLowerCase();
    let kind = contentKind(url, "xmlhttprequest", mime);
    if (kind === "unknown" || kind === "text" || kind === "other") {
      const text = (await res.text()).slice(0, 2000);
      const guess = kindFromBody(text);
      kind = guess === "unknown" ? kind : guess;
    } else {
      void res.body?.cancel().catch(() => {});
    }
    sniffCache.set(url, kind);
    return kind;
  } catch {
    return fallback;
  }
}


chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.type === "getCalls") {
    sendResponse({ calls: calls.get(msg.tabId) || [] });
    return true;
  }
  if (msg.type === "clear") {
    calls.delete(msg.tabId);
    void badge(msg.tabId, 0);
    sendResponse({ ok: true });
    return true;
  }
  if (msg.type === "curl") {
    sendResponse({ curl: toCurl(msg.call) });
    return true;
  }
  if (msg.type === "sniff") {
    void sniffKind(msg.url, "unknown").then((kind) =>
      sendResponse({ kind, target: targetFor(kind) }),
    );
    return true;
  }
  if (msg.type === "open") {
    // Images, plain browser opens and explicit targets (replay) skip sniffing.
    if (msg.target === "image" || msg.target === "browser") {
      void chrome.tabs.create({ url: msg.url }).then(
        () => sendResponse({ ok: true }),
        () => sendResponse({ ok: false, error: "Could not open a tab. Try again from the popup." }),
      );
      return true;
    }
    void (async () => {
      const target = msg.exact ? msg.target : targetFor(await sniffKind(msg.url, "unknown"));
      if (target === "image" || target === "browser") {
        await chrome.tabs.create({ url: msg.url });
        return;
      }
      const base = PAGES[target] || PAGES.request;
      const extra = msg.method ? `&method=${encodeURIComponent(msg.method)}` : "";
      await chrome.tabs.create({ url: `${base}?url=${encodeURIComponent(msg.url)}${extra}` });
    })().then(
      () => sendResponse({ ok: true }),
      () => sendResponse({ ok: false }),
    );

    return true;
  }
  if (msg.type === "exportHar") {
    const list = calls.get(msg.tabId) || [];
    const har = {
      log: {
        version: "1.2",
        creator: { name: "Coders Hub API Inspector", version: "1.1.0" },
        entries: list.map((c) => ({
          startedDateTime: new Date(c.time).toISOString(),
          request: { method: c.method, url: c.url, headers: [] },
          response: { status: c.status || 0, content: { mimeType: c.mime || "" } },
        })),
      },
    };
    sendResponse({ har: JSON.stringify(har, null, 2) });
    return true;
  }
  return false;
});
