const captureImgBtn = document.getElementById("captureImgBtn")
const captureTextBtn = document.getElementById("captureTextBtn")
const statusEl = document.getElementById("status")

function setBusy(busy, msg) {
  captureImgBtn.disabled = busy
  captureTextBtn.disabled = busy
  if (msg) statusEl.textContent = msg
}

async function getNormalActiveTab() {
  const normalWindows = await chrome.windows.getAll({
    populate: true,
    windowTypes: ["normal"]
  })

  for (const win of normalWindows) {
    const activeTab = (win.tabs || []).find(
      (t) =>
        t.active &&
        t.url &&
        !t.url.startsWith("chrome://") &&
        !t.url.startsWith("chrome-extension://") &&
        !t.url.startsWith("brave://") &&
        !t.url.startsWith("edge://")
    )
    if (activeTab) {
      return { winId: win.id, tab: activeTab }
    }
  }
  return null
}

async function cropExcludingRightSidePanel(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const panelCssWidth = document.documentElement.clientWidth || 380
      const dpr = window.devicePixelRatio || 1
      const panelPxWidth = Math.round(panelCssWidth * dpr)

      const cropWidth = Math.max(120, img.width - panelPxWidth)
      const cropHeight = img.height

      const canvas = document.createElement("canvas")
      canvas.width = cropWidth
      canvas.height = cropHeight

      const ctx = canvas.getContext("2d")
      ctx.drawImage(
        img,
        0,
        0,
        cropWidth,
        cropHeight,
        0,
        0,
        cropWidth,
        cropHeight
      )

      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error("Canvas PNG conversion failed."))
          return
        }
        resolve({ blob, dataUrl: canvas.toDataURL("image/png") })
      }, "image/png")
    }
    img.onerror = () => reject(new Error("Screenshot decode failed."))
    img.src = dataUrl
  })
}

captureImgBtn.addEventListener("click", async () => {
  setBusy(true, "Capturing...")
  try {
    const found = await getNormalActiveTab()
    if (!found) {
      setBusy(false, "Open a web form tab first.")
      return
    }

    const rawDataUrl = await chrome.tabs.captureVisibleTab(found.winId, {
      format: "png"
    })
    const { blob, dataUrl } = await cropExcludingRightSidePanel(rawDataUrl)

    try {
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": blob })
      ])
      setBusy(false, "Image copied - Ctrl+V")
    } catch {
      const a = document.createElement("a")
      a.href = dataUrl
      a.download = `formlens-${Date.now()}.png`
      a.click()
      setBusy(false, "Saved PNG fallback.")
    }
  } catch (err) {
    setBusy(false, `Error: ${err.message}`)
  }
})

captureTextBtn.addEventListener("click", async () => {
  setBusy(true, "Reading fields...")
  try {
    const found = await getNormalActiveTab()
    if (!found) {
      setBusy(false, "Open a web form tab first.")
      return
    }

    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: found.tab.id },
      func: () => {
        const fields = Array.from(
          document.querySelectorAll("input, select, textarea")
        )
          .filter((el) => el.type !== "hidden")
          .map((el) => ({
            tag: el.tagName.toLowerCase(),
            type: el.type || "",
            label:
              el.labels?.[0]?.innerText?.trim() ||
              el.placeholder ||
              el.name ||
              el.id ||
              "",
            required:
              el.required || el.getAttribute("aria-required") === "true",
            value: el.type === "password" ? "[REDACTED]" : el.value || ""
          }))
        return {
          url: location.href,
          title: document.title,
          text: document.body.innerText.slice(0, 4000),
          fields
        }
      }
    })

    const payload = [
      "Map ONLY the current page fields. Flag required (*) fields and validation errors first.",
      JSON.stringify(result, null, 2)
    ].join("\n\n")

    await navigator.clipboard.writeText(payload)
    setBusy(false, `Copied ${result.fields.length} fields`)
  } catch (err) {
    setBusy(false, `Error: ${err.message}`)
  }
})
