# Main Net

Production desk for Bitcoin, Ethereum, Solana, Base, Arbitrum, Polygon, Avalanche, and Optimism — plus an offline **Genesis** sign-off surface for native mainnet planning.

Spots, chain tips, and a standard transfer cost come from public reads. The tape is a local model priced off those spots — not a chain feed. Pins stay on the device. Genesis stays **NO-GO** until every gate passes; the desk does not hold keys or launch a chain.

## Run

```bash
npm install
npm run dev
```

Open the app and wait for **Linked**. Until the reads land, the desk shows its last card.

```bash
npm run typecheck
npm run build
```

## Desk

| Section | What it does |
| --- | --- |
| Networks | Spot, 24h change, tip, transfer cost, TVL |
| Tape | Modeled settlements you can open |
| Cost | Transfer vs contract call. Bar length is logarithmic |
| Trace | Search the tape and pin a desk address |
| Genesis | Production plan gates, validator roster labels, offline attestation JSON |

EVM cost is execution gas only. Rollups also pay a data fee this desk does not read.

## Genesis / production sign-off

See [docs/GENESIS_PRODUCTION.md](docs/GENESIS_PRODUCTION.md).

- Default verdict: **NO-GO**
- Gates: supply cap, ≥4 independent validator labels, POP tested, audit, human approval, frozen genesis SHA-256, production chain ID
- **Copy JSON** / **Digest payload** for multi-party offline ceremony records
- Never paste private keys or seeds into the desk

External file verification remains on [Privi-Chain](https://github.com/canoydario847-cloud/Privi-Chain/blob/main/docs/GENESIS_VERIFICATION.md) and the [mainnet evidence gate](https://github.com/canoydario847-cloud/Privi-Network/blob/main/production-network/ops/MAINNET_GATE.md).

## Auth

Controlled by `VITE_AUTH_ENABLED`. When set to `"false"` (common in the template), the desk uses a shared dev user. For real sign-in, omit the flag or set it to anything else and provide broker / Better Auth env vars.

See `CLONE_STATUS.md` for the module inventory.
