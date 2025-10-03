function waitForSelector(sel, timeout = 10000) {
  return new Promise((resolve, reject) => {
    const found = document.querySelector(sel)
    if (found) return resolve(found)
    const obs = new MutationObserver(() => {
      const el = document.querySelector(sel)
      if (el) {
        obs.disconnect()
        resolve(el)
      }
    })
    obs.observe(document.documentElement, { childList: true, subtree: true })
    setTimeout(() => {
      obs.disconnect()
      reject(new Error("Timeout: " + sel))
    }, timeout)
  })
}

function parseLocaleNumberToString(input) {
  if (!input) return ""
  let s = String(input).trim()
  s = s.replace(/[^\d.,\-\s]/g, "")
  if (!s.includes(",")) {
    const parts = s.split(".")
    if (parts.length === 2 && parts[1].length === 3 && /^\d+$/.test(parts[1])) {
      s = parts[0] + parts[1]
    }
  }
  const lastDot = s.lastIndexOf(".")
  const lastComma = s.lastIndexOf(",")
  let dec = null
  if (lastDot !== -1 && lastComma !== -1) dec = lastDot > lastComma ? "." : ","
  else if (lastComma !== -1) dec = /,\d{1,6}$/.test(s) ? "," : null
  else if (lastDot !== -1) dec = /\.\d{1,6}$/.test(s) ? "." : null
  if (dec) {
    const other = dec === "." ? "," : "."
    s = s.replace(new RegExp("\\s", "g"), "")
    s = s.replace(new RegExp("\\" + other, "g"), "")
    s = s.replace(dec, ".")
  } else {
    s = s.replace(/[\s,]/g, "")
  }
  const n = Number(s)
  return Number.isFinite(n) ? String(n) : ""
}

function selectRows() {
  const candidates = [
    "[data-testid*='positions'] table tbody tr",
    "table[role='grid'] tbody tr",
    "table tbody tr",
    "[data-testid*='positions'] [role='row']",
  ]
  for (const sel of candidates) {
    const rows = Array.from(document.querySelectorAll(sel)).filter((r) =>
      r.querySelector("td, [role='gridcell']")
    )
    if (rows.length > 2) return rows
  }
  return Array.from(document.querySelectorAll("tr")).filter((r) =>
    r.querySelector("td")
  )
}

function extractRow(row) {
  const cells = row.querySelectorAll("[role='gridcell'], td")
  if (!cells.length || cells.length < 8) return null
  const tx = (el) => (el && el.textContent ? el.textContent.trim() : "")

  const instrumentText = tx(cells[0])
  const symbolText = tx(cells[1])

  let name = instrumentText.replace(/^.* on /, "").slice(0, -1)
  if (name.startsWith("BS")) name = name.slice(2)

  let symbol = symbolText.split(/\s*\|\s*/)[0]

  const quantity = parseLocaleNumberToString(tx(cells[3]))
  const priceText = tx(cells[4])
  const price = parseLocaleNumberToString(priceText)
  const totalValue = parseLocaleNumberToString(tx(cells[6]))
  const bep = parseLocaleNumberToString(tx(cells[7]))

  const currency = priceText.match(/[^\d.,\s-]/)?.[0] || ""

  return {
    name: name || "",
    symbol,
    quantity,
    price,
    totalValue,
    bep,
    currency,
  }
}

function buildData() {
  const rows = selectRows()
  const items = []
  for (const r of rows) {
    const item = extractRow(r)
    if (!item) continue
    if (
      (item.name && item.name.length) ||
      (item.symbol && item.symbol.length)
    ) {
      items.push(item)
    }
  }
  return items
}

function downloadJson(data) {
  const pad = (n) => String(n).padStart(2, "0")
  const now = new Date()
  const filename = `degiro-portfolio_${pad(now.getDate())}-${pad(
    now.getMonth() + 1
  )}-${now.getFullYear()}.json`
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  setTimeout(() => {
    URL.revokeObjectURL(url)
    a.remove()
  }, 0)
}

function injectButton() {
  if (document.getElementById("degiro-json-export-btn")) return
  const btn = document.createElement("button")
  btn.id = "degiro-json-export-btn"
  btn.innerHTML = `JSON <svg width="12" height="12" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style="vertical-align: middle; margin-left: 4px;"><path d="M12 10V16M12 16L9 13M12 16L15 13M17 21H7C5.89543 21 5 20.1046 5 19V5C5 3.89543 5.89543 3 7 3H12L19 10V19C19 20.1046 18.1046 21 17 21Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  Object.assign(btn.style, {
    background: "transparent",
    border: "0",
    color: "inherit",
    cursor: "pointer",
    lineHeight: "inherit",
    margin: "0",
    padding: "8px 10px",
    position: "fixed",
    top: "84px",
    right: "20px",
    zIndex: 2147483647,
    fontSize: "12px",
  })
  btn.addEventListener("click", () => downloadJson(buildData()))

  const heading = Array.from(
    document.querySelectorAll("h1,h2,h3,[role='heading']")
  ).find((el) => /portfolio/i.test(el.textContent || ""))
  if (heading && heading.parentElement) {
    const wrap = document.createElement("div")
    wrap.style.display = "inline-block"
    wrap.style.marginLeft = "12px"
    wrap.appendChild(btn)
    heading.parentElement.appendChild(wrap)
    btn.style.position = "relative"
    btn.style.top = "0"
    btn.style.right = "0"
  } else {
    document.body.appendChild(btn)
  }
}

async function init() {
  try {
    await waitForSelector("body", 10000)
    const checkAndInject = () => {
      if (window.location.hash.includes("portfolio")) {
        if (!document.getElementById("degiro-json-export-btn")) injectButton()
      } else {
        const btn = document.getElementById("degiro-json-export-btn")
        if (btn) btn.remove()
      }
    }
    checkAndInject()
    window.addEventListener("hashchange", checkAndInject)
    window.addEventListener("popstate", checkAndInject)
    const obs = new MutationObserver(() => {
      checkAndInject()
    })
    obs.observe(document, { childList: true, subtree: true })
  } catch (e) {
    console.warn("Degiro JSON Exporter init failed", e)
  }
}

init()
