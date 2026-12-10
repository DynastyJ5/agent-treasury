/**
 * Dynasty Treasury Agent — CLI (devnet only).
 *
 *   node dist/index.js dry-run   Plan transfers from the current (or demo)
 *                                treasury balance. Prints the plan, calls NO
 *                                API and signs NOTHING.
 *   node dist/index.js run       Execute the plan on Solana devnet through
 *                                MultiHopper. Requires MULTIHOPPER_API_KEY
 *                                (mh_test_...) and real recipient wallets in
 *                                the config (see src/agent.ts).
 *
 * Env is read from a local .env file if present (no dotenv dependency).
 */

import { existsSync, readFileSync } from "node:fs";
import { configFromEnv, MultiHopperClient } from "./multihopper";
import {
  DEFAULT_CONFIG,
  decideTransfers,
  executePlannedTransfer,
  logDecision,
  usingExampleRecipients,
} from "./agent";
import {
  getBalanceSol,
  getDevnetConnection,
  keypairPathFromEnv,
  loadOrCreateKeypair,
} from "./wallet";

function loadDotEnv(path = ".env"): void {
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    if (!(key in process.env)) process.env[key] = value;
  }
}

function usage(): never {
  console.log("Usage: node dist/index.js <dry-run|run>");
  console.log("  dry-run   Print the planned transfers (no API calls, no signing).");
  console.log("  run       Execute the plan on Solana devnet via MultiHopper.");
  process.exit(1);
}

async function dryRun(): Promise<void> {
  console.log("[cli] DRY RUN — no API calls, no signing, no funds move.");
  const keypairPath = keypairPathFromEnv();
  let balanceSol: number;
  if (existsSync(keypairPath)) {
    const connection = getDevnetConnection();
    const keypair = await loadOrCreateKeypair(keypairPath);
    balanceSol = await getBalanceSol(connection, keypair.publicKey);
    console.log(`[cli] Treasury ${keypair.publicKey.toBase58()} devnet balance: ${balanceSol} SOL`);
  } else {
    balanceSol = Number(process.env.TREASURY_DEMO_BALANCE_SOL ?? "10");
    console.log(
      `[cli] No keypair file yet (${keypairPath}) — assuming demo balance ${balanceSol} SOL.`,
    );
  }
  const runId = `dry-${Date.now()}`;
  const planned = decideTransfers(balanceSol, DEFAULT_CONFIG, runId);
  if (planned.length === 0) {
    console.log("[cli] No transfers planned.");
    return;
  }
  console.log(`[cli] ${planned.length} transfer(s) would be routed through MultiHopper (devnet):`);
  for (const p of planned) {
    console.log(`  - ${p.amountSol.toFixed(4)} SOL -> ${p.label} (${p.recipientWallet})`);
    console.log(`    reason: ${p.reason}`);
  }
  console.log("[cli] Run `node dist/index.js run` to execute (needs API key + real recipients).");
}

async function run(): Promise<void> {
  // Fails fast with a clear error if the key is missing / not devnet.
  const client = new MultiHopperClient(configFromEnv());
  if (usingExampleRecipients(DEFAULT_CONFIG)) {
    throw new Error(
      "Recipients are still the example placeholders in src/agent.ts. " +
        "Edit DEFAULT_CONFIG.recipients with real devnet recipient wallets first.",
    );
  }
  const connection = getDevnetConnection();
  const keypair = await loadOrCreateKeypair();
  const balanceSol = await getBalanceSol(connection, keypair.publicKey);
  console.log(`[cli] Treasury ${keypair.publicKey.toBase58()} devnet balance: ${balanceSol} SOL`);
  if (balanceSol <= 0) {
    throw new Error(
      "Treasury has 0 devnet SOL. Airdrop some first: " +
        `solana airdrop 2 ${keypair.publicKey.toBase58()} --url devnet`,
    );
  }
  const runId = `run-${Date.now()}`;
  const planned = decideTransfers(balanceSol, DEFAULT_CONFIG, runId);
  if (planned.length === 0) {
    console.log("[cli] No transfers planned — nothing to execute.");
    return;
  }
  for (const p of planned) {
    const result = await executePlannedTransfer(client, connection, keypair, p, DEFAULT_CONFIG);
    logDecision("TRANSFER FINISHED", { id: result.id, status: result.status });
  }
  console.log("[cli] Run complete.");
}

async function main(): Promise<void> {
  loadDotEnv();
  const mode = process.argv[2];
  if (mode === "dry-run") await dryRun();
  else if (mode === "run") await run();
  else usage();
}

main().catch((err: unknown) => {
  console.error(`[cli] ERROR: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
