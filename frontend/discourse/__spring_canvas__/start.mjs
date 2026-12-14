import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { root, localeJs } from "./a.mjs";
import { html } from "./b.mjs";
const PORT = parseInt(process.env.PORT || "5199", 10);
import(pathToFileURL(path.join(root, "rolldown.mjs")).href).catch((e) => console.error("rolldown failed", e));
const mf = path.join(root, "dist/manifest/manifest.json");
const bf = path.join(root, "dist/manifest/build.json");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function manifest() {
  for (let i = 0; i < 560; i++) {
    try {
      if (JSON.parse(fs.readFileSync(bf, "utf8")).status === "ok") return JSON.parse(fs.readFileSync(mf, "utf8"));
    } catch {}
    await sleep(500);
  }
  return null;
}
const mime = { ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm", ".svg": "image/svg+xml", ".png": "image/png" };
let stableMap = null;
const send = (res, body, type = "text/javascript", code = 200) => { res.writeHead(code, { "content-type": type }); res.end(body); };
const icons = path.join(root, "../../vendor/assets/svg-icons");
function sprite() {
  const files = ["fontawesome/solid.svg", "fontawesome/regular.svg", "fontawesome/brands.svg", "discourse-additional.svg"];
  const parts = files.map((f) => {
    try { return fs.readFileSync(path.join(icons, f), "utf8").replace(/<\?xml[^>]*\?>/g, "").replace(/<!--[\s\S]*?-->/g, ""); } catch { return ""; }
  });
  return "window.__svg_sprite = " + JSON.stringify(parts.join("\n")) + ";";
}
function file(res, f) {
  res.writeHead(200, { "content-type": mime[path.extname(f)] || "application/octet-stream" });
  fs.createReadStream(f).pipe(res);
}
http.createServer(async (req, res) => {
  try {
    const p = new URL(req.url, "http://x").pathname;
    if (p === "/extra-locales/locale.js") return send(res, localeJs);
    if (p === "/svg-sprite/sprite.js") return send(res, sprite());
    if (p === "/preview-base.css") return file(res, path.join(root, "__spring_canvas__/preview-base.css"));
    if (p.startsWith("/message-bus/")) return send(res, "[]", "application/json");
    if (p.startsWith("/assets/") && !p.endsWith(".css")) {
      const m = await manifest();
      if (!stableMap && m) stableMap = new Map(Object.entries(m.importMap || {}).map(([s, r]) => [path.basename(s), r]));
      let rel = p.slice(1);
      if (stableMap?.has(path.basename(rel))) rel = stableMap.get(path.basename(rel));
      const f = path.join(root, "dist", rel);
      if (f.startsWith(path.join(root, "dist")) && fs.existsSync(f) && fs.statSync(f).isFile()) return file(res, f);
      return send(res, "/* not built */");
    }
    if (p.startsWith("/svg-sprite/") || p.startsWith("/highlight-js/") || p === "/service-worker.js") return send(res, "");
    if (p.startsWith("/images/")) {
      const f = path.join(root, "../../public", p);
      if (fs.existsSync(f) && fs.statSync(f).isFile()) return file(res, f);
    }
    if (req.method === "GET" && ((req.headers.accept || "").includes("text/html") || p === "/")) {
      const m = await manifest();
      if (!m) return send(res, "build not ready", "text/plain", 503);
      return send(res, html(m.entrypoints.discourse), "text/html; charset=utf-8");
    }
    send(res, "{}", "application/json", 404);
  } catch (e) { send(res, String(e), "text/plain", 500); }
}).listen(PORT, "127.0.0.1", () => console.log("preview shell listening on", PORT));
