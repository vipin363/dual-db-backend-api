
import type { Request, Response, NextFunction } from 'express';

import { verifyAccessToken } from '../utils/jwt.util.js';

export interface AuthenticatedUser {
  userId: string;
  email: string;
  role: 'ADMIN' | 'USER';
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export const authenticate = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  try {
    const authorization = req.headers.authorization;

    if (!authorization || !authorization.startsWith('Bearer ')) {
      res.status(401).json({
        success: false,
        message: 'Authentication token is required',
      });
      return;
    }

    const token = authorization.split(' ')[1];

    if (!token) {
      res.status(401).json({
        success: false,
        message: 'Invalid authorization format',
      });
      return;
    }

    const payload = verifyAccessToken(token);

    if (
      !payload.userId ||
      !payload.email ||
      !['ADMIN', 'USER'].includes(payload.role)
    ) {
      res.status(401).json({
        success: false,
        message: 'Invalid authentication token',
      });
      return;
    }

    req.user = {
      userId: payload.userId,
      email: payload.email,
      role: payload.role,
    };

    next();
  } catch {
    res.status(401).json({
      success: false,
      message: 'Invalid or expired access token',
    });
  }
};

