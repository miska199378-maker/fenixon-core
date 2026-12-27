# FENIXON (FNX) — Exchange Integration Guide

## Network Specifications
- Name / Ticker: FENIXON / FNX
- Codebase: Bitcoin Core v31.1.0 fork (standard JSON-RPC & P2P)
- Algorithm: SHA-256d (Proof of Work)
- Address Format: Native SegWit (fnx1...)
- Genesis Block Hash: 00019009575b33d8721e57228ff1bd8ea57d381893747fb89fd6ae688f4dbd60
- Max Supply (MAX_MONEY): 50,000,000 FNX
- Target Block Time: 600 seconds (10 minutes)
- Block Reward: 10 FNX per block starting from block 2,001
- Halving Interval: every 1,500,000 blocks
- P2P Port: 9333
- RPC Port (localhost only): 9332

## Supply & Reserve Transparency
- Block 1 minted 20,000,000 FNX as the project/founder reserve.
- Remaining supply up to 50,000,000 FNX is issued via SHA-256d mining.
- Circulating Supply API: https://fenixoncoin.xyz/api/circulating

## Active Endpoints
- Seed Node #1 (P2P): seed1.fenixoncoin.xyz:9333 (13.61.208.140:9333)
- Public Pool (0% fee, PROP): stratum+tcp://pool.fenixoncoin.xyz:3333
- Public Pool (0% fee, SOLO): stratum+tcp://pool.fenixoncoin.xyz:3334
- Retired IP (do NOT use): 13.61.173.199

## Node Setup (fenixon.conf)
Build from the latest main branch (f644f082 or newer), which includes seed1.fenixoncoin.xyz. and 13.61.208.140:9333.

Note: The legacy Dec 20 prebuilt Linux tarball still contains the retired seed 13.61.173.199:9333. Always add addnode=seed1.fenixoncoin.xyz:9333 until a clean v31.1.0-fnx1 binary release is published.

    server=1
    listen=1
    port=9333
    rpcport=9332
    rpcbind=127.0.0.1
    rpcallowip=127.0.0.1
    rpcuser=CHANGE_ME
    rpcpassword=CHANGE_ME_STRONG_RANDOM
    addnode=seed1.fenixoncoin.xyz:9333
    maxconnections=64
    txindex=1

- Confirmations: Standard PoW risk policy applies (e.g., 6-12 confirmations; adjust to exchange risk policy).
- RPC integration: Standard Bitcoin Core JSON-RPC (getblockchaininfo, getblock, getrawtransaction, sendtoaddress, listunspent, getbalance).

## Wrapped Token (Polygon)
- Token: wFNX (8 decimals)
- Contract: 0xb19a26478C073172E8bfC669b01627408DF422e7

## Official Links
- Website & Explorer: https://fenixoncoin.xyz
- Whitepaper v2.0: https://fenixoncoin.xyz/whitepaper.pdf
- GitHub: https://github.com/miska199378-maker/fenixon-core
- Bitcointalk: https://bitcointalk.org/index.php?topic=5600910
- Telegram: https://t.me/fenixon_fnx
- Seed Operator Call: https://github.com/miska199378-maker/fenixon-core/issues/2
