<div align="center">
  <img src="https://https://githubusercontent.com" alt="FENIXON Logo" width="140" height="140" />
  <h1>FENIXON (FNX) Core</h1>
  <p><strong>An independent SHA-256 Proof-of-Work cryptocurrency built on the modern Bitcoin Core v31 C++ codebase with Native SegWit (Bech32) support.</strong></p>

  <p>
    <a href="https://fenixoncoin.xyz">Website & Explorer</a> •
    <a href="https://fenixoncoin.xyz/pool">Official Mining Pool</a> •
    <a href="https://bitcointalk.org/index.php?topic=5601745.new">Bitcointalk ANN</a> •
    <a href="https://blockspot.io/coin/fenixon-fnx/">Blockspot</a> •
    <a href="https://https://github.com/releases">Releases</a>
  </p>
</div>

---

## Overview

**FENIXON (FNX)** is a decentralized, peer-to-peer digital currency designed for fast, transparent, and secure transactions. Built on the battle-tested Bitcoin Core v31 architecture, FENIXON combines proven SHA-256 Proof-of-Work consensus with Native SegWit (`fnx1...`) addresses, an integrated web ecosystem, official mining infrastructure, and cross-chain DeFi interoperability via Wrapped FENIXON (`wFNX`).

---

## Coin Specifications

| Parameter | Value |
| :--- | :--- |
| **Coin Name** | FENIXON |
| **Ticker** | `FNX` |
| **Consensus Algorithm** | Proof-of-Work (SHA-256) |
| **Codebase** | Bitcoin Core v31 (C++) |
| **Address Format** | Native SegWit / Bech32 (`fnx1...`) |
| **Maximum Supply** | `50,000,000 FNX` |
| **Block Reward** | `10 FNX` |
| **Halving Interval** | Every `1,500,000` blocks |
| **Target Block Time** | `600` seconds (10 minutes) |
| **P2P Port** | `9333` |
| **RPC Port** | `9332` |

---

## Ecosystem & Official Links

* **Official Website & Block Explorer:** https://fenixoncoin.xyz
* **Official Mining Pool (PPLNS & Solo):** https://fenixoncoin.xyz/pool
* **Bitcointalk Announcement:** https://bitcointalk.org/index.php?topic=5601745.new
* **Market Tracker (Blockspot.io):** https://blockspot.io/coin/fenixon-fnx/
* **Pre-compiled Binaries:** https://https://github.com/releases

---

## Wrapped FENIXON (wFNX) — Cross-Chain DeFi

To bring FNX liquidity into decentralized finance, **Wrapped FENIXON (`wFNX`)** is deployed on the **Polygon** network and backed 1:1 by native FNX coins via the official cross-chain bridge at https://fenixoncoin.xyz.

* **Network:** Polygon (PoS)
* **Contract Address:** `0xb19a26478C073172E8bfC669b01627408DF422e7`
* **Block Explorer:** https://https://polygonscan.com
* **DEX Liquidity:** Uniswap (`wFNX / WPOL`)

---

## Mining & Pool Endpoints

FENIXON supports standard SHA-256 ASIC miners via the official pool at https://fenixoncoin.xyz/pool:

* **PPLNS Shared Pool:** `stratum+tcp://13.61.173.199:3333`
* **Solo Mining Pool:** `stratum+tcp://13.61.173.199:3334`
* **Worker Format:** `<YOUR_FNX_ADDRESS>.<WORKER_NAME>`
* **Password:** `x`

---

## Running a Full Node

1. Download the latest pre-compiled Windows or Linux binaries from https://https://github.com/releases (or build from source using CMake).
2. Create a `fenixon.conf` file in your data directory:

```ini
server=1
daemon=1
txindex=1
listen=1
port=9333
rpcport=9332
rpcuser=your_rpc_username
rpcpassword=your_strong_rpc_password
addnode=13.61.173.199:9333
```

3. Start the daemon (`fenixond`) or GUI wallet (`fenixon-qt`).

---

## Building from Source (CMake)

```bash
git clone https://https://github.com.git
cd fenixon-core
cmake -B build
cmake --build build -j\$(nproc)
```

---

## License

FENIXON Core is released under the terms of the MIT license. See [COPYING](COPYING) for more information.
