<div align="center">
  <img src="./icon.svg" alt="Gemini Side Bar Chat AI Logo" width="84" height="84" />
  <h1>Gemini Side Bar Chat AI</h1>
  <p><strong>Embed Google Gemini natively inside a browser side panel with one-click form cropping & structured field extraction.</strong></p>

  <p>
    <a href="https://developer.chrome.com/docs/extensions/mv3/">
      <img src="https://img.shields.io/badge/Manifest-V3-4285F4?style=flat-square&logo=googlechrome&logoColor=white" alt="Manifest V3" />
    </a>
    <a href="https://microsoftedge.microsoft.com/addons/detail/0RDCKBTPFLMJ">
      <img src="https://img.shields.io/badge/Edge%20Add--ons-In%20Review%20(v2.0.0)-0078D7?style=flat-square&logo=microsoftedge&logoColor=white" alt="Edge Add-ons" />
    </a>
    <img src="https://img.shields.io/badge/JavaScript-ES2023-F7DF1E?style=flat-square&logo=javascript&logoColor=black" alt="JavaScript" />
    <a href="./LICENSE">
      <img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" alt="License: MIT" />
    </a>
  </p>
</div>

---

**Gemini Side Bar Chat AI** is a lightweight **Manifest V3** browser extension for **Microsoft Edge**, **Brave**, and **Google Chrome** that brings `gemini.google.com` into a persistent right-hand side panel—allowing you to chat, analyze forms, crop visual sections, and extract form metadata without switching tabs.

## Preview & Screenshots

| Side Panel Gemini Chat (`75%` Scaled View) | One-Click Form Cropping & Field Extraction |
| :---: | :---: |
| ![Side Panel Preview](./assets/preview-sidepanel.png) | ![Capture & Fields Preview](./assets/preview-capture.png) |

## Key Features

- **Native Side Panel Integration:** Loads `gemini.google.com` directly inside the browser side panel via `declarativeNetRequest` header rules so you can work alongside any active webpage.
- **Scaled Side Panel Viewport:** Defaults to `0.75` (`75%`) zoom scaling with quick zoom controls so chat inputs and responses remain crisp and readable in narrow side panels.
- **Smart Form Cropping (`Capture`):** Captures the visible tab, calculates `devicePixelRatio` and side panel width, crops the left-side webpage view, and copies the PNG directly to your clipboard (with automatic PNG download fallback and in-panel toast alerts).
- **Structured Form Field Extraction (`Fields`):** Extracts visible form elements (`input`, `select`, `textarea`) along with labels, field types, dropdown options, required flags, and page context as formatted JSON + mapping prompt to your clipboard—automatically redacting `password` fields.
- **Privacy-First Architecture:** All actions run strictly on explicit user clicks with zero background scraping, analytics, or external servers.

## Tech Stack & Browser APIs

| Layer | Technology / API | Purpose |
| :--- | :--- | :--- |
| **Extension Core** | Manifest V3 (`manifest.json`) | Service worker lifecycle, declarative rulesets, and scoped permissions |
| **Side Panel Host** | `chrome.sidePanel` API | Renders the persistent right-hand panel alongside active tabs |
| **Frame & Header Rules** | `chrome.declarativeNetRequest` (`rules.json`) | Modifies frame/CSP response headers to embed `gemini.google.com` cleanly |
| **Screen Capture & Crop** | `chrome.tabs.captureVisibleTab` + HTML5 `<canvas>` | Captures viewport, adjusts for `devicePixelRatio`, and crops out the side panel |
| **DOM Inspection** | `chrome.scripting` + `activeTab` | Reads visible form inputs and labels on demand while redacting passwords |
| **Clipboard Transfer** | Async Clipboard API (`navigator.clipboard`) | Copies cropped PNG blobs and structured JSON prompts straight to clipboard |
| **Frontend UI** | Vanilla HTML5, CSS3, ES2023 JavaScript | Fast, zero-dependency side panel toolbar, zoom controls, and toast notifications |

## How It Works

1. **Service Worker (`background.js`):** Configures and opens the browser side panel when the toolbar icon is clicked.
2. **Declarative Rules (`rules.json`):** Applies `declarativeNetRequest` rules so `gemini.google.com` renders smoothly inside the side panel frame.
3. **Side Panel Interface (`sidepanel.html` & `sidepanel.js`):** Manages viewport zoom scaling, toast notifications, canvas screenshot cropping, clipboard writes, and DOM form-field extraction.

## Project Structure

```text
gemini-side-bar-chat-ai/
├── assets/                   # README preview screenshots
│   ├── preview-sidepanel.png
│   └── preview-capture.png
├── manifest.json             # Manifest V3 config, permissions, and host matches
├── rules.json                # declarativeNetRequest rules for side panel embedding
├── background.js             # Service worker handling side panel activation
├── sidepanel.html            # Side panel layout, toolbar, zoom controls, and frame host
├── sidepanel.js              # Viewport scaling, capture/crop, clipboard copy, and DOM extraction
├── icon.svg                  # Extension vector logo
├── README.md                 # Project documentation
└── .gitignore                # Git ignore rules
```

## Installation

### 1. Store Install (No Developer Mode Required)

Once approved on **Microsoft Edge Add-ons** (`v2.0.0` is currently under Microsoft review):

1. Open the extension listing on **Microsoft Edge Add-ons** (Store ID: `0RDCKBTPFLMJ`).
2. Click **Get** to install directly into your browser without enabling **Developer mode**.
3. Click the **Gemini Side Bar Chat AI** icon in the browser toolbar to launch the side panel.

### 2. Local / Unpacked Install (Developer Mode)

> **Note:** Standard Brave and Chrome profiles require **Developer mode** to stay enabled when loading local unpacked extensions.

1. Clone this repository:
   ```bash
   git clone https://github.com/techfunlabs/gemini-side-bar-chat-ai.git
   ```
2. Open `edge://extensions`, `brave://extensions`, or `chrome://extensions`.
3. Enable **Developer mode** in the top corner.
4. Click **Load unpacked** and select the `gemini-side-bar-chat-ai` directory.

## Usage

1. Open any webpage or multi-step form in your main browser tab.
2. Click the **Gemini Side Bar Chat AI** toolbar icon to open the side panel and sign in to your Google account if prompted.
3. Adjust the side panel zoom level (`75%` default) if needed.
4. **Crop Form View:** Click **Capture** in the side panel header, click inside the Gemini prompt box, and press `Ctrl+V` (`Cmd+V` on macOS) to paste the cropped form image.
5. **Copy Form Fields:** Click **Fields** to copy structured JSON form metadata + prompt to your clipboard, then paste it into Gemini.

## Permissions & Privacy

| Permission / Host | Purpose | Trigger |
| :--- | :--- | :--- |
| `sidePanel` | Renders Gemini inside the browser side panel | Opening the side panel |
| `declarativeNetRequest` | Adjusts response headers for embedding Gemini in the side panel | Active declarative ruleset |
| `activeTab` & `tabs` | Captures visible tab area and reads active tab context | User clicks **Capture** or **Fields** |
| `scripting` | Extracts visible form fields (`input`, `select`, `textarea`) from the active tab | User clicks **Fields** |
| `https://gemini.google.com/*`, `https://*.google.com/*`, `<all_urls>` | Loads Gemini in the side panel and inspects the active tab on explicit click | Side panel & on-demand actions |

- **Privacy Guarantee:** User data is never sold, transferred to third parties, or sent to external servers; `password` inputs are automatically excluded/redacted during field extraction.

## Store Metadata

- **Version:** `2.0.0`
- **Category:** Developer Tools
- **Edge Store ID:** `0RDCKBTPFLMJ`

## License

Released under the [MIT License](./LICENSE).