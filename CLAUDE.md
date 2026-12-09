# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Frontend for **Track Expenses & Grow**, a personal-finance app. Next.js 16 (App Router, Webpack), React 19, TypeScript, Redux Toolkit, Tailwind CSS v4 + shadcn/ui, Zod. The backend is a separate Express API in the sibling folder `../Track Expenses & Grow`, consumed via `NEXT_PUBLIC_API_BASE_URL`.

`AGENTS.md` is the long-form module-by-module manual. **Its session/token sections are outdated.** Auth is now NextAuth (see below). Trust this file and the code for auth.

## Commands

```bash
npm run dev -- -p 3002   # next dev --webpack; port 3002 is required (see below)
npm run build            # next build --webpack
npm run lint             # eslint .
npx tsc --noEmit -p .    # type-check
```

- **Port 3002:** the backend's CORS origin is hard-coded to `http://localhost:3002` with `credentials: true`. Served from any other port, the refresh cookie and every API call fail.
- **Tests:** there is no test runner. Don't claim test coverage exists.
- **Webpack:** keep the `--webpack` flag (not Turbopack) when editing scripts.
- **Path alias:** `@/*` → `./src/*`.

## Architecture

### Layers (enforce strictly)

- **`src/app/`:** routes only. Read params, compose layout, mount a feature component. No business logic, no `fetch()`.
- **`src/features/<name>/`:** domain code in `components/`, `services/`, `types/`, `schemas/`, and optionally `state/` and `utils/`. `auth` and `income` are the reference shapes.
- **`src/components/`:** cross-feature chrome and primitives. Contents:
  - `ui/`: shadcn-style primitives, plus `header.tsx` (the app header) and `theme-toggle.tsx`
  - `layout/`: `protected-route.tsx`, `page-container.tsx`
  - `providers/`
- **`src/lib/`:** `api/` (http client + auth bridge), `store/`, `utils/`. Feature-specific helpers don't belong here.
- **`src/config/env.ts`:** Zod-validated env. Any new `NEXT_PUBLIC_*` var must be added here and in `.env.example`.

### Routing

- **Public entry:** `src/app/page.tsx` renders `AuthScreen` and honours `?next=` (it must start with `/`). The default post-login target is `/expenses`. A visitor who is already signed in is redirected straight to `next`.
- **Protected routes:** everything under the `src/app/(app)/` route group: `/expenses`, `/income`, `/personalization`, `/personalization/grow`.
  - `(app)/layout.tsx` wraps them in `ProtectedRoute` only, so new pages there inherit auth automatically.
  - Each page renders its own chrome: `<Header />` (`components/ui/header.tsx`, sticky, holds the nav items) followed by `<PageContainer>` around the feature screen. **New pages must do the same.** When adding a top-level section, also add it to `navItems` in `header.tsx`.
- **`ProtectedRoute` states:** these follow `useSession()`. `loading` shows a loader, `unauthenticated` redirects to `/?next=<path>`, `authenticated` renders the page. Keep this contract.

### Auth and session (NextAuth v5)

- **Config:** `src/lib/auth/auth.ts` (server-only) exports `handlers`, `auth`, `signIn` and `signOut`. `src/app/api/auth/[...nextauth]/route.ts` re-exports the handlers.
- **Provider:** Google only. There is no email/password login or signup.
- **Storage:** the Prisma adapter stores users and their linked Google accounts in Postgres. The session is a JWT in an HttpOnly cookie that NextAuth sets; `session.user.id` is the database user id.
- **Sign-in:** the login screen's `GoogleSignInButton` posts to the `signInWithGoogle` server action (`src/lib/auth/actions.ts`).
- **Sign-out:** `Header` dispatches `resetPersonalization()` and then calls `signOut()` from `next-auth/react`.
- **Reading the session:**
  - client components use `useSession()`; `AppProviders` mounts `SessionProvider`
  - server code uses `await auth()`
- **No tokens on the client:** feature services take no token. The session cookie goes with each request (`credentials: "include"`), so server code must check it with `auth()`.
- **Bootstrap:** `ProfileBootstrapper` (mounted by `AppProviders`) loads the personalization profile from localStorage once on the client.

### API layer

- **Base URL:** all HTTP goes through `apiRequest()` in `src/lib/api/http-client.ts`, which calls this app's own `/api` (same origin). Paths are written without `/api` (`/income`, `/expenses`).
- **Server side (the API, migrated from the old Express repo):**
  - `src/app/api/<resource>/route.ts`: thin controllers wrapped in `withAuth` (`src/lib/http/handler.ts`). It reads the NextAuth session, returns 401 without one, and maps `ZodError`/`HttpError` to the `{ code?, message, issues? }` shape.
  - `src/lib/services/`: business logic, plus the Groq client
  - `src/lib/repository/`: Prisma queries
  - `src/lib/types/`, `src/lib/schemas/`, `src/lib/prompts/`: server types, Zod schemas and the Smart Add prompt
  - Endpoints:
    - income: `/income`, `/income/categories`, `/income/:incomeId`
    - recurring: `/recurring`, `/recurring/:recurringId`
    - expenses: `/expenses`, `/expenses/categories`, `/expenses/:expenseId`
    - Smart Add: `/expenses/parse`
    - personalization: `/personalization/rule-catalog`
  - **Recurring expenses:** there is no cron. `expenseService.listExpenses` calls `generateRecurringExpensesForMonth` (`lib/services/recurring-expense-generator.ts`) for the signed-in user before listing. The unique key on (`recurringId`, `spentDate`) keeps it to one row per template per month, even when requests race.
  - **Smart Add AI:** needs `GROQ_API_KEY` in `.env`. `GROQ_API_URL` and `GROQ_API_MODEL` are optional. Without the key, `/expenses/parse` returns 200 with empty fields and only the browser's rule parser fills the card.
- **Errors:** non-2xx responses become `ApiError { status, message, fieldErrors }`. `fieldErrors` is built from the backend's Zod `issues[]` as a `path → message` map. `ApiError` currently drops the backend's machine-readable `code` field. Add it there if a UI needs to branch on it rather than on status.
- **No direct `fetch()`:** never call `fetch()` from a component. Each feature has one `services/<feature>-service.ts` wrapping `apiRequest`.

### State

Redux has one slice: `personalization` (`src/lib/store/store.ts`). Auth state lives in NextAuth, not Redux. Always use the typed `useAppDispatch` / `useAppSelector` / `useAppStore` from `src/lib/store/hooks.ts`.

## Feature notes

- **Income:** `GET /income` returns a list, but the UI treats `incomes[0]` as the single editable plan. Every add/edit/delete sends the **whole plan** via `PUT /income/:incomeId`. Row edits are UI-only until save. Don't move to per-row endpoints without a backend change. Client-side checks block: an invalid total or entry amount, duplicate categories, and allocations above the total. Recurring monthly items (`features/recurring`, `/recurring` API) are managed from the income screen.
- **Expenses → Smart Add** (`features/expenses/smart-add/`): one sentence, typed or spoken (Chrome Web Speech API in `voice/`), goes through two parsers. The rule-based parser runs in the browser (`parser/`), and the backend parses with AI (`POST /expenses/parse`, which always returns 200 with empty fields when AI is off). `utils/merge-parsed.ts` merges the two field by field: the AI value wins when it is at least as confident, and AI categories outside the active income plan are ignored. Nothing is saved until the user confirms the review card. Design doc: `../docs/smart-add-expenses.md`.
- **Personalization:** the profile (inputs, recommendation, allocations) is stored **only in localStorage** under `track-expenses-grow.personalizationProfile.v2`, through `utils/personalization-storage.ts`. There is no backend persistence. The budget-rule catalog comes from `GET /personalization/rule-catalog`.

## Validation

Use Zod for stable, field-oriented schemas (e.g. `features/auth/schemas/auth-schemas.ts`). Use plain runtime helpers for view-specific rules, such as the income allocation checks.

## Styling and theme

- **Tokens:** they live in `src/app/globals.css`. These include shadcn's (`--background`, `--card`, `--muted`, …) and the app's own (`--surface`, `--copy-muted`, `--brand`, `--brand-strong`). Use tokens instead of hard-coded colours (`bg-white`, hex values), because those break dark mode.
- **Dark mode:** dark is the **default**, using the class strategy (`.dark` on `<html>`, `@custom-variant dark`). An inline script from `src/lib/utils/theme.ts` runs in `<head>` and applies a stored choice (`track-expenses-grow.theme`) before paint. `ThemeToggle` flips it.
  - Any new token needs a value in **both** `:root` and `.dark`.
  - Use a `dark:` variant only where a token can't express the colour.
- **Nav contrast:** the active nav pill (`bg-brand-strong text-white`) needs strong contrast. This has regressed before. Don't lighten `--brand-strong` either: it sits behind white text.
- **Two `cn` helpers:**
  - `@/lib/utils` re-exports the `cn` package (clsx + tailwind-merge). shadcn components in `components/ui` use it.
  - `@/lib/utils/cn` is a plain falsy-filter join that older feature code uses.
- **New shadcn components:** add them with the shadcn CLI (`components.json`, style `radix-nova`, aliases under `@/components/ui`). Older interactive pieces use `@headlessui/react`.
