# Demo video script — MultiHopper submission (60–90 seconds)

**Purpose:** prove the product works end-to-end on devnet: an AI agent treasury
that decides payouts itself and routes them through MultiHopper.
**Target length:** 60–90 seconds. No face on camera needed — screen recording
with voiceover. Subtitles on (YouTube/LinkedIn auto-captions are not enough;
burn in or upload an .srt — see `recording-checklist.md`).

**Before recording:** fund the treasury so a live run actually pays out.
The treasury is at ~0.959 SOL, just under the 1 SOL reserve, so a plain
`run` would do nothing. Send ~2 devnet SOL to the treasury first
(`HA2iosfunQqJWe4LxwK9MPydzGetCdfE5EonGg2wvex6`) from Phantom on Devnet —
then the run pays out ~1.9 SOL excess. If funding is not possible, fall back
to shot 3b (show the saved log of the verified 10 Dec run instead of a live run).

## Shot list

| # | Time | On screen | Narration (say exactly this, or close) |
|---|---|---|---|
| 1 | 0:00–0:08 | Dashboard https://dynastyj5.github.io/agent-treasury/ — title + live balances | "This is Dynasty Treasury — an AI agent treasury on Solana. It keeps a one SOL reserve, and routes every payout through MultiHopper." |
| 2 | 0:08–0:20 | Scroll to "Verified devnet transfers" — hover/click the #1940 explorer link, show the Solana Explorer page with the completed keeper tx | "The first test already ran on devnet: two payouts, both completed — 1.19 SOL to ops, 0.79 to savings. Every transaction is verifiable on the explorer." |
| 3 | 0:20–0:38 | Terminal in `~/workspace/superteam/agent-treasury` — run `node dist/index.js run`. Show "PAYOUT DECIDED", "TRANSFER CREATED", "Broadcast keeperFundingTx (finalized)", "BROADCAST CONFIRMED — transfer processing" | "Now a live run. The agent sees the balance above reserve, splits the excess sixty-forty, creates the MultiHopper transfer, signs and broadcasts everything itself." |
| 4 | 0:38–0:55 | Cut to Solana Explorer devnet, transfer #1940 (or the new transfer ID): status "completed", hops executed. If the new run is still routing, show its "active" status + executed hops, then cut to the completed #1940 page | "MultiHopper routes it hop by hop — seven hops — and the transfer completes on chain. No human touched any step after the run started." |
| 5 | 0:55–1:10 | Dashboard again — refreshed balances: treasury back near 1 SOL, recipients increased | "The treasury is back at its reserve, the recipients got paid, and the whole flow is in the repo. Devnet today — production volume is the next step." |
| 6 | 1:10–1:25 | Repo README on GitHub (https://github.com/DynastyJ5/agent-treasury) — scroll the "Verified devnet test" table | "Source, run instructions, and the verified test table are all public in the repo. Built for the MultiHopper Build and Route Challenge." |

## Notes for the editor

- **Cuts are honest:** the hop routing takes ~5 minutes in real time. The video
  cuts from "broadcast confirmed" to the completed explorer page — say so in
  the caption ("routing takes ~5 min; cut for length") so nobody thinks it was faked.
- Keep the terminal font large (16 pt+) and the browser at 100% zoom so text
  is readable at 1080p.
- Do NOT show `.env`, the API key, or any keypair file on screen. The
  dashboard and terminal output contain no secrets — verify before recording.
- End card (last 3 s): product name + dashboard URL + repo URL, on a plain
  dark background.
