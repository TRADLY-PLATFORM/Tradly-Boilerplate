# Forms: contact, enquiry, lead capture, applications, waitlists, surveys, feedback

Moved out of AGENTS.md so it is read only when building a visitor-facing form.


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
