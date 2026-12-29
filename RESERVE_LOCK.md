# FENIXON (FNX) Reserve Transparency Disclosure

**Snapshot date:** 2026-12-23
**Block height:** 177,495
**Network:** FENIXON Mainnet (SHA-256d Proof-of-Work, Bitcoin Core v31)

## Locked Reserve Address (#1)

- **Address:** `fnx1qv8vsnaxxrmmnk55d2eywc88pa54qnaqxp538wdrwhrfwetsqjllqu7y06h`
- **Balance:** `15,000,000.75277 FNX`
- **Status label:** `Founder Reserve (Locked)` (`"locked": true` in public API)
- **Share of max supply (50,000,000 FNX):** `30.00%`
- **Share of current mined supply (21,754,950 FNX):** `68.95%`
- **Transaction count at snapshot:** `36`

## Supply Breakdown (Height 177,495)

| Metric | Value |
| --- | ---: |
| Max supply | `50,000,000.00000 FNX` |
| Total mined (`/api/supply`) | `21,754,950.00000 FNX` |
| Founder Reserve (marked Locked) | `15,000,000.75277 FNX` |
| Mined outside reserve | `6,754,949.24723 FNX` |

> **Note (updated 2026-12-23):** The reserve is marked as Locked in the Rich List UI and `/api/richlist` API (`"locked": true`). The `/api/circulating`, `/api/supply/circulating`, `/api/info`, and `/api/market` endpoints now dynamically subtract the locked reserve balance from total mined supply, while `/api/supply` and `/api/supply/total` return total mined supply.

## Polygon wFNX Bridge Reserves

- **Vault address:** `fnx1qaqdhnm4v8pqf30wpn5cafc93l7yc0396cquhk4`
- **wFNX contract (Polygon):** `0xb19a26478C073172E8bfC669b01627408DF422e7`
- **L1 FNX locked for bridge:** `168,050.4899 FNX`
- **wFNX supply:** `166,960.085 wFNX` (`100.65%` backed)

## Public Verification Links

- Explorer & Rich List: https://fenixoncoin.xyz/#top
- Rich List API: https://fenixoncoin.xyz/api/richlist
- Reserve Address API: https://fenixoncoin.xyz/api/address/fnx1qv8vsnaxxrmmnk55d2eywc88pa54qnaqxp538wdrwhrfwetsqjllqu7y06h
- Bridge Reserves API: https://fenixoncoin.xyz/api/reserves

<!-- LIVE_BRIDGE_SNAPSHOT_START -->
## Live Bridge Reserve Snapshot (2026-12-29 12:34 UTC)

| Metric | Verified Value |
|---|---|
| Block Height | `#177907` |
| Circulating Supply (excl. locked reserve) | `6,759,069.24723 FNX` |
| L1 Bridge Reserve Vault | `fnx1qaqdhnm4v8pqf30wpn5cafc93l7yc0396cquhk4` |
| Locked Native FNX (L1) | `587,049.4899 FNX` |
| Minted wFNX Supply (Polygon PoS) | `581,769.095000 wFNX` |
| Backing Ratio | **`100.91%`** |
| wFNX Contract | `0xb19a26478C073172E8bfC669b01627408DF422e7` |
| Live Verification API | https://fenixoncoin.xyz/api/reserves |

*Automated audit snapshot — previous snapshots below are preserved for historical reference.*
<!-- LIVE_BRIDGE_SNAPSHOT_END -->
