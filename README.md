# Karuna

A community platform for animals in distress. A neighbour photographs an injured street dog and posts it with a location. Anyone nearby sees it on a map, commits to help, and the case keeps a public record of what happened until it is closed. NGOs and shelters get a queue of open cases in the areas they serve.

The problem it solves is not "there is no way to report a stray". It is that reports disappear into WhatsApp groups: nobody knows if the animal was helped, the same dog is reported four times, and the person who goes to look for it has no idea where to find it.

## How it works

**The loop.** Report → someone commits → updates are posted → status moves to `rescued` (or closed). Each case carries a timeline, so the next person to arrive does not start from zero.

**Case lifecycle**

```
open ──▶ assigned ──▶ in_progress ──▶ rescued
  │                        │
  └────────────────────────┴────────▶ closed_unresolved
                                      closed_duplicate
```

`open` cases are what the map and org queues show. A cron job closes anything still `open` after 14 days, so the map does not fill with ghosts.

**Roles**

| Role | Can |
| --- | --- |
| Anyone | See cases on the map, with an approximate pin |
| Signed in | Report, commit to help, follow, see exact coordinates of cases they committed to |
| Reporter / assigned responder | Change case status, post updates |
| Org `member` | View their org's queue |
| Org `responder` / `admin` / `owner` | Take cases, answer commitments, manage members |
| Org `owner` | Invite and change roles |
| `moderator` / `admin` | Everything, plus moderation and org verification |

**Location privacy.** A report stores two coordinates: the exact one, and a deterministic offset of roughly 250 m. Everything public returns the fuzzed pin. Exact coordinates go only to the reporter, anyone who committed to that case, the assigned responder, members of the assigned org, and staff. `packages/backend/convex/lib/authz.ts` is the single place this is decided — every case query routes through `canSeeExactLocation`.

## Architecture

```
apps/
  native/     Expo SDK 58 app, Expo Router          @karuna/native
  web/        Next.js 16 App Router site            @karuna/web
packages/
  backend/    Convex schema, functions, generated API @karuna/backend
  shared/     Enums, geo, i18n catalogs, metadata     @karuna/shared
  ui/         Design tokens for both apps             @karuna/ui
```

Built on pnpm workspaces + Turborepo. Convex provides the database, functions, file storage, realtime subscriptions, cron and auth.

`shared` and `ui` are source-only TypeScript packages: no build step, resolved directly by Metro and Turbopack. Web imports them through `transpilePackages`; the backend imports `shared` for `fuzzGeo`.

**Backend components**: Convex Auth (Google OAuth + email magic link), geospatial index, Expo push notifications, rate limiter, Resend for email.

**Key files**

| Path | What |
| --- | --- |
| `packages/backend/convex/schema.ts` | All 19 tables and indexes |
| `packages/backend/convex/cases.ts` | Report creation, viewport/nearby queries, status changes |
| `packages/backend/convex/lib/authz.ts` | Identity, org roles, location privacy |
| `packages/backend/convex/lib/caseIndex.ts` | Geospatial write-through and the public case shape |
| `packages/backend/convex/auth.ts` | Sign-in methods and user callbacks |
| `apps/native/src/app/case/new.tsx` | The report wizard |
| `apps/web/src/app/map/page.tsx` | The live map |

## Quickstart

Requires Node 22+, pnpm 10, and a Convex account.

```bash
pnpm install
pnpm --filter @karuna/backend setup   # creates a project, writes .env.local
```

Then point both apps at the deployment. Take `CONVEX_URL` from
`packages/backend/.env.local`:

```bash
# apps/web/.env.local
NEXT_PUBLIC_CONVEX_URL=https://<deployment>.convex.cloud
NEXT_PUBLIC_MAP_STYLE_URL=https://basemaps.cartocdn.com/gl/positron-gl-style/style.json

# apps/native/.env.local
EXPO_PUBLIC_CONVEX_URL=https://<deployment>.convex.cloud
EXPO_PUBLIC_WEB_URL=https://<your-domain>        # see Mobile sign-in
```

```bash
pnpm dev            # backend + web + app
pnpm dev:web        # just one
pnpm dev:native
pnpm dev:backend
```

Turbo runs them in a panel; press a key to focus a task's logs, or restart one without killing the others.

### Backend environment variables

`convex/convex.config.ts` declares these as required, so the deployment refuses to push without them. The repo currently has **placeholders** set, so auth does not work until you supply real ones.

```bash
npx convex env set --deployment <name> RESEND_API_KEY <value>
```

| Variable | Purpose |
| --- | --- |
| `AUTH_GOOGLE_CLIENT_ID` | Google OAuth client id |
| `AUTH_GOOGLE_CLIENT_SECRET` | Google OAuth client secret |
| `RESEND_API_KEY` | Resend key for sign-in emails |
| `SENDER_EMAIL` | From address on a Resend-verified domain |
| `SENDER_NAME` | Optional sender name |
| `SITE_URL` | Web origin; builds sign-in links, allows OAuth redirects |
| `APP_WEB_URL` | Origin the mobile app returns to after OAuth |

Google redirect URI: `https://<deployment>.convex.site/oauth/google/callback`.

### Seed data

The map is empty until something is reported. Fill the dev deployment:

```bash
cd packages/backend
npx convex run seed:run '{"casesPerCity": 6, "reset": true}'
```

Creates Bengaluru and Mumbai with fixture cases, and one admin user.

## Mobile sign-in

Convex Auth **rejects custom URL schemes** for OAuth redirects, so `karuna://` cannot be the callback. The app returns to an https URL and lets the OS route it back. That needs:

1. **A domain you own**, set in `apps/native/.env.local` (`EXPO_PUBLIC_WEB_URL`) and as `APP_WEB_URL` on the deployment. **They must match** — a mismatch is rejected by the server with `redirectTo origin … is not in allowedRedirectOrigins`. `app.config.ts` derives `associatedDomains` and `intentFilters` from this value so the native config cannot drift from it.

2. **Association files on that domain**
   - `/.well-known/apple-app-site-association` — `applinks` entry with your Apple Team ID, `app.karuna.mobile`, paths `/auth/callback` and `/auth/verify`
   - `/.well-known/assetlinks.json` — `android_app` entry with `app.karuna.mobile` and your signing cert SHA-256

3. **A development build, not Expo Go.** Expo Go cannot register universal links: `eas build --profile development`, or `npx expo run:ios`.

Once configured, the app starts the flow, opens the provider in an in-app browser, that browser closes on the https callback, and the returned `code` is exchanged for a session. If the browser does not close itself, `/auth/callback` on the web app hands the user back via `karuna://auth/callback`.

The emailed sign-in link uses the same wiring: tapping it opens `/auth/verify` in the app, where the secret held in secure storage pairs with the code.

## Checks

```bash
pnpm typecheck    # all 5 packages
pnpm lint
pnpm test
pnpm build
```

Backend tests use `convex-test` with the auth and rate-limiter components mounted, and create real sessions rather than faking identity. They cover bounding-box filtering, urgency filters, missing-photo rejection, the unauthenticated guard, and the location-privacy rules.

## Project status

Honest inventory. "Backend only" means the function exists and typechecks but nothing in either app calls it.

### Working end to end

- Monorepo, shared packages, 19-table schema, dev seeding
- Sign-in: Google and email link on web; sessions in OS keychain on native
- Reporting: 5-step wizard, photo compression, location capture, anonymous option, rate limiting
- Discovery: viewport map on web, radius list on native, urgency/species filters
- Case detail: timeline, commitments with six kinds, status changes, org assignment
- Organisations: directory, public profile, case queue, take-a-case

### Built but not finished

| Item | Problem |
| --- | --- |
| Geospatial index | Written on every case save, **never queried**. Both queries `collect()` and filter in memory — fine for hundreds of cases, not thousands. |
| Aggregate components | `aggregateCases` and `aggregateReactions` are mounted, **never used**. Remove them or put counts behind them. |
| Push notifications | Component mounted, tokens stored, **no send call**. Critical cases alert nobody. |
| i18n | `en`/`hi` catalogs exist; `translate()` is never called. UI is hardcoded English. |
| Org registration | `organizations.register` exists with **no UI**. The homepage promises this. |
| Moderation | Queue and verify functions exist, **no admin UI**. |
| Case updates | Add function exists; only status changes have UI, not free-text notes or photos. |
| Commitment responses | `respond`/`withdraw` exist with no UI. |

### Schema only, no UI

Adoption applications · animal records · care tips · community feed · comments · reactions · follows · notifications inbox · alert subscriptions · push token registration · org member management

### Not started

CI · duplicate-case detection · care points and badges · donations · data deletion · privacy policy · accessibility audit · error tracking

## Roadmap

**Next, in order**

1. Wire the geospatial queries so the index earns its keep
2. Send push notifications on critical-nearby, commitment, and status change
3. Notifications inbox and push-token registration in the app
4. Org registration flow and verification queue
5. Moderation queue UI
6. CI workflow
7. Tests for org roles, commitment permissions, moderation

**Then**

Adoption flow (listings → applications → org decision) · care tips library · community feed · duplicate detection · following orgs and cities · care points

**Later**

Offline-first reporting (rescue often happens without signal) · WhatsApp share cards for cases · web push · vet directory with emergency hours · transport matching · foster network · NGO analytics

**Deliberately deferred**

Donations. Money on this platform means receipts, a compliance trail, and 80G tax handling in India. It should be designed properly, not bolted on.

## Conventions

- Comments only where the reasoning is not obvious from the code. No narration.
- Validation at the boundary; trust internal code.
- Mutations start by establishing who is calling: `requireUser`, `requireOrgRole`, `requireStaff`. Queries use `getCurrentUser`, which may return null, so the map is browsable without an account and permission-dependent fields can vary per viewer.
- Location is the one piece of data that can get someone hurt. Route every read through `canSeeExactLocation`; never return `geo` directly from a new query.
- Table names, field names and status strings are lowercase snake_case; shared enums live in `@karuna/shared` so both apps and the backend agree.
