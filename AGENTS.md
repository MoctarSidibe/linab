# LINAB — Agent Guide

**Next.js 16.2.9** (App Router) / TypeScript strict / **Prisma 7 + PostgreSQL** / **NextAuth v5 beta** (Credentials, JWT) / Tailwind v4 / React 19

## Dev commands

```bash
npm run dev        # next dev
npm run build      # next build (standalone output)
npm run start      # next start (standalone server)
npm run lint       # eslint (config: eslint.config.mjs)
npm run seed       # tsx prisma/seed.ts (self-contained, not src/lib/seed.ts)
npm run db:push    # npx prisma db push
npm run db:migrate # npx prisma migrate dev
npm run db:studio  # npx prisma studio
npx tsx scripts/generate-facture.ts   # generates FACTURE_LINAB.docx
npx tsx scripts/generate-guide.ts     # generates GUIDE_UTILISATEUR_ADMIN_TECHNIQUE_LINAB.docx
npx tsx scripts/generate-role-guides.ts   # generates the 5 role cahiers de recettes (see below)
```

No test framework (no test scripts or files exist). Verification = `npm run lint` + `npm run build`. One-off DB scripts live in `scripts/verify-*.ts` and `check-*.ts` (run with `npx tsx`, they mutate real data).

## Required env vars

Create `.env` (gitignored) with:
- `DATABASE_URL` (default: `postgresql://postgres:elitebook@localhost:5432/linab`)
- `NEXTAUTH_SECRET` (>=32 chars)
- `NEXTAUTH_URL` (default: `http://localhost:3000`)

## Prisma

- **Custom output dir**: `src/generated/prisma/` (not default). Import from `@/generated/prisma/client`.
- **Adapter**: `PrismaPg` from `@prisma/adapter-pg` — instantiated in `src/lib/prisma.ts`.
- **`prisma.config.ts`** at root is required for Prisma 7 CLI commands. Contains schema path, migration path, seed command, and datasource URL via `env("DATABASE_URL")`.
- Run `npx prisma generate` after schema changes.
- Activity logging uses raw SQL (`$executeRawUnsafe`) with `crypto.randomUUID()` (`src/lib/activity.ts`) — never via the Prisma model.

## Auth & middleware

- **`src/lib/auth.ts`**: Full NextAuth config with Credentials provider + Prisma. Exports `{ handlers, signIn, signOut, auth }`. Used in API routes and server components.
- **`src/proxy.ts`** (formerly middleware): Edge-runtime compatible minimal NextAuth (providers: `[]`, JWT only — no Prisma import). Redirects unauthenticated users, enforces role-based dashboard access via `roleRoutes` map. Exception: users with `canManageCalendar=true` (JWT claim) may also access `/dashboard/super-admin/calendrier`. Matcher: `/((?!api|_next/static|_next/image|favicon.ico).*)`.
- **Dashboard role→route map** is duplicated across `src/proxy.ts`, `src/app/dashboard/page.tsx`, and `src/app/dashboard/layout.tsx`. The layout itself is live (renders the sidebar) but its `dashboardMap` copy is unused. Keep all three in sync.
- **Auth types** augmented in `src/types/next-auth.d.ts`: `session.user` includes `id`, `role`, `canManageCalendar`, `federationId`, `ligueId`, `provinceId`, `clubId`.
- **API route pattern**: `const session = await auth()` at top. Two authorization styles coexist:
  - Calendar/matches endpoints use the DB-backed permission matrix: `await can(session?.user, "scores.edit" | "stats.edit" | "calendar.manage")`.
  - Player/user/club/province endpoints use inline `session.user.role === ...` checks.
  - Dynamic params are `Promise`-wrapped (Next.js 16): `{ params }: { params: Promise<{ id: string }> }` → `const { id } = await params`.

## Permissions matrix (backoffice Permissions page)

- `RolePermission` table = source of truth for role×permission grants. Checked via `can(user, key)` in `src/lib/permissions.ts`; result cached ~60s in memory — call `invalidatePermissionCache()` after direct writes or UI changes won't apply.
- Catalog of keys lives in `src/lib/permissions-catalog.ts` (client-safe pure metadata: `players.*`, `calendar.*`, `scores.edit`, `stats.edit`, `payments.update`, `license.issue`, `users/clubs/permissions.manage`). Keys not in the catalog always evaluate to `false`.
- Per-user `User.canManageCalendar=true` remains a legacy override that satisfies any calendar-domain key inside `can()` (and unlocks `/dashboard/super-admin/calendrier` at the proxy).
- Editing: GET/PUT `/api/admin/permissions` (admin_technique only). PUT refuses to remove `permissions.manage` from every role that has existing users (self-lockout guard).
- Changing a user's role/calendar flag takes effect at next sign-in (JWT claims).

## Public site vs backoffice

- Public pages live in the `src/app/(public)/` route group: `/`, `/calendrier`, `/classement`, `/stats`, `/linab`. Data loading is read-only, no PII (`src/lib/public-data.ts`), rendered with ISR (`export const revalidate = 60`).
- Any backoffice mutation touching matches/scores/box scores/player stats MUST call `revalidatePublicPages()` (`src/lib/public-revalidate.ts`) so the public site republishes instantly instead of waiting for the ISR window.
- Standings/stats logic is shared, not duplicated: `src/lib/classement.ts` is the single source used by both the backoffice module and the public pages (FIBA rules: win=2 pts, loss=1 pt, draw=2 pts each; ties broken head-to-head first; player averages compute points as 2×T2 + 3×T3 + LF — points are never stored).

## Calendrier / Championnats

- **Models**: `Match` (free-text team names, scores, auto-derived `vainqueur`, plus nullable real-club links `clubAId`/`clubBId` — null for play-off placeholder sides; PATCH keeps them synced to team names), `MatchStats` (1:1 team box score, cascade delete), `PlayerMatchStats` (per-player stat line, unique `[matchId, playerId]`, all fields optional, validated made ≤ attempted). `Championnat` is gendered (HOMME/FEMME) and optionally attached to a `Saison`; `Club.championnatId` controls which clubs appear in a championnat's calendar.
- **Data source**: `scripts/import-calendar.ts` transcribes the 2025-2026 PDF calendars (65 SEMI-PRO + 13 ELITE FEMININ matches). Idempotent per championnat (deleteMany then recreate).
- **API**: `/api/admin/matches` (GET list by championnatId, POST needs `calendar.manage`) + `[id]` PATCH (needs either permission; score-entry-only users restricted to `scoreA`/`scoreB`/`vainqueur`; auto-computes vainqueur from scores, "Match nul" on draws, renames keep vainqueur consistent) + DELETE (`calendar.manage`) + `[id]/stats` and `[id]/player-stats` GET/PUT (upsert; `scores.edit` / `stats.edit`). Saisons & championnats CRUD: `/api/admin/saisons`, `/api/admin/championnats`.
- **UI**: `calendrier-client.tsx` — saison selector, championnat tabs, Calendrier/Classement/Joueurs view switcher, scoreboard rows (winner gets ⭐), phase→journée grouping, live standings with last-5 form + streak column, play-off placeholders ("1er", "Vainqueur 1", "2ème"…) resolve to real team names ONLY once every regular-season game has a result (`resolveTeamName` in classement.ts).
- **Codification helpers**: `src/lib/codification.ts` (`G1–G9` province codes, league labels); `src/components/gender-badge.tsx` for Masculin/Féminin badges.

## Player lifecycle

`draft` → `submitted` (club_admin) → `province_approved` (province_admin via POST `/api/players/[id]/send-to-linab`, sets `sentToLinabAt` + status=province_approved) → `linab_approved` via transition (secretaire_general forwards to treasurer via POST `/api/players/[id]/forward-to-treasurer`, sets `forwardedToTreasurerAt`) → treasurer sets `paymentStatus` to `paid`/`exempted` via PATCH `/api/players/[id]/payment-status` → secretaire_general approves (requires `sentToLinabAt` + `forwardedToTreasurerAt` + paid/exempted, sets status=linab_approved) → `licensed` (president_linab changes status via PATCH `/api/players/[id]/status`, auto-creates license + generates PDF; president can also POST `[id]/regenerate-license`). `rejected` → `draft` (club_admin resubmits).

Session user `role` scopes player queries:
- `club_admin` → own club
- `province_admin` → province clubs (read-write: can approve & send to SG)
- `treasurer` → only players with `forwardedToTreasurerAt` set (read-write: can update payment status)
- `treasurer_adjoint` → same as treasurer (read-only; the payment-status route rejects everyone but `treasurer`)
- `secretaire_general` → ligue (can forward to treasurer, approve after payment)
- `secretaire_general_adjoint` → same as secretaire_general (read-only)
- `president_linab` → all (can issue license)
- `vice_president` → same as president_linab (read-only)
- `admin_technique` → ligue-wide (admin/management: users, clubs, provinces)
- `communication` → placeholder role (coming soon)

Automatically generated on player creation: immatriculation (`GAB-{10digits}-A{2digityear}`), bordereau PDF (non-fatal on failure). Audit attribution columns on `Player` (`createdByName`, `paymentByName`, …) are plain strings without FK so names survive account deletion and role-title removal.

## PDF documents (license card & bordereau)

Generators in `src/lib/license-pdf.ts` and `src/lib/bordereau-pdf.ts` (`pdf-lib` + `qrcode`). Assets: `public/fegabo-logo.png`, `public/linab-logo.png`, `public/ff.png`, plus club/province `logoUrl` when present.

- **License card** (`generateLicensePdf(player, license, baseUrl, seasonLabel?)`): exact **CR80 landscape** — page created directly at `(85.6/25.4)*72 × (53.98/25.4)*72` pt; all drawing happens in a 634×400 design space behind a single inline transform (`page.pushOperators(pushGraphicsState(), scale(sx, sy))` right after page creation, `popGraphicsState()` before save). Do NOT use `scaleContent()` — it wraps content in separate streams. Layout: header bar (circular LINAB logo with white ring via `drawCircularLogo`, centered title/subtitle, circular FEGABAB + FF wordmark), gold SAISON badge (active saison label), **cover-cropped photo** (rect clip + `Math.max(fw/iw, fh/ih)` scale — never distort), full-width 3-column field grid (incl. gold licence N° + validity), CLUB / LIGUE PROVINCIALE banner, bottom row = QR (links to `/player/{id}`) + circular club/league logos + Émis le footer.
- **Serving is on-demand**: GET `/api/players/[id]/license-pdf` (public like the QR page, regenerates fresh, `Cache-Control: no-store`, inline filename `licence-{immatriculation}.pdf`) and GET `/api/players/[id]/bordereau`. All download links point to these routes; legacy files under `public/uploads/` are no longer referenced.
- **Bordereau payment status is dynamic** (EN ATTENTE / PAIEMENT CONFIRMÉ / EXEMPTÉ / REJETÉ): `paymentStatus` must be threaded through every call site — POST `/api/players` (creation) and POST `/api/players/[id]/regenerate-license`.
- **QR page** (`src/app/player/[id]/page.tsx`): download link is intentionally grayed out («Telecharger la licence (PDF) · Bientot disponible») until the card design is final — restore as a link to `/api/players/{id}/license-pdf` then.
- **Aperçu modal** (`src/components/license-preview-modal.tsx`, used by the president's deliver page which fetches the active saison for `seasonLabel`) is an HTML mockup of the card. It currently shows an older landscape iteration — resync it whenever the PDF layout changes.

### Visual verification of generated PDFs (no PDF viewer assumed)
- `powershell -ExecutionPolicy Bypass -File scripts\render-pdf.ps1 -InPdf <file.pdf> -OutPng <out.png>` rasterizes via WinRT `Windows.Data.Pdf` — the reliable way to inspect output.
- Assert geometry/colors numerically with `pngjs` strip scans; classify background pixels as green-dominant AND max channel < 130 (the muted sage text colors would otherwise count as background).
- `scripts/make-fegabo-transparent.mts` (sharp chroma-key) produced `public/fegabo-logo-transparent.png` (unused watermark experiment, asset kept).

## Notifications & dashboard widgets

- Notification bell (`src/components/notification-bell.tsx`) calls GET `/api/notifications` (authenticated) for unread count + recent items.
- Pending-task cards (`src/components/pending-tasks-cards.tsx`) use pure per-role logic from `src/lib/tasks.ts` (counts actionable players by status for the session user's scope).
- Name badges via `src/components/name-badge.tsx`; Recent Activity reads the audit attribution string columns.

## User guides (DOCX cahiers de recettes)

Generated at repo root by `npx tsx scripts/generate-role-guides.ts`:
`GUIDE_ADMIN_CLUB_LINAB.docx`, `GUIDE_ADMIN_PROVINCE_LINAB.docx`, `GUIDE_TRESORIER_LINAB.docx`, `GUIDE_SECRETAIRE_GENERAL_LINAB.docx`, `GUIDE_PRESIDENT_LINAB.docx`. (Admin Technique guide: separate script `scripts/generate-guide.ts`.)

- **Architecture**: `scripts/guide-lib.ts` (shared docx builders: h1/h2/h3, body, lead, bullet, step, note, dataTable, coverChildren, buildGuide; exports `Block` type) + `scripts/role-guides-types.ts` (`RoleGuideConfig`: mission/perimetre/interdits/circuitSteps/pages/scenarios/faq/glossaire) + content in `role-guides-a.ts` (club, province, treasurer) and `role-guides-b.ts` (SG, president). Generator assembles per-role sections: cover → sommaire → rôle → circuit des 7 étapes (`mine: true` steps get the ➤ marker) → connexion → pages → scénarios (avec «Résultat attendu») → FAQ → glossaire → annexe contacts.
- **Content must stay in sync with code**: button labels («Envoyer au SG», «Transmettre au trésorier», «Marquer Payé», «Confirmer la Délivrance»…), status labels, guards (irreversible paid/exempted; SG approval requires sentToLinabAt + forwardedToTreasurerAt + paymentStatus; adjoints/VP read-only server-side). Re-verify against routes before regenerating.
- Sections must be `Block[][]`; a bare `Paragraph` (e.g. unwrapped `pageBreak()`) crashes with "children is not iterable".

## Docker & credentials

- **Docker Compose** (`docker compose up -d postgres`) uses `linab:linab_secret` credentials.
- **Windows scripts** (`setup.bat`, `run.bat`, `reset-db.bat`) all hardcode `postgres:elitebook`.
- **Dockerfile** multi-stage: `npm ci`, `prisma generate`, `next build` → `node server.js`.

## Seed accounts (`npm run seed` — prisma/seed.ts)

Wipes and recreates federation/ligues/provinces/clubs/users/players/licenses/logs — but NOT Saisons, Championnats, Matches or RolePermission rows. All passwords: `admin123`.
- Admin Technique: `admin@linab.ga`
- Secrétaire général: `sg@linab.ga`
- Président LINAB: `president@linab.ga`
- Treasurer (LINAB-level): `tresorier@linab.ga`
- Vice-Président: `vp@linab.ga`
- SG Adjoint: `sg-adjoint@linab.ga`
- Trésorier Adjoint: `tresorier-adjoint@linab.ga`
- Communication: `communication@linab.ga`
- Province admin: `admin@{code}.province.ga` (9 provinces, e.g. `admin@est.province.ga`)
- Club admin: `admin@{clubcode-lowercase}.club.ga` (18 clubs, 2 per province; club code = `{gCode}-{provCode}-{NNN}`, e.g. `admin@g1-est-001.club.ga`)

Also `src/lib/seed.ts` exists as a separate upsert-based alternative (not run by `npm run seed`).

## Other gotchas

- **`next.config.ts`** sets `output: "standalone"` — no static export. Also enables `serverActions.allowedOrigins: ["localhost:3000"]`.
- **`@/`** maps to `./src/*`. `cn()` in `@/lib/utils` for class merging (clsx + tailwind-merge).
- **License PDF** uses `pdf-lib` + `qrcode`; requires `public/fegabo-logo.png` and `public/linab-logo.png`.
- **File upload** POST `/api/upload` saves to `public/uploads/` with UUID filename, returns URL.
- **Status transitions** are enforced server-side in `src/app/api/players/[id]/status/route.ts` via `validTransitions` map — not just a convention. `admin_technique` can force nearly any transition (incl. straight to `licensed`); `secretaire_general` can also reject (`province_approved` → `rejected`) and revert (`linab_approved` → `province_approved`).
- **Payment status is irreversible**: once `paid`/`exempted`, the route refuses further changes (400).
- **pdf-lib**: use the exported `scale(sx, sy)` operator helper — `PDFOperator.of(PDFOperatorNames.ConcatTransformationMatrix, [...])` fails TS types. `save()` writes object streams by default → raw-byte grep for `/MediaBox` finds nothing (load via pdf-lib to inspect). Output embeds timestamps → two saves differ by ±1 byte even with identical content (do not mistake this for a stale cache).
- **Test artifacts are gitignored**: `test-license.pdf`, `LICENCE_RENDU_REFERENCE.png`, `licence-*.pdf`.
- **ESLint** config is flat (`eslint.config.mjs`), using `eslint-config-next` core-web-vitals + typescript presets.
- **Never delete `.next` while `next dev` is running** (Turbopack persistent cache corrupts → ENOENT build-manifest.json + "Another write batch or compaction is already active"). Stop the node processes first (`Get-CimInstance Win32_Process` filter on linab/next), then delete, then restart. Hydration-mismatch errors right after editing a component (e.g. stale `/fiba.jpg` vs current markup in PartnerLogos) are stale Turbopack chunks — a dev-server restart fixes them, no code change.
- **Known proxy gap**: player links in tables point to `/dashboard/players/{id}` and `/player/{id}`, which match NO role prefix in `src/proxy.ts` — authenticated users get redirected to their dashboard instead of seeing the detail/card page. Documented as intentionally omitted from user guides; fix would mean adding prefixes to `roleRoutes`.
