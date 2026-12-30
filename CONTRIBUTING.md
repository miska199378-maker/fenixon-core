# Contributing to FENIXON Core
1. Never alter Genesis or consensus history without height-gated network governance.
2. Keep diffs vs Bitcoin Core `v31.1.0` minimal and auditable. Never commit secrets (`.env`, keys, `wallet.dat`).
3. Branch from `main`, test on regtest, run `cd cold-wallet && npm run build` for UI changes.
4. Release tags MUST include SHA-256 checksums for published binaries.
