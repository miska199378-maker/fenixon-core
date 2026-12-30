# Changelog — FENIXON Core
## [Unreleased]
- Planned: multi-region DNS/fixed seeds; `CHANGELOG.md`, `CONTRIBUTING.md`, `SECURITY.md`.
- Local pending: `cold-wallet` multi-address sync (`WalletDashboard.tsx`).
## [v31.0 / Mainnet] — 2026-12
- Activated `MulDivClamp256` retarget overflow fix at height `151,200` (`src/pow.cpp`).
- Disabled min-difficulty reset rule at height `141,547` (commit `6da693a`).
- Updated seeds in `Repo A` (`13.61.208.140:9333`, `seed1.fenixoncoin.xyz.`).
- Added `RESERVE_LOCK.md` and CI workflows (`build-node-linux.yml`, `build-cold-wallet.yml`).
## [Genesis] — 2026-11-18
- Launched SHA-256d PoW L1 (Bitcoin Core `v31.1.0` fork), `MAX_MONEY=50M`, ports `9333`/`9332`, HRP `fnx`.

### Verified Milestones (2026-12-30)
- Fresh `arm64` build from `Repo A` (`v31.1.0`, `-DENABLE_IPC=OFF`) synced mainnet cleanly from genesis (`0`) through all hardforks (`36,094`, `141,547`, `151,200`) to tip `178,056+`.
- Explorer `/api/peers` updated to report cached 24h peers honestly (`online: false`) with separate `live_p2p_peers`, `stratum_clients`, `recent_24h_offline`, `total_nodes`, and `total_seen_24h`.
- Live VPS `/usr/local/bin/fenixond` SHA-256 recorded: `47ee5b150715adcc61eb11647e300ac14ca792d88a4ee594f2eb72193ee94bf5`.
