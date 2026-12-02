# Production genesis sign-off (Main Net desk)

The **Genesis** tab on the Main Net desk is an offline planning and attestation surface for a future native mainnet ceremony.

## Rules

1. **Default is NO-GO.** Incomplete plans, missing validators, untested POP, missing audit, or missing human approval all fail closed.
2. **No keys.** The desk never accepts seed phrases, validator private keys, or privileged RPC credentials.
3. **Not a launch switch.** A GO verdict in the UI is a local consistency check only. It does not mint, start consensus, or authorize migration.
4. **Frozen file hash is external.** Operators still compute `sha256sum` on the real genesis file bytes and compare across independent reviewers (see Privi-Chain docs).

## Gates evaluated in `src/mainnet/genesis.ts`

| Gate | Requirement |
| --- | --- |
| Supply cap | Liquid + vesting = 1,000,000,000 proposed units |
| Validators | ≥ 4 distinct operator labels |
| POP | `pop_consensus_tested` |
| Security audit | `security_audit_complete` |
| Human launch | `human_launch_approved` |
| Test tokens | `test_tokens_have_value === false` |
| Frozen SHA-256 | 64-hex digest recorded |
| Chain ID | Present and not a test/demo/dev style id |

## Offline attestation

1. Fill the plan and roster on the Genesis tab.
2. **Copy JSON** — payload type `main-net.genesis.attestation.v1`.
3. **Digest payload** — browser SHA-256 of that JSON (not a chain signature).
4. Operators sign the payload or its digest with **their own** offline tooling.
5. Separately verify the actual genesis file:

```bash
sha256sum /secure/review/privi-genesis.json
python3 tools/verify_genesis_snapshot.py \
  --genesis /secure/review/privi-genesis.json \
  --chain-id REVIEWED-COSMOS-CHAIN-ID \
  --denom REVIEWED-NATIVE-ATOMIC-DENOM \
  --decimals REVIEWED-DECIMALS-AS-INTEGER \
  --expected-sha256 INDEPENDENTLY-REVIEWED-64-HEX-DIGEST
```

(from [Privi-Chain GENESIS_VERIFICATION.md](https://github.com/canoydario847-cloud/Privi-Chain/blob/main/docs/GENESIS_VERIFICATION.md))

## Related gates

- [Privi-Network MAINNET_GATE.md](https://github.com/canoydario847-cloud/Privi-Network/blob/main/production-network/ops/MAINNET_GATE.md) — evidence presence checks that remain NO-GO until external assurance exists.
- Privi-Chain `tools/check_genesis_plan.py` — planning manifest validator (example plan exits NO-GO).

**Status:** pre-mainnet. No financial mainnet is launched by this repository.
