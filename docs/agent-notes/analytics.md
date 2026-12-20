# Analytics (Tradly tracker)

Moved out of AGENTS.md.


`src/components/TradlyAnalytics.tsx` (mounted in `src/app/App.tsx`) loads the Tradly analytics tracker. The store's tenant id is its
analytics project (each business owns its own): it is read from the public key (`tenantIdFromKey` in `src/lib/analytics.ts`) and used
as both `data-project` and `data-tenant-id`, as the Tradly storefront does. Do not hard-code a project id and do not put the tracker
back in `index.html`. No tenant id means no tracker. The tracker itself reports page views, clicks, browser errors and failed requests.
`src/lib/analytics.ts` adds `identifyAnalyticsUser` (`tenant:<id>:user:<id>`), `trackEvent`, and the commerce events `listing_view`,
`checkout_started` and `purchase_completed` (already called from the listing, checkout and thank-you pages). For a new kind of
conversion (a booking, an enquiry) call `trackEvent('name', { ... })`. These calls never throw.
