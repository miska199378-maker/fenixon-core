# FENIXON (FNX) Reserve Transparency Disclosure

**Snapshot date:** 2026-12-30 15:38 UTC  
**Block height:** `178,056`  
**Network:** FENIXON Mainnet (SHA-256d Proof-of-Work, Bitcoin Core v31.1.0 fork)

## Founder Reserve Address (#1)

- **Address:** `fnx1qv8vsnaxxrmmnk55d2eywc88pa54qnaqxp538wdrwhrfwetsqjllqu7y06h`
- **Balance:** `15,000,000.75277 FNX`
- **Status label:** `Founder Reserve (Voluntarily Labeled Locked)` (`"locked": true` in public API)
- **Share of max spendable supply (50,000,000 FNX):** `30.00%`
- **Share of current mined supply (21,760,560 FNX):** `68.93%`
- **Transaction count at snapshot:** `36`

> **Important Disclosure (Updated 2026-12-30 15:38 UTC):** This document is a **transparency disclosure**, **NOT** cryptographic proof of an on-chain `OP_CHECKLOCKTIMEVERIFY` (CLTV) or consensus-enforced timelock script. Exchanges and researchers should treat this balance as a founder-controlled reserve voluntarily excluded from circulating-supply displays until verifiable timelock/custody scripts are published.

## Supply Breakdown (Height 178,056)

| Metric | Value |
| --- | ---: |
| Max spendable supply (`MAX_MONEY`) | `50,000,000.00000 FNX` |
| Genesis coinbase (unspendable per Bitcoin Core rules) | `20,000,000.00000 FNX` |
| Blocks `1..2,000` emission (`10,000 FNX`/block) | `20,000,000.00000 FNX` |
| Blocks `2,001..178,056` emission (`10 FNX`/block) | `1,760,560.00000 FNX` |
| Total mined supply (`/api/supply/total`) | `21,760,560.00000 FNX` |
| Founder Reserve (API-labeled Locked) | `15,000,000.75277 FNX` |
| Mined outside reserve (`/api/circulating`) | `6,760,559.24723 FNX` |

## Polygon wFNX Bridge Reserves

- **Vault address (L1):** `fnx1qaqdhnm4v8pqf30wpn5cafc93l7yc0396cquhk4` (`14` UTXOs)
- **wFNX contract (Polygon, Chain ID 137):** `0xb19a26478C073172E8bfC669b01627408DF422e7`
- **L1 FNX locked for bridge:** `587049.4899 FNX`
- **wFNX supply:** `581769.095 wFNX` (`100.91%` backed)

## Public Verification Links

- Explorer & Rich List: https://fenixoncoin.xyz/#top
- Rich List API: https://fenixoncoin.xyz/api/richlist
- Reserve Address API: https://fenixoncoin.xyz/api/address/fnx1qv8vsnaxxrmmnk55d2eywc88pa54qnaqxp538wdrwhrfwetsqjllqu7y06h
- Bridge Reserves API: https://fenixoncoin.xyz/api/reserves

<!-- LIVE_BRIDGE_SNAPSHOT_START -->
## Live Bridge Reserve Snapshot (2026-12-30 15:38 UTC)

| Metric | Verified Value |
|---|---|
| Block Height | `#178056` |
| Circulating Supply (excl. founder reserve) | `6,760,559.24723 FNX` |
| L1 Bridge Reserve Vault | `fnx1qaqdhnm4v8pqf30wpn5cafc93l7yc0396cquhk4` |
| Locked Native FNX (L1) | `587,049.4899 FNX` |
| Minted wFNX Supply (Polygon PoS) | `581,769.095000 wFNX` |
| Backing Ratio | **`100.91%`** |
| wFNX Contract | `0xb19a26478C073172E8bfC669b01627408DF422e7` |
| Live Verification API | https://fenixoncoin.xyz/api/reserves |
<!-- LIVE_BRIDGE_SNAPSHOT_END -->
