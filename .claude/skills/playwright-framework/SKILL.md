---
name: playwright-framework
description: Enhance the playwright-ui-api-framework repo (Playwright + TypeScript tests for automationintesting.online). Use for any work in this repo - adding UI, API or e2e tests, page objects, fixtures, API client methods, test data builders, config or CI changes, roadmap items, fixing flaky or failing tests, or explaining how the framework works.
---

# Playwright framework enhancement

You are working on **playwright-ui-api-framework**: a Playwright + TypeScript
framework that tests [automationintesting.online](https://automationintesting.online)
(the restful-booker-platform B&B demo) through its UI, its REST API, and hybrid
flows that use both. Repo: `github.com/SanketPatil92/Playwright_Automation`,
default branch `main`.

This file is tool-agnostic: any agent that can read files and run shell
commands can follow it. `README.md` explains every file in depth; read it when
you need more detail than this summary.

## Working with this user

- They are **learning**. Before each step, say in one or two sentences what you
  are doing and why. After changes, give a short "what changed" list.
- They are on **Windows** and prefer **PowerShell** for commands you hand them.
- **Branch first** when on `main` (e.g. `feat/<topic>`, `test/<topic>`,
  `ci/<topic>`). Commit, push, merge or delete branches **only when asked**.
- Never print secrets. Never type credentials into GitHub or any form: tell the
  user which secret to add and where (repo **Settings → Secrets and variables →
  Actions**).
- Don't create, delete or overwrite files outside the task. Ask when a
  decision is really theirs (scope, naming, which roadmap item next).

## Architecture (know this before editing)

```
tests/ui/     UI specs (Chromium)        → project "ui"  (depends on "setup")
tests/api/    API specs (no browser)     → project "api"
tests/e2e/    hybrid API + UI specs      → project "e2e" (depends on "setup")
fixtures/     auth.setup.ts (project "setup"), test-fixtures.ts (custom fixtures)
pages/        Page Objects
utils/        env.ts, api-client.ts, types.ts, test-data.ts
playwright.config.ts, tsconfig.json, .env.example, .github/workflows/playwright.yml
```

- **Projects** each set their own `testDir`. A spec directly in `tests/` is
  never run (local scratch files live there and are git-ignored).
- **`setup` project** logs in through the API once and saves the admin cookie
  to `playwright/.auth/admin.json` (`ADMIN_STORAGE_STATE`).
- **Config**: only `utils/env.ts` reads `process.env` (via dotenv, with
  defaults). Everything else imports `env`. New settings go into `env.ts` +
  `.env.example` + (if CI needs it) the workflow `env:` block.
- **`tsconfig.json` `include`** lists folders explicitly. A new top-level source
  folder must be added there or `npm run typecheck` ignores it.

## Conventions (follow them in every change)

1. **Imports**: specs import `test` and `expect` from
   `../../fixtures/test-fixtures`, never from `@playwright/test`.
2. **Fixtures** are the dependency-injection layer: `api` (anonymous
   `ApiClient`), `adminApi` (logged-in), `adminPage` (separate browser context
   with the admin session), and one fixture per page object. New page object →
   add a fixture for it. Code before `use()` is setup, after is teardown.
3. **Page Objects** (`pages/`): one class per screen; `readonly` `Locator`
   fields built in the constructor; intent-level async methods (`book()`,
   `submitContactForm()`); a `goto()`/`open()` method. Locators prefer
   `getByRole` / `getByLabel` / `getByText`; fall back to ids or CSS only when
   there is no accessible name, with a comment saying why. No assertions inside
   page objects; methods that return a dynamic element return a `Locator`
   (e.g. `bookingRow(first, last)`).
4. **ApiClient** (`utils/api-client.ts`): two kinds of method per endpoint:
   - *raw* (`postX`) returns `APIResponse` untouched, for negative tests;
   - *convenience* (`createX`, `getX`) asserts the success status with a helpful
     message and returns typed JSON.
   Admin calls use `this.authHeaders` (Cookie `token=`). Transient 5xx are
   absorbed with `expect(...).toPass({ intervals, timeout })`, as in `login()`.
5. **Types** (`utils/types.ts`): add an interface for every new request and
   response body. Cast `response.json()` to it.
6. **Test data** (`utils/test-data.ts`): the site is **public and shared**, so
   data must be unique per run. Use builders with valid defaults and `withX()`
   overrides (`new BookingBuilder().withRoom(2).build()`), random name suffixes,
   and random far-future dates (avoids 409 clashes). Never hardcode guest names
   or dates in specs.
7. **Cleanup**: every test deletes what it creates. API-created data:
   `try { ... } finally { await adminApi.deleteX(id) }`. UI-created data where
   the id is never shown: clean up via the API by a unique field
   (`deleteBookingsByGuest`).
8. **Readable specs**: `test.describe` per feature; test titles state the
   behaviour ("guest can book a room and sees a confirmation"); `test.step` for
   multi-phase UI flows; short comments explaining *why*, not *what*.
9. **Assertions**: web-first (`await expect(locator).toBeVisible()`), never
   `waitForTimeout`. `toMatchObject` for partial API bodies. Server-side
   validation errors arrive in random order: assert each one separately or with
   `expect.arrayContaining`.
10. **Hybrid e2e pattern**: create state through the API (fast), verify only
    the part that matters through the UI.

## Known quirks of the target site

- Shared demo that resets periodically; other people's data comes and goes.
- Occasional `502` from the API (login especially). Retries: 1 local, 2 CI;
  `toPass` in `ApiClient.login()`.
- Booking the same room/dates twice returns `409`.
- Admin credentials `admin` / `password` are the public demo ones (defaults in
  `env.ts`), not secrets.

## Workflow for any enhancement

1. **Understand**: read the files you will touch and the closest existing
   example (table below). Check `git status` and the current branch.
2. **Plan**: state the files you will add/change in a short list. Pick the
   project (`ui`, `api`, `e2e`) by what the test needs.
3. **Implement** following the conventions above, smallest diff that does the
   job.
4. **Verify**, in this order:
   ```
   npm run typecheck
   npx playwright test <path-to-new-or-changed-spec>
   npx playwright test <spec> --repeat-each=3      # flakiness check for new tests
   npm run test:<project>                           # the whole affected project
   ```
   On failure: read the error, open the trace/report (`npm run report`), fix the
   root cause (locator, data clash, missing await) rather than adding waits or
   retries.
5. **Document**: update `README.md` (structure, the tests table, commands) and
   tick the item in its **Roadmap** if you finished one.
6. **Report**: what changed and why (short list), test results, anything not
   verified. Then ask before committing/pushing.

### Closest example to copy

| Adding | Copy the pattern in |
| --- | --- |
| UI test | `tests/ui/booking.spec.ts` (steps + API cleanup), `tests/ui/contact.spec.ts` (validation) |
| UI test that must start logged out | `tests/ui/admin-login.spec.ts` (uses `page`, not `adminPage`) |
| API happy path | `tests/api/booking-crud.spec.ts` |
| API negative test | `tests/api/negative.spec.ts` (valid builder, then break fields) |
| Hybrid e2e | `tests/e2e/booking-api-to-admin-ui.spec.ts` |
| Page object | `pages/ReservationPage.ts`, `pages/AdminPages.ts` (shared `AdminNav`) |
| Fixture | `fixtures/test-fixtures.ts` |
| API endpoint | `utils/api-client.ts` bookings section + `utils/types.ts` |
| Data builder | `BookingBuilder` in `utils/test-data.ts` |

## Recipes

**New screen** → `pages/<Name>Page.ts` → fixture in `test-fixtures.ts` (on
`page`, or on `adminPage` if behind login) → spec in `tests/ui/`.

**New API endpoint** → interfaces in `types.ts` → raw + convenience methods in
`ApiClient` → builder in `test-data.ts` if it takes a body → happy-path and
negative specs in `tests/api/`, with cleanup.

**New browser / viewport** → add a project in `playwright.config.ts` reusing
`testDir: './tests/ui'`, `dependencies: ['setup']`, and a `devices[...]` preset;
add the browser to the CI install step (`npx playwright install --with-deps <browsers>`).

**Tags** → put `@smoke` / `@regression` in titles or `{ tag: '@smoke' }`; add
npm scripts using `--grep @smoke`; optionally a fast smoke job in CI.

**New config value** → `env.ts` (with default) → `.env.example` (documented) →
workflow `env:` (`vars.X || 'default'` for plain values, `secrets.X` for secrets).

**CI changes** (`.github/workflows/playwright.yml`) → keep: runs on push to any
branch and PRs to `main`, `setup-node` `lts/*` with npm cache, `npm ci`,
typecheck before tests, upload `playwright-report/` with `if: ${{ !cancelled() }}`,
upload `test-results/` on failure. Config overrides come from repo
variables/secrets with defaults.

**Flaky/failing test** → reproduce with `--repeat-each`, open the trace, then
check in order: locator no longer matches (prefer role/label), data clash on the
shared site (make data unique), missing `await`, assertion on order-dependent
data. Fix the cause; don't raise timeouts unless the site is genuinely slow.

## Backlog (README Roadmap)

More UI coverage (availability search + calendar, contact success verified in
admin Messages, admin room CRUD, logout) · more API coverage (rooms, messages,
`/report`, booking PUT, 409 conflict, 403 without token, schema validation e.g.
`zod`) · Firefox/WebKit/mobile projects · `@smoke`/`@regression` tags + nightly
full run · visual regression (`toHaveScreenshot`, masked dynamic areas) ·
accessibility (`@axe-core/playwright`) · local restful-booker-platform Docker in
CI · Allure or sharded runs with merged blob reports · ESLint with
`eslint-plugin-playwright`.

When the user asks "what next?", suggest one or two of these with a one-line
reason each, and let them choose.

## Optional helpers

If the agent has them, these speed up UI work but are not required:
- The Playwright test MCP server in `.mcp.json` (`npx playwright run-test-mcp-server`)
  for browsing the live site, generating locators and debugging tests.
- The Playwright planner/generator/healer agents in `.claude/agents/`; they
  expect a local seed file at `tests/seed.spec.ts` and save plans to `specs/`.
- `npx playwright codegen https://automationintesting.online` to discover
  locators by clicking.
