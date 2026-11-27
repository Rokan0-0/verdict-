# Verdict Architecture & `onyx-1` Deployment Guide

## 1. Pure CPMM Engine (`gno/p/fpmm`)

`gno.land/p/verdict/fpmm` implements a zero-dependency, deterministic integer Constant-Product Market Maker (`ReserveYes * ReserveNo >= k`):

- **128-bit Exact Arithmetic (`u128.gno`):** Uses `math/bits` (`Mul64`, `Add64`, `Sub64`, `Div64`) with exact binary-search `u128SqrtFloor` / `u128SqrtCeil` and 192÷64 `mulAccDiv` for `FeeAccScale = 10^12`.
- **Pool-Favoring Rounding:**
  - `QuoteBuy`: LP fees use `mulDivCeil`; the retained reserve uses `u128DivCeil(k, rOther + net)` so `k_after >= k_before`.
  - `QuoteSell`: Solves the exact quadratic `(rIn + sharesIn - c)(rOther - c) >= k` using `u128SqrtCeil(disc)` so `k_after >= k_before`.
  - `QuoteAddLiquidity` & `QuoteRemoveLiquidity`: Pro-rata LP mint/burn with skew share refunds (`RefundShares`) and balanced collateral merging (`min(shareY, shareN)`).
- **Fee Isolation:** Magnified `FeeAccPerShare` (`FeeAccScale = 10^12`) ensures LPs earn fees strictly for swaps occurring while their LP shares are active.

## 2. Prediction Market Realm (`gno/r/verdict`)

`gno.land/r/verdict/verdict` manages market lifecycles, custody, resolution, and native `gnoweb` UI:

- **Market Lifecycle:**
  1. `CreateMarket`: Permissionless creation (`>= 100000ugnot` seed), 50/50 initial pool, bounded question/description/category/duration/fee/disputeWindow.
  2. `Buy` / `Sell` / `AddLiquidity` / `RemoveLiquidity`: Slippage-guarded trading and LP operations before `closeTime`.
  3. `ProposeOutcome`: After `closeTime`, anyone can post `bondAmount` (`1000000ugnot` default) to propose `YES` (`1`), `NO` (`2`), or `INVALID` (`3`).
  4. `DisputeOutcome` / `FinalizeResolution`: Inside `disputeWindow`, any non-proposer may post an equal counter-bond to escalate to the M-of-N arbiter quorum. Otherwise `FinalizeResolution` resolves permissionlessly and credits the proposer's bond to `claimableBonds`.
  5. `CastArbiterVote` / `ExpireDispute`: Once an outcome reaches `arbiterQuorum`, the market resolves and the honest party wins both bonds via `ClaimBonds`. If arbiters stall for `ArbiterTimeout` (7 days), anyone can call `ExpireDispute` to resolve `INVALID` and refund both bonds.
  6. `Claim` / `ClaimBonds`: Pull-only settlement (`pos.claimed` + CEI ordering).

- **Banker Solvency Invariant:**
  At every block state:
  ```text
  VaultBalance(realmAddr, "ugnot") ==
      totalCollateral + totalFeePool + totalActiveBonds + totalClaimableBonds + protocolDustPool
  ```

- **Security Hardening:**
  - Payable functions enforce `rlm.IsCurrent()`, `rlm.Previous().IsUserCall()` (rejecting both `/r/...` code realms and `/e/<addr>/run` ephemeral `MsgRun` realms), and single-denom `"ugnot"` via `unsafe.OriginSend()`.
  - Read queries (`GetMarket`, `ListMarkets`, `GetPosition`, `GetPriceHistory`, `GetArbiters`, `GetStats`) return copied value types safe for `vm/qeval_json`.
  - `Render` escapes user strings via `sanitize/v0` followed by `$` → `\$` to prevent markdown/HTML/math injection.

## 3. Deploying & Seeding on `onyx-1`

> **Namespace note (`r/sys/names.IsEnabled = true`):** `onyx-1` enforces namespaces. Register a `nym-<stem><digits>` name via `r/sys/namereg/v0` (0 ugnot) or deploy under your personal address path (`gno.land/p/<addr>/fpmm`, `gno.land/r/<addr>/verdict`), updating `gnomod.toml` and imports accordingly.

### Step A: Prepare & Fund Key

```bash
gnokey add deployer
# Fund deployer address from the onyx-1 faucet, then verify:
gnokey query auth/accounts/<deployer_addr> -remote https://rpc.onyx.testnets.gno.land:443
```

### Step B: Deploy `p/fpmm` then `r/verdict`

```bash
gnokey maketx addpkg \
  -pkgpath "gno.land/p/<namespace>/fpmm" \
  -pkgdir ./gno/p/fpmm \
  -gas-fee 10000ugnot -gas-wanted 10000000 \
  -chainid onyx-1 -remote https://rpc.onyx.testnets.gno.land:443 \
  deployer

gnokey maketx addpkg \
  -pkgpath "gno.land/r/<namespace>/verdict" \
  -pkgdir ./gno/r/verdict \
  -gas-fee 20000ugnot -gas-wanted 20000000 \
  -chainid onyx-1 -remote https://rpc.onyx.testnets.gno.land:443 \
  deployer
```

`onyx-1` uses `code_submission_policy = "inert"` with an automatic approver (`gpao`), so valid packages transition from `inert` to `live` within seconds:

```bash
gnokey query vm/qpkgmeta_json -data "gno.land/r/<namespace>/verdict" -remote https://rpc.onyx.testnets.gno.land:443
```

### Step C: Seed Initial Market

```bash
gnokey maketx call \
  -pkgpath "gno.land/r/<namespace>/verdict" \
  -func CreateMarket \
  -args "Will Gno.land ship v1.9 before 2027?" \
  -args "Resolves YES if gnolang/gno tags v1.9.0+ before Jan 1, 2027 UTC." \
  -args "Ecosystem" \
  -args "<CLOSE_TIME_UNIX>" \
  -args "100" \
  -args "3600" \
  -send 1000000ugnot \
  -gas-fee 10000ugnot -gas-wanted 10000000 \
  -chainid onyx-1 -remote https://rpc.onyx.testnets.gno.land:443 \
  deployer
```
