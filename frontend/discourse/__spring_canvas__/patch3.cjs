const fs = require("fs");
let s = fs.readFileSync("__spring_canvas__/start.mjs", "utf8");
s = s.replace('res.end("/* no sprite */");', 'res.end(spriteJs());');
s += `
let spriteCache;
function spriteJs() {
  if (spriteCache) return spriteCache;
  const pnpm = path.join(path.resolve(process.cwd(), "../.."), "node_modules/.pnpm");
  const d = fs.readdirSync(pnpm).find((n) => n.startsWith("@fortawesome+fontawesome-free@"));
  const base = path.join(pnpm, d, "node_modules/@fortawesome/fontawesome-free/sprites");
  let out = "";
  for (const [f, pre] of [["solid", ""], ["regular", "far-"], ["brands", "fab-"]]) {
    const txt = fs.readFileSync(path.join(base, f + ".svg"), "utf8");
    const symbols = txt.match(/<symbol[\\s\\S]*?<\\/symbol>/g) || [];
    out += symbols.map((x) => x.replace(/^<symbol id="/, '<symbol id="' + pre)).join("");
  }
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" style="display:none">' + out + "</svg>";
  spriteCache = "window.__svg_sprite = " + JSON.stringify(svg) + ";";
  return spriteCache;
}
`;
fs.writeFileSync("__spring_canvas__/start.mjs", s);
