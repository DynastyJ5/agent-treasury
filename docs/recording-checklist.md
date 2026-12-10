# Recording checklist — Windows PC (Game Bar)

The user records on their Windows PC. No extra software needed: **Xbox Game
Bar** (`Win + G`) is built into Windows 10/11.

## Before you start

1. Close unrelated browser tabs and apps — only the dashboard, the terminal,
   and the explorer should be visible.
2. Chrome: open the dashboard at https://dynastyj5.github.io/agent-treasury/
   (if GitHub Pages is not live yet, open the local file
   `site/index.html` in Chrome instead — same layout, live balances still
   work because they come from the public devnet RPC).
3. Open Windows Terminal / PowerShell, `cd` into the repo folder, and make
   the font big: `Ctrl + mouse wheel up` or Settings → font size 16.
4. Check the treasury has ~2 SOL above reserve before the demo run (see
   `demo-video-script.md` — otherwise the live run pays out nothing).
5. **Secret check:** nothing on screen may show `.env`, the API key, or any
   `*.keypair.json` file. The dashboard and the `run` output contain no secrets.
6. Plug in a microphone/headset if you have one; otherwise the laptop mic is
   fine in a quiet room. Speak the narration lines from the script — one
   shot at a time is fine, they get stitched together.

## Recording with Game Bar

1. Click the window you want to record (Chrome for the dashboard, Terminal
   for the run) so it is in focus.
2. Press `Win + G` → the Game Bar overlay opens.
3. Click the **● Record** button (or press `Win + Alt + R` to start/stop
   directly without opening the overlay).
4. Do the shot. Press `Win + Alt + R` again to stop.
5. The clip is saved to `Videos\Captures` (e.g.
   `C:\Users\<you>\Videos\Captures`). Check it plays back with sound.
6. Record each shot as a separate clip — easier to re-do one bad take than a
   whole 90-second video.

## Capture order (follow the script)

1. Dashboard — title + balances, then scroll to the verified transfers table.
2. Solana Explorer — the completed keeper tx for transfer #1940
   (https://explorer.solana.com/tx/WuV7UDf4mZf5Q2cjjedMMoNTv4uJP8urf94ZVreniGoWngH1RnFatvUL3r9jeEVzZZyvsH6biMbjyZTF1faEU78?cluster=devnet).
3. Terminal — `node dist/index.js run` (fund the treasury first!).
4. Explorer again — the new transfer's status (or the completed #1940 page
   if the new one is still routing; note the cut in the caption).
5. Dashboard again — refreshed balances.

## Subtitles

- Both bounties' videos need subtitles. Easiest path: upload the finished
  video to YouTube as **Unlisted**, let YouTube auto-generate captions, fix
  the mistakes in the editor, then download the .srt — or use CapCut (free)
  "Auto captions" and export with burned-in subtitles.
- Keep the narration exactly to the script lines so the captions match.

## Sending the video back

- Send the finished file (MP4) in the **main chat** as an attachment, or drop
  it in a shared folder and send the link. Say which video it is
  ("demo MultiHopper" or "Build Station #1").
- If the file is large (>100 MB), upload it to YouTube as Unlisted and send
  the link instead — the link itself is what gets submitted.
- After the video is approved, the agent handles the Earn submission
  (1 credit) — the user only posts the Build Station video publicly on
  LinkedIn/Facebook themselves.
