# Dynasty Treasury Agent

Autonomous AI agent treasury on **Solana devnet** that routes transfers through
[MultiHopper](https://dev-docs.multihopper.com/quickstart). Built for the
Superteam Earn **MultiHopper Build & Route Challenge** (devnet stage).

**DEVNET ONLY.** No mainnet, no real funds, no real SOL. The client refuses
mainnet API keys (`mh_live_...`) and non-devnet base URLs, and `run` mode
refuses to execute while recipients are still placeholders.

## Live demo

- **Dashboard:** https://dynastyj5.github.io/agent-treasury/ — live devnet balances
  (treasury + both recipients, refreshed every 30 s from the public Solana devnet
  RPC) and the verified transfers below. Static site in `site/` (no build step).
- **Source:** https://github.com/DynastyJ5/agent-treasury
- **Bounty:** [MultiHopper Build & Route Challenge](https://superteam.fun/earn/listing/multihopper-build-and-route-challenge-up-to-dollar50000-revenue-share-1)
  on Superteam Earn (provider "Dynasty Jaka" on MultiHopper devnet).

## Verified devnet test — 10 Dec 2026

First end-to-end run: treasury funded with 3 devnet SOL, excess above the 1 SOL
reserve split 60/40 and routed through MultiHopper (7 hops, 300 s arrival).
Both transfers completed on devnet.

| Transfer | Recipient | Amount | Received | Completed (UTC) | Keeper tx |
|---|---|---|---|---|---|
| #1940 | test-ops | 1.193245 SOL | 1.182956 SOL | 16:21:11 | [WuV7UDf4…EU78](https://explorer.solana.com/tx/WuV7UDf4mZf5Q2cjjedMMoNTv4uJP8urf94ZVreniGoWngH1RnFatvUL3r9jeEVzZZyvsH6biMbjyZTF1faEU78?cluster=devnet) |
| #1941 | test-savings | 0.795497 SOL | 0.788927 SOL | 16:23:51 | [5AeQ7p1h…oeYyVm](https://explorer.solana.com/tx/5AeQ7p1hy9gBqwEmzFr6Epsdpswmasn6y3Q1zrjuCf8KmBcNeD71oETUgjiXHz5NDWK51TCgXmj63cFeq4oeYyVm?cluster=devnet) |

Treasury after both payouts: ~0.959 SOL — back near the 1 SOL reserve. The
amount/received gap is MultiHopper's fee (0.5% percent fee + flat per-hop fee).
Orphan transfers #1936–#1939 from earlier debugging runs never executed and are
harmless on devnet.

Integration notes from the test (all verified against the
[MultiHopper OpenAPI spec](https://devnet.multihopper.com/openapi.json)):
`Idempotency-Key` header is required on mutations (MH_070); body-less `prepare`
POST needs a `{}` JSON body (empty body → 400, no content-type → 415);
`confirm-broadcast` requires `routeInitSignatures` and is a single call with all
signatures after broadcasting everything; transaction confirmation polls
`getSignatureStatus` because websocket confirmation fails from this environment.

## How the agent decides

Each run (`decideTransfers` in `src/agent.ts`):

1. **Reserve rule** — the treasury always keeps `reserveSol` (default 1 SOL).
   Nothing is paid out while the balance is at or below the reserve.
2. **Scheduled payout** — when the balance exceeds the reserve, the excess is
   distributed to the configured recipients, split by `shareBps`. Payouts only
   fire when the excess is at least `minPayoutSol` (default 0.05 SOL).
3. **Rebalance** — the whole excess above the reserve is paid out, so the
   treasury returns to (approximately) the reserve after each run.

Every decision is logged with its reason, whether or not a transfer results.

## Transfer flow (MultiHopper)

```
POST /api/v1/transfers/estimate      (optional fee estimate)
POST /api/v1/transfers              (create + quote, awaiting_signature)
POST /api/v1/transfers/:id/prepare  (serialized tx bundles)
  → sign + broadcast everything in order:
      keeperFundingTx FIRST, then routeInit, orchestratorInit, sessionInit
POST /api/v1/transfers/:id/confirm-broadcast  (ALL signatures in one call)
GET  /api/v1/transfers/:id           (poll until completed/failed/cancelled)
```

Note: the quickstart's "confirm keeper first, then the rest" split does not
work — `confirm-broadcast` requires `routeInitSignatures` and hands the
transfer to the keeper only after verifying every signature on chain, so the
agent broadcasts everything first and confirms once.

## Run on devnet

```bash
npm install
npm run build

# 1. Plan only — no API calls, no signing, no funds move.
node dist/index.js dry-run

# 2. Get a devnet API key from the MultiHopper devnet dashboard, then:
cp .env.example .env
# edit .env: MULTIHOPPER_API_KEY=mh_test_...

# 3. Edit src/agent.ts DEFAULT_CONFIG.recipients with real devnet wallets.

# 4. Fund the treasury (free devnet SOL) and run:
node dist/index.js run
```

The treasury keypair is generated on first run at `treasury-keypair.json`
(mode 0600) and never committed. Fund it with:
`solana airdrop 2 <treasury-address> --url devnet`.

## Layout

- `src/multihopper.ts` — MultiHopper client (estimate, create, prepare,
  confirm-broadcast, status) with devnet-only guards.
- `src/wallet.ts` — devnet keypair load/generate + RPC connection.
- `src/agent.ts` — strategy (reserve / payout / rebalance) + execution.
- `src/index.ts` — CLI (`dry-run` / `run`) + tiny `.env` loader.
- `site/index.html` — static dashboard (live devnet balances + verified
  transfers); deployed to GitHub Pages as the live product URL.
- `docs/` — demo video script, Build Station video script, recording checklist.

## What remains

- **Done:** devnet `mh_test_...` key issued and stored in `.env`; real devnet
  recipients wired in; first devnet transfer test passed (both payouts
  completed — see table above); dashboard site in `site/`.
- **Deploy the dashboard** to GitHub Pages: create the repo
  `DynastyJ5/agent-treasury`, push, then set repo Settings → Pages →
  Source: **GitHub Actions** once. The workflow in
  `.github/workflows/pages.yml` deploys `site/` on every push, so the live
  product URL becomes https://dynastyj5.github.io/agent-treasury/.
  (Classic "deploy from branch" Pages only allows `/` or `/docs` as the
  folder, which is why this uses the Actions workflow instead.)
- **Demo video (60–90 s)** for the MultiHopper submission — script in
  `docs/demo-video-script.md`.
- **Build Station race-update video (≤2 min)** — script in
  `docs/build-station-video-script.md`; post on LinkedIn/Facebook, submit one
  Earn entry.
- **MultiHopper submission** (1 credit): live product URL + demo video, repo +
  docs, integration identifier + tx evidence, volume summary. Note the prize
  bar: ≥$100,000 qualifying **production** volume; devnet volume does not
  count, and production needs an `mh_live_` key + production onboarding.
- **Production later (out of scope for now)**: `mh_live_` key, production
  onboarding, and the ≥$100k production-volume bar for the bounty.
