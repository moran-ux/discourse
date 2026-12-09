const fs = require("fs");
let s = fs.readFileSync("__spring_canvas__/start.mjs", "utf8");
const marker = '  const accept = req.headers["accept"] || "";';
const add = `  if (u.pathname.startsWith("/svg-sprite/")) { res.writeHead(200, { "content-type": "text/javascript" }); res.end("/* no sprite */"); return; }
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
`;
if (!s.includes("svg-sprite")) s = s.replace(marker, add + marker);
fs.writeFileSync("__spring_canvas__/start.mjs", s);
