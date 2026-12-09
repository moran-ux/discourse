const fs = require("fs");
let p = fs.readFileSync("__spring_canvas__/page.mjs", "utf8");
p = p.replace("<discourse-assets-stylesheets></discourse-assets-stylesheets>", "<discourse-assets-stylesheets><style>${fs.readFileSync('__spring_canvas__/preview.css','utf8')}</style></discourse-assets-stylesheets>");
fs.writeFileSync("__spring_canvas__/page.mjs", p);
