# FENIXON (FNX) Core

SHA-256d Proof-of-Work cryptocurrency built on Bitcoin Core v31 with Native SegWit (`fnx1...`) support.

## Links
- **Website & Explorer:** https://fenixoncoin.xyz
- **Official Mining Pool (0% Fee):** https://fenixoncoin.xyz/pool
- **Releases:** https://github.com/miska199378-maker/fenixon-core/releases
- **Polygon Bridge (`wFNX`):** `0xb19a26478C073172E8bfC669b01627408DF422e7`

## Specifications
- **Ticker:** FNX
- **Algorithm:** SHA-256d (PoW)
- **Max Supply:** 50,000,000 FNX
- **Block Reward:** 10,000 FNX (blocks 1-2,000), then 10 FNX (halving every 1,500,000 blocks)
- **Target Block Time:** 600s
- **P2P Port:** 9333 | **RPC Port:** 9332

## Build
```bash
git clone https://github.com/miska199378-maker/fenixon-core.git
cd fenixon-core
cmake -B build
cmake --build build -j$(nproc)
```
