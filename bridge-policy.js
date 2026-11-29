/* Browser-safe policy, shared by the background worker and its tests. */
globalThis.CodersHubBridgePolicy = (() => {
  const origins = new Set(["https://coders-hub.com", "https://www.coders-hub.com"]);
  const methods = new Set(["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]);
  const maxBytes = 5 * 1024 * 1024;
  const maxBinaryBytes = 50 * 1024 * 1024;
  function trustedSender(sender) {
    try {
      return sender.frameId === 0 && Number.isInteger(sender.tab?.id) &&
        origins.has(new URL(sender.url).origin) &&
        (!sender.origin || sender.origin === new URL(sender.url).origin);
    } catch { return false; }
  }
  function validateRequest(request) {
    if (!request || typeof request.url !== "string") throw new Error("Enter an HTTP or HTTPS URL.");
    const url = new URL(request.url);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) {
      throw new Error("Only HTTP/HTTPS URLs without embedded credentials are supported.");
    }
    if (!methods.has(request.method)) throw new Error("Unsupported HTTP method.");
    if (typeof request.body !== "string" || new TextEncoder().encode(request.body).length > maxBytes) {
      throw new Error("Request body must be text and no larger than 5 MiB.");
    }
    if (!Array.isArray(request.headers) || request.headers.length > 100) throw new Error("Too many headers.");
    const headers = new Headers();
    for (const header of request.headers) {
      if (!header || typeof header.key !== "string" || typeof header.value !== "string") throw new Error("Invalid header.");
      const name = header.key.trim();
      if (!name) continue;
      if (/^(cookie2?|host|origin|referer|content-length|connection|transfer-encoding|upgrade|proxy-.*|sec-.*|accept-encoding|access-control-request-.*|keep-alive|te|trailer|expect|date|via)$/i.test(name)) {
        throw new Error(`Browser-managed header not supported: ${name}`);
      }
      if (name.length + header.value.length > 16384) throw new Error("Header is too large.");
      headers.append(name, header.value);
    }
    // Redirects are followed only for read-only checks the page asks for
    // explicitly (redirect tracing, status and performance checks).
    const follow = request.redirect === "follow";
    const binary = request.responseType === "base64";
    if (request.responseType !== undefined && !binary) throw new Error("Unsupported response encoding.");
    if (binary && !["GET", "HEAD"].includes(request.method)) throw new Error("Binary downloads support only GET and HEAD.");
    if (request.redirect !== undefined && !follow) throw new Error("Unsupported redirect mode.");
    if (follow && !["GET", "HEAD"].includes(request.method)) throw new Error("Redirects are followed only for GET and HEAD.");
    const init = { method: request.method, headers, credentials: "omit", redirect: follow ? "follow" : "error", cache: "no-store" };
    if (request.body && !["GET", "HEAD"].includes(request.method)) init.body = request.body;
    return { url: url.href, init, follow, binary, maxResponseBytes: binary ? maxBinaryBytes : maxBytes };
  }
  return { trustedSender, validateRequest, maxBytes, maxBinaryBytes };
})();