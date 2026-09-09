# API Inspector

<p align="center">
  <img src="assets/icon.png" alt="API Inspector Logo" width="128" height="128">
</p>

<p align="center">
  <strong>Inspect, replay, and debug every API request a website makes.</strong>
</p>

<p align="center">
  A lightweight browser extension by <a href="https://coders-hub.com">Coders Hub</a> for developers, testers, and API enthusiasts.
</p>

<p align="center">
  <a href="https://github.com/jmimohsin/api-inspector/blob/main/LICENSE">
    <img src="https://img.shields.io/github/license/jmimohsin/api-inspector" alt="License">
  </a>
  <img src="https://img.shields.io/badge/MV3-Chrome%20Extension-blue" alt="Manifest V3">
  <img src="https://img.shields.io/badge/Open%20Source-%E2%9D%A4-blue" alt="Open Source">
  <img src="https://img.shields.io/badge/Made%20by-Coders%20Hub-0A84FF" alt="Coders Hub">
</p>

---

## ✨ What is API Inspector?

API Inspector is an open-source browser extension that watches the current webpage and lists every network request it makes.

Instead of digging through DevTools, you can instantly inspect API responses, replay requests with custom headers, copy requests as cURL, export HAR files, and even open detected media resources in dedicated Coders Hub tools.

**No account. No API key. Just inspect.**

---

## 🚀 Features

* 🌐 Capture **Fetch**, **XHR**, and **WebSocket** requests.
* 📦 View responses in **JSON**, **XML**, **HTML**, **CSV**, or plain text.
* 🔎 Filter requests by **JSON**, **Documents**, **Media**, or **Other**.
* 🔄 Replay HTTP requests with custom headers and request body.
* 💻 Copy requests as **cURL** or copy the original URL.
* 🎬 Detect and open images, videos, audio files, and streaming URLs.
* 📁 Export captured requests as a **HAR** file.
* ⚡ Works directly in the browser with no setup after installation.

---

## 📸 Screenshots

### API Request Inspector

> Add your Chrome Web Store screenshot here.

![API Inspector Screenshot](assets/screenshot-main.png)

### Replay Requests

![Replay Request](assets/screenshot-replay.png)

### JSON Viewer Integration

![JSON Viewer](assets/screenshot-json.png)

---

## 🛠 Built-in Integrations

API Inspector works seamlessly with free tools from **Coders Hub**.

| Tool                 | Description                                                |
| -------------------- | ---------------------------------------------------------- |
| JSON Viewer          | View JSON responses as an expandable tree.                 |
| HTTP Request Builder | Replay captured requests with custom headers and body.     |
| Online Media Player  | Play video, audio, and streaming URLs.                     |
| cURL Parser          | Convert copied cURL commands into readable code.           |
| XML Formatter        | Format and validate XML, RSS, and Atom responses.          |
| HTML Viewer          | Preview HTML with separate HTML, CSS, and JavaScript tabs. |
| CSV Viewer           | View CSV files as sortable and filterable tables.          |

---

## 📦 Installation

### Chrome / Brave / Edge / Arc / Opera

1. Download or clone this repository.

```bash
git clone https://github.com/jmimohsin/api-inspector.git
```

2. Open:

```
chrome://extensions
```

3. Enable **Developer Mode**.

4. Click **Load unpacked**.

5. Select the project folder.

6. Open any website and click the **API Inspector** extension icon.

### Firefox

Firefox support is available through the Firefox-specific manifest.

1. Open:

```
about:debugging
```

2. Click **This Firefox**.

3. Choose **Load Temporary Add-on**.

4. Select the Firefox build.

---

## 🧑‍💻 Development

The extension is built with standard HTML, CSS, and JavaScript using **Manifest V3**.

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

### Run Locally

Simply load the extension as unpacked.

No build tools or bundlers are required.

---

## 🔒 Privacy First

API Inspector is designed with privacy in mind.

* ✅ Requests stay in extension memory for the current tab.
* ✅ Captured data is cleared when the page reloads or closes.
* ✅ Request headers, cookies, and tokens are **never stored**.
* ✅ Nothing is sent to Coders Hub unless **you explicitly open a tool**.

We believe debugging tools should not collect your browsing data.

---

## 🌍 Browser Support

| Browser | Status      |
| ------- | ----------- |
| Chrome  | ✅ Supported |
| Edge    | ✅ Supported |
| Brave   | ✅ Supported |
| Opera   | ✅ Supported |
| Arc     | ✅ Supported |
| Firefox | ✅ Supported |

---

## 🤝 Contributing

Contributions are welcome!

### Ways to contribute

* Report bugs.
* Suggest new features.
* Improve UI/UX.
* Add browser compatibility improvements.
* Improve documentation.
* Submit pull requests.

### Development Workflow

1. Fork the repository.
2. Create a feature branch.

```bash
git checkout -b feature/my-feature
```

3. Commit your changes.

```bash
git commit -m "Add awesome feature"
```

4. Push to GitHub.

```bash
git push origin feature/my-feature
```

5. Open a Pull Request.

---

## 🐛 Found a Bug?

Please open a GitHub Issue with:

* Browser name and version.
* Extension version.
* Steps to reproduce.
* Expected behavior.
* Screenshots (if possible).

---

## ⭐ Support the Project

If API Inspector helps your development workflow:

* ⭐ Star this repository.
* 🍴 Fork it.
* 💬 Share it with other developers.
* ❤️ Sponsor the project to support future development.

You can support my open-source work here:

**https://coders-hub.com/support**

---

## 📜 License

This project is licensed under the **MIT License**.

See the [LICENSE](LICENSE) file for details.

---

<p align="center">
  Built with ❤️ by <a href="https://github.com/jmimohsin">Mohsin</a> • <a href="https://coders-hub.com">Coders Hub</a>
</p>
