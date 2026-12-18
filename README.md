# playwright-ui-api-framework

A Playwright + TypeScript test framework for [automationintesting.online](https://automationintesting.online) (the *restful-booker-platform* B&B demo). It covers the UI, the REST API, and hybrid end-to-end flows that use both.

**What's in it:** Page Object Model · typed API client on Playwright's `request` fixture · custom fixtures (including a pre-authenticated admin) · `.env` config · separate `api` / `ui` / `e2e` projects · HTML report · traces on first retry · GitHub Actions CI.

---

## Setup

Prerequisites: Node.js 20 or later (LTS recommended).

```bash
npm ci                                  # install dependencies from package-lock.json
npx playwright install chromium         # download the browser the ui/e2e projects use
cp .env.example .env                    # optional: every value has a default
```

On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`.

## Running tests

| Command | What it runs |
|---|---|
| `npm test` | everything (setup → api, ui, e2e) |
| `npm run test:api` | API tests only (no browser) |
| `npm run test:ui` | UI tests (setup runs first automatically) |
| `npm run test:e2e` | hybrid API+UI tests |
| `npm run test:headed` | UI + e2e with a visible browser |
| `npm run test:debug` | step through tests in the Playwright Inspector |
| `npm run report` | open the last HTML report |
| `npm run typecheck` | TypeScript compile check (no tests) |

Useful flags: `npx playwright test tests/ui/booking.spec.ts` (one file), `-g "admin"` (filter by test title), `--ui` (interactive UI mode), `--repeat-each=5` (flakiness check).

### Reports and traces

- **HTML report**: written to `playwright-report/` after every run. Open it with `npm run report`.
- **Traces**: recorded when a test is *retried* (`trace: 'on-first-retry'`). Retries are 1 locally and 2 on CI. Open a trace from the HTML report, or run `npx playwright show-trace test-results/<test>/trace.zip`. A trace lets you scrub through every action with DOM snapshots, network calls and console logs.
- Screenshots and video are kept only for failing tests.

---

## Project structure, file by file

```
├── tests/
│   ├── ui/        booking.spec.ts, contact.spec.ts, admin-login.spec.ts
│   ├── api/       auth.spec.ts, booking-crud.spec.ts, negative.spec.ts
│   └── e2e/       booking-api-to-admin-ui.spec.ts
├── pages/         Page Object classes
├── fixtures/      custom fixtures + auth setup
├── utils/         env config, API client, types, test data builders
├── playwright.config.ts
├── tsconfig.json
├── .github/workflows/playwright.yml
└── .env.example
```

### Config

- **`playwright.config.ts`**: the central config. It defines four **projects**:
  - `setup` logs in once and saves the admin session.
  - `api` runs `tests/api` with no browser.
  - `ui` and `e2e` run in Chromium and declare `dependencies: ['setup']`, so the saved session exists before they start.

  Shared `use` options set `baseURL` (so tests call `page.goto('/admin')`, not full URLs), traces, screenshots and video. Reporters are `list` (console) and `html`.
- **`utils/env.ts`**: loads `.env` with `dotenv` and exports a typed `env` object with defaults. Nothing else reads `process.env`, so all config lives in one place. It also exports the path of the saved admin session file.
- **`.env.example`**: documents every variable. Copy it to `.env`, which git ignores.
- **`tsconfig.json`**: Playwright runs TypeScript without it. It's here so `npm run typecheck` and your editor catch type errors.

### `utils/`: API layer and data

- **`types.ts`**: interfaces for API payloads and responses (`BookingRequest`, `Booking`, `CreatedBooking`, `ValidationError`…). Typed responses turn field-name typos into compile errors.
- **`api-client.ts`**: `ApiClient` wraps Playwright's `APIRequestContext` (the `request` fixture). It has two kinds of method:
  - *Raw* methods (`postLogin`, `postBooking`) return the response untouched, so negative tests can assert on any status.
  - *Convenience* methods (`login`, `createBooking`, `getBooking`, `deleteBooking`) assert success and return typed JSON.

  Auth detail: the API returns the session token as a `Set-Cookie: token=…` header, not in the body. `login()` reads that header and sends `Cookie: token=…` on admin-only calls.
- **`test-data.ts`**: data builders. `new BookingBuilder().withRoom(2).build()` gives a valid booking. Guest names get random suffixes and dates fall 2–10 years ahead, because the demo site is **shared by everyone**: fixed data would clash with other runs (the API answers a clash with 409).

### `pages/`: Page Object Model

Each class owns the locators and actions for one screen. Tests call intent-level methods such as `reservationPage.book(guest)`, and only page objects know the selectors. Locators prefer `getByRole` and `getByLabel`, which match what a user sees.

- **`HomePage.ts`**: the public home page, mainly the contact form (fields, submit, validation error list, success heading).
- **`ReservationPage.ts`**: `/reservation/{id}?checkin=…&checkout=…`. It opens with dates in the URL instead of clicking the calendar, which keeps the test stable. `book()` clicks "Reserve Now", fills the guest form and submits.
- **`AdminLoginPage.ts`**: the `/admin` login form.
- **`AdminPages.ts`**: logged-in admin screens. `AdminNav` is the shared nav bar. `AdminRoomPage` is a room's detail page with its booking rows.

### `fixtures/`

- **`auth.setup.ts`**: the `setup` project. It logs in through the **API** (faster than the form) and saves the cookie with `request.storageState()` to `playwright/.auth/admin.json`, which git ignores.
- **`test-fixtures.ts`**: extends Playwright's `test` with custom fixtures. Tests import `test`/`expect` from here and ask for fixtures by name:
  - `api` is an anonymous `ApiClient`; `adminApi` is one that's already logged in.
  - `adminPage` is a browser page in a **separate context** loaded with the saved admin session, so one test can use an anonymous `page` and an admin `adminPage` side by side.
  - `homePage`, `reservationPage`, `adminLoginPage` and `adminRoomPage` are ready-made page objects.

  Code before `await use(...)` in a fixture is setup; code after it is teardown (for example, `adminPage` closes its context).

### `tests/`

| File | What it proves | Pattern to notice |
|---|---|---|
| `ui/booking.spec.ts` | a guest can book a room and sees "Booking Confirmed" with the right dates | `test.step` for readable reports; cleanup through the API by guest name, because the UI never shows the booking id |
| `ui/contact.spec.ts` | empty and too-short inputs show the right validation messages | each error checked on its own, because the server returns them in random order |
| `ui/admin-login.spec.ts` | valid credentials land on `/admin/rooms` | uses a fresh `page`, not `adminPage`, because it tests the login itself |
| `api/auth.spec.ts` | login issues a token cookie that `/auth/validate` accepts | reads a header, not the body |
| `api/booking-crud.spec.ts` | create (public) → read by id (admin) returns the same data | `try/finally` cleanup that runs even if an assertion fails; `toMatchObject` for partial matching |
| `api/negative.spec.ts` | a bad payload gets a 400 with specific `fieldErrors` | build valid data, then break it on purpose |
| `e2e/booking-api-to-admin-ui.spec.ts` | a booking created via the API shows up in the admin room view | **hybrid**: create state through the fast API, check it through the UI |

> Only `tests/ui`, `tests/api` and `tests/e2e` are run, because each project sets its own `testDir`. Any other `.spec.ts` you drop directly into `tests/` is a local scratch file. The personal ones are listed in `.gitignore`. The Playwright agents in `.claude/agents` expect a seed file at `tests/seed.spec.ts` and save plans to `specs/`. Create those locally when you use the agents.

### CI: `.github/workflows/playwright.yml`

On every push (any branch), on PRs to `main`, and on manual dispatch, the workflow:

1. runs `npm ci`;
2. type-checks;
3. installs Chromium only;
4. runs all projects;
5. **uploads `playwright-report/`** as an artifact, even when tests fail;
6. uploads `test-results/` (traces, videos) when a run fails.

Download the artifacts from the workflow run page and open the report with `npx playwright show-report <folder>`. To target another environment, set a repository variable `BASE_URL` and secrets `ADMIN_USERNAME` / `ADMIN_PASSWORD`.

---

## Notes on the target site

- The site is a **public, shared demo** that resets periodically. Other people's data appears and disappears, and it occasionally returns a transient `502`. The local retry absorbs those, and every test cleans up the bookings it creates.
- The admin credentials (`admin` / `password`) are the published demo credentials, not secrets.

## Roadmap

- [ ] **More UI coverage**: book through the home-page availability search and calendar, a contact-form success path (then verify the message in admin › Messages), admin room create/edit/delete, logout.
- [ ] **More API coverage**: room CRUD, messages, `/report`, booking update (PUT), double-booking conflict (409), auth failures (403 without a token), schema validation of responses (e.g. with `zod`).
- [ ] **Cross-browser**: add Firefox and WebKit projects for the UI suite, plus a mobile viewport project.
- [ ] **Tagging**: `@smoke` / `@regression` tags with `--grep`, and a fast smoke job on every push with the full suite nightly.
- [ ] **Visual regression**: `toHaveScreenshot()` for key pages, with masked dynamic areas.
- [ ] **Accessibility**: `@axe-core/playwright` scans on the main pages.
- [ ] **Test isolation**: run against a local `restful-booker-platform` Docker container in CI instead of the shared public site.
- [ ] **Reporting**: Allure or a sharded CI run with merged blob reports.
- [ ] **Linting**: ESLint with `eslint-plugin-playwright` (catches missing `await`, focused tests, etc.).
