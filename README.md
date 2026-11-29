# API Inspector HTTP bridge (1.5)

This update keeps the inspector and adds an opt-in request transport for Coders Hub's HTTP Request Builder. It does not use the website relay.

## Install / release

- Chromium: load this directory unpacked with Developer mode enabled. Disable the older installed inspector while testing.
- Firefox: use the separately packaged Firefox manifest (background scripts rather than a service worker), then temporarily load manifest.json from about:debugging. Permanent installation requires signing.
- Store releases are not submitted automatically. Publish version 1.5 to each existing extension listing after browser-specific QA.
- Rebuild both downloadable archives with `python3 scripts/package-api-inspector.py` after source changes.

## Connect

Open the extension popup and enable **HTTP bridge for coders-hub.com**. Visit the published site's HTTP Request Builder, refresh the extension connection, and select **API Inspector extension** before sending. The opt-in can be revoked in the popup. Preview domains and localhost pages are intentionally not trusted.

## Safety and limits

- Messages are accepted only from top-level https://coders-hub.com and https://www.coders-hub.com pages. No wildcard trust or external runtime listener.
- Only HTTP(S) destinations without embedded username/password are accepted. Local HTTP endpoints are allowed, subject to browser/OS permissions.
- Custom Authorization headers are allowed; browser-managed headers including Cookie, Host and Origin are rejected. Cookies are never automatically attached.
- API request redirects are rejected; explicitly requested read-only GET/HEAD checks may follow redirects.
- One active request per tab (the website queues jobs), 25-second timeout, 5 MiB text body/response cap, 50 MiB binary response cap, at most 100 headers.
- No automatic retry or relay fallback, including after a timeout: a server may have accepted a write even if its response was lost.
- Text API responses and base64-encoded GET/HEAD binary downloads are supported. This is not a raw-socket client: it does not guarantee every header is visible, bypass TLS validation, stream SSE/WebSockets, or support binary/multipart uploads.
- Opt-in grants the trusted site's page scripts access to this capability, including localhost services. Keep that site and extension trusted. No browser can protect this channel from compromised scripts on the allowed origin.
## Website checks and downloads (1.5)

Redirect Chain Analyzer, Bulk URL Status Checker, Web Performance Analyzer, Broken Link Checker and Sitemap Validator run their URL checks through this bridge instead of a server relay. For these read-only GET/HEAD checks the page asks the bridge to follow redirects; each hop is read from the extension's own `webRequest.onBeforeRedirect` events. All other bridge requests keep `redirect: "error"`.

Page/sitemap loading, resource extraction, bulk file downloads and SSL Labs assessment requests also use this bridge. Read-only media, RDAP and URL-prefill helpers try a direct browser read first; only CORS/network failures use the opted-in bridge, never a server. HTTP errors do not trigger retries. SSL/TLS tests use the external public SSL Labs API; the extension does not inspect raw certificates itself. Large files over 50 MiB need a direct browser download, not the bridge.
