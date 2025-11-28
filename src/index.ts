import express from 'express';
import bodyParser from 'body-parser';
import { v4 as uuidv4 } from 'uuid';
import ethersDefault from 'ethers';
const ethers: any = ethersDefault;
import * as db from './db';
import { signToken, verifyToken, getProvider } from './utils';
import { MOCK_VAULT_ABI, ERC20_ABI } from './abis';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(bodyParser.json());

// POST /auth/challenge -> create nonce
app.post('/auth/challenge', (req: any, res: any) => {
  const { address } = req.body as { address?: string };
  if (!address) return res.status(400).json({ error: 'address required' });
  if (!ethers.utils.isAddress(address)) return res.status(400).json({ error: 'invalid address' });
  const nonce = uuidv4();
  const expiresAt = Date.now() + 5 * 60 * 1000; // 5 minutes
  db.saveChallenge(nonce, address.toLowerCase(), expiresAt);
  const message = `Sign this message to authenticate. Nonce: ${nonce}`;
  res.json({ message, nonce, expiresAt });
});

// POST /auth/verify -> verify signature and create session JWT
app.post('/auth/verify', async (req: any, res: any) => {
  try {
    const { address, signature, nonce } = req.body as { address?: string; signature?: string; nonce?: string };
    if (!address || !signature || !nonce) return res.status(400).json({ error: 'address, signature and nonce required' });
    if (!ethers.utils.isAddress(address)) return res.status(400).json({ error: 'invalid address' });
    const challenge = db.getChallenge(nonce);
    if (!challenge) return res.status(400).json({ error: 'invalid nonce' });
    if (challenge.expires_at < Date.now()) return res.status(400).json({ error: 'nonce expired' });
    if (challenge.address.toLowerCase() !== address.toLowerCase()) return res.status(400).json({ error: 'address mismatch' });

    // verify signature
    const message = `Sign this message to authenticate. Nonce: ${nonce}`;
    const recovered = ethers.utils.verifyMessage(message, signature);
    if (recovered.toLowerCase() !== address.toLowerCase()) return res.status(401).json({ error: 'invalid signature' });

    // Check if this wallet is already linked to a user
  let userId = db.getUserByAddress(address) as string | null;
  if (userId) {
      // Reuse existing user
      console.log('Reusing existing user for address', address, '=>', userId);
    } else {
      // Create new user and link wallet
      userId = uuidv4();
      db.createUser(userId);
      try {
        db.linkWalletToUser(userId, address);
      } catch (err) {
        console.error('Failed to link wallet', err);
        return res.status(409).json({ error: 'wallet linking failed' });
      }
    }

    // create session & token
    const token = signToken({ userId, address: address.toLowerCase() }, '12h');
    const expiresAt = Date.now() + 12 * 3600 * 1000;
    db.saveSession(token, userId, address.toLowerCase(), expiresAt);
    db.deleteChallenge(nonce);
    res.json({ token, userId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// auth middleware with session check
async function requireAuth(req: any, res: any, next: any) {
  try {
  const auth = req.headers?.authorization as string | undefined;
    if (!auth) return res.status(401).json({ error: 'missing authorization' });
    const parts = auth.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') return res.status(401).json({ error: 'invalid authorization format' });
    const payload = verifyToken(parts[1]);
    if (!payload) return res.status(401).json({ error: 'invalid token' });

    const session = db.getSession(parts[1]);
    if (!session) return res.status(401).json({ error: 'session not found' });
    if (session.expires_at < Date.now()) return res.status(401).json({ error: 'session expired' });

    req.user = payload as any;
    next();
  } catch (err) {
    console.error('auth error', err);
    res.status(500).json({ error: 'internal error' });
  }
}

// GET /vault/allowance?tokenAddress=... -> check allowance for user's wallet to vault
app.get('/vault/allowance', requireAuth, async (req: any, res: any) => {
  try {
  const tokenAddress = (req.query?.tokenAddress as string) || process.env.MOCK_TOKEN_ADDRESS;
    if (!tokenAddress) return res.status(400).json({ error: 'tokenAddress required' });
    if (!ethers.utils.isAddress(tokenAddress)) return res.status(400).json({ error: 'invalid tokenAddress' });
    const provider = getProvider();
    const token = new ethers.Contract(tokenAddress, ERC20_ABI, provider);
  const owner = (req.user as any).address as string;
    const spender = process.env.MOCK_VAULT_ADDRESS;
    if (!spender) return res.status(500).json({ error: 'MOCK_VAULT_ADDRESS not configured' });
    const allowance = await token.allowance(owner, spender);
    res.json({ allowance: allowance.toString() });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// POST /vault/deposit -> construct unsigned tx for deposit
app.post('/vault/deposit', requireAuth, async (req: any, res: any) => {
  try {
    const { amount, tokenAddress } = req.body as { amount?: string | number; tokenAddress?: string };
    if (amount === undefined || amount === null || !tokenAddress) return res.status(400).json({ error: 'amount and tokenAddress required' });
    if (!ethers.utils.isAddress(tokenAddress)) return res.status(400).json({ error: 'invalid tokenAddress' });

  const provider = getProvider();
  // Determine token decimals and convert decimal amount to smallest unit
  const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, provider) as any;
    let decimals = 18;
    try {
      const dec = await tokenContract.decimals();
      decimals = Number(dec);
    } catch (e) {
      // If token doesn't implement decimals, assume 18
      decimals = 18;
    }

    // Accept amount as: integer string in smallest unit OR decimal string like '1.5'
  let bnAmount: any;
    try {
      if (typeof amount === 'string' && amount.includes('.')) {
        // convert decimal string to BigNumber using decimals
        const parts = amount.split('.');
        const whole = parts[0];
        const fraction = (parts[1] || '').padEnd(decimals, '0').slice(0, decimals);
        const combined = whole + fraction;
        bnAmount = ethers.BigNumber.from(combined);
      } else {
        // integer-like string or number (interpreted as smallest unit)
        bnAmount = ethers.BigNumber.from(amount.toString());
      }
    } catch (e) {
      return res.status(400).json({ error: 'invalid amount format' });
    }
    // Pre-check: ensure user has sufficient balance and allowance
    try {
      const owner = (req.user as any).address as string;
      const balance: any = await tokenContract.balanceOf(owner);
      const allowance: any = await tokenContract.allowance(owner, process.env.MOCK_VAULT_ADDRESS);
      const balanceBn = ethers.BigNumber.from(balance.toString());
      const allowanceBn = ethers.BigNumber.from(allowance.toString());
      if (balanceBn.lt(bnAmount)) {
        return res.status(400).json({ error: 'insufficient token balance', balance: balanceBn.toString(), required: bnAmount.toString() });
      }
      if (allowanceBn.lt(bnAmount)) {
        return res.status(400).json({ error: 'insufficient allowance', allowance: allowanceBn.toString(), required: bnAmount.toString(), guidance: `Please call approve(${process.env.MOCK_VAULT_ADDRESS}, ${bnAmount.toString()}) from your wallet` });
      }
    } catch (e) {
      console.error('pre-check error', e);
      return res.status(500).json({ error: 'failed to check balance/allowance' });
    }

    const iface = new ethers.utils.Interface(MOCK_VAULT_ABI);
    const data = iface.encodeFunctionData('deposit', [bnAmount, tokenAddress]);

    const tx = {
      to: process.env.MOCK_VAULT_ADDRESS as string,
      data,
    } as { to: string; data: string };

  let gasLimit: any;
    try {
  gasLimit = await provider.estimateGas({ ...tx, from: (req.user as any).address });
      gasLimit = gasLimit.mul(ethers.BigNumber.from(2)); // safety x2
    } catch (e) {
      gasLimit = ethers.BigNumber.from(200000);
    }

    res.json({ tx: { to: tx.to, data: tx.data, gasLimit: gasLimit.toString(), value: '0' } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// POST /vault/submit -> accept signed raw tx and broadcast, monitor until confirmed
app.post('/vault/submit', requireAuth, async (req: any, res: any) => {
  try {
    const { rawTx } = req.body as { rawTx?: string };
    if (!rawTx) return res.status(400).json({ error: 'rawTx required' });
    const provider = getProvider();

    // If rawTx looks like a serialized signed transaction, we should broadcast it via provider.sendTransaction
    // If the server is to sign the tx (relayer), we would construct tx object and use wallet.sendTransaction(txObject).
    // For safety, here we assume rawTx is serialized signed tx and broadcast it.
    if (typeof rawTx !== 'string' || !rawTx.startsWith('0x')) return res.status(400).json({ error: 'rawTx must be serialized signed transaction hex' });

    const txResponse = await provider.sendTransaction(rawTx);
    const receipt = await txResponse.wait();
    res.json({ txHash: txResponse.hash, receipt });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});


const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Server listening on ${port}`));
