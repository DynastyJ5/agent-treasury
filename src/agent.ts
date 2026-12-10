/**
 * Dynasty Treasury Agent — decision logic + execution.
 *
 * Strategy (v0 skeleton, devnet):
 *   1. RESERVE RULE — always keep `reserveSol` in the treasury. Nothing is
 *      paid out while the balance is at or below the reserve.
 *   2. SCHEDULED PAYOUT — when the balance exceeds the reserve, the excess is
 *      distributed to the configured recipients, split by `shareBps`.
 *      Payouts only fire when the excess is at least `minPayoutSol`, so dust
 *      does not trigger transfers.
 *   3. REBALANCE — each run rebalances the treasury back toward the reserve
 *      target: the whole excess above the reserve is paid out, so the
 *      treasury returns to (approximately) the reserve after a run.
 *
 * Every decision is logged with its reason, whether it results in a transfer
 * or not. Transfers are routed through MultiHopper (see multihopper.ts).
 *
 * NOTE: `EXAMPLE_RECIPIENTS` are placeholder addresses (the System Program
 * and the SPL Token Program). `run` mode refuses to execute while all
 * recipients are still placeholders — edit `DEFAULT_CONFIG.recipients` with
 * real devnet recipient wallets first.
 */

import {
  Connection,
  Keypair,
  VersionedTransaction,
} from "@solana/web3.js";
import {
  LAMPORTS_PER_SOL,
  MultiHopperClient,
  SOL_DECIMALS,
  SOL_MINT,
  type PreparedTxs,
  type Transfer,
} from "./multihopper";

export interface Recipient {
  wallet: string;
  label: string;
  /** Share of each payout in basis points (10000 = 100%). Must sum to 10000. */
  shareBps: number;
}

export interface TreasuryConfig {
  /** SOL always kept in the treasury. */
  reserveSol: number;
  /** Minimum excess (SOL) that triggers a payout run. */
  minPayoutSol: number;
  /** MultiHopper hops (routing depth). */
  hops: number;
  /** Target arrival time in seconds. */
  arrivalSeconds: number;
  recipients: Recipient[];
}

/** Placeholder recipients — replace with real devnet wallets before running. */
export const EXAMPLE_RECIPIENTS: Recipient[] = [
  { wallet: "11111111111111111111111111111111", label: "example-ops", shareBps: 6000 },
  {
    wallet: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
    label: "example-savings",
    shareBps: 4000,
  },
];

export const DEFAULT_CONFIG: TreasuryConfig = {
  reserveSol: 1,
  minPayoutSol: 0.05,
  hops: 7,
  arrivalSeconds: 300,
  recipients: [
    {
      wallet: "CeBXQuSRBaNMQYhFSGAqWxWR5wQEJ2qg83Sb21Y2EbRf",
      label: "test-ops",
      shareBps: 6000,
    },
    {
      wallet: "EZk7ju1jatv7Y2qCjWUU3u17nAXbapucJV2CjZ2gDCJ9",
      label: "test-savings",
      shareBps: 4000,
    },
  ],
};

export interface PlannedTransfer {
  recipientWallet: string;
  label: string;
  amountSol: number;
  amountLamports: number;
  reason: string;
  externalId: string;
}

export function logDecision(message: string, detail?: Record<string, unknown>): void {
  const line = `[agent] ${new Date().toISOString()} ${message}`;
  console.log(detail ? `${line} ${JSON.stringify(detail)}` : line);
}

/** Decide what (if anything) the treasury should pay out this run. */
export function decideTransfers(
  balanceSol: number,
  config: TreasuryConfig,
  runId: string,
): PlannedTransfer[] {
  if (balanceSol <= config.reserveSol) {
    logDecision("NO PAYOUT — balance at or below reserve", {
      balanceSol,
      reserveSol: config.reserveSol,
      reason: "treasury must keep its reserve; nothing to distribute",
    });
    return [];
  }

  const excessSol = balanceSol - config.reserveSol;
  if (excessSol < config.minPayoutSol) {
    logDecision("NO PAYOUT — excess below minimum payout", {
      balanceSol,
      reserveSol: config.reserveSol,
      excessSol,
      minPayoutSol: config.minPayoutSol,
      reason: "excess too small; waiting for more to accrue",
    });
    return [];
  }

  logDecision("PAYOUT DECIDED — distributing excess above reserve", {
    balanceSol,
    reserveSol: config.reserveSol,
    excessSol,
    reason: `rebalance treasury back to ${config.reserveSol} SOL reserve`,
  });

  const totalShare = config.recipients.reduce((sum, r) => sum + r.shareBps, 0);
  return config.recipients.map((recipient, i) => {
    const amountSol = (excessSol * recipient.shareBps) / totalShare;
    const amountLamports = Math.floor(amountSol * LAMPORTS_PER_SOL);
    const planned: PlannedTransfer = {
      recipientWallet: recipient.wallet,
      label: recipient.label,
      amountSol,
      amountLamports,
      reason:
        `scheduled payout #${i + 1}/${config.recipients.length}: ` +
        `${recipient.shareBps / 100}% share of ${excessSol.toFixed(4)} SOL excess ` +
        `above ${config.reserveSol} SOL reserve`,
      externalId: `${runId}-${recipient.label}`,
    };
    logDecision("PLANNED TRANSFER", {
      recipient: recipient.label,
      wallet: recipient.wallet,
      amountSol: planned.amountSol,
      reason: planned.reason,
    });
    return planned;
  });
}

/** True when every recipient is still a placeholder — run mode must refuse. */
export function usingExampleRecipients(config: TreasuryConfig): boolean {
  const exampleWallets = new Set(EXAMPLE_RECIPIENTS.map((r) => r.wallet));
  return config.recipients.every((r) => exampleWallets.has(r.wallet));
}

async function signAndSend(
  connection: Connection,
  keypair: Keypair,
  base64Tx: string,
  label: string,
): Promise<string> {
  const tx = VersionedTransaction.deserialize(Buffer.from(base64Tx, "base64"));
  tx.sign([keypair]);
  const signature = await connection.sendRawTransaction(tx.serialize(), {
    skipPreflight: false,
  });
  // Confirm by polling getSignatureStatus, NOT by confirmTransaction: the
  // VM's websocket connection to the devnet RPC fails its TLS handshake
  // (ws EPROTO "wrong version number"), so the subscription-based confirm
  // times out after 30s even though the tx lands on-chain. This bit the
  // first run at the keeperFundingTx step (tx 5W1zy3j... finalized fine).
  const start = Date.now();
  while (Date.now() - start < 60_000) {
    const status = await connection.getSignatureStatus(signature);
    const confirmation = status.value?.confirmationStatus;
    if (confirmation === "confirmed" || confirmation === "finalized") {
      if (status.value?.err) {
        throw new Error(
          `Transaction ${signature} failed on-chain: ${JSON.stringify(status.value.err)}`,
        );
      }
      console.log(`[agent] Broadcast ${label}: ${signature} (${confirmation})`);
      return signature;
    }
    await sleep(1000);
  }
  throw new Error(
    `Transaction ${signature} was not confirmed in 60 seconds. It may still ` +
      `have landed — check it on the Solana Explorer (devnet) before retrying.`,
  );
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Execute one planned transfer end-to-end through MultiHopper:
 * estimate -> create -> prepare -> sign + broadcast everything in order
 * (keeperFundingTx FIRST, then route/orchestrator/session) -> one
 * confirm-broadcast with all signatures -> poll status.
 */
export async function executePlannedTransfer(
  client: MultiHopperClient,
  connection: Connection,
  keypair: Keypair,
  planned: PlannedTransfer,
  config: TreasuryConfig,
): Promise<Transfer> {
  const amountTokens = (planned.amountLamports / LAMPORTS_PER_SOL)
    .toFixed(SOL_DECIMALS)
    .replace(/0+$/, "")
    .replace(/\.$/, ".0");

  // Step 1 (optional): fee estimate.
  const estimate = await client.estimate({
    tokenMint: SOL_MINT,
    amountRaw: String(planned.amountLamports),
    tokenDecimals: SOL_DECIMALS,
    hops: config.hops,
  });
  logDecision("FEE ESTIMATE", {
    recipient: planned.label,
    percentFeeBps: estimate.percentFeeBps,
    totalFlatFeeLamports: estimate.totalFlatFeeLamports,
    usdEquivalent: estimate.usdEquivalent,
  });

  // Step 2: create the transfer.
  const transfer = await client.createTransfer({
    tokenMint: SOL_MINT,
    amountRaw: String(planned.amountLamports),
    amountTokens,
    tokenDecimals: SOL_DECIMALS,
    tokenSymbol: "SOL",
    sourceOwner: keypair.publicKey.toBase58(),
    recipientWallet: planned.recipientWallet,
    hops: config.hops,
    arrivalSeconds: config.arrivalSeconds,
    externalId: planned.externalId,
  });
  logDecision("TRANSFER CREATED", { id: transfer.id, status: transfer.status });
  const transferId = transfer.id;

  // Step 3: prepare transaction bundles.
  const { preparedTxs }: { preparedTxs: PreparedTxs } = await client.prepare(transferId);

  // Step 4: sign + broadcast everything in order — keeperFundingTx FIRST —
  // then confirm ONCE with all signatures. The API's confirm-broadcast
  // requires routeInitSignatures (OpenAPI: required) and hands the transfer
  // to the keeper only after verifying every signature on chain, so the
  // quickstart's "confirm keeper first, then the rest" split does not work
  // (400 routeInitSignatures: Required).
  const keeperFundingSignature = await signAndSend(
    connection,
    keypair,
    preparedTxs.keeperFundingTx,
    "keeperFundingTx",
  );
  const routeInitSignatures: string[] = [];
  for (let i = 0; i < preparedTxs.routeInitTxs.length; i += 1) {
    routeInitSignatures.push(
      await signAndSend(connection, keypair, preparedTxs.routeInitTxs[i].base64, `routeInitTx[${i}]`),
    );
  }
  const orchestratorInitSignature = preparedTxs.orchestratorInitTx
    ? await signAndSend(connection, keypair, preparedTxs.orchestratorInitTx, "orchestratorInitTx")
    : undefined;
  const sessionInitSignatures: string[] = [];
  for (let i = 0; i < preparedTxs.sessionInitTxs.length; i += 1) {
    sessionInitSignatures.push(
      await signAndSend(connection, keypair, preparedTxs.sessionInitTxs[i], `sessionInitTx[${i}]`),
    );
  }
  const confirmed = await client.confirmBroadcast(transferId, {
    keeperFundingSignature,
    routeInitSignatures,
    orchestratorInitSignature,
    sessionInitSignatures,
  });
  logDecision("BROADCAST CONFIRMED — transfer processing", {
    id: transferId,
    status: confirmed.status,
  });

  // Step 5: poll status until terminal (or timeout after ~2 min).
  const terminal = new Set(["completed", "failed", "cancelled"]);
  for (let attempt = 0; attempt < 24; attempt += 1) {
    await sleep(5000);
    const status = await client.getStatus(transferId);
    logDecision("STATUS POLL", { id: transferId, status: status.status });
    if (terminal.has(String(status.status))) return status;
  }
  const last = await client.getStatus(transferId);
  logDecision("STATUS POLL TIMEOUT — last known status", { id: transferId, status: last.status });
  return last;
}
