# Keeping features safe from homepage regeneration

Moved out of AGENTS.md so it is read only when adding or moving a feature. The short version is in AGENTS.md.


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
