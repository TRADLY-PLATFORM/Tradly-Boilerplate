# Order types, the endpoints behind them, and rental and hotel pages

Moved out of AGENTS.md so it is read only when working on booking, events, donations, memberships, bundles, variants or rentals.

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
