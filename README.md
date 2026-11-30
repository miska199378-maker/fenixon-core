# FENIXON Core (FNX)

**FENIXON (FNX)** is an independent Proof-of-Work cryptocurrency built on a modern C++ Core architecture (Bitcoin Core v31 codebase) with native SegWit and Bech32 (`fnx1`) support from block #1.

## Technical Specifications
- **Coin Name:** FENIXON
- **Ticker:** FNX
- **Consensus Algorithm:** Proof-of-Work (SHA-256)
- **Maximum Supply:** 50,000,000 FNX
- **Initial Emission (Blocks 1–2,000):** 10,000 FNX per block (Initial Network Distribution)
- **Standard Block Reward (Blocks 2,001+):** 10 FNX per block
- **Halving Interval:** Every 1,500,000 blocks
- **Address Prefix:** `fnx1` (Bech32 / Native SegWit)
- **P2P Port:** `9333`
- **RPC Port:** `9332`
- **Active Seed Node:** `13.61.173.199:9333`
- **Website & Live Explorer:** https://pythonanywhere.com

## Quick Start (Full Node & Mining)
1. Create `fenixon.conf` inside `~/.fenixon`:
```ini
listen=1
port=9333
rpcport=9332
txindex=1
fallbackfee=0.0001
addnode=13.61.173.199:9333
```
2. Start the node and generate a wallet address:
```bash
./fenixond -datadir=\$HOME/.fenixon -daemon
./fenixon-cli -datadir=\$HOME/.fenixon createwallet "my_wallet"
./fenixon-cli -datadir=\$HOME/.fenixon getnewaddress "miner"
```
