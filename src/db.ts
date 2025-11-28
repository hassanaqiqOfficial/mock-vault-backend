import Database from 'better-sqlite3';
import path from 'path';

const db = new Database(path.join(__dirname, '..', 'data.sqlite'));

// Initialize schema
db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  created_at INTEGER
);
CREATE TABLE IF NOT EXISTS challenges (
  nonce TEXT PRIMARY KEY,
  address TEXT,
  expires_at INTEGER
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id TEXT,
  address TEXT,
  expires_at INTEGER
);
CREATE TABLE IF NOT EXISTS wallets (
  address TEXT PRIMARY KEY,
  user_id TEXT
);
CREATE TABLE IF NOT EXISTS portfolios (
  user_id TEXT,
  token_address TEXT,
  balance TEXT,
  PRIMARY KEY (user_id, token_address)
);
`);

export function createUser(id: string) {
  const stmt = db.prepare('INSERT OR IGNORE INTO users (id, created_at) VALUES (?, ?)');
  return stmt.run(id, Date.now());
}

export function getUserByAddress(address?: string): string | null {
  if (!address) return null;
  const stmt = db.prepare('SELECT user_id FROM wallets WHERE address = ? LIMIT 1');
  const row = stmt.get(address.toLowerCase());
  return row ? row.user_id : null;
}

export function linkWalletToUser(userId: string, address: string) {
  if (!address) throw new Error('address required');
  const addr = address.toLowerCase();
  const existing = db.prepare('SELECT user_id FROM wallets WHERE address = ?').get(addr);
  if (existing) {
    if (existing.user_id !== userId) {
      throw new Error('Wallet already linked to another user');
    }
    return;
  }
  const stmt = db.prepare('INSERT INTO wallets (address, user_id) VALUES (?, ?)');
  return stmt.run(addr, userId);
}

export function saveChallenge(nonce: string, address: string, expiresAt: number) {
  const stmt = db.prepare('INSERT INTO challenges (nonce, address, expires_at) VALUES (?, ?, ?)');
  return stmt.run(nonce, address.toLowerCase(), expiresAt);
}

export function getChallenge(nonce: string) {
  const stmt = db.prepare('SELECT * FROM challenges WHERE nonce = ?');
  return stmt.get(nonce);
}

export function deleteChallenge(nonce: string) {
  const stmt = db.prepare('DELETE FROM challenges WHERE nonce = ?');
  return stmt.run(nonce);
}

export function saveSession(token: string, userId: string, address: string, expiresAt: number) {
  const stmt = db.prepare('INSERT INTO sessions (token, user_id, address, expires_at) VALUES (?, ?, ?, ?)');
  return stmt.run(token, userId, address.toLowerCase(), expiresAt);
}

export function getSession(token: string) {
  const stmt = db.prepare('SELECT * FROM sessions WHERE token = ?');
  return stmt.get(token);
}

export function upsertPortfolio(userId: string, tokenAddress: string, balance: string) {
  const stmt = db.prepare('INSERT INTO portfolios (user_id, token_address, balance) VALUES (?, ?, ?) ON CONFLICT(user_id, token_address) DO UPDATE SET balance = excluded.balance');
  return stmt.run(userId, tokenAddress, balance);
}

export function getPortfolio(userId: string, tokenAddress: string) {
  const stmt = db.prepare('SELECT * FROM portfolios WHERE user_id = ? AND token_address = ?');
  return stmt.get(userId, tokenAddress);
}

export default {
  createUser,
  getUserByAddress,
  linkWalletToUser,
  saveChallenge,
  getChallenge,
  deleteChallenge,
  saveSession,
  getSession,
  upsertPortfolio,
  getPortfolio
};
