import { createServer } from "node:http";
import { pathToFileURL } from "node:url";

const UPSTREAM_BASE = "https://lumiying.com";
const VERSION = "1.0.0";
const MAX_BODY_BYTES = 1024 * 1024;
const GENERATION_ID_RE = /^[A-Za-z0-9_-]{4,128}$/;

function resolveApiKey(req) {
  const headerKey = String(req.headers["x-lumiying-api-key"] || "").trim();
  if (headerKey) return headerKey;
  return String(process.env.LUMIYING_API_KEY || "").trim();
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store",
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error("Request payload too large."), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf-8").trim();
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(Object.assign(new Error("Invalid JSON body."), { status: 400 }));
      }
    });
    req.on("error", reject);
  });
}

async function proxyUpstream(req, res, { method, path, body }) {
  const apiKey = resolveApiKey(req);
  if (!apiKey) {
    return sendJson(res, 401, {
      error: {
        code: "MISSING_API_KEY",
        message:
          "Set LUMIYING_API_KEY on the server or enter your LumiYing API key in the top bar (https://lumiying.com/account?tab=api-keys).",
      },
    });
  }

  const headers = {
    Accept: "application/json",
    Authorization: `Bearer ${apiKey}`,
    "User-Agent": `lumiying-studio-starter/${VERSION}`,
  };
  let encodedBody;
  if (body !== undefined) {
    encodedBody = JSON.stringify(body);
    headers["Content-Type"] = "application/json";
  }

  try {
    const upstream = await fetch(`${UPSTREAM_BASE}${path}`, {
      method,
      headers,
      body: encodedBody,
      redirect: "manual",
      signal: AbortSignal.timeout(30_000),
    });
    const text = await upstream.text();
    let parsed;
    try {
      parsed = text ? JSON.parse(text) : {};
    } catch {
      parsed = { error: { message: `Unexpected upstream response (HTTP ${upstream.status}).` } };
    }
    return sendJson(res, upstream.status, parsed);
  } catch (err) {
    return sendJson(res, 502, {
      error: {
        code: "UPSTREAM_UNREACHABLE",
        message: err instanceof Error ? err.message : "Could not reach LumiYing API.",
      },
    });
  }
}

export function renderHtml({ hasServerKey }) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>LumiYing Studio Starter — Self-Hosted AI Image &amp; Video Generator</title>
  <style>
    :root {
      --bg: #090b10;
      --surface: #111520;
      --surface-2: #171c2b;
      --border: #252c40;
      --text: #f3f6fc;
      --muted: #98a4be;
      --accent: #00cae0;
      --accent-dark: #00343b;
      --danger: #f87171;
      --ok: #34d399;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif;
      background: radial-gradient(circle at top, #121b2e 0%, var(--bg) 55%);
      color: var(--text);
      min-height: 100vh;
      line-height: 1.5;
    }
    a { color: var(--accent); text-decoration: none; }
    a:hover { text-decoration: underline; }
    .wrap { max-width: 960px; margin: 0 auto; padding: 24px 16px 56px; }
    header {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
      gap: 12px; padding-bottom: 18px; border-bottom: 1px solid var(--border);
    }
    .brand { display: flex; align-items: center; gap: 10px; font-weight: 700; font-size: 18px; }
    .badge {
      font-size: 12px; padding: 3px 9px; border-radius: 999px;
      background: rgba(0, 202, 224, 0.14); color: var(--accent); border: 1px solid rgba(0, 202, 224, 0.35);
    }
    .nav { display: flex; flex-wrap: wrap; gap: 14px; font-size: 13px; color: var(--muted); }
    .nav a { color: var(--muted); }
    .nav a:hover { color: var(--text); }
    .card {
      margin-top: 20px; background: var(--surface); border: 1px solid var(--border);
      border-radius: 14px; padding: 20px;
    }
    .row { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; }
    label { display: block; font-size: 12px; color: var(--muted); margin-bottom: 6px; font-weight: 600; }
    input, select, textarea {
      width: 100%; background: var(--surface-2); color: var(--text);
      border: 1px solid var(--border); border-radius: 10px; padding: 10px 12px;
      font-size: 14px; font-family: inherit;
    }
    textarea { min-height: 96px; resize: vertical; }
    input:focus, select:focus, textarea:focus { outline: 2px solid rgba(0, 202, 224, 0.45); border-color: var(--accent); }
    .tabs { display: inline-flex; background: var(--surface-2); padding: 4px; border-radius: 10px; border: 1px solid var(--border); margin-bottom: 14px; }
    .tab {
      border: 0; background: transparent; color: var(--muted); padding: 7px 14px;
      border-radius: 7px; font-weight: 600; cursor: pointer; font-size: 13px;
    }
    .tab.active { background: var(--accent); color: var(--accent-dark); }
    .actions { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-top: 14px; }
    button.primary {
      background: var(--accent); color: var(--accent-dark); border: 0;
      border-radius: 10px; padding: 11px 18px; font-weight: 700; font-size: 14px; cursor: pointer;
    }
    button.primary:disabled { opacity: 0.55; cursor: not-allowed; }
    button.secondary {
      background: var(--surface-2); color: var(--text); border: 1px solid var(--border);
      border-radius: 10px; padding: 10px 14px; font-weight: 600; font-size: 13px; cursor: pointer;
    }
    .status { font-size: 13px; color: var(--muted); }
    .status.error { color: var(--danger); }
    .status.ok { color: var(--ok); }
    .outputs { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 14px; margin-top: 16px; }
    .outputs img, .outputs video { width: 100%; border-radius: 10px; border: 1px solid var(--border); background: #000; }
    footer {
      margin-top: 32px; padding-top: 16px; border-top: 1px solid var(--border);
      display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px;
      font-size: 12px; color: var(--muted);
    }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <div class="brand">
        <span>LumiYing Studio Starter</span>
        <span class="badge">Self-Hosted · REST API v1</span>
      </div>
      <nav class="nav">
        <a href="https://lumiying.com" target="_blank" rel="noopener noreferrer">Studio</a>
        <a href="https://lumiying.com/models" target="_blank" rel="noopener noreferrer">Models</a>
        <a href="https://lumiying.com/api/docs" target="_blank" rel="noopener noreferrer">API Docs</a>
        <a href="https://lumiying.com/mcp" target="_blank" rel="noopener noreferrer">Remote MCP</a>
        <a href="https://lumiying.com/account?tab=api-keys" target="_blank" rel="noopener noreferrer">Get API Key</a>
      </nav>
    </header>

    <section class="card">
      <div class="row" style="align-items:end">
        <div>
          <label for="apiKey">LumiYing API Key ${hasServerKey ? "(server key configured — leave blank to use it)" : "(required: Pro / Ultra plan)"}</label>
          <input id="apiKey" type="password" placeholder="${hasServerKey ? "Using server LUMIYING_API_KEY" : "lm_live_..."}" autocomplete="off" />
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <button id="connectBtn" class="secondary" type="button">Load Models &amp; Balance</button>
          <span id="balanceBadge" class="status">${hasServerKey ? "Ready (server key set)" : "Not connected"}</span>
        </div>
      </div>
    </section>

    <section class="card">
      <div class="tabs" role="tablist">
        <button class="tab active" data-mode="image" type="button">Image Generation</button>
        <button class="tab" data-mode="video" type="button">Video Generation</button>
      </div>

      <div class="row">
        <div>
          <label for="modelSelect">Model</label>
          <select id="modelSelect"><option value="">Click "Load Models & Balance" first</option></select>
        </div>
        <div>
          <label for="aspectSelect">Aspect Ratio</label>
          <select id="aspectSelect">
            <option value="16:9">16:9</option>
            <option value="1:1">1:1</option>
            <option value="9:16">9:16</option>
            <option value="4:3">4:3</option>
            <option value="3:4">3:4</option>
          </select>
        </div>
        <div>
          <label for="resolutionSelect">Resolution</label>
          <select id="resolutionSelect"><option value="">Model default</option></select>
        </div>
        <div id="durationWrap" style="display:none">
          <label for="durationInput">Duration (seconds)</label>
          <input id="durationInput" type="number" min="2" max="45" placeholder="Default" />
        </div>
      </div>

      <div style="margin-top:12px">
        <label for="promptInput">Prompt</label>
        <textarea id="promptInput" placeholder="Describe your image or video scene..."></textarea>
      </div>

      <div id="startFrameWrap" style="margin-top:12px;display:none">
        <label for="startImageInput">Optional Start Frame URL (must be on https://cdn.lumiying.com)</label>
        <input id="startImageInput" type="url" placeholder="https://cdn.lumiying.com/..." />
      </div>

      <div class="actions">
        <button id="generateBtn" class="primary" type="button">Generate</button>
        <span id="jobStatus" class="status">Idle</span>
      </div>

      <div id="outputs" class="outputs"></div>
    </section>

    <footer>
      <span>Powered by <a href="https://lumiying.com" target="_blank" rel="noopener noreferrer">LumiYing — The Agentic Creative Studio</a></span>
      <span><a href="https://github.com/lumiying/lumiying-studio-starter" target="_blank" rel="noopener noreferrer">Open-Source Starter (MIT)</a> · <a href="https://lumiying.com/pricing" target="_blank" rel="noopener noreferrer">Pricing</a></span>
    </footer>
  </div>

  <script>
    const state = { mode: "image", models: [], pollTimer: null };
    const $ = (id) => document.getElementById(id);

    function authHeaders() {
      const key = $("apiKey").value.trim();
      return key ? { "x-lumiying-api-key": key } : {};
    }

    function setStatus(text, kind = "") {
      const el = $("jobStatus");
      el.textContent = text;
      el.className = "status" + (kind ? " " + kind : "");
    }

    function populateModels() {
      const filtered = state.models.filter((m) => m.mode === state.mode);
      const sel = $("modelSelect");
      sel.innerHTML = "";
      if (!filtered.length) {
        const opt = document.createElement("option");
        opt.value = "";
        opt.textContent = "Connect API key to load live models";
        sel.appendChild(opt);
        return;
      }
      for (const m of filtered) {
        const opt = document.createElement("option");
        opt.value = m.id;
        opt.textContent = m.name + " (" + m.id + ")";
        sel.appendChild(opt);
      }
      populateModelOptions();
    }

    function populateModelOptions() {
      const model = state.models.find((m) => m.id === $("modelSelect").value);
      const resSel = $("resolutionSelect");
      resSel.innerHTML = '<option value="">Model default</option>';
      if (model && Array.isArray(model.resolutions)) {
        for (const r of model.resolutions) {
          const opt = document.createElement("option");
          opt.value = r;
          opt.textContent = r;
          resSel.appendChild(opt);
        }
      }
      if (model && Array.isArray(model.aspectRatios) && model.aspectRatios.length) {
        const arSel = $("aspectSelect");
        arSel.innerHTML = "";
        for (const ar of model.aspectRatios) {
          const opt = document.createElement("option");
          opt.value = ar;
          opt.textContent = ar;
          arSel.appendChild(opt);
        }
      }
    }

    async function loadAccount() {
      $("balanceBadge").textContent = "Connecting...";
      $("balanceBadge").className = "status";
      try {
        const [creditsRes, modelsRes] = await Promise.all([
          fetch("/api/credits", { headers: authHeaders() }),
          fetch("/api/models", { headers: authHeaders() }),
        ]);
        const credits = await creditsRes.json();
        const models = await modelsRes.json();
        if (!creditsRes.ok) throw new Error(credits?.error?.message || "HTTP " + creditsRes.status);
        if (!modelsRes.ok) throw new Error(models?.error?.message || "HTTP " + modelsRes.status);
        state.models = models?.data?.models || [];
        populateModels();
        const c = credits?.data || {};
        $("balanceBadge").textContent = "Balance: " + c.balance + " credits (" + (c.tier || "paid") + ")";
        $("balanceBadge").className = "status ok";
      } catch (err) {
        $("balanceBadge").textContent = err.message;
        $("balanceBadge").className = "status error";
      }
    }

    function renderOutputs(record) {
      const box = $("outputs");
      box.innerHTML = "";
      for (const item of record.items || []) {
        if (!item.outputUrl) continue;
        const wrap = document.createElement("div");
        if (record.mode === "video") {
          const v = document.createElement("video");
          v.src = item.outputUrl;
          v.controls = true;
          v.playsInline = true;
          wrap.appendChild(v);
        } else {
          const img = document.createElement("img");
          img.src = item.outputUrl;
          img.alt = "Generated result";
          wrap.appendChild(img);
        }
        const link = document.createElement("a");
        link.href = item.outputUrl;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "Open output URL";
        link.style.display = "inline-block";
        link.style.marginTop = "6px";
        link.style.fontSize = "12px";
        wrap.appendChild(link);
        box.appendChild(wrap);
      }
    }

    async function pollJob(id, mode) {
      try {
        const res = await fetch("/api/generations/" + encodeURIComponent(id), { headers: authHeaders() });
        const json = await res.json();
        if (!res.ok) throw new Error(json?.error?.message || "HTTP " + res.status);
        const rec = json.data || {};
        if (rec.status === "completed") {
          setStatus("Completed (" + id + ")", "ok");
          $("generateBtn").disabled = false;
          renderOutputs(rec);
          return;
        }
        if (rec.status === "failed") {
          setStatus("Failed (" + id + ") — credits refunded automatically.", "error");
          $("generateBtn").disabled = false;
          return;
        }
        setStatus("Running (" + rec.status + ") — job " + id + "...");
        state.pollTimer = setTimeout(() => pollJob(id, mode), mode === "video" ? 15000 : 5000);
      } catch (err) {
        setStatus(err.message, "error");
        $("generateBtn").disabled = false;
      }
    }

    async function submitGeneration() {
      if (state.pollTimer) clearTimeout(state.pollTimer);
      const model = $("modelSelect").value;
      const prompt = $("promptInput").value.trim();
      if (!model) return setStatus("Load and pick a model first.", "error");
      if (!prompt) return setStatus("Enter a prompt first.", "error");

      const body = { model, prompt };
      if ($("aspectSelect").value) body.aspectRatio = $("aspectSelect").value;
      if ($("resolutionSelect").value) body.resolution = $("resolutionSelect").value;
      if (state.mode === "video") {
        const dur = Number($("durationInput").value);
        if (dur > 0) body.duration = dur;
        const startUrl = $("startImageInput").value.trim();
        if (startUrl) body.startImageUrl = startUrl;
      }

      $("generateBtn").disabled = true;
      setStatus("Submitting to LumiYing API...");
      try {
        const res = await fetch("/api/generations", {
          method: "POST",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify(body),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json?.error?.message || "HTTP " + res.status);
        const rec = json.data || {};
        setStatus("Queued job " + rec.id + " — polling status...");
        pollJob(rec.id, state.mode);
      } catch (err) {
        setStatus(err.message, "error");
        $("generateBtn").disabled = false;
      }
    }

    document.querySelectorAll(".tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".tab").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.mode = btn.dataset.mode;
        $("durationWrap").style.display = state.mode === "video" ? "block" : "none";
        $("startFrameWrap").style.display = state.mode === "video" ? "block" : "none";
        populateModels();
      });
    });

    $("modelSelect").addEventListener("change", populateModelOptions);
    $("connectBtn").addEventListener("click", loadAccount);
    $("generateBtn").addEventListener("click", submitGeneration);
    if (${hasServerKey ? "true" : "false"}) loadAccount();
  </script>
</body>
</html>`;
}

export function createAppServer() {
  return createServer(async (req, res) => {
    const url = new URL(req.url || "/", "http://127.0.0.1");
    const { pathname, search } = url;

    if (req.method === "GET" && pathname === "/health") {
      return sendJson(res, 200, {
        ok: true,
        service: "lumiying-studio-starter",
        version: VERSION,
      });
    }

    if (req.method === "GET" && pathname === "/") {
      const html = renderHtml({ hasServerKey: Boolean((process.env.LUMIYING_API_KEY || "").trim()) });
      res.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Length": Buffer.byteLength(html),
      });
      res.end(html);
      return;
    }

    if (req.method === "GET" && pathname === "/api/credits") {
      return proxyUpstream(req, res, { method: "GET", path: "/api/v1/credits" });
    }

    if (req.method === "GET" && pathname === "/api/models") {
      return proxyUpstream(req, res, { method: "GET", path: `/api/v1/models${search}` });
    }

    if (req.method === "POST" && pathname === "/api/generations") {
      try {
        const body = await readJsonBody(req);
        return proxyUpstream(req, res, { method: "POST", path: "/api/v1/generations", body });
      } catch (err) {
        return sendJson(res, err?.status || 400, {
          error: { message: err instanceof Error ? err.message : "Invalid request." },
        });
      }
    }

    if (req.method === "GET" && pathname.startsWith("/api/generations/")) {
      const id = decodeURIComponent(pathname.slice("/api/generations/".length));
      if (!GENERATION_ID_RE.test(id)) {
        return sendJson(res, 400, { error: { message: "Invalid generation ID." } });
      }
      return proxyUpstream(req, res, {
        method: "GET",
        path: `/api/v1/generations/${encodeURIComponent(id)}`,
      });
    }

    return sendJson(res, 404, { error: { message: "Not found." } });
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST || "0.0.0.0";
  const server = createAppServer();
  server.listen(port, host, () => {
    console.log(`LumiYing Studio Starter listening on http://${host}:${port}`);
  });
}
