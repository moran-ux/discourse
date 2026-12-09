import http from "node:http";
import fs from "node:fs";
import path from "node:path";
const PORT = Number(process.env.PORT || 4200);
http.createServer((req,res)=>{const u=new URL(req.url,"http://x");const f=path.join("dist",u.pathname.replace(/^\/assets\//,""));if(u.pathname!=="/"&&fs.existsSync(f)&&fs.statSync(f).isFile()){res.writeHead(200,{"content-type":f.endsWith(".js")?"text/javascript":f.endsWith(".json")?"application/json":"application/octet-stream"});fs.createReadStream(f).pipe(res);return;}res.writeHead(200,{"content-type":"text/html"});res.end("<html><body>building</body></html>");}).listen(PORT,"127.0.0.1");
await import("../rolldown.mjs");
