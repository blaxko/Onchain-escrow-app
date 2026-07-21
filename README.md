# Onchain Escrow

Two strangers trade without trusting each other. A buyer locks funds naming a
seller and a deadline. The buyer releases when satisfied, or reclaims once
the deadline passes with nothing delivered. No middleman — the contract is
the referee.

**Contract address (Base Sepolia):** `0xA739017827ea945404e2dADdC9379e320e162027`
**Basescan:** `https://sepolia.basescan.org/address/0xA739017827ea945404e2dADdC9379e320e162027`

> This repo ships complete, ready-to-deploy code. Deploying and verifying
> requires your own funded testnet wallet, Alchemy key, and Basescan API key,
> so those two steps are yours to run — instructions below take about five
> minutes.

## Stack

| Layer | Choice |
|---|---|
| Contract | Solidity 0.8.24 + Hardhat |
| Chain | Base Sepolia (testnet) |
| Frontend | React + Vite + Tailwind |
| Chain connection | viem + wagmi + RainbowKit |
| RPC | Alchemy |
| Deployment | Vercel |

## Contract design

`contracts/Escrow.sol` — one contract, no admin, no upgradeability.

- `createDeal(seller, secondsUntilDeadline)` — payable. Buyer deposits native
  ETH, names a seller and a deadline. Reverts on a zero seller, self as
  seller, zero value, or zero duration.
- `release(dealId)` — only the buyer, only while `Locked`. Sends the full
  amount to the seller.
- `reclaim(dealId)` — only the buyer, only while `Locked`, only after
  `block.timestamp >= deadline`. Returns the full amount to the buyer.
- `getDeal(dealId)` — view, returns the full `Deal` struct.
- Every deal is stored by `id` with `buyer`, `seller`, `amount`, `deadline`,
  `status` (`None | Locked | Released | Reclaimed`).
- Every state change emits an event: `DealCreated`, `DealReleased`,
  `DealReclaimed`.
- Every money-moving function follows **checks → effects → interactions**:
  state is validated, then flipped to its terminal value, then (and only
  then) is the external call made — so a settled deal can never be released
  or reclaimed again, and there's nothing to re-enter.

Custom errors (`InvalidSeller`, `InvalidAmount`, `InvalidDeadline`,
`DealNotFound`, `NotBuyer`, `DealNotLocked`, `DeadlineNotPassed`,
`TransferFailed`) replace `require` strings for cheaper reverts and clear
failure reasons in the frontend.

## Project layout

```
contracts/Escrow.sol       — the contract
test/Escrow.test.js        — Hardhat test suite (happy paths + every guard)
scripts/deploy.js          — deployment script
hardhat.config.js          — Hardhat + Basescan verification config
frontend/                  — React app (Vite + Tailwind + wagmi + RainbowKit)
```

## 1. Install

```bash
# contracts
npm install

# frontend
cd frontend && npm install
```

## 2. Configure environment

Copy both `.env.example` files and fill them in:

```bash
cp .env.example .env
cp frontend/.env.example frontend/.env
```

Root `.env` (used by Hardhat to deploy/verify):

| Variable | Where to get it |
|---|---|
| `BASE_SEPOLIA_RPC_URL` | [Alchemy dashboard](https://dashboard.alchemy.com) → create an app on Base Sepolia |
| `DEPLOYER_PRIVATE_KEY` | A wallet funded with Base Sepolia ETH from a [faucet](https://www.alchemy.com/faucets/base-sepolia). Never use a wallet holding real funds. |
| `BASESCAN_API_KEY` | [basescan.org/myapikey](https://basescan.org/myapikey) (one Etherscan-family key covers Base) |

`frontend/.env` (used by the React app):

| Variable | Where to get it |
|---|---|
| `VITE_ALCHEMY_API_KEY` | Same Alchemy app as above |
| `VITE_WALLETCONNECT_PROJECT_ID` | [cloud.walletconnect.com](https://cloud.walletconnect.com) |
| `VITE_ESCROW_CONTRACT_ADDRESS` | Filled in after step 3 |
| `VITE_ESCROW_DEPLOY_BLOCK` | Filled in after step 3 (the block the deploy tx landed in — keeps the frontend's log scan fast) |

## 3. Test, deploy, and verify the contract

```bash
npx hardhat compile
npx hardhat test

npx hardhat run scripts/deploy.js --network baseSepolia
# → prints the deployed address and the block it landed in

npx hardhat verify --network baseSepolia <DEPLOYED_ADDRESS>
```

Once verified, Basescan shows a green checkmark and readable source on the
contract's page. Copy the address into:

- This README (top of the file)
- `frontend/.env` → `VITE_ESCROW_CONTRACT_ADDRESS`
- `frontend/.env` → `VITE_ESCROW_DEPLOY_BLOCK` (from the deploy tx receipt)

## 4. Run the frontend

```bash
cd frontend
npm run dev
```

Connect a wallet on Base Sepolia, create a deal, and watch it appear in
"Your deals" for both the buyer and seller wallet.

## 5. Deploy the frontend to Vercel

The repo root is a Hardhat project, so point Vercel at the `frontend/`
build via the included `vercel.json` (build command `cd frontend && npm
install && npm run build`, output `frontend/dist`). Add the same
`VITE_*` variables from `frontend/.env` as environment variables in the
Vercel project settings, then deploy.

## How the frontend finds your deals

There's no backend or indexer. On load, the app queries `DealCreated` event
logs filtered by the connected wallet as `buyer` or `seller`, starting from
`VITE_ESCROW_DEPLOY_BLOCK`, then reads each matching deal's live status
directly from the contract with `getDeal`. Nothing is hardcoded or mocked —
if a deal doesn't exist on-chain for your wallet, it won't appear.

## Security notes

- Only the buyer can call `release` or `reclaim` — enforced by `NotBuyer`.
- Once a deal is `Released` or `Reclaimed`, both functions revert with
  `DealNotLocked` — a settled deal cannot be touched again.
- `reclaim` reverts with `DeadlineNotPassed` until `block.timestamp >=
  deadline`.
- Both money-moving functions update `status` (effects) before making the
  external call (interactions), so there is no reentrancy window.
- This is a two-party escrow with no arbiter: if the buyer never releases
  and never reclaims, funds simply sit locked until the deadline passes and
  the buyer acts. There is no dispute resolution — that's a deliberate
  scope boundary, not an oversight.
