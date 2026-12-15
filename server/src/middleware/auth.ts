import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../lib/errors';
import {
  SESSION_COOKIE_NAME,
  type SessionPayload,
  type UserRole,
  verifySessionToken,
} from '../lib/jwt';

export interface AuthenticatedRequest extends Request {
  auth?: SessionPayload;
}

export function optionalAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  const token = req.cookies?.[SESSION_COOKIE_NAME];
  if (typeof token === 'string' && token.length > 0) {
    const payload = verifySessionToken(token);
    if (payload) {
      req.auth = payload;
    }
  }
  next();
}

export function requireAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  const token = req.cookies?.[SESSION_COOKIE_NAME];
  const payload = typeof token === 'string' ? verifySessionToken(token) : null;

  if (!payload) {
    next(new AppError(401, 'UNAUTHORIZED', 'Требуется вход в аккаунт'));
    return;
  }

  req.auth = payload;
  next();
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.auth) {
      next(new AppError(401, 'UNAUTHORIZED', 'Требуется вход в аккаунт'));
      return;
    }

    if (!allowedRoles.includes(req.auth.role)) {
      next(new AppError(403, 'FORBIDDEN', 'Недостаточно прав для этого действия'));
      return;
    }

    next();
  };
}
