const listEl = document.getElementById("list");
const bridgeToggle = document.getElementById("bridge-enabled");
chrome.storage.local.get("bridgeEnabled").then((settings) => {
  bridgeToggle.checked = settings.bridgeEnabled === true;
});
bridgeToggle.addEventListener("change", () => {
  void chrome.storage.local.set({ bridgeEnabled: bridgeToggle.checked });
});
const emptyEl = document.getElementById("empty");
let allCalls = [];
let filter = "ALL";
let tabId = -1;

const OPEN_LABEL = {
  json: "View JSON",
  xml: "Format XML",
  csv: "Open CSV",
  html: "View HTML",
  image: "Open image",
  video: "Play video",
  audio: "Play audio",
  text: "Open in browser",
  other: "Open in browser",
  unknown: "Detect & open",
};


async function currentTabId() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab ? tab.id : -1;
}

function makeButton(label, primary, onClick) {
  const b = document.createElement("button");
  if (primary) b.className = "primary";
  b.textContent = label;
  b.addEventListener("click", onClick);
  return b;
}

function render() {
  const calls = filter === "ALL" ? allCalls : allCalls.filter((c) => c.type === filter);
  listEl.innerHTML = "";
  emptyEl.hidden = calls.length > 0;

  for (const call of calls) {
    const kind = call.kind || "unknown";
    const li = document.createElement("li");

    const row = document.createElement("div");
    row.className = "row";
    const type = document.createElement("span");
    type.className = "type";
    type.textContent = kind.toUpperCase();
    const method = document.createElement("span");
    method.className = "method";
    method.textContent = call.method;
    const status = document.createElement("span");
    status.className = "status";
    status.textContent = call.status ? String(call.status) : "…";
    row.append(type, method, status);
    li.appendChild(row);

    const url = document.createElement("div");
    url.className = "url";
    url.textContent = call.url;
    li.appendChild(url);

    const actions = document.createElement("div");
    actions.className = "actions";

    actions.appendChild(
      makeButton(OPEN_LABEL[kind] || "Open in browser", true, () =>
        chrome.runtime.sendMessage({
          type: "open",
          target: call.target || "request",
          exact: !!call.certain,
          url: call.url,
        }),
      ),
    );

    if (kind !== "other" && kind !== "text") {
      actions.appendChild(
        makeButton("Open in browser", false, () =>
          chrome.runtime.sendMessage({ type: "open", target: "browser", url: call.url }),
        ),
      );
    }

    actions.appendChild(
      makeButton("Replay request", false, () =>
        chrome.runtime.sendMessage({
          type: "open",
          target: "request",
          exact: true,
          url: call.url,
          method: call.method,
        }),
      ),
    );


    const curl = makeButton("Copy cURL", false, async () => {
      await navigator.clipboard.writeText(`curl -X ${call.method} '${call.url}'`);
      curl.textContent = "Copied";
      setTimeout(() => (curl.textContent = "Copy cURL"), 1200);
    });
    actions.appendChild(curl);

    const copy = makeButton("Copy URL", false, async () => {
      await navigator.clipboard.writeText(call.url);
      copy.textContent = "Copied";
      setTimeout(() => (copy.textContent = "Copy URL"), 1200);
    });
    actions.appendChild(copy);

    li.appendChild(actions);
    listEl.appendChild(li);
  }
}

for (const btn of document.querySelectorAll("[data-filter]")) {
  btn.addEventListener("click", () => {
    filter = btn.dataset.filter;
    for (const b of document.querySelectorAll("[data-filter]")) b.classList.remove("on");
    btn.classList.add("on");
    render();
  });
}

document.getElementById("clear").addEventListener("click", () => {
  chrome.runtime.sendMessage({ type: "clear", tabId }, () => {
    allCalls = [];
    render();
  });
});

document.getElementById("har").addEventListener("click", () => {
  chrome.runtime.sendMessage({ type: "exportHar", tabId }, (res) => {
    if (!res || !res.har) return;
    const blob = new Blob([res.har], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "coders-hub-requests.har";
    a.click();
    URL.revokeObjectURL(a.href);
  });
});

/** Resolves the true content type of uncertain calls so labels match the tool. */
function resolveUncertain() {
  const pending = allCalls.filter((c) => !c.certain).slice(0, 12);
  for (const call of pending) {
    call.certain = true; // avoid re-sniffing the same URL
    chrome.runtime.sendMessage({ type: "sniff", url: call.url }, (res) => {
      if (chrome.runtime.lastError || !res || !res.kind) return;
      call.kind = res.kind;
      call.target = res.target;
      render();
    });
  }
}

(async () => {
  tabId = await currentTabId();
  chrome.runtime.sendMessage({ type: "getCalls", tabId }, (res) => {
    allCalls = (res && res.calls) || [];
    render();
    resolveUncertain();
  });
})();

