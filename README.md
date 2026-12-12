# Verdict

Permissionless binary prediction markets on **Gno.land** (`onyx-1` testnet / `gno v1.8.0`), built with deterministic 128-bit fixed-point CPMM math, bonded optimistic resolution, M-of-N arbiter escalation, native `gnoweb` SVG odds charts, and an Adena Wallet React/Vite web dApp.

> Built for the **Gnome Tavern Hackathon** on DoraHacks.

## Repository Structure

- [gno/p/fpmm](file:///C:/Users/dport/.gemini/antigravity/scratch/verdict/gno/p/fpmm) — Pure reusable 128-bit fixed-point Constant-Product Market Maker library (`gno.land/p/verdict/fpmm`)
- [gno/r/verdict](file:///C:/Users/dport/.gemini/antigravity/scratch/verdict/gno/r/verdict) — Stateful prediction market realm with bonded optimistic resolution, M-of-N arbiters, 7-day timeout escape hatch, and `gnoweb` SVG rendering (`gno.land/r/verdict/verdict`)
- [web/](file:///C:/Users/dport/.gemini/antigravity/scratch/verdict/web) — Static Adena Wallet React/Vite/TypeScript dApp with interactive probability charts, local CPMM quoting, `vm/qeval_json` RPC client, and Demo Mode
- [docs/architecture.md](file:///C:/Users/dport/.gemini/antigravity/scratch/verdict/docs/architecture.md) — CPMM math, banker solvency invariants, security model, and `onyx-1` deployment guide
- [.github/workflows/ci.yml](file:///C:/Users/dport/.gemini/antigravity/scratch/verdict/.github/workflows/ci.yml) — Automated `gno fmt`, `gno lint`, `gno test`, and `web` build checks

## Live `gnoland-1` Mainnet Deployment

- **Namespace:** `nym-verdict001` (`g1ugmldtnk0l2xvk64dnewt3pr8r5pxggkraayat`, reg tx `N/mQegrrLs8fQ/Y3tkhjrplEZ9if7JVeaalDfe49V/0=`, height `2240067`)
- **`p/fpmm`:** `gno.land/p/nym-verdict001/fpmm` (tx `fhoK/mlwcvju/RPrCvwQe2Y8tyKgFbPuDwFX0oTFwW8=`, height `2240073`)
- **`r/verdict`:** `gno.land/r/nym-verdict001/verdict` (tx `uFWAzT1n8tsNZAM4hfQQ7+DG+bkXmSS3zBh9a7bvm48=`, height `2240110`)
- **Mainnet `gnoweb` URL:** https://gno.land/r/nym-verdict001/verdict

## Live `onyx-1` Deployment

- **Namespace:** `nym-verdict001` (`g1ugmldtnk0l2xvk64dnewt3pr8r5pxggkraayat`, reg tx `WwSpiDzVGNNxVyp1AftBtm/Ljr2JxYoPwMSCwjKRwqg=`, height `1457266`)
- **`p/fpmm`:** `gno.land/p/nym-verdict001/fpmm` (tx `WIiuanu67Jar9/I8jKJ0EhU/Q8bJKmt7ilR5nkU8/Ps=`, height `1457502`, status `live`)
- **`r/verdict`:** `gno.land/r/nym-verdict001/verdict` (tx `b9IcrRtI8cLfc3tK4sp7XTeupGvcusx/iHw011PfBFc=`, height `1459153`, status `live`, realm addr `g1y3dq54ykglx824454j5xhwa05xcpqgwwyuvuqj`)
- **Live `gnoweb` UI:** https://onyx.testnets.gno.land/r/nym-verdict001/verdict

## Quickstart

### 1. Run Gno Lint & Tests

```bash
gno lint -v -C ./gno ./...
gno test -v -C ./gno ./...
```

- `gno/p/fpmm`: 10 unit & deterministic fuzz invariant tests (`u128` arithmetic/sqrt, arbitrage impossibility, skew LP conservation, fee accumulator isolation, `QuoteSettleLP`).
- `gno/r/verdict`: 16 unit, EOA/`MsgRun` payment-guard, governance, markdown-sanitization, and 3-market stateful global banker solvency invariant tests.

### 2. Run the Web Frontend

```bash
cd web
npm install
npm run dev
```

Use **Demo** mode immediately to test market creation, CPMM trading, LP operations, and resolution locally, or switch to **onyx-1** and connect **Adena Wallet** (set your deployed realm path via the **Realm** button if deploying under a `nym-*` or personal namespace).
