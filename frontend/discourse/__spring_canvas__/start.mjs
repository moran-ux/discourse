import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { root, localeJs } from "./a.mjs";
import { html } from "./b.mjs";
const PORT = parseInt(process.env.PORT || "5199", 10);
import(pathToFileURL(path.join(root, "rolldown.mjs")).href).catch((e) => console.error("rolldown failed", e));
const manifestPath = path.join(root, "dist/manifest/manifest.json");
const statusPath = path.join(root, "dist/manifest/build.json");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function manifest() {
  for (let i = 0; i < 560; i++) {
    try {
      const st = JSON.parse(fs.readFileSync(statusPath, "utf8"));
      if (st.status === "ok" && fs.existsSync(manifestPath)) return JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    } catch {}
    await sleep(500);
  }
  return null;
}
const mime = { ".js": "text/javascript", ".css": "text/css", ".map": "application/json", ".wasm": "application/wasm", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png" };
let stableMap = null;
const js = (res, body = "") => { res.writeHead(200, { "content-type": "text/javascript" }); res.end(body); };
http.createServer(async (req, res) => {
  try {
    const p = new URL(req.url, "http://x").pathname;
    if (p === "/extra-locales/locale.js") return js(res, localeJs);
    if (p.startsWith("/assets/") && !p.endsWith(".css")) {
      const m = await manifest();
      if (!stableMap && m) {
        stableMap = new Map();
        for (const [stable, real] of Object.entries(m.importMap || {})) stableMap.set(path.basename(stable), real);
      }
      let rel = p.slice(1);
      const base = path.basename(rel);
      if (stableMap?.has(base)) rel = stableMap.get(base);
      const file = path.join(root, "dist", rel);
      if (file.startsWith(path.join(root, "dist")) && fs.existsSync(file) && fs.statSync(file).isFile()) {
        res.writeHead(200, { "content-type": mime[path.extname(file)] || "application/octet-stream" });
        return fs.createReadStream(file).pipe(res);
      }
      return js(res, "/* not built */");
    }
    if (p.startsWith("/svg-sprite/") || p.startsWith("/highlight-js/") || p === "/service-worker.js") return js(res);
    if (p.startsWith("/images/")) {
      const f = path.join(root, "../../public", p);
      if (fs.existsSync(f) && fs.statSync(f).isFile()) { res.writeHead(200, { "content-type": mime[path.extname(f)] || "image/png" }); return fs.createReadStream(f).pipe(res); }
    }
    const accept = req.headers.accept || "";
    if (req.method === "GET" && (accept.includes("text/html") || p === "/")) {
      const m = await manifest();
      if (!m) { res.writeHead(503); return res.end("build not ready"); }
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      return res.end(html(m.entrypoints.discourse));
    }
    res.writeHead(404, { "content-type": "application/json" });
    res.end("{}");
  } catch (e) { res.writeHead(500); res.end(String(e)); }
}).listen(PORT, "127.0.0.1", () => console.log("preview shell listening on", PORT));
