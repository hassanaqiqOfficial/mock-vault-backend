import jwt from 'jsonwebtoken';
import ethersDefault from 'ethers';
import dotenv from 'dotenv';

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.error('FATAL: JWT_SECRET must be set in environment');
  process.exit(1);
}

export function signToken(payload: Record<string, any>, expiresIn = '1h'): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn });
}

export function verifyToken(token: string): any | null {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (e) {
    return null;
  }
}

export function getProvider(): any {
  const url = process.env.RPC_URL;
  if (!url) {
    throw new Error('RPC_URL not configured in env');
  }
  // ethers default export contains providers in runtime
  const providers = (ethersDefault as any).providers || (ethersDefault as any).getDefaultProvider;
  return new (providers.JsonRpcProvider || providers)(url);
}

export default { signToken, verifyToken, getProvider };
