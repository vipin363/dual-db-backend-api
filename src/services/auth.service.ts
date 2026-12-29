
import { createHash } from 'node:crypto';

import { authRepository } from '../repositories/postgres/auth.repository.js';
import { hashPassword, comparePassword } from '../utils/password.util.js';

import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  type JwtPayload,
} from '../utils/jwt.util.js';

import type {
  RegisterInput,
  LoginInput,
} from '../validators/auth.validator.js';

const hashToken = (token: string): string => {
  return createHash('sha256').update(token).digest('hex');
};

const getTokenExpiry = (token: string): Date => {
  const payload = verifyRefreshToken(token);

  if (!payload.exp) {
    throw new Error('Invalid refresh token expiry');
  }

  return new Date(payload.exp * 1000);
};

const createAuthResponse = (user: {
  id: string;
  fullname: string;
  email: string;
  role: 'ADMIN' | 'USER';
}) => {
  const payload: JwtPayload = {
    userId: user.id,
    email: user.email,
    role: user.role,
  };

  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  return {
    user: {
      id: user.id,
      fullname: user.fullname,
      email: user.email,
      role: user.role,
    },
    accessToken,
    refreshToken,
  };
};

export class AuthService {
  async register(input: RegisterInput) {
    const existingUser = await authRepository.findUserByEmail(input.email);

    if (existingUser) {
      throw new Error('Email is already registered');
    }

    const passwordHash = await hashPassword(input.password);

    const user = await authRepository.createUser({
      fullname: input.fullname,
      email: input.email,
      passwordHash,
    });

    const authResponse = createAuthResponse(user);

    await authRepository.createRefreshToken({
      tokenHash: hashToken(authResponse.refreshToken),
      userId: user.id,
      expiresAt: getTokenExpiry(authResponse.refreshToken),
    });

    return authResponse;
  }

  async login(input: LoginInput) {
    const user = await authRepository.findUserByEmail(input.email);

    if (!user || !(await comparePassword(input.password, user.passwordHash))) {
      throw new Error('Invalid email or password');
    }

    if (!user.isActive) {
      throw new Error('Your account is inactive');
    }

    const authResponse = createAuthResponse(user);

    await authRepository.createRefreshToken({
      tokenHash: hashToken(authResponse.refreshToken),
      userId: user.id,
      expiresAt: getTokenExpiry(authResponse.refreshToken),
    });

    return authResponse;
  }

  async refresh(refreshToken: string) {
    const payload = verifyRefreshToken(refreshToken);
    const oldTokenHash = hashToken(refreshToken);

    const storedToken = await authRepository.findRefreshToken(oldTokenHash);

    if (
      !storedToken ||
      storedToken.revokedAt ||
      storedToken.expiresAt <= new Date() ||
      storedToken.userId !== payload.userId
    ) {
      throw new Error('Invalid or expired refresh token');
    }

    const user = await authRepository.findUserById(payload.userId);

    if (!user || !user.isActive) {
      throw new Error('User not found or inactive');
    }

    const authResponse = createAuthResponse(user);

    const rotated = await authRepository.rotateRefreshToken(
      oldTokenHash,
      {
        tokenHash: hashToken(authResponse.refreshToken),
        userId: user.id,
        expiresAt: getTokenExpiry(authResponse.refreshToken),
      },
    );

    if (!rotated) {
      throw new Error('Refresh token has already been used');
    }

    return authResponse;
  }

  async logout(refreshToken: string) {
    const tokenHash = hashToken(refreshToken);

    await authRepository.revokeRefreshToken(tokenHash);

    return {
      message: 'Logged out successfully',
    };
  }
}

export const authService = new AuthService();
