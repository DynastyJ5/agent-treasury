/**
 * Devnet treasury wallet.
 *
 * The keypair lives in a local JSON file (default ./treasury-keypair.json) and
 * is generated on first run if missing. It is NEVER committed (.gitignore) and
 * the secret key is NEVER logged. Devnet only — this wallet must never hold
 * real funds.
 */

import { promises as fs } from "node:fs";
import { Connection, Keypair, PublicKey, clusterApiUrl } from "@solana/web3.js";

export const DEFAULT_KEYPAIR_PATH = "./treasury-keypair.json";

export function keypairPathFromEnv(): string {
  return process.env.TREASURY_KEYPAIR_PATH?.trim() || DEFAULT_KEYPAIR_PATH;
}

export function rpcUrlFromEnv(): string {
  return process.env.SOLANA_RPC_URL?.trim() || clusterApiUrl("devnet");
}

/** Load the treasury keypair, or generate + save a new one (mode 0600). */
export async function loadOrCreateKeypair(
  path: string = keypairPathFromEnv(),
): Promise<Keypair> {
  try {
    const raw = await fs.readFile(path, "utf8");
    const secret = Uint8Array.from(JSON.parse(raw) as number[]);
    const keypair = Keypair.fromSecretKey(secret);
    console.log(`[wallet] Loaded treasury keypair ${keypair.publicKey.toBase58()} from ${path}`);
    return keypair;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
    const keypair = Keypair.generate();
    await fs.writeFile(path, JSON.stringify(Array.from(keypair.secretKey)), {
      mode: 0o600,
    });
    console.log(
      `[wallet] Generated new devnet treasury keypair ${keypair.publicKey.toBase58()} -> ${path}`,
    );
    console.log(
      "[wallet] Fund it with free devnet SOL: `solana airdrop 2 <address> --url devnet`",
    );
    return keypair;
  }
}

export function getDevnetConnection(): Connection {
  const url = rpcUrlFromEnv();
  if (!url.includes("devnet")) {
    throw new Error(`Refusing non-devnet RPC URL: ${url}. This agent is devnet-only.`);
  }
  return new Connection(url, "confirmed");
}

export async function getBalanceSol(
  connection: Connection,
  owner: PublicKey,
): Promise<number> {
  const lamports = await connection.getBalance(owner);
  return lamports / 1_000_000_000;
}
