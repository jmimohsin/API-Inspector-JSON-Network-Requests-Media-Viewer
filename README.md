# API Inspector

<p align="center">
  <img src="assets/icon.png" alt="API Inspector" width="128" height="128">
</p>

<p align="center">
  <strong>Inspect, replay, and debug every API request a website makes.</strong>
</p>

<p align="center">
  A lightweight browser extension by <a href="https://coders-hub.com">Coders Hub</a> for developers, testers, and anyone who needs to inspect network requests directly from the browser.
</p>

<p align="center">
  <a href="https://chromewebstore.google.com/detail/api-inspector-%E2%80%94-json-netw/fglejhbaleepdejpcijheilfemimfieh">Chrome</a> ·
  <a href="https://microsoftedge.microsoft.com/addons/detail/api-inspector-%E2%80%94-json-net/omjoflbjpielnimahlhiogeeibecfgkl">Microsoft Edge</a> ·
  <a href="https://addons.mozilla.org/en-US/firefox/addon/api-inspector-network-viewer/">Firefox</a> ·
  <a href="https://github.com/jmimohsin/api-inspector">GitHub</a> ·
  <a href="https://coders-hub.com/extensions/api-inspector">Coders Hub</a>
</p>

---

## What is API Inspector?

**API Inspector** watches the webpage you are using and lists the API calls and media resources it loads.

Instead of opening DevTools and searching through network requests manually, you can inspect requests, view responses in the appropriate format, replay requests with your own headers or body, copy requests as cURL, export the complete capture as a HAR file, and open detected media resources in Coders Hub tools.

No account or API key is required.

## Features

### Inspect Network Requests

See the API and network requests made by a webpage, including:

- **Fetch**
- **XHR**
- **WebSocket**

Each request can be inspected with its HTTP method and status code.

### Filter Captured Requests

Filter the captured traffic to focus on the type of resource you need:

- JSON
- Documents
- Media
- Other

Document responses can include formats such as XML, HTML, and CSV.

### View Responses

Open supported responses in the appropriate Coders Hub tool:

- **JSON Viewer** — view JSON responses as an expandable tree.
- **XML Formatter & Validator** — format and validate XML, RSS, and Atom responses.
- **HTML Viewer** — preview HTML with separate HTML, CSS, and JavaScript tabs.
- **CSV Viewer & Editor** — view CSV data as a sortable and filterable table.

### Replay Requests

Send a captured request to the **HTTP Request Builder** and replay it with your own:

- Headers
- Request body

This makes it easier to test how an endpoint behaves with modified request data.

### Copy as cURL

Copy any captured request as a cURL command, or copy its plain URL.

### Inspect Media Resources

API Inspector can identify media resources loaded by a webpage.

- Images can be opened directly in the browser.
- Video, audio, and streaming URLs can be opened in the **Coders Hub Online Media Player**.
- Other resources can be opened in the browser or sent to the **HTTP Request Builder**.

### Export HAR

Export the complete captured network activity as a `.har` file for later inspection or analysis.

## Coders Hub Integrations

API Inspector connects captured resources with relevant Coders Hub tools.

| Tool | Purpose |
| --- | --- |
| [JSON Viewer](https://coders-hub.com/tools/json/json-viewer) | Open JSON API responses as an expandable tree. |
| [HTTP Request Builder](https://coders-hub.com/tools/api/http-request-builder) | Replay requests with custom headers and request body. |
| [Online Media Player](https://coders-hub.com/tools/video/online-video-player) | Play detected video, audio, and streaming URLs. |
| [cURL Parser](https://coders-hub.com/tools/api/curl-parser) | Convert copied cURL commands into readable code. |
| [XML Formatter & Validator](https://coders-hub.com/tools/xml/xml-formatter) | Format and validate XML, RSS, and Atom responses. |
| [HTML Viewer](https://coders-hub.com/tools/html/html-viewer) | Preview HTML with separate HTML, CSS, and JavaScript tabs. |
| [CSV Viewer & Editor](https://coders-hub.com/tools/csv/csv-viewer) | View CSV files as sortable and filterable tables. |

## How to Use

1. Install API Inspector.
2. Open any website.
3. Use the website normally so that its requests are loaded.
4. Click the **API Inspector** extension icon.
5. Browse the captured requests.
6. Filter the list if needed.
7. Open a response in the appropriate Coders Hub tool, replay a request, copy it as cURL, or export the capture as HAR.

## Installation

### Chrome

[Install API Inspector from the Chrome Web Store](https://chromewebstore.google.com/detail/api-inspector-%E2%80%94-json-netw/fglejhbaleepdejpcijheilfemimfieh)

### Microsoft Edge

[Install API Inspector from Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/api-inspector-%E2%80%94-json-net/omjoflbjpielnimahlhiogeeibecfgkl)

### Firefox

[Install API Inspector from Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/api-inspector-network-viewer/)

### From Source

The source code is available on GitHub:

[API Inspector on GitHub](https://github.com/jmimohsin/api-inspector)

To load the extension locally in a Chromium-based browser:

1. Download or clone the repository.
2. Open:

```text
chrome://extensions
```

3. Enable **Developer mode**.
4. Click **Load unpacked**.
5. Select the extension directory.
6. Open a website and click the API Inspector icon.

The extension does not require a build step or bundler for local development.

## Browser Support

API Inspector is available for the following browsers:

| Browser | Availability |
| --- | --- |
| Chrome | [Chrome Web Store](https://chromewebstore.google.com/detail/api-inspector-%E2%80%94-json-netw/fglejhbaleepdejpcijheilfemimfieh) |
| Microsoft Edge | [Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/api-inspector-%E2%80%94-json-net/omjoflbjpielnimahlhiogeeibecfgkl) |
| Firefox | [Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/api-inspector-network-viewer/) |
| Brave | Supported from source |
| Opera | Supported from source |
| Arc | Supported from source |

For the latest installation options, see the [API Inspector page on Coders Hub](https://coders-hub.com/extensions/api-inspector).

## Privacy

Captured requests stay in the extension's memory for the current tab.

- Captured requests are cleared when the page reloads.
- Captured requests are cleared when the tab closes.
- Request headers, cookies, and tokens are not stored.
- Captured request data is not sent to a server.
- A link only leaves your browser when you explicitly choose to open it in a Coders Hub tool.

API Inspector is intended to help you inspect the traffic generated by the pages you are using without maintaining a server-side collection of captured requests.

## Development

The extension uses standard HTML, CSS, and JavaScript.

### Project Structure

```text
api-inspector/
├── assets/
├── popup.html
├── popup.js
├── popup.css
├── background.js
├── manifest.json
├── firefox/
│   └── manifest.json
└── README.md
```

The project structure may change as development continues.

## Support the Project

If API Inspector is useful to you:

- ⭐ Star the repository
- 🍴 Fork the project
- 🐛 Report bugs
- 💡 Suggest improvements
- 🤝 Contribute code

You can also support Coders Hub:

[Support Coders Hub](https://coders-hub.com/support)

---

<p align="center">
  Built with ❤️ by <a href="https://coders-hub.com">Coders Hub</a>
</p>
