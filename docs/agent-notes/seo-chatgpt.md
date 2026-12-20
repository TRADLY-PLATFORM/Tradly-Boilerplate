# Search and ChatGPT readiness

Read when you change the SEO build, listing pages or `robots.txt`.

ChatGPT's crawlers (OAI-SearchBot, ChatGPT-User) and most other AI crawlers do not run JavaScript, so a page that only
exists after the app loads looks empty to them. The build therefore also:

- writes site name, description, share card and Organization/WebSite data into the app shell (`VITE_SITE_NAME`,
  `VITE_SITE_DESCRIPTION`, `VITE_SITE_IMAGE`). The shell sets no canonical, because it is served for every address without
  its own file;
- prerenders `dist/l/<slug>/index.html` and `dist/l/<slug>.html` for each public listing (up to `SEO_MAX_LISTING_PAGES`,
  default 1000) with its title, price, image, description, canonical and `Product` JSON-LD. Only plain slugs are written
  (`isSafeSlug`); the page text is plain text and escaped, never merchant HTML;
- names OAI-SearchBot, ChatGPT-User and GPTBot in `robots.txt`, each with the full private-route rules (a crawler obeys
  only its own group). Remove the GPTBot group to opt out of model training but stay in ChatGPT search;
- writes `dist/404.html` (noindex). Unknown routes in the app show `NotFoundPage`, which is also noindex.

`useListingSeo` writes the same tags in the browser, handing over from the prerendered ones via `src/lib/pageMeta.ts`.
Shared helpers live in `src/lib/seo.mjs`; `pnpm test:seo` covers them. For clean URLs such as `/l/red-shoes` to serve the
prerendered file, the host must try `$uri`, then `$uri.html`, then `$uri/index.html` before falling back to `index.html`;
check with `curl -A OAI-SearchBot https://<site>/l/<slug>` and look for the listing's `<h1>`. `VITE_SITE_URL` must be a
real domain: placeholder values such as `example.com` are ignored.
