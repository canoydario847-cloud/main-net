/**
 * Production genesis planning + offline attestation helpers for the Main Net desk.
 *
 * Aligns with Privi-Chain / Privi-Network mainnet gates:
 * - planning manifest only (not a live Cosmos genesis file)
 * - default and incomplete plans are NO-GO
 * - never handles private keys, seed phrases, or privileged RPCs
 * - a structured attestation is for human review / multi-party ceremony records
 */

export type GenesisGateId =
  | "allocations"
  | "validators"
  | "pop"
  | "security_audit"
  | "human_launch"
  | "supply_cap";

export type GenesisGate = {
  id: GenesisGateId;
  label: string;
  detail: string;
  ok: boolean;
};

export type GenesisPlan = {
  network: string;
  asset: string;
  test_tokens_have_value: boolean;
  allocations: {
    liquid: number;
    vesting: number;
  };
  vesting: {
    cliff_days: number;
    linear_days: number;
  };
  /** Independent operator identities (labels only — never keys). */
  validators: string[];
  pop_consensus_tested: boolean;
  security_audit_complete: boolean;
  human_launch_approved: boolean;
  /** Optional independently reviewed SHA-256 of frozen genesis bytes (64 hex). */
  expected_genesis_sha256?: string | null;
  chain_id?: string | null;
  denom?: string | null;
  decimals?: number | null;
};

export type GenesisVerdict = {
  go: boolean;
  status: "NO-GO" | "GO";
  gates: GenesisGate[];
  totalSupply: number;
  reasons: string[];
};

/** Proposed native supply ceiling (PRVI). Not a mint authorization. */
export const PROPOSED_SUPPLY_CAP = 1_000_000_000;

/** Desk default: incomplete plan → always NO-GO. */
export const DEFAULT_GENESIS_PLAN: GenesisPlan = {
  network: "privi-mainnet",
  asset: "PRVI",
  test_tokens_have_value: false,
  allocations: {
    liquid: 900_000_000,
    vesting: 100_000_000,
  },
  vesting: {
    cliff_days: 365,
    linear_days: 1095,
  },
  validators: [],
  pop_consensus_tested: false,
  security_audit_complete: false,
  human_launch_approved: false,
  expected_genesis_sha256: null,
  chain_id: null,
  denom: null,
  decimals: null,
};

export function evaluateGenesisPlan(plan: GenesisPlan): GenesisVerdict {
  const totalSupply = plan.allocations.liquid + plan.allocations.vesting;
  const independentValidators = plan.validators
    .map((v) => v.trim())
    .filter(Boolean);
  const uniqueValidators = new Set(independentValidators.map((v) => v.toLowerCase()));

  const gates: GenesisGate[] = [
    {
      id: "supply_cap",
      label: "Supply matches proposed cap",
      detail: `Liquid + vesting must equal ${PROPOSED_SUPPLY_CAP.toLocaleString()} ${plan.asset}.`,
      ok: totalSupply === PROPOSED_SUPPLY_CAP && plan.allocations.liquid >= 0 && plan.allocations.vesting >= 0,
    },
    {
      id: "validators",
      label: "Independent validators (≥ 4)",
      detail: "At least four distinct operator labels. Single-owner multi-node does not count as independence.",
      ok: independentValidators.length >= 4 && uniqueValidators.size >= 4,
    },
    {
      id: "pop",
      label: "POP consensus tested",
      detail: "Proof-of-Participation must be implemented and tested; CometBFT staking alone is not POP.",
      ok: plan.pop_consensus_tested === true,
    },
    {
      id: "security_audit",
      label: "Security audit complete",
      detail: "Independent security / code review recorded before any GO.",
      ok: plan.security_audit_complete === true,
    },
    {
      id: "human_launch",
      label: "Human launch approved",
      detail: "Explicit human-controlled approval. Automation must not override NO-GO.",
      ok: plan.human_launch_approved === true,
    },
    {
      id: "allocations",
      label: "Test tokens have no value",
      detail: "Planning manifest must keep test/dev tokens valueless.",
      ok: plan.test_tokens_have_value === false,
    },
  ];

  const reasons: string[] = [];
  for (const g of gates) {
    if (!g.ok) reasons.push(`${g.label}: not satisfied`);
  }
  if (plan.test_tokens_have_value) {
    reasons.push("Test tokens must remain valueless");
  }
  if (!plan.expected_genesis_sha256 || !/^[a-fA-F0-9]{64}$/.test(plan.expected_genesis_sha256)) {
    reasons.push("Frozen genesis SHA-256 (64 hex) not recorded");
  }
  if (!plan.chain_id || /test|demo|dev/i.test(plan.chain_id)) {
    reasons.push("Reviewed production chain ID missing or looks like a test id");
  }

  // Hard rule: GO only when every gate passes AND frozen hash + chain id present.
  const go =
    gates.every((g) => g.ok) &&
    Boolean(plan.expected_genesis_sha256 && /^[a-fA-F0-9]{64}$/.test(plan.expected_genesis_sha256)) &&
    Boolean(plan.chain_id && !/test|demo|dev/i.test(plan.chain_id));

  return {
    go,
    status: go ? "GO" : "NO-GO",
    gates,
    totalSupply,
    reasons: go ? [] : reasons,
  };
}

/**
 * Canonical JSON for multi-party offline attestation (no secrets).
 * Operators sign this payload outside the app with their own tooling.
 */
export function buildAttestationPayload(plan: GenesisPlan, verdict: GenesisVerdict) {
  return {
    type: "main-net.genesis.attestation.v1",
    network: plan.network,
    asset: plan.asset,
    chain_id: plan.chain_id ?? null,
    denom: plan.denom ?? null,
    decimals: plan.decimals ?? null,
    expected_genesis_sha256: plan.expected_genesis_sha256 ?? null,
    allocations: plan.allocations,
    vesting: plan.vesting,
    validators: plan.validators.map((v) => v.trim()).filter(Boolean),
    gates: verdict.gates.map((g) => ({ id: g.id, ok: g.ok })),
    verdict: verdict.status,
    note: "Attestation records reviewer intent only. It does not mint, launch, or authorize consensus.",
    created_at: new Date().toISOString(),
  };
}

export function attestationJson(plan: GenesisPlan, verdict: GenesisVerdict): string {
  return `${JSON.stringify(buildAttestationPayload(plan, verdict), null, 2)}\n`;
}

/** Browser-safe SHA-256 hex of a UTF-8 string (for payload digests, not private keys). */
export async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
