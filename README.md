# FENIXON (FNX) Core

SHA-256d Proof-of-Work cryptocurrency built on Bitcoin Core v31 with Native SegWit (`fnx1...`) support.

## Links
- **Website & Explorer:** https://fenixoncoin.xyz
- **Official Mining Pool (0% Fee):** https://fenixoncoin.xyz/pool
- **Releases:** https://github.com/miska199378-maker/fenixon-core/releases
- **Reserve Disclosure (Locked):** [RESERVE_LOCK.md](RESERVE_LOCK.md) (`15,000,000.75277 FNX` marked Locked · [Release](https://github.com/miska199378-maker/fenixon-core/releases/tag/reserve-lock-2026-12))
- **Listing Kit (JSON):** https://fenixoncoin.xyz/listing-kit.json
- **Public API Docs:** https://fenixoncoin.xyz/api-docs.html
- **Polygon Bridge (`wFNX`):** `0xb19a26478C073172E8bfC669b01627408DF422e7` (Chain ID `137`, `8` decimals)

## Specifications
- **Ticker:** FNX
- **Algorithm:** SHA-256d (PoW)
- **Codebase:** Bitcoin Core v31 (`/Satoshi:31.1.0/`)
- **Genesis Hash:** `00019009575b33d8721e57228ff1bd8ea57d381893747fb89fd6ae688f4dbd60`
- **Address Format:** Bech32 Native SegWit (`fnx1...`), legacy supported
- **Max Supply (`MAX_MONEY`):** `50,000,000 FNX` (`src/consensus/amount.h`)
- **Block Reward:** `10,000 FNX` (blocks `1–2,000`), then `10 FNX` from block `2,001` (halving every `1,500,000` blocks)
- **Target Block Time:** `600s` (10 minutes)
- **Difficulty Retarget:** every `2,016` blocks (`1,209,600s` / 14 days — standard Bitcoin Core)
- **P2P Port:** `9333` | **RPC Port:** `9332`
- **Seed Node:** `seed1.fenixoncoin.xyz:9333` (`13.61.208.140:9333`)
- **Stratum Pool (0% Fee):** `stratum+tcp://pool.fenixoncoin.xyz:3333` (PROP) | `stratum+tcp://pool.fenixoncoin.xyz:3334` (SOLO)

## Emission Schedule & Transparency

| Phase | Blocks | Reward | Phase Total | Share |
| --- | --- | --- | --- | --- |
| Early Launch | `1 – 2,000` | `10,000 FNX` | `20,000,000 FNX` | `40.0%` |
| Epoch 1 (Current) | `2,001 – 1,502,000` | `10 FNX` | `15,000,000 FNX` | `30.0%` |
| Epoch 2 | `1,502,001 – 3,002,000` | `5 FNX` | `7,500,000 FNX` | `15.0%` |
| Epoch 3 | `3,002,001 – 4,502,000` | `2.5 FNX` | `3,750,000 FNX` | `7.5%` |
| Long-Tail Halving | `4,502,001+` | `1.25 -> 0 FNX` | `3,750,000 FNX` | `7.5%` |
| **Total** | | | **`50,000,000 FNX`** | **`100.0%`** |

### On-Chain Disclosure (Verifiable)
- **Blocks `1–2,000`:** Issued `20,000,000 FNX` (`10,000 FNX/block`) to `108` distinct `fnx1q...` addresses (`4–41` blocks each, median `18.5`). All `2,000` original coinbase outputs (`100%`) have since been moved on-chain.
- **Blocks `2,001+`:** Standard `10 FNX` subsidy plus transaction fees (`src/validation.cpp`).
- **Wrapped `wFNX` L1 Reserve Vault:** `fnx1qaqdhnm4v8pqf30wpn5cafc93l7yc0396cquhk4`
- **Public Verification Endpoints:**
  - Circulating Supply: https://fenixoncoin.xyz/api/supply/circulating
  - Max Supply: https://fenixoncoin.xyz/api/supply/max
  - Richlist (UTXO): https://fenixoncoin.xyz/api/richlist
  - Bridge Proof of Reserves: https://fenixoncoin.xyz/api/reserves
  - Live Nodes: https://fenixoncoin.xyz/api/nodes

## Build
```bash
git clone https://github.com/miska199378-maker/fenixon-core.git
cd fenixon-core
cmake -B build
cmake --build build -j$(nproc)
```
