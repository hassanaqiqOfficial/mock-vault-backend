Mock Vault Backend

This project implements a backend for linking wallets, constructing deposit transactions to a Mock Vault contract, broadcasting signed transactions, and listening for Deposit events.

Quick start:
- Copy `.env.example` to `.env` and set `RPC_URL` and `JWT_SECRET`.
- Install dependencies: `npm install`
- Start server: `npm run dev`
- Start listener (separate process): `npm run listener`

Deploying Mock Contracts (Hardhat)

1. Ensure `.env` has `RPC_URL` and `DEPLOYER_PRIVATE_KEY` set (funded account on Sepolia).
2. Install dependencies:

```bash
npm install
