# AGENTS.md

This project is a commerce storefront (store, booking, marketplace, crowdfunding and similar)
built on the **Tradly API**. Tradly is the backend: listings, categories, accounts, cart,
checkout, orders, payments, schedules, reviews, subscriptions and more. When a user asks for a
feature, build it on Tradly's real endpoints. Never fake a backend with mock data, local JSON
or `localStorage` for data that Tradly stores.

## Stack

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
| Flow guides | `flows/*.mdc` | How auth, cart, category, checkout and listing flows work. Read the matching one before changing a flow. |

Already wired: auth, listing, categories, cart, checkout, orders, addresses, payment methods,
shipping methods, schedules (bookings), commissions, membership listings, bundles and product
variants, rentals, reviews and offers, subscriptions, seller accounts, account follows, comments,
social feeds, forms (read and submit), tags, collection and promotion reads, and tenant language,
currency and country lookups. Account APIs also cover profile edits, status changes, blocking and
unblocking; the public API docs do not define account deletion.

## Adding a feature that needs a new Tradly endpoint

1. **Find the endpoint** in `docs/tradly-api.md` (offline index of every documented endpoint,
   grouped by area). New APIs appear first on the live index at
   https://developer.tradly.app/llms.txt, so check there if nothing fits.
2. **Read its page**: `https://developer.tradly.app/<page>.md` (the page path is listed next to
   each endpoint) for query params, request body and response shape. Don't guess field names.
3. **Prefer the documented API over the SDK.** The docs index is the source of truth; parts of the SDK are old (for example its feedback calls, `createFeedback` / `getFeedbackCategories` on `/v1/utils/feedback`, are superseded by Forms, below). If the docs have a newer endpoint for the job, use that, even when an SDK method exists for the old one. Otherwise **use an SDK method if one exists.** `TradlySDK.app` wraps ~190 calls beyond the ones used
   here, e.g. `getReviewList` / `addReview`, `applyCoupon` / `removeCoupon`, `getDonationsList`,
   `getSubscriptionList` / `subscribe`, `getCollection`, `getLayer`, `getTimeSlots`,
   `createSchedule`, `getVariants`, `getAccounts` / `followUnfollowAccounts`, `getWalletBalance`.
   Inspect `node_modules/tradly/Roots/App.js` for the exact name and params.
4. **Otherwise call it generically** with `TradlySDK.app.commonFuntion` (sic):
   ```ts
   (TradlySDK as any).app.commonFuntion({
     path: '/v1/reviews',          // exactly as documented
     Method: 'GET',                // 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
     bodyParam: { page: 1 },       // query string, optional
     data: undefined,              // JSON body for POST/PUT/PATCH
     pkKey: AppConfig.pkKey, authKey, currency, language,
   })
   ```
   Use paths exactly as documented (e.g. `/v1/listings/{id}/schedules_per_day`). The old
   `/products/v1/...` prefix is deprecated; don't copy it from SDK internals.
5. **Add it the same way the existing modules are built**: a function in `api/<domain>.ts`, an RTK
   Query endpoint in `state/<domain>/api.ts` (new `createApi` → register it in `state/store.ts`),
   types in `types/`. Pages use the generated hooks only, never the SDK directly.

## Order types: booking, crowdfunding and the rest are already built in

Every listing has an `order_type`. It decides what the listing page and checkout do. **Booking,
event tickets and donations are not separate systems: they are listings with a different
`order_type`, and the detail page + checkout already handle them.** Read `flows/cart-flows.mdc`
(button per type) and `flows/checkout-flows.mdc` (schedule picker) before changing them.

| Site shape | `order_type` | What the user does | Already in this repo |
|---|---|---|---|
| Store / marketplace | `listings`, `digital` | Add to cart, check out | Listing page, cart, checkout |
| Product with variants | `listings` + Tradly variants | Choose an option, then add the selected variant to cart | Seller variant creation, buyer selection and variant stock/price |
| Membership program | `membership` | Join, then pay through checkout | Membership record and shipping-free checkout; this is not automatic recurring billing |
| Fixed or mix-and-match bundle | `listings` + listing `type: bundle` | Inspect bundle contents or choose from its pool, then add to cart | Seller composition, buyer selection and bundle stock check |
| Booking, appointments | `appointments` | Sign in, pick a date + slot, pay | Listing page `/l/:slug`, which shows `BookingListingPage` for it, slot picker + payload `schedule_start_at` / `schedule_end_at` carried into `CheckoutPage` (`state/schedules`) |
| Events, tickets | `events` | Same as appointments, one event per cart | Same as above; the booked date shows on `/booking/orders/:id` (`BookingOrderPage`) |
| Crowdfunding, donations | `donation` | Enter an amount, optionally give anonymously | Amount field + goal progress bar in `ListingDetailPage` (`listing.goal_price`, `raised_amount`), `custom_price` on add-to-cart |
| Enquiry-only listings | `information_listing` | Contact the seller, no cart | Branch exists in the flow guide |
| Reverse marketplace | `requests` | Buyer posts a need (sign-in required) | Branch exists in the flow guide |

Rules that follow from this:
- **Link to a listing only as `/l/:slug`.** It is the one listing URL for every type. One site can sell products, appointments, events and rentals side by side, so never pick the route from the site type and never write `/booking/...`, `/rental/...` or `/listing/...` links (they only forward to `/l/:slug` for old links). `ListingDetailPage` checks each listing's `order_type` at runtime and shows the booking picker (`appointments`, `events`), the rental dates (`rental`) or the regular product page in place, without changing the URL.
- **Orders:** link to orders at `/orders/:id`. `OrderDetailPage` checks the returned order type at runtime and routes appointments/events to `/booking/orders/:id` (calendar view); `?view=standard` keeps the regular order detail available. Keep both routes.
- **Homepage and category pages must link into the real thing**: a booking site sends visitors to `/lc/:slug` or `/l/:slug`, a fundraiser's CTA goes to a campaign at `/l/:slug`. Do not add a made-up booking form or donate button on the homepage.
- A booking or donation listing only works if the listing itself has the right `order_type` (and schedules, or `goal_price`). Sellers create them on `/sell` (`SellPage`): the form takes the `order_type`, and for `appointments` and `events` it also takes dates, hours and slot capacity, saved through `createSchedule` (`api/schedules.ts`). Point any "Sell", "List your service" or "Host an event" link at `/sell`. Do not build a second listing form.
- Never skip `clearCart` before adding an event, appointment or donation (see the flow guide).

### Endpoints behind these features

Checked against the live API (a protected endpoint answers 401 without a login, an unknown one 404).
"Docs" means it is in `docs/tradly-api.md`; "SDK only" means it is not in the public docs but the
SDK calls it.

| Purpose | Endpoint | Source | Wired here |
|---|---|---|---|
| Add to cart (incl. `custom_price` for donations) | `POST /v1/cart` | Docs | Yes (`api/cart.ts`) |
| Listing search suggestions and unique locations | `GET /v1/listings/search/suggestions`, `GET /v1/listings/unique/locations` | Docs | Yes (`api/listing.ts`, `state/listing/`) |
| Edit, delete or mark a listing sold | `PATCH /v1/listings/{id}`, `DELETE /v1/listings/{id}`, `POST /v1/listings/{id}/sold` | Docs / SDK | Yes (`api/listing.ts`, `state/listing/`) |
| Update seller account / user profile | `PUT` / `PATCH /v1/accounts/{id}`, `PATCH /v1/users/{id}` | Docs / SDK | Yes (`api/accounts.ts`, `api/auth.ts`) |
| Listing variants | `/v1/variant_types`, `/v1/listings/{id}/variants` | Docs | Yes (`api/variants.ts`, `state/variants/`) |
| Fixed and mix-and-match bundle components, choices and stock | `/v1/bundles/{id}/items`, `/pool`, `/stock`, `/select`, `/selections/{id}` | Docs | Yes (`api/bundles.ts`, `state/bundles/`) |
| Membership list, creation, detail, contributions and price history | `/v1/memberships`, `/v1/memberships/{id}`, `/contributions`, `/price_logs` | Docs | Yes (`api/memberships.ts`, `state/memberships/`) |
| Check out (incl. `schedule_start_at`, `schedule_end_at`, `anonymous_donation`) | `POST /v1/cart/checkout` | Docs | Yes (`api/checkout.ts`) |
| Available slots for a listing | `GET /v1/listings/{id}/schedules_per_day?start_at=&days=` | Docs | Yes (`api/schedules.ts`) |
| Seller sets a listing's schedule | `PUT /v1/listings/{id}/schedules` (SDK `createSchedule`) | SDK only | Yes (`api/schedules.ts`, `state/schedules/`) |
| Seller time-slot templates | `GET /v1/timeslots` (SDK `getTimeSlots`; routed through `commonFuntion` to fix the SDK's missing leading slash) | SDK only | Yes (`api/schedules.ts`, `state/schedules/`) |
| Rental settings and availability | `POST /v1/rentals/settings`, `GET /v1/rentals/availability?listing_id=&start_at=&end_at=&units=` | Full docs index only | Yes (`api/rentals.ts`, `state/rentals/`); `/sell` can create room categories as listing variants with category-specific price and stock; `/rental/:slug` selects a variant and uses its stock cap; reservation detail is `/rental/orders/:id` |
| Donations received by a listing | `GET /v1/orders/listings/donations?listing_id=` | SDK only | Yes (`api/orders.ts`, `state/orders/`) |
| My orders / order detail | `GET /v1/orders`, `GET /v1/orders/{id}` | Docs | Yes (`api/orders.ts`) |
| Offer / bid on a listing | `POST` / `PATCH /v1/listings/{id}/negotiations/...` | Docs | Yes (`api/negotiations.ts`, `state/negotiations/`) |
| Reviews and like/dislike | `GET` / `POST /v1/reviews`, `PATCH /v1/reviews/{id}/like` | Docs | Yes (`api/reviews.ts`, `state/reviews/`) |
| Coupons | `POST` / `DELETE /v1/cart/coupon` (SDK `applyCoupon`, `removeCoupon`) | SDK only | Yes (`api/cart.ts`, `state/cart/`) |
| Subscription products and customer lifecycle | `/v1/subscription_products`, `/v1/subscriptions/...` | Docs | Yes (`api/subscriptions.ts`, `state/subscriptions/`) |
| Transactions and earnings | `GET /v1/transactions`, `GET /v1/earnings` | Docs | Yes (`api/transactions.ts`, `state/transactions/`) |

Admin-only subscription plan management and membership price-log creation stay in the Tradly
dashboard. Rental endpoints are documented in the full index at `https://developer.tradly.app/llms-full.txt`
but are missing from the standard index and SDK. The public docs example uses `rate_unit: "day"`.
The docs omit the availability response schema, but this repo verified a live response containing
`available`, `requested`, `price`, and `deposit`. Keep the parser in
`src/features/rental/availability.ts`; require `available >= requested units` and never infer
availability from HTTP success alone. Use `commonFuntion` for these documented paths.

### Rental and hotel pages

- Tradly listing variants provide their own price and stock. The seller form uses them as room
  categories; `/manage-listings` can edit or delete them, the buyer selects a `variant_id`, and that
  variant's stock caps the requested rooms.
- The rental view on `/l/:slug` collects stay dates, room count, adults and children, shows a rate-based estimate,
  deposit, and any listing cancellation policy. Tradly checkout calculates final taxes and totals.
- Rental availability is currently checked at the **listing** level, using `listing_id`, date range,
  and requested units. The published docs omit the response schema; the live shape verified here is
  parsed by `src/features/rental/availability.ts`. Variant stock alone is not date-specific availability.
- The documented checkout fields include guest contact fields for guest checkout, but no room guest
  list, special-request field, or persisted adult/child counts. Policy acceptance is a storefront
  acknowledgement and is not recorded on the order by a documented field.
- The public docs indexed here do not define date-based room tariffs, unavailable-date controls,
  variant-specific schedule payloads, reservation cancellation/refund behavior, or automatic unit
  release after failed/expired checkout. Don't claim these guarantees or invent payload fields; add
  them only after the exact developer.tradly.app contract is available.
- Rental orders open `/rental/orders/:id`, which shows the order reference/status, dates, chosen room
  variant, units and configured deposit. This is a read-only customer detail page, not a seller
  reservation-management console.

## Forms: contact, enquiry, lead capture, applications, waitlists, surveys, feedback

Tradly has a generic **Forms API**. One mechanism covers contact forms, "request a quote", lead
capture, seller or partner applications, waitlists, event sign-ups, surveys and customer feedback.
Use it instead of inventing a backend or posting to a third-party service. **The SDK has no Forms
calls**, so go through `commonFuntion` (see above) with the documented paths.

How it works:
1. A form (title, slug, status, and its fields) is created by an admin in the Tradly dashboard
   (`POST /v1/forms`, admin only). Each field is an **attribute** (`attribute_id`, `required`,
   `order_by`), so a form's fields and choices come from the Attributes API.
2. The storefront reads the form: `GET /v1/forms/{id or slug}` returns the fields and choices. Render
   the inputs from that response, don't hard-code them, so the dashboard stays in control.
3. The visitor submits: `POST /v1/forms/{form_id}/submissions` with
   `{ attribute_values: [{ attribute_id, values: [...] }], metadata?: {...} }`.
4. The owner reads responses in the dashboard (`GET /v1/forms/{form_id}/submissions`,
   `GET /v1/forms/submissions/{submission_id}`).

Rules:
- Check `GET /v1/forms` (filter `status=active`) for an existing form before asking the user to
  create one. If none fits, tell them to create it in the dashboard and which fields to add.
- The form read and submission APIs are already wrapped in `api/forms.ts` and
  `state/forms/api.ts` (registered in `state/store.ts`). When the prompt needs a visitor-facing form,
  build a reusable `FormPage` / `DynamicForm` using those hooks. Link to it from the header, footer or
  homepage only once the route exists in `src/app/App.tsx`.
- Submitting needs the same `pkKey` + `authKey` context as everything else, so a signed-out visitor
  may be asked to sign in first. Check the response; if it is 401, show the sign-in route.
- Full page details: `https://developer.tradly.app/forms/submit-form.md` and its neighbours in the
  Forms section of `docs/tradly-api.md`.

## Who can call what

The storefront runs with the tenant's public `pkKey` plus the signed-in shopper's `authKey`.
Shopper and seller endpoints work from here. Admin-only operations (tenant settings, webhooks,
inventory operations, commission definitions and similar) belong in the Tradly dashboard, not in
the storefront UI. Tell the user that instead of building a page that will get 401/403.

## Layout rules

- `src/components/layout/Header.tsx` and `Footer.tsx` are **design-only** and may be regenerated.
  They read everything from the `data` prop (`LayoutData`). No hooks, state or API calls there.
  Header/footer logic belongs in `src/components/layout/useLayoutData.ts`.
- Links must point to routes that exist in `src/app/App.tsx`.

## Keeping features safe from homepage regeneration

Sky Builder rewrites `src/pages/HomePage.tsx`, `src/index.css`, `src/components/layout/Header.tsx`,
`Footer.tsx`, `locale.ts` (non-English sites) and `src/brand.ts` for every new site, and may redo them
from a prompt later. Nothing else is rewritten at signup, so a feature must never depend on those files.

- **Where feature code goes.** Layers are in "Where the Tradly code lives". Put a feature's hooks and
  components in `src/features/<feature>/` and its route in `src/pages/<Feature>Page.tsx`. Split a page by
  listing type (for example `src/features/sell/`) instead of growing one file.
- **HomePage only composes.** It reads listings and categories and may include the single stable
  `src/features/home/HomeMarketplaceSections` aggregator. Keep feature imports inside that aggregator;
  it composes the reusable feed and discovery sections without adding API logic to `HomePage`. Keep
  the page's default export and preserve this aggregator when regenerating the homepage.
- **Reusable visitor components.** `src/features/forms/DynamicTradlyForm.tsx` renders a dashboard
  configured Tradly form; `src/pages/FormsPage.tsx` lists active forms and provides `/forms/:formId`.
  `src/features/comments/ListingComments.tsx` and `src/features/accounts/AccountFollowButton.tsx`
  belong on listing/account views. `src/features/discovery/MarketplaceFeed.tsx` and
  `MarketplaceDiscoverySections.tsx` can be placed in homepage or other layouts. Keep all data access
  through the existing RTK Query hooks and the page/component contracts documented above.
- **Account UI and feature catalog.** The account page includes shopper profile editing and
  `src/features/preferences/TenantPreferences.tsx`; protected `/saved-listings` and `/seller/accounts`
  pages cover saved listings and owned seller-account editing/status. Listing detail includes
  `src/features/accounts/AccountBlockButton.tsx` beside the follow control. See
  `src/features/README.md` for the full reusable UI and route inventory; update it when adding or
  moving feature pages and components.
- **Seller option management.** `src/features/manage-listings/ListingOptionsEditor.tsx` exposes the
  update/delete endpoints for fixed and mix-and-match bundle rows and listing variants from the
  existing `/manage-listings` page. Keep seller mutations behind its protected route.
- **Reach the UI through `useLayoutData`.** Give a new page a `navLinks`, `accountMenuLinks` or
  `footerLinkGroups` entry there, and gate it with a flag in `layout.config.ts` (for example
  `features.rental`) so sites without it show no dead link. The regenerated header and footer render
  those lists, so they never need to know about a feature.
- **Contracts the generator relies on.** `LayoutData` may gain fields; never rename or remove one. New
  words go in `locale.labels`, never hard-coded English (new labels are translated automatically). Keep
  the routes `/l/:slug`, `/sell` and `/account`; `/l/:slug` shows the booking and rental views itself,
  so there is no separate URL per listing type.
- **Style with theme tokens.** Use the Tailwind theme classes and CSS variables from `index.css`, never
  fixed colors or fonts, so a restyle carries over to feature pages.
- **Tenant data may be missing.** A new tenant can have no categories, currency or rental settings.
  Show an empty state, never block a form on it, and read the currency from the tenant.
- **Mock tests with the API's real values.** Mocks keyed on invented values hide bugs: the
  `'account'` / `'accounts'` bug passed the e2e mocks.

## Language and direction

The site's language, text direction and fixed UI words live in `src/components/layout/locale.ts`
(`locale.language`, `locale.dir`, `locale.labels`). `src/main.tsx` applies `lang` and `dir` to the
document. When you add or change visible text, write it in that language, and put any new fixed word
(a button or menu label used in several places) in `locale.labels` instead of hard-coding English.
When `locale.dir` is `'rtl'`, use logical Tailwind classes (`ms-*`, `me-*`, `ps-*`, `pe-*`,
`text-start`, `text-end`, `start-*`, `end-*`), not `ml-*`, `mr-*`, `text-left`, `left-*`.

## Categories

Ask the API for categories with its own type names: `type: 'listings'` or `type: 'accounts'`. The singular
`'listing'` and `'account'` return an empty list. A category is optional when creating a seller account
or a listing, and a new tenant may have no account categories, so never block a form on one. Send
`category_id` only when the user picked one.

## Analytics (Tradly tracker)

`src/components/TradlyAnalytics.tsx` (mounted in `src/app/App.tsx`) loads the Tradly analytics tracker. The store's tenant id is its
analytics project (each business owns its own): it is read from the public key (`tenantIdFromKey` in `src/lib/analytics.ts`) and used
as both `data-project` and `data-tenant-id`, as the Tradly storefront does. Do not hard-code a project id and do not put the tracker
back in `index.html`. No tenant id means no tracker. The tracker itself reports page views, clicks, browser errors and failed requests.
`src/lib/analytics.ts` adds `identifyAnalyticsUser` (`tenant:<id>:user:<id>`), `trackEvent`, and the commerce events `listing_view`,
`checkout_started` and `purchase_completed` (already called from the listing, checkout and thank-you pages). For a new kind of
conversion (a booking, an enquiry) call `trackEvent('name', { ... })`. These calls never throw.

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

### Search and ChatGPT readiness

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

## WebMCP commerce tools

Product pages use Chrome's `use-webmcp-tool` React hook to expose read-only
`tradly_get_current_product`, `tradly_get_current_product_variants`, and
`tradly_get_current_product_availability` tools when the browser supports WebMCP. Keep tool
registration scoped to the mounted listing page and mark merchant-controlled response data as
untrusted. These tools report the current page's product and stock snapshot; they must not
reserve stock, mutate carts, submit checkout, or claim a purchase. WebMCP is experimental and
feature-gated in browsers, so the ordinary storefront must work when it is unavailable.
