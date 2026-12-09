import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
const ROOT = path.resolve(process.cwd(), "../..");
let cache;
async function loadYaml() {
  const pnpm = path.join(ROOT, "node_modules/.pnpm");
  const d = fs.readdirSync(pnpm).filter((n) => n.startsWith("js-yaml@")).sort().pop();
  const req = createRequire(path.join(pnpm, d, "node_modules/x.js"));
  return req("js-yaml");
}
async function data() {
  if (cache) return cache;
  const yaml = await loadYaml();
  const settings = {};
  const sy = yaml.load(fs.readFileSync(path.join(ROOT, "config/site_settings.yml"), "utf8"));
  for (const cat of Object.values(sy)) {
    if (!cat || typeof cat !== "object") continue;
    for (const [k, v] of Object.entries(cat)) {
      if (v && typeof v === "object" && v.client) {
        let d = v.default;
        if (typeof d === "string" && d.includes("<%")) continue;
        if (d === undefined) d = "";
        settings[k] = d;
      }
    }
  }
  Object.assign(settings, {
    title: "Discourse Community", site_description: "A place to talk about everything",
    site_logo_url: "", site_logo_small_url: "", site_mobile_logo_url: "", site_favicon_url: "",
    login_required: false, enable_welcome_banner: false, top_menu: "latest|new|unread|top|categories",
    anon_polling_interval: 30000, default_locale: "en",
  });
  const tl = path.join(process.cwd(), "tests/fixtures");
  const imp = async (n) => (await import(pathToFileURL(path.join(tl, n)).href)).default;
  const site = (await imp("site-fixtures.js"))["site.json"].site;
  const disc = await imp("discovery-fixtures.js");
  const en = yaml.load(fs.readFileSync(path.join(ROOT, "config/locales/client.en.yml"), "utf8")).en;
  const translations = { en: { js: en.js } };
  cache = { settings, site, latest: disc["/latest.json"], translations };
  return cache;
}
const esc = (s) => s.replace(/</g, "\\u003c");
export async function buildPage(host) {
  const m = JSON.parse(fs.readFileSync("dist/manifest/manifest.json", "utf8"));
  const d = await data();
  const origin = "http://" + host;
  const imports = {};
  for (const [stable, real] of Object.entries(m.importMap || {})) imports["/" + stable] = "/" + real;
  const entry = "/" + m.entrypoints.discourse;
  const preloaded = {
    siteSettings: d.settings, site: d.site, customEmoji: [], banner: {}, customHTML: {},
    topic_list: d.latest, themeSiteSettingOverrides: {}, visiblePlugins: [], activatedThemes: {},
  };
  const pre = {};
  for (const [k, v] of Object.entries(preloaded)) pre[k] = JSON.stringify(v);
  const cfg = { modulePrefix: "discourse", environment: "production", rootURL: "/", locationType: "history",
    EmberENV: { FEATURES: {}, EXTEND_PROTOTYPES: false }, APP: { name: "discourse", version: "0.0.0 preview" } };
  const setup = { "data-cdn": "", "data-base-url": origin, "data-base-uri": "", "data-environment": "production",
    "data-letter-avatar-version": "v1", "data-service-worker-url": "service-worker.js", "data-default-locale": "en",
    "data-asset-version": "preview", "data-disable-custom-css": "false", "data-highlight-js-path": "/assets/hljs.js",
    "data-svg-sprite-path": "/svg-sprite/preview.js", "data-color-scheme-is-dark": "false",
    "data-user-color-scheme-id": "-1", "data-user-dark-scheme-id": "-1", "data-is-staff": "false" };
  const attrs = Object.entries(setup).map(([k, v]) => `${k}="${v}"`).join(" ");
  const loc = `window._discourse_locale_data = window._discourse_locale_data || {};
const L = window._discourse_locale_data; L.translations = ${esc(JSON.stringify(d.translations))}; L.locale = "en";
L.configureMoment = function(){}; L.messageFormatData = function(){ return {}; };`;
  return `<!DOCTYPE html><html lang="en" class="desktop-view not-mobile-device text-size-normal anon"><head><meta charset="utf-8"><title>Discourse Community</title>
<meta name="description" content="A place to talk about everything"><meta name="discourse_current_homepage" content="latest">
<meta name="viewport" content="width=device-width, initial-scale=1.0, minimum-scale=1.0, viewport-fit=cover">
<script type="importmap">${esc(JSON.stringify({ imports }))}</script>
<script>window.EmberENV = window.EmberENV || {}; window.EmberENV._DEFAULT_ASYNC_OBSERVERS = true;</script>
<script>${loc}</script>
<meta id="data-discourse-setup" ${attrs}>
<meta name="discourse/config/environment" content="${encodeURIComponent(JSON.stringify(cfg))}" />
</head><body class="anon"><discourse-assets><discourse-assets-stylesheets><style>${fs.readFileSync('__spring_canvas__/preview.css','utf8')}</style></discourse-assets-stylesheets><discourse-assets-json>
<script type="application/json" id="data-preloaded">${esc(JSON.stringify(pre))}</script></discourse-assets-json><discourse-assets-icons></discourse-assets-icons></discourse-assets>
<section id="main"></section>
<script type="module" src="${entry}" data-discourse-entrypoint="discourse"></script></body></html>`;
}
