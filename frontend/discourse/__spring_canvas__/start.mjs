import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { buildPage } from "./page.mjs";
const PORT = Number(process.env.PORT || 4200);
const MIME = { ".js": "text/javascript", ".json": "application/json", ".wasm": "application/wasm", ".css": "text/css", ".map": "application/json" };
http.createServer(async (req, res) => {
  const u = new URL(req.url, "http://x");
  const f = path.join("dist", decodeURIComponent(u.pathname));
  if (u.pathname !== "/" && fs.existsSync(f) && fs.statSync(f).isFile()) {
    res.writeHead(200, { "content-type": MIME[path.extname(f)] || "application/octet-stream" });
    fs.createReadStream(f).pipe(res);
    return;
  }
  if (u.pathname.startsWith("/svg-sprite/")) { res.writeHead(200, { "content-type": "text/javascript" }); res.end(spriteJs()); return; }
  if (u.pathname.startsWith("/letter_avatar_proxy/") || u.pathname.startsWith("/user_avatar/")) {
    const seg = u.pathname.split("/"); const ch = (seg[4] || "d").toUpperCase().slice(0, 1);
    const hue = (ch.charCodeAt(0) * 47) % 360;
    res.writeHead(200, { "content-type": "image/svg+xml" });
    res.end('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect width="120" height="120" fill="hsl(' + hue + ',45%,45%)"/><text x="60" y="78" font-size="56" text-anchor="middle" fill="#fff" font-family="sans-serif">' + ch + '</text></svg>');
    return;
  }
  const pub = path.join(path.resolve(process.cwd(), "../.."), "public", decodeURIComponent(u.pathname));
  if (u.pathname !== "/" && fs.existsSync(pub) && fs.statSync(pub).isFile()) {
    res.writeHead(200, { "content-type": { ".png": "image/png", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".ico": "image/x-icon" }[path.extname(pub)] || "application/octet-stream" });
    fs.createReadStream(pub).pipe(res);
    return;
  }
  const accept = req.headers["accept"] || "";
  if (req.method === "GET" && (u.pathname === "/" || accept.includes("text/html"))) {
    try {
      const html = await buildPage(req.headers.host || "localhost");
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(html);
    } catch (e) {
      res.writeHead(200, { "content-type": "text/html" });
      res.end("<html><body>building: " + String(e?.message || e) + "</body></html>");
    }
    return;
  }
  res.writeHead(404, { "content-type": "application/json" });
  res.end("{}");
}).listen(PORT, "127.0.0.1");
await import("../rolldown.mjs");

let spriteCache;
function spriteJs() {
  if (spriteCache) return spriteCache;
  const pnpm = path.join(path.resolve(process.cwd(), "../.."), "node_modules/.pnpm");
  const d = fs.readdirSync(pnpm).find((n) => n.startsWith("@fortawesome+fontawesome-free@"));
  const base = path.join(pnpm, d, "node_modules/@fortawesome/fontawesome-free/sprites");
  let out = "";
  for (const [f, pre] of [["solid", ""], ["regular", "far-"], ["brands", "fab-"]]) {
    const txt = fs.readFileSync(path.join(base, f + ".svg"), "utf8");
    const symbols = txt.match(/<symbol[\s\S]*?<\/symbol>/g) || [];
    out += symbols.map((x) => x.replace(/^<symbol id="/, '<symbol id="' + pre)).join("");
  }
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" style="display:none">' + out + "</svg>";
  spriteCache = "window.__svg_sprite = " + JSON.stringify(svg) + ";";
  return spriteCache;
}
