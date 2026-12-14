import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
export const root = process.cwd();
const require = createRequire(path.join(root, "package.json"));
const yaml = require("js-yaml");
const fx = async (f) => (await import(pathToFileURL(path.join(root, "tests/fixtures", f)).href)).default;
const siteFx = await fx("site-fixtures.js");
const settingsFx = await fx("site-settings.js");
const discoFx = await fx("discovery-fixtures.js");
const siteSettings = {};
for (const s of settingsFx["/admin/site_settings"].site_settings) {
  siteSettings[s.setting] = s.value !== undefined ? s.value : s.default;
}
const ss = yaml.load(fs.readFileSync(path.join(root, "../../config/site_settings.yml"), "utf8"));
for (const cat of Object.values(ss)) for (const [k, v] of Object.entries(cat || {})) { if (v && typeof v === "object" && v.client && "default" in v) siteSettings[k] = v.default; }
Object.assign(siteSettings, {
  title: "Discourse Community",
  site_description: "A place to talk about everything",
  site_logo_url: "/images/discourse-logo-sketch.png",
  site_logo_small_url: "/images/discourse-logo-sketch-small.png",
  anon_polling_interval: 30000,
  login_required: false,
});
const en = yaml.load(fs.readFileSync(path.join(root, "../../config/locales/client.en.yml"), "utf8")).en;
export const localeJs = `const localeData = window._discourse_locale_data ??= {};
localeData.translations = ${JSON.stringify({ en: { js: en.js } })};
localeData.locale = 'en';
localeData.configureMoment = function () {};
localeData.messageFormatData = function () { return {}; };
`;
const preloaded = {
  site: siteFx["site.json"].site,
  siteSettings,
  customHTML: {},
  banner: {},
  customEmoji: [],
  isReadOnly: false,
  isStaffWritesOnly: false,
  activatedThemes: {},
  themeSiteSettingOverrides: {},
  topic_list: discoFx["/latest.json"],
};
export const preloadedJson = JSON.stringify(
  Object.fromEntries(Object.entries(preloaded).map(([k, v]) => [k, JSON.stringify(v)]))
).replace(/</g, "\\u003c");
export const envConfig = {
  modulePrefix: "discourse",
  environment: "production",
  rootURL: "/",
  locationType: "history",
  EmberENV: { FEATURES: {}, EXTEND_PROTOTYPES: false },
  APP: { name: "discourse", version: "preview" },
};
