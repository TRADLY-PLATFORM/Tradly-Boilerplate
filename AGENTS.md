# AGENTS.md

This project is a commerce storefront (store, booking, marketplace, crowdfunding and similar)
built on the **Tradly API**. Tradly is the backend: listings, categories, accounts, cart,
checkout, orders, payments, schedules, reviews, subscriptions and more. When a user asks for a
feature, build it on Tradly's real endpoints. Never fake a backend with mock data, local JSON
or `localStorage` for data that Tradly stores.

Vite + React + TypeScript + Tailwind. Data goes through the `tradly` SDK, wrapped in Redux
Toolkit Query. Routes live in `src/app/App.tsx`.

## Where the Tradly code lives

| Layer | Path | Role |
|---|---|---|
| SDK calls | `api/<domain>.ts` | Thin functions around `TradlySDK.app.*` / `TradlySDK.user.*` |
| Payload helpers | `api/sdk-context.ts` | `buildAppQueryPayload`, `buildAppMutationPayload`, `buildAppDirectPayload`, `buildSdkPayload` |
| Data hooks | `state/<domain>/api.ts` | RTK Query `createApi`; each `queryFn` reads `authKey` / `currency` / `language` from Redux |
| Store | `state/store.ts` | Every `createApi` must be registered (reducer + middleware) |
| Types | `types/<domain>.types.ts` | Response and param types |
| Flow guides | `flows/*.mdc` | auth, cart, category, checkout, listing flows. Read the matching one before changing a flow. |

Pages use the generated hooks only, never the SDK directly. Auth, listings, categories, cart,
checkout, orders, addresses, schedules (bookings), memberships, bundles, variants, rentals,
reviews, subscriptions, seller accounts, follows, comments, forms, tags and tenant lookups are
already wired. Look in `api/` and `state/` before adding anything.

## A feature that needs an endpoint we don't have yet

Find it in `docs/tradly-api.md` (offline index; live index: https://developer.tradly.app/llms.txt),
read its page (`https://developer.tradly.app/<page>.md`) for the exact params and response, and
don't guess field names. Prefer the documented API over old SDK calls. Call it with
`TradlySDK.app.commonFuntion` (sic) using the path exactly as documented, then add it the way the
existing modules are built (function in `api/`, RTK Query endpoint in `state/`, types in `types/`).
Details and the call shape: `docs/agent-notes/new-endpoints.md`.

## Order types: booking, events, donations and rentals are already built in

Every listing has an `order_type` (`listings`, `digital`, `membership`, `appointments`, `events`,
`donation`, `information_listing`, `requests`, rentals). Booking, tickets and donations are not
separate systems: the listing page and checkout already handle them. Rules:
- **Link to a listing only as `/l/:slug`.** One site can sell products, appointments, events and
  rentals side by side, so never pick the route from the site type and never write `/booking/...`,
  `/rental/...` or `/listing/...` links.
- **Orders:** link to `/orders/:id`; the page routes appointments and events to
  `/booking/orders/:id` itself. Keep both routes.
- **Homepage and category pages link into the real thing** (`/lc/:slug`, `/l/:slug`). Do not add a
  made-up booking form or donate button on the homepage.
- A booking or donation listing only works if the listing has the right `order_type` (and
  schedules, or `goal_price`). Sellers create them on `/sell`.
- Never skip `clearCart` before adding an event, appointment or donation (see `flows/cart-flows.mdc`).
- Do not invent rental or hotel guarantees (date-based tariffs, cancellation or refund rules,
  guest lists) that the documented API does not define.

Full table, endpoint list and the rental and hotel notes: `docs/agent-notes/order-types.md`.

## Forms (contact, enquiry, lead capture, applications, waitlists, surveys)

Use the Tradly **Forms API**; never invent a backend or post to a third-party service. The SDK has
no Forms calls, so use `commonFuntion`. The read and submit calls are already in `api/forms.ts` and
`state/forms/api.ts`: reuse `DynamicTradlyForm` / `FormsPage`. Check `GET /v1/forms?status=active`
for an existing form first; if none fits, tell the user which form and fields to create in the
dashboard. Details: `docs/agent-notes/forms.md`.

## Who can call what

The storefront runs with the tenant's public `pkKey` plus the signed-in shopper's `authKey`.
Shopper and seller endpoints work from here. Admin-only operations (tenant settings, webhooks,
inventory operations, commission definitions) belong in the Tradly dashboard. Tell the user that
instead of building a page that will get 401/403.

## Motion and 3D

`motion` (import from `motion/react`), `three` and `@react-three/fiber` (version 8, React 18) are installed. Use them on the
homepage when they suit the business or the owner asks; a plain page is better than decoration that slows buying.
- Default to light motion: a fade or slide as sections appear, a hover lift on cards. One effect per section.
- Already built, in `src/components/motion/Effects.tsx`: `Entrance` (hero children rise in one by one), `Reveal`
  (a section rises in on scroll) and `LiftCard` (used by `ListingCard`). Use these before writing new animation.
- 3D only when the product gains from it (design, tech, games, events) or the owner asks. At most one scene per page.
- Load 3D with `React.lazy` + `Suspense` in its own file, so `three` is never in the first download. Show a static image or
  gradient as the fallback, and also when WebGL is missing or the screen is small.
- Honour reduced motion (`useReducedMotion` from `motion/react`): no movement, static 3D or the fallback.
- Text, prices and buttons stay ordinary HTML, readable and clickable before any animation or 3D has loaded.
- Do not add model or texture files you do not have; build shapes in code or use the store's own images.

## Layout and regeneration rules

Sky Builder rewrites `src/pages/HomePage.tsx`, `src/index.css`, `src/components/layout/Header.tsx`,
`Footer.tsx`, `locale.ts` (non-English sites) and `src/brand.ts` for every new site, and may redo
them from a prompt later. A feature must never depend on those files.
- `Header.tsx` and `Footer.tsx` are **design-only**: they read everything from the `data` prop
  (`LayoutData`), with no hooks, state or API calls. Their logic goes in
  `src/components/layout/useLayoutData.ts`.
- Feature code goes in `src/features/<feature>/` and its route in `src/pages/<Feature>Page.tsx`.
  `HomePage` only composes; keep the `HomeMarketplaceSections` aggregator when regenerating it.
- Reach a new page through `useLayoutData` (`navLinks`, `accountMenuLinks`, `footerLinkGroups`),
  gated by a flag in `layout.config.ts`, so sites without the feature show no dead link.
- Links must point to routes that exist in `src/app/App.tsx`. Keep `/l/:slug`, `/sell`, `/account`.
- `LayoutData` may gain fields; never rename or remove one.
- Style with Tailwind theme tokens and the CSS variables in `index.css`, never fixed colours or fonts.
- A new tenant can have no categories, currency or rental settings: show an empty state, never
  block a form on it, and read the currency from the tenant.
- Mock tests with the API's real values; invented values hide bugs.

More, and the catalogue of reusable components: `docs/agent-notes/feature-safety.md` and
`src/features/README.md` (update it when you add or move feature pages and components).

## Language and direction

The site's language, text direction and fixed UI words live in `src/components/layout/locale.ts`
(`locale.language`, `locale.dir`, `locale.labels`). Write visible text in that language, and put any
new fixed word (a button or menu label used in several places) in `locale.labels`, never hard-coded
English. When `locale.dir` is `'rtl'`, use logical Tailwind classes (`ms-*`, `me-*`, `ps-*`, `pe-*`,
`text-start`, `text-end`, `start-*`, `end-*`), not `ml-*`, `mr-*`, `text-left`, `left-*`.

## Categories

Ask the API for categories with its own type names: `type: 'listings'` or `type: 'accounts'`. The
singular `'listing'` and `'account'` return an empty list. A category is optional when creating a
seller account or a listing: never block a form on one, and send `category_id` only when picked.

## Analytics

`src/components/TradlyAnalytics.tsx` (mounted in `App.tsx`) loads the Tradly tracker; the store's
tenant id is its analytics project. Do not hard-code a project id or put the tracker back in
`index.html`. For a new kind of conversion call `trackEvent('name', { ... })` from
`src/lib/analytics.ts`; these calls never throw. Details: `docs/agent-notes/analytics.md`.

## SEO and agent discovery files

`pnpm build` generates `dist/robots.txt`, `dist/sitemap.xml`, `dist/llms.txt`, and
`dist/agents.md` after the Vite build. Set `VITE_SITE_URL` to the public canonical website
origin and `VITE_SITE_NAME` to the storefront name in the deployment environment. If no valid
site URL is configured, the build still succeeds, but generated absolute links and the sitemap
directive in robots.txt are omitted. The sitemap uses the public Tradly listings endpoint and
the tenant's publishable key; API failure falls back to the public static routes and must not
break the build. Rebuild after publishing listings so the static sitemap includes them.

Keep private account, cart, checkout, payment, orders, and seller-management paths out of the
sitemap and disallowed in robots.txt. Do not expose auth tokens or private API values in generated
discovery files. Update `scripts/seo-files.mjs` when public route paths change.

ChatGPT and other AI crawlers do not run JavaScript, so the build also prerenders listing pages and writes
`robots.txt` groups for them. Rules and how to check: `docs/agent-notes/seo-chatgpt.md`.

## WebMCP commerce tools

Product pages use Chrome's `use-webmcp-tool` React hook to expose read-only
`tradly_get_current_product`, `tradly_get_current_product_variants`, and
`tradly_get_current_product_availability` tools when the browser supports WebMCP. Keep tool
registration scoped to the mounted listing page and mark merchant-controlled response data as
untrusted. These tools report the current page's product and stock snapshot; they must not
reserve stock, mutate carts, submit checkout, or claim a purchase. WebMCP is experimental and
feature-gated in browsers, so the ordinary storefront must work when it is unavailable.

## Reference notes (read one only when you work on that area)

- `docs/agent-notes/new-endpoints.md`: calling an endpoint the repo does not wrap yet
- `docs/agent-notes/order-types.md`: the order type table, endpoints behind each feature, rentals and hotels
- `docs/agent-notes/forms.md`: how Tradly forms work end to end
- `docs/agent-notes/feature-safety.md`: the full list of regeneration contracts and reusable components
- `docs/agent-notes/analytics.md`: the tracker and commerce events
- `docs/agent-notes/seo-chatgpt.md`: prerendered listing pages, AI crawler rules in robots.txt, host rewrite, `pnpm test:seo`
