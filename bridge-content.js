(() => {
  if (window.top !== window) return;
  const channel = "coders-hub-api-bridge-v1";
  const active = new Set();
  window.addEventListener("message", (event) => {
    const message = event.data;
    if (event.source !== window || event.origin !== location.origin ||
        message?.channel !== channel || message.direction !== "request" ||
        typeof message.id !== "string" || message.id.length > 100 ||
        !["ping", "request"].includes(message.action) || active.has(message.id) || active.size >= 4) return;
    active.add(message.id);
    chrome.runtime.sendMessage({ type: "apiBridge", action: message.action, request: message.request }, (result) => {
      active.delete(message.id);
      const error = chrome.runtime.lastError;
      window.postMessage({ channel, direction: "response", id: message.id,
        result: error ? { ok: false, error: "Extension unavailable. Reload this page." } : result }, location.origin);
    });
  });
})();