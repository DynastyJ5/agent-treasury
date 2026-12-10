/**
 * Minimal MultiHopper API client (devnet only).
 *
 * Flow (https://dev-docs.multihopper.com/quickstart):
 *   1. POST /api/v1/transfers/estimate      (optional fee estimate)
 *   2. POST /api/v1/transfers              (create + quote, status awaiting_signature)
 *   3. POST /api/v1/transfers/:id/prepare  (serialized transaction bundles)
 *   4. Sign + broadcast keeperFundingTx FIRST, then confirm-broadcast with its
 *      signature immediately. Sign the remaining txs in order, then confirm-broadcast
 *      again with the rest. Transfer moves to `processing`.
 *   5. GET  /api/v1/transfers/:id           (monitor status)
 *
 * Safety: this client refuses to run against anything but devnet. A key starting
 * with mh_live_ or a non-devnet base URL throws before any request is made.
 */

export const DEVNET_BASE_URL = "https://devnet.multihopper.com";
export const SOL_MINT = "So11111111111111111111111111111111111111112";
export const SOL_DECIMALS = 9;
export const LAMPORTS_PER_SOL = 1_000_000_000;

export interface EstimateRequest {
  tokenMint: string;
  amountRaw: string;
  tokenDecimals: number;
  hops: number;
}

export interface EstimateResponse {
  tier: string;
  /** Fee in basis points; 50 = 0.5%. */
  percentFeeBps: number;
  totalFlatFeeLamports: number;
  usdEquivalent: number;
}

export interface CreateTransferRequest {
  tokenMint: string;
  amountRaw: string;
  amountTokens: string;
  tokenDecimals: number;
  tokenSymbol: string;
  sourceOwner: string;
  recipientWallet: string;
  hops: number;
  /** Target arrival time in seconds. */
  arrivalSeconds: number;
  externalId: string;
}

export interface Transfer {
  id: number | string;
  status: string;
  [key: string]: unknown;
}

export interface PreparedTxs {
  routeInitTxs: Array<{ base64: string }>;
  orchestratorInitTx: string;
  sessionInitTxs: string[];
  keeperFundingTx: string;
  recentBlockhash: string;
  lastValidBlockHeight: number;
}

export interface PrepareResponse {
  transfer: Transfer;
  preparedTxs: PreparedTxs;
}

export interface ConfirmBroadcastRequest {
  routeInitSignatures?: string[];
  orchestratorInitSignature?: string;
  sessionInitSignatures?: string[];
  keeperFundingSignature?: string;
}

export interface MultiHopperConfig {
  apiKey: string;
  baseUrl: string;
}

function readEnv(name: string): string | undefined {
  const value = process.env[name];
  return value && value.trim() !== "" ? value.trim() : undefined;
}

/**
 * Build the client config from the environment. Throws a clear error when
 * the API key is missing, when a mainnet key is supplied, or when the base
 * URL is not devnet.
 */
export function configFromEnv(): MultiHopperConfig {
  const apiKey = readEnv("MULTIHOPPER_API_KEY");
  if (!apiKey) {
    throw new Error(
      "MULTIHOPPER_API_KEY is not set. Copy .env.example to .env and add your " +
        "devnet key (mh_test_...) from the MultiHopper devnet dashboard.",
    );
  }
  if (apiKey.startsWith("mh_live_")) {
    throw new Error(
      "Refusing to use a mainnet key (mh_live_...). This agent is devnet-only.",
    );
  }
  if (!apiKey.startsWith("mh_test_")) {
    throw new Error(
      "MULTIHOPPER_API_KEY does not look like a devnet key (expected mh_test_...).",
    );
  }
  const baseUrl = readEnv("MULTIHOPPER_BASE_URL") ?? DEVNET_BASE_URL;
  if (baseUrl !== DEVNET_BASE_URL) {
    throw new Error(
      `Refusing non-devnet base URL: ${baseUrl}. This agent is devnet-only ` +
        `(expected ${DEVNET_BASE_URL}).`,
    );
  }
  return { apiKey, baseUrl };
}

export class MultiHopperClient {
  private readonly apiKey: string;
  private readonly baseUrl: string;

  constructor(config: MultiHopperConfig) {
    this.apiKey = config.apiKey;
    this.baseUrl = config.baseUrl.replace(/\/$/, "");
  }

  private async request<T>(
    path: string,
    options: { method?: string; body?: unknown } = {},
  ): Promise<T> {
    const method = options.method ?? "GET";
    const headers: Record<string, string> = {
      "x-api-key": this.apiKey,
    };
    let body: string | undefined;
    if (method === "POST") {
      headers["Idempotency-Key"] = crypto.randomUUID();
      // Body-less POSTs (prepare) must still carry a JSON body: an empty
      // application/json body is rejected (FST_ERR_CTP_EMPTY_JSON_BODY) and
      // no content-type at all is rejected too (415). An empty object
      // satisfies both; the server ignores its contents for prepare.
      headers["Content-Type"] = "application/json";
      body = JSON.stringify(options.body ?? {});
    }
    const response = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers,
      body,
    });
    if (!response.ok) {
      const text = await response.text().catch(() => "");
      throw new Error(
        `MultiHopper ${options.method ?? "GET"} ${path} failed (${response.status}): ${text}`,
      );
    }
    return (await response.json()) as T;
  }

  /** Step 1 (optional): estimate fees before creating a transfer. */
  async estimate(req: EstimateRequest): Promise<EstimateResponse> {
    return this.request<EstimateResponse>("/api/v1/transfers/estimate", {
      method: "POST",
      body: req,
    });
  }

  /** Step 2: create a transfer and receive a quote. Status: awaiting_signature. */
  async createTransfer(req: CreateTransferRequest): Promise<Transfer> {
    return this.request<Transfer>("/api/v1/transfers", {
      method: "POST",
      body: req,
    });
  }

  /** Step 3: receive the serialized transaction bundles for a transfer. */
  async prepare(transferId: number | string): Promise<PrepareResponse> {
    return this.request<PrepareResponse>(`/api/v1/transfers/${transferId}/prepare`, {
      method: "POST",
    });
  }

  /**
   * Step 4: confirm broadcast. The API hands the transfer to the keeper
   * only after verifying every signature on chain, so broadcast ALL the
   * prepared txs first (keeperFundingTx, then route/orchestrator/session in
   * order) and call this once with every signature. The 200 response wraps
   * the transfer as { transfer: {...} }.
   */
  async confirmBroadcast(
    transferId: number | string,
    signatures: ConfirmBroadcastRequest,
  ): Promise<Transfer> {
    const resp = await this.request<{ transfer?: Transfer } & Transfer>(
      `/api/v1/transfers/${transferId}/confirm-broadcast`,
      {
        method: "POST",
        body: signatures,
      },
    );
    return resp.transfer ?? resp;
  }

  /** Step 5: monitor a transfer's status. */
  async getStatus(transferId: number | string): Promise<Transfer> {
    return this.request<Transfer>(`/api/v1/transfers/${transferId}`);
  }
}
