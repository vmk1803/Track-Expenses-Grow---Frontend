# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

**Track Expenses & Grow**, a personal-finance app: the web UI and its API in one Next.js app. Next.js 16 (App Router, Webpack), React 19, TypeScript, Tailwind CSS v4 + shadcn/ui, Zod, Prisma 7 on Postgres, NextAuth v5 with Google sign-in.

The API used to be a separate Express + MySQL repo (`../Track Expenses & Grow`). It has been moved into `src/app/api` and the frontend no longer calls it. `../api-to-nextjs-migration-plan.md` records how and what's left.

## Commands

```bash
npm run dev -- -p 3002            # next dev --webpack; any free port works
npm run build                     # next build --webpack
npm run lint                      # eslint .
npx tsc --noEmit -p .             # type-check
npx prisma generate               # regenerate the client into src/generated/prisma (gitignored)
npx prisma migrate deploy         # apply migrations to DATABASE_URL
npx prisma migrate status         # check the database matches prisma/migrations
```

- **Prisma client:** `src/generated/prisma` is gitignored and there is no `postinstall` hook. `npm run build` runs `prisma generate` first (Vercel needs this). For `npm run dev`, run `npx prisma generate` yourself after a fresh clone and after any schema change, or imports from `@/generated/prisma/client` fail.
- **Schema changes:** edit the files in `prisma/schema/` (Prisma merges the folder; `schema.prisma` holds the generator and datasource). `prisma migrate dev --name <name>` creates and applies a migration but needs an interactive terminal. In a non-interactive shell, write the SQL with `npx prisma migrate diff --from-config-datasource --to-schema prisma/schema --script --output prisma/migrations/<timestamp>_<name>/migration.sql`, then run `npx prisma migrate deploy`.
- **Environment** (`.env`, server-only): `DATABASE_URL`, `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`; optionally `GROQ_API_KEY`, `GROQ_API_URL`, `GROQ_API_MODEL`.
- **Port:** any port works. Google sign-in needs `http://localhost:<port>/api/auth/callback/google` registered in Google Cloud Console for that port.
- **Tests:** `npm test` runs Jest (jsdom, Testing Library) on the `*.test.ts` and `*.test.tsx` files beside the code; config in `jest.config.mjs`. A package that ships only as ES modules fails to load with "Must use import to load ES Module" until it is added to `ESM_PACKAGES` there. `npm run test:a11y` runs the Vitest accessibility tests.
- **Webpack:** keep the `--webpack` flag (not Turbopack) when editing scripts.
- **Path alias:** `@/*` → `./src/*`.

## Architecture

### Layers (enforce strictly)

- **`src/app/`:** pages and API routes only. Pages read params, compose layout and mount a feature component. API routes (`src/app/api`) are thin controllers. No business logic and no `fetch()` in either.
- **`src/features/<name>/`:** client-side domain code in `components/`, `services/`, `types/`, `schemas/`, and optionally `state/` and `utils/`. `income` and `expenses` are the reference shapes.
- **`src/components/`:** cross-feature chrome and primitives. Contents:
  - `ui/`: shadcn-style primitives, plus `header.tsx` (the app header), `theme-toggle.tsx` and `logo.tsx` (the logo is also drawn in `src/app/icon.svg` and the Android app's `drawable/ic_launcher_foreground.xml`; change all three together)
  - `layout/`: `protected-route.tsx`, `page-container.tsx`, `bottom-nav.tsx` (mounted by `(app)/layout.tsx`), and the navigation pieces `Header` uses: `nav-items.ts`, `mobile-sidebar.tsx`, `logout-button.tsx`
  - `providers/`: `app-providers.tsx` (session and the Android back button) and `screen-provider.tsx` (the screen store, see [State](#state))
- **`src/lib/`:**
  - client: `api/` (the http client), `utils/`
  - server: `auth/`, `db/`, `http/`, `services/`, `repository/`, `types/`, `schemas/`, `prompts/`, `tools/` (AI SDK tools for the assistant) (see [API layer](#api-layer))
  - Feature-specific client helpers don't belong here.
- **`src/config/env.ts`:** Zod-validated public env (currently only `NEXT_PUBLIC_APP_NAME`). Any new `NEXT_PUBLIC_*` var must be added here and in `.env.example`. Server-only variables are read with `process.env` where they're used.

### Routing

- **Public entry:** `src/app/page.tsx` renders `AuthScreen` and honours `?next=` (it must start with `/`). The default post-login target is `/expenses`. A visitor who is already signed in is redirected straight to `next`.
- **Protected routes:** everything under the `src/app/(app)/` route group: `/expenses`, `/income`, `/assistant` (AI chat: `useChat` from `@ai-sdk/react` talks to `POST /api/ai` through the transport in `features/assistant/services/assistant-service.ts`).
  - `(app)/layout.tsx` wraps them in `ScreenProvider` and `ProtectedRoute`, so new pages there inherit auth automatically. It reads the request's headers, so these pages render per request.
  - Each page renders its own chrome: `<Header />` (`components/ui/header.tsx`, sticky, holds the nav items) followed by `<PageContainer>` around the feature screen. **New pages must do the same.** The exception is `/assistant`: its route `layout.tsx` fills the window height with `<AssistantHeader />` (the header plus the chats in its small-screen sidebar) on top and the chat sidebar beside the page below it, and its page renders only the chat, without `PageContainer`, so only the message list scrolls. When adding a top-level section, also add it to `navItems` in `components/layout/nav-items.ts`.
  - **Small screens (below `lg`):** `Header` shows a slim top bar that is the same on every page, with a menu button that opens a sidebar with the theme toggle and Logout. `BottomNav` floats at the bottom: a pill with the nav items and a round mic button that logs an expense from any page except the Assistant, where it is hidden because the chat has its own mic. It is mounted once in `(app)/layout.tsx`, not per page, so its highlight can slide between pages. A page can add its own sidebar content with `renderSidebarContent`. Pages must leave room for the bottom bar (76px): `PageContainer` and the assistant layout already do.
- **`ProtectedRoute` states:** these follow `useSession()`. `loading` shows a loader, `unauthenticated` redirects to `/?next=<path>`, `authenticated` renders the page. Keep this contract.

### Auth and session (NextAuth v5)

- **Config:** `src/lib/auth/auth.ts` (server-only) exports `handlers`, `auth`, `signIn` and `signOut`. `src/app/api/auth/[...nextauth]/route.ts` re-exports the handlers.
- **Providers:** Google only. There is no email/password login or signup. The website uses NextAuth's `google` provider. The Android app uses `google-native`, because Google blocks its web sign-in page inside embedded web views: the phone's account picker returns an ID token, and `signInWithGoogleIdToken` (`src/lib/services/native-google-sign-in-service.ts`) verifies it. The CSRF token doubles as Google's nonce, so a token only works for the browser session that asked for it. Both providers find users by the same `accounts` row (`provider: "google"`), so a person has one account on web and Android.
- **Storage:** the Prisma adapter stores users and their linked Google accounts in Postgres. The session is a JWT in an HttpOnly cookie that NextAuth sets; `session.user.id` is the database user id.
- **Sign-in:** in a browser, the login screen's `GoogleSignInButton` posts to the `signInWithGoogle` server action (`src/lib/auth/actions.ts`). In the Android app it calls `signInWithNativeGoogle` (`src/features/auth/services/native-sign-in-service.ts`).
- **Sign-out:** `Header` calls `forgetGoogleAccount()` (does nothing in a browser), then `signOut()` from `next-auth/react`.
- **Reading the session:**
  - client components use `useSession()`; `AppProviders` mounts `SessionProvider`
  - server code uses `await auth()`
- **No tokens on the client:** feature services take no token. The session cookie goes with each request (`credentials: "include"`), so server code must check it with `auth()`.

### Android app (Capacitor)

- **How it works:** the app in `android/` is a web view that loads the deployed site (`server.url` in `capacitor.config.ts`), so web changes reach it only once they are deployed. `mobile/` holds a placeholder page, because Capacitor needs a web folder.
- **Commands (Node 24+):** run `npx cap sync android` after changing the Capacitor config or plugins, then `npx cap open android` to run it from Android Studio.
- **Testing local code:** run the dev server on port 3002, then `CAPACITOR_SERVER_URL=http://localhost:3002 npx cap sync android` and `adb reverse tcp:3002 tcp:3002`, and run the app. Sync again without the variable to point it back at the deployed site.
- **Native plugins:** wrap them in `src/lib/native/`.
- **Back button:** `AppProviders` calls `handleBackButton` (`src/lib/native/back-button.ts`): back goes to the previous page, and from the first page sends the app to the background.
- **Voice input:** uses the web view's own speech recognition, like the website. It needs `RECORD_AUDIO` in the manifest; the phone asks the user on the first use. When permission is denied, the web view reports the error but never fires `onend`, so `useSpeechRecognition` finishes on the error.
- **Google sign-in:** needs an Android OAuth client in Google Cloud for each signing key (package name and SHA-1). The code uses only the web client ID (`AUTH_GOOGLE_ID`).

### API layer

- **Base URL:** all HTTP goes through `apiRequest()` in `src/lib/api/http-client.ts`, which calls this app's own `/api` (same origin). Paths are written without `/api` (`/income`, `/expenses`).
- **Server side (the API):**
  - `src/app/api/<resource>/route.ts`: thin controllers wrapped in `withAuth` (`src/lib/http/handler.ts`). It reads the NextAuth session, returns 401 without one, and maps `ZodError`/`HttpError` to the `{ code?, message, issues? }` shape.
  - `src/lib/services/`: business logic, plus the Groq client
  - `src/lib/repository/`: Prisma queries
  - `src/lib/types/`, `src/lib/schemas/`, `src/lib/prompts/`: server types, Zod schemas and the Smart Add prompt
  - Endpoints:
    - income: `/income`, `/income/categories`, `/income/:incomeId`
    - recurring: `/recurring`, `/recurring/:recurringId`
    - expenses: `/expenses` (`GET` takes optional `from` and `to`, YYYY-MM-DD and inclusive on `spentDate`, validated by `expenseListQuerySchema`; with neither it returns the current month), `/expenses/categories`, `/expenses/:expenseId`
    - Smart Add: `/expenses/parse`
    - AI chats: `GET /ai/chats` lists the signed-in user's chats, newest first, without their messages. The chat sidebar calls it on load and adds the chats to the assistant store without messages (`areMessagesLoaded: false`). `GET /ai/chats/:chatId` returns one chat's messages in order (404 for another user's chat); `SavedChatLoader` calls it when such a chat is opened. `PATCH /ai/chats/:chatId` with `{ title }` renames a chat; the sidebar updates the store only after it succeeds. A new chat can't be renamed before its first message, because it isn't on the server yet. `DELETE /ai/chats/:chatId` permanently deletes a chat, and the database deletes its messages with it (`onDelete: Cascade`); the sidebar's delete pop-up calls it and removes the chat from the store only after it succeeds, opening an empty chat if the deleted one was open
    - AI chat: `POST /ai` streams a Groq reply with the AI SDK (`streamText`); the system prompt is in `src/lib/prompts/assistant.prompt.ts`. Only the last 10 messages go to the model, with tool calls and results removed from all but the newest (`buildModelHistory` in `src/lib/services/assistant-history.ts`), to stay under Groq's free-tier input-token limit. It saves the user's message before calling the model (creating the chat on its first message, and giving an untitled chat the start of its first message as its title, with `buildChatTitle` from `src/lib/utils/chat-title.ts`, which the sidebar also uses) and the reply when it completes; a reply that fails midway isn't saved. Saving a message whose id is already in the chat updates it, because the reply to an answered delete approval continues the same message. If the model fails right after the answer, the saved message still shows the approval as waiting
  - **Recurring expenses:** there is no cron. `expenseService.listExpenses` calls `generateRecurringExpensesForMonth` (`lib/services/recurring-expense-generator.ts`) for the signed-in user before listing. The unique key on (`recurringId`, `spentDate`) keeps it to one row per template per month, even when requests race.
  - **Smart Add AI:** needs `GROQ_API_KEY` in `.env`. `GROQ_API_URL` and `GROQ_API_MODEL` are optional. Without the key, `/expenses/parse` returns 200 with empty fields and only the browser's rule parser fills the card.
- **Errors:** non-2xx responses become `ApiError { status, message, fieldErrors }`. `fieldErrors` is built from the server's Zod `issues[]` as a `path → message` map. `ApiError` currently drops the server's machine-readable `code` field. Add it there if a UI needs to branch on it rather than on status.
- **No direct `fetch()`:** never call `fetch()` from a component. Each feature has one `services/<feature>-service.ts` wrapping `apiRequest`.

### State

Auth state lives in NextAuth (`useSession()`). Feature screens keep their own state in React (`useState`). Shared client state uses Zustand, with one store file per feature in `src/store/` (e.g. `src/store/assistant.ts` keeps the assistant's chats, their messages and names, and the active chat, in memory only, so they survive leaving the page; after a reload the saved chats are loaded from the server again, each one's messages when it is first opened). Stores are wrapped in Zustand's `devtools` middleware, enabled outside production, so the Redux DevTools browser extension shows their state; give each store a `name` and pass an action name as the third argument to `set`.

**Screen store** (`src/store/screen.ts`): `(app)/layout.tsx` reads the device type from the user agent (`getDeviceType` in `src/lib/http/device-type.ts`) and passes it to `ScreenProvider`, which creates the store and keeps `width` equal to the window's width. Read it with `useScreenStore(selector)`. Use `selectIsMobileScreen` to choose between the mobile and desktop layouts: mobile below 1024px (Tailwind's `lg`), or by the device type until the browser has reported the width. Don't select `width` just for that, because it re-renders the component on every pixel of a resize. Unlike the other stores it is created per request, because the server would share a module-level store between users.

## Feature notes

- **Income:** `GET /income` returns a list, but the UI treats `incomes[0]` as the single editable plan. Every add/edit/delete sends the **whole plan** via `PUT /income/:incomeId`. Row edits are UI-only until save. Don't move to per-row endpoints without changing the server too. Client-side checks block: an invalid total or entry amount, duplicate categories, and allocations above the total. Recurring monthly items (`features/recurring`, `/recurring` API) are managed from the income screen.
- **Expenses:** `expenses-screen.tsx` holds the data, forms and pop-ups for both designs. It shows `ExpensesDashboardMobile` on mobile screens (`selectIsMobileScreen`) and its own desktop markup otherwise, so a new action or value usually has to be added to both. The mobile design plays its opening animation once per app load. It loads the last 12 months at once (`from`), because without dates `GET /expenses` returns only the current month. The month pickers list the loaded months that have expenses.
- **Expenses → Smart Add** (`features/expenses/smart-add/`): one sentence, typed or spoken (Chrome Web Speech API in `voice/`), goes through two parsers. The rule-based parser runs in the browser (`parser/`), and the server parses with AI (`POST /expenses/parse`, which always returns 200 with empty fields when AI is off). `utils/merge-parsed.ts` merges the two field by field: the AI value wins when it is at least as confident, and AI categories outside the active income plan are ignored. Nothing is saved until the user confirms the review card. The bottom bar's mic works through `src/store/expenses.ts`: it sets `isEntryRequested` and opens `/expenses`, where `SmartAddBar` starts listening, or focuses the text field when there is no voice input or some text is already there. While it listens, `stopListening` is set there, and the same button becomes a stop button. Design doc: `../docs/smart-add-expenses.md`.
- **Assistant:** `assistant-screen.tsx` holds the chat, the typed text, the files and the voice input. Below 1024px it shows `ChatInputMobile` (a box that grows with the text), otherwise its own one-line form, so a new input action has to be added to both.

## Validation

Use Zod for stable, field-oriented schemas. Server request schemas live in `src/lib/schemas/` (e.g. `income-schemas.ts`). Use plain runtime helpers for view-specific rules, such as the income allocation checks.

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

## Collaboration

- **Role:** act as a software engineer and senior software architect on this project. Help make the system better, not only complete the task as written: when a request would weaken the design, say so and suggest the better option.
- **Simple plans:** plan the most straightforward solution that fully solves the problem. Don't add abstractions, options or dependencies that nothing needs yet.
- **Root cause, not symptoms:** find out why a problem happens before changing code, then fix it there. Don't hide it with a workaround, such as a swallowed error, a special case or a retry.
- **Comments:** write a comment only when a developer needs information the code itself doesn't give, such as why something is done, a browser quirk, or a constraint from elsewhere. Don't restate what the code already says.
