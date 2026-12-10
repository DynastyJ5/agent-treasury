# Build Station video script — Race Update (max 2 minutes)

**Bounty:** Build Station — Winter Challenge | Race Updates ($1,000 across 15
winners: 5× $100 Standout + 10× $50 Highlights).
**Rules that matter:** max 2 min per video, English or Vietnamese, **with
subtitles**; show the work (demo, screen recording, code, prototype);
unfinished work and failed experiments count if you explain what was learned.
Post publicly on **X, LinkedIn, or Facebook** — the user has no X account, so
**LinkedIn or Facebook**. Tag @SuperteamVN and @solana where the platform
allows; hashtags **#WinterChallenge #RaceUpdates**. One Earn entry, unlimited
video updates. Judging: progress 30%, learning 30%, reflection 20%,
communication 10%, participation bonus up to 10%. Views/likes don't count.
**Deadline: 19 Jan 2027, 23:59 Vietnam time (UTC+7).**

**Product in this video:** Dynasty Treasury — the same AI agent treasury built
for the MultiHopper challenge (devnet stage). This video covers the build from
scaffold (10 Dec) to the first verified devnet transfers.

## Script (target ~1:45, hard cap 2:00)

| Time | On screen | Narration |
|---|---|---|
| 0:00–0:15 | Dashboard (live balances) | "Week one of the Winter Challenge. I built Dynasty Treasury — an AI agent treasury on Solana. It holds a one SOL reserve and routes every payout through MultiHopper, by itself." |
| 0:15–0:35 | Terminal: `node dist/index.js run` output (payout decided, transfer created, broadcast confirmed) | "The agent reads its own balance, splits the excess sixty-forty between ops and savings, and executes the whole MultiHopper flow — estimate, create, prepare, sign, broadcast, confirm." |
| 0:35–0:55 | Explorer: transfer #1940 completed; recipients' balances on the dashboard | "First test, December 10th: two payouts, both completed on devnet. 1.19 SOL to ops, 0.79 to savings. Treasury back at its reserve." |
| 0:55–1:20 | Code: `src/multihopper.ts` — highlight the Idempotency-Key line and the `{}` body comment; then `src/agent.ts` polling confirm | "What I learned: the API is stricter than its quickstart. Mutations need an idempotency key, the prepare call needs a JSON body even when it's empty, confirm-broadcast takes all signatures in one call — and websocket confirmation fails from my environment, so I poll instead. Four fixes, all verified against the OpenAPI spec." |
| 1:20–1:40 | Phantom screenshot (the "Failed to simulate" warning) + faucet page | "Honest reflection: the hard part wasn't the code. Phantom blocked the first signature because simulation failed, and the faucet wanted a GitHub login before giving test SOL. Devnet is free, but it still makes you earn it." |
| 1:40–1:55 | Dashboard + repo README | "Next: deploy this dashboard, record the demo, submit to MultiHopper — and then the real bar: a hundred thousand dollars of production volume. That's the race from here." |

## Caption to post with the video (LinkedIn / Facebook)

> Winter Challenge race update #1: Dynasty Treasury — an AI agent treasury on
> Solana that routes payouts through MultiHopper. First devnet test passed:
> two payouts completed on chain. The API fought back (idempotency keys, empty
> bodies, broken websockets) — all fixed and verified. Next: deploy + submit.
> Built with Superteam Vietnam support. #WinterChallenge #RaceUpdates

## Checklist before posting

- [ ] Video ≤ 2:00, subtitles burned in or .srt uploaded.
- [ ] Post is **public** on LinkedIn or Facebook.
- [ ] Caption includes #WinterChallenge #RaceUpdates and mentions Superteam Vietnam.
- [ ] Keep the post + link live through the winner announcement (22–26 Jan 2027).
- [ ] Add the video link + date to the single Earn entry ("Anything Else" or a
      linked Google Doc) — do NOT create a second Earn entry.
