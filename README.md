# FENIXON (FNX) Core

SHA-256 Proof-of-Work cryptocurrency built on Bitcoin Core v31 with Native SegWit support.

## Links
- Website & Explorer: https://fenixoncoin.xyz
- Mining Pool: https://fenixoncoin.xyz
- Releases: https://github.com

## Specifications
- Ticker: FNX
- Algorithm: SHA-256
- Max Supply: 50,000,000 FNX
- Block Reward: 10 FNX
- Block Time: 600s
- P2P Port: 9333 | RPC Port: 9332

## Build
git clone https://github.com
cd fenixon-core
cmake -B build && cmake --build build -j$(nproc)
