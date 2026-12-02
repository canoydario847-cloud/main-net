import { useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import {
  DEFAULT_GENESIS_PLAN,
  PROPOSED_SUPPLY_CAP,
  attestationJson,
  evaluateGenesisPlan,
  sha256Hex,
  type GenesisPlan,
} from "@/mainnet/genesis";

export function Genesis() {
  const [plan, setPlan] = useState<GenesisPlan>(DEFAULT_GENESIS_PLAN);
  const [validatorDraft, setValidatorDraft] = useState("");
  const [payloadDigest, setPayloadDigest] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const verdict = useMemo(() => evaluateGenesisPlan(plan), [plan]);
  const payload = useMemo(() => attestationJson(plan, verdict), [plan, verdict]);

  function update<K extends keyof GenesisPlan>(key: K, value: GenesisPlan[K]) {
    setPlan((prev) => ({ ...prev, [key]: value }));
    setPayloadDigest(null);
  }

  function addValidator() {
    const label = validatorDraft.trim();
    if (!label) return;
    setPlan((prev) => ({
      ...prev,
      validators: [...prev.validators, label],
    }));
    setValidatorDraft("");
    setPayloadDigest(null);
  }

  function removeValidator(index: number) {
    setPlan((prev) => ({
      ...prev,
      validators: prev.validators.filter((_, i) => i !== index),
    }));
    setPayloadDigest(null);
  }

  async function digestPayload() {
    const hex = await sha256Hex(payload);
    setPayloadDigest(hex);
  }

  async function copyPayload() {
    try {
      await navigator.clipboard.writeText(payload);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-col gap-3 rounded-md border border-line bg-surface p-4 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-medium tracking-wide text-subtle">Production genesis</p>
          <h2 className="mt-1 font-display text-2xl font-medium tracking-tight">Sign-off desk</h2>
          <p className="mt-2 max-w-2xl text-sm text-pretty text-muted">
            Offline planning and attestation for a native mainnet ceremony. Default state is{" "}
            <strong className="text-fg">NO-GO</strong>. This panel does not mint, launch, or hold
            keys. External reviewers still run hash checks on the real genesis file bytes.
          </p>
        </div>
        <div
          className={cn(
            "shrink-0 rounded-sm border px-4 py-3 text-center",
            verdict.go
              ? "border-up/40 bg-up/10 text-up"
              : "border-down/40 bg-down/10 text-down",
          )}
        >
          <p className="text-xs tracking-wide uppercase opacity-80">Verdict</p>
          <p className="mt-1 font-display text-2xl font-medium">{verdict.status}</p>
        </div>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-md border border-line bg-surface p-4">
          <h3 className="text-sm font-medium text-fg">Network</h3>
          <dl className="mt-3 space-y-2 text-sm">
            <Row label="Network" value={plan.network} />
            <Row label="Asset" value={plan.asset} />
            <Row
              label="Supply"
              value={`${verdict.totalSupply.toLocaleString()} / ${PROPOSED_SUPPLY_CAP.toLocaleString()}`}
            />
            <Row
              label="Vesting"
              value={`${plan.vesting.cliff_days}d cliff · ${plan.vesting.linear_days}d linear`}
            />
          </dl>
          <label className="mt-4 block text-xs text-subtle">
            Reviewed chain ID
            <input
              value={plan.chain_id ?? ""}
              onChange={(e) => update("chain_id", e.target.value || null)}
              placeholder="production chain id only"
              className="mt-1 h-10 w-full rounded-sm border border-line bg-elevated px-3 text-sm text-fg outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            />
          </label>
          <label className="mt-3 block text-xs text-subtle">
            Frozen genesis SHA-256 (64 hex)
            <input
              value={plan.expected_genesis_sha256 ?? ""}
              onChange={(e) => update("expected_genesis_sha256", e.target.value.trim() || null)}
              placeholder="independently reviewed file digest"
              className="mt-1 h-10 w-full rounded-sm border border-line bg-elevated px-3 font-mono text-xs text-fg outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            />
          </label>
        </div>

        <div className="rounded-md border border-line bg-surface p-4">
          <h3 className="text-sm font-medium text-fg">Gates</h3>
          <ul className="mt-3 space-y-2">
            {verdict.gates.map((g) => (
              <li
                key={g.id}
                className="flex items-start gap-3 rounded-sm border border-line bg-elevated px-3 py-2"
              >
                <span
                  className={cn(
                    "mt-0.5 size-2 shrink-0 rounded-full",
                    g.ok ? "bg-up" : "bg-down",
                  )}
                  aria-hidden
                />
                <div className="min-w-0">
                  <p className="text-sm text-fg">{g.label}</p>
                  <p className="text-xs text-subtle">{g.detail}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            <Toggle
              label="POP tested"
              on={plan.pop_consensus_tested}
              onChange={(v) => update("pop_consensus_tested", v)}
            />
            <Toggle
              label="Audit complete"
              on={plan.security_audit_complete}
              onChange={(v) => update("security_audit_complete", v)}
            />
            <Toggle
              label="Human approved"
              on={plan.human_launch_approved}
              onChange={(v) => update("human_launch_approved", v)}
            />
          </div>
        </div>
      </div>

      <div className="rounded-md border border-line bg-surface p-4">
        <h3 className="text-sm font-medium text-fg">Validators (labels only)</h3>
        <p className="mt-1 text-xs text-subtle">
          Record independent operator names for the ceremony roster. Never paste keys or seeds.
        </p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            value={validatorDraft}
            onChange={(e) => setValidatorDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addValidator();
              }
            }}
            placeholder="Operator label"
            className="h-10 min-w-0 flex-1 rounded-sm border border-line bg-elevated px-3 text-sm text-fg outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          />
          <button
            type="button"
            onClick={addValidator}
            className="h-10 rounded-sm border border-line bg-elevated px-4 text-sm font-medium text-fg hover:bg-surface"
          >
            Add
          </button>
        </div>
        <ul className="mt-3 space-y-1">
          {plan.validators.length === 0 ? (
            <li className="text-sm text-subtle">No validators listed — gate fails.</li>
          ) : (
            plan.validators.map((v, i) => (
              <li
                key={`${v}-${i}`}
                className="flex items-center justify-between gap-2 rounded-sm border border-line bg-elevated px-3 py-2 text-sm"
              >
                <span className="truncate">{v}</span>
                <button
                  type="button"
                  onClick={() => removeValidator(i)}
                  className="text-xs text-muted underline-offset-2 hover:underline"
                >
                  Remove
                </button>
              </li>
            ))
          )}
        </ul>
      </div>

      {!verdict.go && verdict.reasons.length > 0 ? (
        <div className="rounded-md border border-down/30 bg-down/5 p-4">
          <h3 className="text-sm font-medium text-down">Blocking reasons</h3>
          <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-muted">
            {verdict.reasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="rounded-md border border-line bg-surface p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="text-sm font-medium text-fg">Offline attestation payload</h3>
            <p className="mt-1 text-xs text-subtle">
              Copy for external multi-party signing. Payload digest is SHA-256 of the JSON below —
              not a chain signature.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void copyPayload()}
              className="h-10 rounded-sm border border-line bg-elevated px-4 text-sm font-medium text-fg hover:bg-surface"
            >
              {copied ? "Copied" : "Copy JSON"}
            </button>
            <button
              type="button"
              onClick={() => void digestPayload()}
              className="h-10 rounded-sm border border-line bg-elevated px-4 text-sm font-medium text-fg hover:bg-surface"
            >
              Digest payload
            </button>
          </div>
        </div>
        {payloadDigest ? (
          <p className="mt-3 break-all font-mono text-xs text-muted">sha256:{payloadDigest}</p>
        ) : null}
        <pre className="mt-3 max-h-64 overflow-auto rounded-sm border border-line bg-elevated p-3 font-mono text-xs text-muted">
          {payload}
        </pre>
      </div>

      <p className="text-xs text-subtle">
        Related:{" "}
        <a
          className="underline-offset-2 hover:underline"
          href="https://github.com/canoydario847-cloud/Privi-Chain/blob/main/docs/GENESIS_VERIFICATION.md"
          target="_blank"
          rel="noreferrer"
        >
          Privi-Chain genesis verification
        </a>
        {" · "}
        <a
          className="underline-offset-2 hover:underline"
          href="https://github.com/canoydario847-cloud/Privi-Network/blob/main/production-network/ops/MAINNET_GATE.md"
          target="_blank"
          rel="noreferrer"
        >
          Mainnet evidence gate
        </a>
        . Automation must not treat this UI as launch authority.
      </p>
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-subtle">{label}</dt>
      <dd className="text-right text-fg">{value}</dd>
    </div>
  );
}

function Toggle({
  label,
  on,
  onChange,
}: {
  label: string;
  on: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => onChange(!on)}
      className={cn(
        "rounded-sm border px-3 py-2 text-xs font-medium transition-colors",
        on ? "border-up/40 bg-up/10 text-up" : "border-line bg-elevated text-muted",
      )}
    >
      {label}: {on ? "yes" : "no"}
    </button>
  );
}
