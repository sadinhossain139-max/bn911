# BN911 — Online Casino & Gaming Platform (Frontend)

A production-quality, player-facing **Next.js 14 (App Router) + TypeScript + Tailwind CSS** presentation layer for **BN911**.

## 1. Architecture Principles

- **Thin Presentation Layer:** Zero API keys, zero direct game-provider fetches, and zero client-side wallet mutations. All game sessions, wagers, deposits, withdrawals, and responsible gaming locks flow through a swappable async API boundary (`src/lib/api-mock.ts`).
- **Single-Currency BDT (`৳`) Only:** Every balance, stake, jackpot, bonus, and transaction formats strictly in Bangladeshi Taka via `formatBDT()` with Space Grotesk `tabular-nums` (`.font-numeric`). No currency switcher exists.
- **Seamless Wallet Server-Truth:** Balances (`Available`, `Bonus`, `Locked`) mirror authoritative backend state. Game iframes communicate strictly via same-origin `postMessage` in mock mode and server-to-server callbacks in production.
- **Calm Responsible Gaming Separation:** `/responsible-gaming` is visually isolated via `.rg-calm-theme` (muted slate-teal palette, zero neon glow, zero VIP gold, zero promotional banners) with enforced client + mock-server guards across deposits, promo claims, `/game/[slug]`, and `/crash`.
- **Ethical AI Assistant:** Clearly badged `AI` (never human), gated behind an explicit opt-in consent prompt, equipped with persistent `Set a limit` and `Talk to a human` actions, and hard-routed to `/responsible-gaming` for all safety/control keywords.

---

## 2. Tech Stack & Local Development

- **Framework:** Next.js 14 (App Router, `src/` convention)
- **Language:** TypeScript 5 (`strict: true`, zero `any`)
- **Styling:** Tailwind CSS 3.4, `tailwindcss-animate`, `class-variance-authority`, `clsx`, `tailwind-merge`
- **Motion & Icons:** `framer-motion` (reduced-motion aware), `lucide-react`
- **State:** `zustand` (`persist` with `skipHydration: true` for UI preferences only)

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Static checks
npm run typecheck
npm run lint

# Production build & run
npm run build
npm run start
```

---

## 3. Route Map

| Route | Layout Group | Purpose |
| --- | --- | --- |
| `/` | `(app)` | Lobby: Hero carousel, VIP Gold jackpot pool, Live Winners marquee, Recently Played rail, synced Category/Provider/Search filters, paginated 2–5 col game grid |
| `/game/[slug]` | `(app)` | 16:9 Game Launch stage, loading overlay, fullscreen/reload/favorite toolbar, same-origin `postMessage` seamless-wallet bridge, telemetry panel, Related Games shelf |
| `/mock-frame/[slug]` | Standalone | Isolated dark-neon mock provider iframe target with stake simulator and same-origin `BN911_MOCK_BET` / `BN911_SESSION_SYNC` bridge |
| `/crash` | `(app)` | Shared Multiplayer Crash Arena: Last 20 rounds strip, 16:9 Aviator stage, mandatory server-callback disclaimer, sticky Live Round Bets sidebar |
| `/wallet` | `(app)` | Server-synced BDT balances (Available, Bonus, Locked), KYC banner, Deposit & Withdraw modals, filterable paginated Transaction `DataTable` |
| `/promotions` | `(app)` | Filterable BDT bonus cards with upfront wagering/min-deposit/expiry metadata, opt-in state, and Full Terms modal |
| `/vip` | `(app)` | VIP Gold status progress hero, 5-tier visual ladder (`Bronze` → `Diamond`), and responsive Perk Comparison table |
| `/responsible-gaming` | `(app)` | `.rg-calm-theme` safety center: live `HH:MM:SS` session timer, reality check selector, BDT deposit/loss/wager limits, Cooling-Off modal, Self-Exclusion confirmation modal, independent help resources |
| `/support` | `(app)` | Human Live Chat ticket modal, explicit AI Assistant entry point, Responsible Gaming shortcut, and searchable FAQ accordion |
| `/auth/login` | `(auth)` | Isolated centered neon login card with username/email/BD-mobile validation |
| `/auth/register` | `(auth)` | Isolated registration card with `+880` BD mobile validation, 4-bar password strength meter, mandatory `18+` & Terms/RG checkboxes |

---

## 4. Backend Integration (`mock` vs `live` Mode)

BN911 routes all API calls through a single typed facade at `src/lib/api.ts`:

- **Default (`NEXT_PUBLIC_API_MODE=mock`)**: Uses `src/lib/api-mock.ts` for 100% offline preview with zero backend dependencies.
- **Live (`NEXT_PUBLIC_API_MODE=live`)**: Uses `src/lib/api-client.ts` against the FastAPI backend (`/home/antigravity/bn911-backend`) with automatic JWT access/refresh rotation, `Idempotency-Key` headers on wallet mutations, and live Crash Arena SSE streaming (`/api/v1/crash/stream`).

Copy `.env.example` to `.env.local` to toggle modes:

```bash
cp .env.example .env.local
# NEXT_PUBLIC_API_MODE=live
# NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
```

| `api.ts` Function | Live Backend Endpoint | Backing Store |
| --- | --- | --- |
| `getGames` | `GET /api/v1/games` | **PostgreSQL (Supabase)** + Redis catalog cache |
| `getGameBySlug` | `GET /api/v1/games/:slug` | **PostgreSQL (Supabase)** + Redis cache |
| `getRelatedGames` | `GET /api/v1/games/:slug/related` | **PostgreSQL (Supabase)** + Redis cache |
| `getProviders` | `GET /api/v1/providers` | **PostgreSQL (Supabase)** + Redis cache |
| `getHeroSlides` | `GET /api/v1/lobby/hero-slides` | **PostgreSQL (Supabase)** CMS table + Redis cache |
| `getLiveWinners` | `GET /api/v1/lobby/live-winners` | **Redis** (sorted set / pub-sub feed from settled payouts) |
| `getJackpotPool` | `GET /api/v1/lobby/jackpot-pool` | **Redis** (low-latency cached aggregate pool) |
| `getBalance` | `GET /api/v1/wallet/balance` | **PostgreSQL (Supabase)** source of truth + Redis read cache |
| `getTransactions` | `GET /api/v1/wallet/transactions` | **PostgreSQL (Supabase)** indexed immutable ledger |
| `createDeposit` | `POST /api/v1/wallet/deposits` | **PostgreSQL (Supabase)** ledger + MFS/payment webhook + RG limit check |
| `createWithdraw` | `POST /api/v1/wallet/withdrawals` | **PostgreSQL (Supabase)** transactional debit + payout queue |
| `placeMockBet` | `POST /api/v1/games/:slug/wager` | **PostgreSQL (Supabase)** seamless-wallet provider callback |
| `getCrashHistory` | `GET /api/v1/crash/history` | **Redis** ring buffer / WebSocket fan-out |
| `getCrashLiveBets` | `GET /api/v1/crash/live-bets` | **Redis** live round hash / WebSocket fan-out |
| `launchGameSession` | `POST /api/v1/games/:slug/session` | **Redis** short-lived one-time session token + aggregator launch URL |
| `getPromotions` | `GET /api/v1/promotions` | **PostgreSQL (Supabase)** promotions & wagering rules |
| `getVipTiers` | `GET /api/v1/vip/tiers` | **PostgreSQL (Supabase)** tier config & cumulative player wager totals |
| `updateResponsibleGamingLimits` | `PATCH /api/v1/responsible-gaming/limits` | **PostgreSQL (Supabase)** authoritative safety locks + 24h increase cooldown |

### Replacing `/mock-frame/[slug]` in Production
In production, `launchGameSession(slug)` calls your backend `POST /api/v1/games/:slug/session`. Your backend verifies that the user is not self-excluded or cooling off, mints a short-lived session token in **Redis**, requests a one-time launch URL from your licensed game aggregator, and returns `{ sessionId, gameSlug, launchUrl, expiresAt, serverBalanceBDT }`. The `/game/[slug]` and `/crash` iframes then render that aggregator URL directly while your backend settles all debits/credits in **PostgreSQL** via signed provider callbacks.

---

## 5. Ethical AI & Responsible Gaming Checklist

- [x] `AI Assistant` header + explicit `AI` badge (never impersonates a human)
- [x] Mandatory first-open opt-in consent gate before chat unlocks
- [x] Persistent `Set a limit` (`/responsible-gaming`) and `Talk to a human` (`/support`) bar
- [x] Always-visible footer disclaimer (`"AI can make mistakes. For account issues, contact support."`)
- [x] Hard keyword routing of limit/break/cooling-off/self-exclusion/loss intents to `/responsible-gaming`
- [x] Calm `.rg-calm-theme` visual isolation on `/responsible-gaming`
- [x] Live `HH:MM:SS` session duration tracker + reality-check interval controls
- [x] Daily deposit limit, weekly loss limit, daily wager limit, cooling-off modal, and mandatory checkbox-confirmed self-exclusion enforced across deposits, promotions, `/game/[slug]`, and `/crash`
- [x] Zero currency switchers, zero user switchers, zero fake urgency, zero API keys in frontend code
