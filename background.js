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

// tabId -> [{id, url, method, type, kind, status, mime, time}]
const calls = new Map();
let counter = 0;

function badge(tabId, n) {
  chrome.action.setBadgeText({ tabId, text: n ? String(Math.min(n, 999)) : "" });
  chrome.action.setBadgeBackgroundColor({ tabId, color: "#e04a32" });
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
  badge(tabId, calls.get(tabId).length);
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
    badge(tabId, 0);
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
    badge(msg.tabId, 0);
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
      chrome.tabs.create({ url: msg.url });
      sendResponse({ ok: true });
      return true;
    }
    void (async () => {
      const target = msg.exact ? msg.target : targetFor(await sniffKind(msg.url, "unknown"));
      if (target === "image" || target === "browser") {
        chrome.tabs.create({ url: msg.url });
        return;
      }
      const base = PAGES[target] || PAGES.request;
      const extra = msg.method ? `&method=${encodeURIComponent(msg.method)}` : "";
      chrome.tabs.create({ url: `${base}?url=${encodeURIComponent(msg.url)}${extra}` });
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
