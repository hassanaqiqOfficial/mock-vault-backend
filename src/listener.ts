import { getProvider } from './utils';
import { MOCK_VAULT_ABI } from './abis';
import db from './db';
import dotenv from 'dotenv';
import ethersDefault from 'ethers';
const { Contract } = ethersDefault as any;

dotenv.config();

async function start() {
  const provider = getProvider();
  const vaultAddress = process.env.MOCK_VAULT_ADDRESS;
  if (!vaultAddress) throw new Error('MOCK_VAULT_ADDRESS not configured');
  const contract = new Contract(vaultAddress, MOCK_VAULT_ABI, provider);

  console.log('Listening for Deposit events on', vaultAddress);
  contract.on('Deposit', async (user: string, token: string, amount: any, vaultShares: any, event: any) => {
    try {
      console.log('Deposit event', { user, token, amount: amount.toString(), vaultShares: vaultShares.toString() });
      const balance = await contract.getVaultBalance(user, token);
      await db.upsertPortfolio(user, token, balance.toString());
    } catch (err) {
      console.error('Error handling Deposit event', err);
    }
  });
}

start().catch(err => {
  console.error(err);
  process.exit(1);
});
