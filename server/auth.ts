import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import dotenv from 'dotenv';

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || 'zipfel-kroeten-frosch-classified-syndicate-key-2026-x99';

export type UserRole = 'admin' | 'operative' | 'guest';

export interface AuthTokenPayload {
  userId: number;
  username: string;
  role: UserRole;
  exp: number;
}

export interface AuthenticatedRequest extends Request {
  user?: {
    id: number;
    username: string;
    role: UserRole;
    previewMode: boolean;
  };
}

/**
 * Normalizes a puzzle answer or section password so case and extra spaces don't cause false rejections.
 */
export function normalizeAnswer(input: string): string {
  return String(input || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

/**
 * Hash a password securely using Node's native scrypt with a random 16-byte salt.
 */
export function hashPassword(password: string, normalize = false): string {
  const clean = normalize ? normalizeAnswer(password) : String(password);
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(clean, salt, 64).toString('hex');
  return `${salt}:${derivedKey}`;
}

/**
 * Verify a candidate password against a stored salt:hash string using timingSafeEqual.
 */
export function verifyPassword(password: string, storedHash: string, normalize = false): boolean {
  if (!storedHash || !storedHash.includes(':')) return false;
  const clean = normalize ? normalizeAnswer(password) : String(password);
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const keyBuffer = Buffer.from(key, 'hex');
  const derivedKey = crypto.scryptSync(clean, salt, 64);
  if (keyBuffer.length !== derivedKey.length) return false;
  return crypto.timingSafeEqual(keyBuffer, derivedKey);
}

/**
 * Create a signed HMAC-SHA256 JWT token valid for 30 days.
 */
export function createSessionToken(user: { id: number; username: string; role: UserRole }): string {
  const payload: AuthTokenPayload = {
    userId: user.id,
    username: user.username,
    role: user.role,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 30, // 30 days
  };
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(data)
    .digest('base64url');
  return `${data}.${signature}`;
}

/**
 * Verify and decode a session token.
 */
export function verifySessionToken(token: string): AuthTokenPayload | null {
  try {
    if (!token || !token.includes('.')) return null;
    const [data, signature] = token.split('.');
    if (!data || !signature) return null;
    const expectedSig = crypto
      .createHmac('sha256', JWT_SECRET)
      .update(data)
      .digest('base64url');
    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const payload = JSON.parse(Buffer.from(data, 'base64url').toString('utf8')) as AuthTokenPayload;
    if (payload.exp < Date.now()) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}
