import { preloadedJson, envConfig } from "./a.mjs";
export function html(entry) {
  const attrs = {
    "data-cdn": "", "data-base-url": "", "data-base-uri": "", "data-environment": "production",
    "data-letter-avatar-version": "v1", "data-service-worker-url": "service-worker.js",
    "data-default-locale": "en", "data-asset-version": "preview", "data-disable-custom-css": "false",
    "data-highlight-js-path": "/highlight-js/hljs.js", "data-svg-sprite-path": "/svg-sprite/sprite.js",
    "data-color-scheme-is-dark": "false", "data-user-color-scheme-id": "-1", "data-user-dark-scheme-id": "-1",
    "data-is-staff": "false",
  };
  const a = Object.entries(attrs).map(([k, v]) => `${k}="${v}"`).join(" ");
  return `<!DOCTYPE html>
<html lang="en" class="desktop-view not-mobile-device text-size-normal anon">
<head>
<meta charset="utf-8">
<title>Discourse Community</title>
<meta name="description" content="A place to talk about everything">
<meta name="viewport" content="width=device-width, initial-scale=1.0, minimum-scale=1.0, viewport-fit=cover">
<meta name="discourse_current_homepage" content="latest">
<script>window.EmberENV ??= {}; window.EmberENV._DEFAULT_ASYNC_OBSERVERS = true;</script>
<link rel="stylesheet" href="/preview-base.css"><script src="/extra-locales/locale.js"></script>
<meta id="data-discourse-setup" ${a}>
<meta name="discourse/config/environment" content="${encodeURIComponent(JSON.stringify(envConfig))}" />
</head>
<body class="categories-list">
<discourse-assets>
<discourse-assets-stylesheets></discourse-assets-stylesheets>
<discourse-assets-json><script type="application/json" id="data-preloaded">${preloadedJson}</script></discourse-assets-json>
<discourse-assets-icons></discourse-assets-icons>
</discourse-assets>
<section id="main"></section>
<form id="hidden-login-form" method="post" action="/login" style="display:none"><input name="username" type="text" id="signin_username"><input name="password" type="password" id="signin_password"><input name="redirect" type="hidden"><input type="submit" id="signin-button" value="Log in"></form>
<script type="module" src="/${entry}" data-discourse-entrypoint="discourse"></script>
</body></html>`;
}
