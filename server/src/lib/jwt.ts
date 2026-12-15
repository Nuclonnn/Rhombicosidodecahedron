import type { CookieOptions } from 'express';
import jwt from 'jsonwebtoken';

export type UserRole = 'customer' | 'manager' | 'admin';

export interface SessionPayload {
  userId: number;
  email: string;
  role: UserRole;
}

export const SESSION_COOKIE_NAME = 'rhombicosi_session';

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();
  if (secret) {
    return secret;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be set in production');
  }
  return 'dev-only-jwt-secret-change-me';
}

export function signSessionToken(payload: SessionPayload): string {
  return jwt.sign(payload, getJwtSecret(), { algorithm: 'HS256', expiresIn: '7d' });
}

export function verifySessionToken(token: string): SessionPayload | null {
  try {
    const decoded = jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'] }) as jwt.JwtPayload;
    if (
      typeof decoded.userId !== 'number' ||
      !Number.isSafeInteger(decoded.userId) ||
      decoded.userId <= 0 ||
      typeof decoded.email !== 'string' ||
      (decoded.role !== 'customer' && decoded.role !== 'manager' && decoded.role !== 'admin')
    ) {
      return null;
    }

    return {
      userId: decoded.userId,
      email: decoded.email,
      role: decoded.role,
    };
  } catch {
    return null;
  }
}

export function getSessionCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  };
}
