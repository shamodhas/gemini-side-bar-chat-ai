const DEFAULT_ZOOM = 0.75
const MIN_ZOOM = 0.5
const MAX_ZOOM = 1.25
const ZOOM_STEP = 0.05
const DEFAULT_CUSTOM_PROMPT = "Explain this clearly in simple terms:"

const geminiFrame = document.getElementById("geminiFrame")
const captureBtn = document.getElementById("captureBtn")
const fieldsBtn = document.getElementById("fieldsBtn")
const zoomOutBtn = document.getElementById("zoomOutBtn")
const zoomInBtn = document.getElementById("zoomInBtn")
const zoomResetBtn = document.getElementById("zoomResetBtn")

const summarizeChip = document.getElementById("summarizeChip")
const pageContextChip = document.getElementById("pageContextChip")
const customChip = document.getElementById("customChip")
const editCustomBtn = document.getElementById("editCustomBtn")
const customPromptBox = document.getElementById("customPromptBox")
const customPromptInput = document.getElementById("customPromptInput")
const saveCustomPromptBtn = document.getElementById("saveCustomPromptBtn")

const toastEl = document.getElementById("toast")

let currentZoom = DEFAULT_ZOOM
let customPromptText = DEFAULT_CUSTOM_PROMPT
let toastTimer = null

function showToast(message) {
  toastEl.textContent = message
  toastEl.classList.add("show")
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toastEl.classList.remove("show")
  }, 2200)
}

function applyZoom(zoomValue, persist = true) {
  const clamped = Math.min(
    MAX_ZOOM,
    Math.max(MIN_ZOOM, Number(zoomValue.toFixed(2)))
  )
  currentZoom = clamped

  geminiFrame.style.transform = `scale(${clamped})`
  geminiFrame.style.width = `${(100 / clamped).toFixed(2)}%`
  geminiFrame.style.height = `${(100 / clamped).toFixed(2)}%`
  zoomResetBtn.textContent = `${Math.round(clamped * 100)}%`

  if (persist && chrome?.storage?.local) {
    chrome.storage.local.set({ sidepanelZoom: clamped })
  }
}

function initSettings() {
  if (chrome?.storage?.local) {
    chrome.storage.local.get(
      ["sidepanelZoom", "customPromptText"],
      (result) => {
        const savedZoom =
          typeof result.sidepanelZoom === "number"
            ? result.sidepanelZoom
            : DEFAULT_ZOOM
        applyZoom(savedZoom, false)

        if (
          typeof result.customPromptText === "string" &&
          result.customPromptText.trim()
        ) {
          customPromptText = result.customPromptText.trim()
        }
        customPromptInput.value = customPromptText
      }
    )
  } else {
    applyZoom(DEFAULT_ZOOM, false)
    customPromptInput.value = customPromptText
  }
}

async function getActiveTab() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true })
  return tabs[0] || null
}

function readPageSelectionAndMeta() {
  const selection = window.getSelection ? window.getSelection().toString() : ""
  const cleanedSelection = selection
    ? selection.replace(/\s+/g, " ").trim()
    : ""
  const bodyText = document.body
    ? document.body.innerText.replace(/\s+/g, " ").trim()
    : ""

  return {
    title: document.title || "",
    url: window.location.href || "",
    selectedText: cleanedSelection,
    pageExcerpt: bodyText.slice(0, 1200)
  }
}

async function getActivePageData() {
  try {
    const tab = await getActiveTab()
    if (!tab || !tab.id || !chrome?.scripting?.executeScript) {
      return {
        title: tab?.title || "",
        url: tab?.url || "",
        selectedText: "",
        pageExcerpt: ""
      }
    }
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: readPageSelectionAndMeta
    })
    return (
      result || {
        title: tab.title || "",
        url: tab.url || "",
        selectedText: "",
        pageExcerpt: ""
      }
    )
  } catch (err) {
    return { title: "", url: "", selectedText: "", pageExcerpt: "" }
  }
}

function formatContextualPrompt(selectedText, instruction) {
  if (selectedText) {
    return `${selectedText} - ${instruction}\n\n`
  }
  return `${instruction}\n\n`
}

async function copyImageBlobToClipboard(blob) {
  if (navigator.clipboard && typeof ClipboardItem !== "undefined") {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })])
    return true
  }
  return false
}

async function handleCapture() {
  try {
    const tab = await getActiveTab()
    if (!tab || !tab.id) {
      showToast("No active tab found")
      return
    }

    const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, {
      format: "png"
    })
    const img = new Image()

    await new Promise((resolve, reject) => {
      img.onload = resolve
      img.onerror = reject
      img.src = dataUrl
    })

    const dpr = window.devicePixelRatio || 1
    const panelWidthCss = document.documentElement.clientWidth || 0
    const cropWidthPx = Math.max(1, Math.round(img.width - panelWidthCss * dpr))
    const cropHeightPx = img.height

    const canvas = document.createElement("canvas")
    canvas.width = cropWidthPx
    canvas.height = cropHeightPx

    const ctx = canvas.getContext("2d")
    ctx.drawImage(
      img,
      0,
      0,
      cropWidthPx,
      cropHeightPx,
      0,
      0,
      cropWidthPx,
      cropHeightPx
    )

    const blob = await new Promise((resolve) =>
      canvas.toBlob(resolve, "image/png")
    )
    if (!blob) {
      showToast("Failed to create image")
      return
    }

    const copied = await copyImageBlobToClipboard(blob)
    if (copied) {
      showToast("Captured! Paste with Ctrl+V")
    } else {
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = "form-capture.png"
      a.click()
      URL.revokeObjectURL(url)
      showToast("Downloaded form-capture.png")
    }
  } catch (err) {
    showToast("Capture failed on this page")
  }
}

function collectPageFields() {
  const isVisible = (el) => {
    const style = window.getComputedStyle(el)
    const rect = el.getBoundingClientRect()
    return (
      style.display !== "none" &&
      style.visibility !== "hidden" &&
      rect.width > 0 &&
      rect.height > 0
    )
  }

  const getLabelText = (el) => {
    if (el.id) {
      const byFor = document.querySelector(`label[for="${CSS.escape(el.id)}"]`)
      if (byFor && byFor.innerText.trim()) return byFor.innerText.trim()
    }
    const parentLabel = el.closest("label")
    if (parentLabel && parentLabel.innerText.trim())
      return parentLabel.innerText.trim()
    return (
      el.getAttribute("aria-label") ||
      el.getAttribute("placeholder") ||
      el.getAttribute("name") ||
      el.id ||
      "unlabeled"
    ).trim()
  }

  const elements = Array.from(
    document.querySelectorAll("input, select, textarea")
  ).filter(isVisible)
  const fields = elements
    .filter((el) => (el.type || "").toLowerCase() !== "password")
    .map((el) => {
      const tag = el.tagName.toLowerCase()
      const type = tag === "input" ? (el.type || "text").toLowerCase() : tag
      const item = {
        label: getLabelText(el),
        name: el.name || null,
        type,
        required: Boolean(
          el.required || el.getAttribute("aria-required") === "true"
        )
      }

      if (tag === "select") {
        item.options = Array.from(el.options).map(
          (opt) => opt.text.trim() || opt.value
        )
      } else if (type === "checkbox" || type === "radio") {
        item.checked = Boolean(el.checked)
      } else if (el.value) {
        item.value = el.value
      }

      return item
    })

  return {
    title: document.title,
    url: window.location.href,
    fieldCount: fields.length,
    fields
  }
}

async function handleFieldsCopy() {
  try {
    const tab = await getActiveTab()
    if (!tab || !tab.id) {
      showToast("No active tab found")
      return
    }

    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: collectPageFields
    })

    const payload = [
      "Extract and map these form fields clearly:",
      JSON.stringify(result, null, 2)
    ].join("\n\n")

    await navigator.clipboard.writeText(payload)
    showToast(`Copied ${result.fieldCount} fields — Paste with Ctrl+V`)
  } catch (err) {
    showToast("Cannot read fields on this page")
  }
}

zoomOutBtn.addEventListener("click", () =>
  applyZoom(currentZoom - ZOOM_STEP, true)
)
zoomInBtn.addEventListener("click", () =>
  applyZoom(currentZoom + ZOOM_STEP, true)
)
zoomResetBtn.addEventListener("click", () => {
  applyZoom(DEFAULT_ZOOM, true)
  showToast(`Zoom reset to ${Math.round(DEFAULT_ZOOM * 100)}%`)
})

summarizeChip.addEventListener("click", async () => {
  try {
    const { selectedText } = await getActivePageData()
    const prompt = formatContextualPrompt(
      selectedText,
      "Summarize the key points of this page clearly in bullet points:"
    )
    await navigator.clipboard.writeText(prompt)
    showToast(
      selectedText
        ? "Copied Summarize with selection — Paste with Ctrl+V"
        : "Copied Summarize prompt — Paste with Ctrl+V"
    )
  } catch (err) {
    showToast("Clipboard copy failed")
  }
})

pageContextChip.addEventListener("click", async () => {
  try {
    const pageData = await getActivePageData()
    const focusText = pageData.selectedText || pageData.pageExcerpt
    const contextBlock = [
      `Page: ${pageData.title || "Untitled"}`,
      pageData.url ? `URL: ${pageData.url}` : "",
      focusText ? `Content:\n${focusText}` : ""
    ]
      .filter(Boolean)
      .join("\n")

    await navigator.clipboard.writeText(`${contextBlock}\n\n`)
    showToast(
      pageData.selectedText
        ? "Copied selection + page context — Paste with Ctrl+V"
        : "Copied page context — Paste with Ctrl+V"
    )
  } catch (err) {
    showToast("Clipboard copy failed")
  }
})

customChip.addEventListener("click", async () => {
  try {
    const { selectedText } = await getActivePageData()
    const prompt = formatContextualPrompt(selectedText, customPromptText)
    await navigator.clipboard.writeText(prompt)
    showToast(
      selectedText
        ? "Copied Custom prompt with selection — Paste with Ctrl+V"
        : "Copied Custom prompt — Paste with Ctrl+V"
    )
  } catch (err) {
    showToast("Clipboard copy failed")
  }
})

editCustomBtn.addEventListener("click", () => {
  customPromptBox.classList.toggle("open")
  if (customPromptBox.classList.contains("open")) {
    customPromptInput.focus()
  }
})

saveCustomPromptBtn.addEventListener("click", () => {
  const nextPrompt = customPromptInput.value.trim()
  if (!nextPrompt) {
    showToast("Enter a prompt first")
    return
  }
  customPromptText = nextPrompt
  if (chrome?.storage?.local) {
    chrome.storage.local.set({ customPromptText })
  }
  customPromptBox.classList.remove("open")
  showToast("Custom prompt saved")
})

captureBtn.addEventListener("click", handleCapture)
fieldsBtn.addEventListener("click", handleFieldsCopy)

initSettings()
