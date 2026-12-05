# Gemini Side Bar Chat AI

A Manifest V3 browser extension for Brave and Chrome that embeds `gemini.google.com` natively inside the browser's right-hand Side Panel alongside quick form-capture utilities.

## Features

- **Native Side Panel Integration:** Hosts `gemini.google.com` directly in the browser side panel via `declarativeNetRequest` header rules.
- **Smart Form Cropping (`Capture`):** Captures the visible tab, dynamically subtracts the right side panel's pixel width (accounting for `devicePixelRatio`), and copies the cropped PNG screenshot to the clipboard (with automatic PNG download fallback).
- **Structured Form Field Extraction (`Fields`):** Extracts active page inputs (`input`, `select`, `textarea`), labels, required flags, and page context as formatted JSON + mapping prompt directly to the clipboard (automatically redacting password fields).
- **Compact Scaled Viewport:** Scales the embedded Gemini interface (`0.88`) to keep the chat bar and controls clean and usable in narrow side panel widths.

## Project Structure

```text
gemini-side-bar-chat-ai/
├── manifest.json     # Manifest V3 configuration & permissions
├── rules.json        # declarativeNetRequest rules to allow iframe embedding
├── background.js     # Service worker enabling side panel on action click
├── sidepanel.html    # Side panel layout, toolbar, and scaled iframe container
├── sidepanel.js      # Screenshot cropping, clipboard copy, and DOM field extraction
├── icon.svg          # Extension vector icon
├── README.md         # Project documentation
└── .gitignore        # Git ignore rules
```

## Installation (Developer Mode)

1. Clone or download this repository:
   ```bash
   git clone https://github.com/<YOUR_USERNAME>/gemini-side-bar-chat-ai.git
   ```
2. Open `brave://extensions` (or `chrome://extensions`) in your browser.
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the `gemini-side-bar-chat-ai` directory.
5. Click the **Gemini Side Bar Chat AI** icon in the browser toolbar to open the side panel.

## Usage

1. Open any web page or multi-step form in the main browser tab.
2. Open **Gemini Side Bar Chat AI** in the side panel and sign in to your Google account if prompted.
3. **Capture Form Screenshot:** Click **Capture** in the side panel header, click the Gemini chat input box, and press `Ctrl+V` to attach the cropped form view.
4. **Copy Form Fields:** Click **Fields** to copy structured JSON metadata for all visible form fields, then press `Ctrl+V` in the chat box.

## Permissions Explained

- `sidePanel`: Renders the extension UI inside the browser's side panel.
- `declarativeNetRequest`: Strips frame-blocking response headers (`x-frame-options`, `content-security-policy`) for `gemini.google.com` subframes.
- `activeTab` & `tabs`: Captures the visible area of the active form tab.
- `scripting`: Reads form elements (`input`, `select`, `textarea`) from the active tab when **Fields** is clicked.

## License

MIT