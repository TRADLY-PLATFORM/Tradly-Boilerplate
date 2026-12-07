# Adding a feature that needs a new Tradly endpoint

Moved out of AGENTS.md so it is read only when needed.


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
