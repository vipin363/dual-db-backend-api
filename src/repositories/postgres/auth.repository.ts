
import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma.config.js';

export class AuthRepository {
  async findUserByEmail(email: string) {
    return prisma.user.findUnique({
      where: { email },
    });
  }

  async findUserById(userId: string) {
    return prisma.user.findUnique({
      where: { id: userId },
    });
  }

  async createUser(data: {
    fullname: string;
    email: string;
    passwordHash: string;
  }) {
    return prisma.user.create({
      data,
      select: {
        id: true,
        fullname: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async createRefreshToken(data: {
    tokenHash: string;
    userId: string;
    expiresAt: Date;
  }) {
    return prisma.refreshToken.create({
      data,
    });
  }

  async findRefreshToken(tokenHash: string) {
    return prisma.refreshToken.findUnique({
      where: { tokenHash },
    });
  }

  async revokeRefreshToken(tokenHash: string) {
    return prisma.refreshToken.updateMany({
      where: {
        tokenHash,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });
  }

  async rotateRefreshToken(
    oldTokenHash: string,
    newToken: {
      tokenHash: string;
      userId: string;
      expiresAt: Date;
    },
  ): Promise<boolean> {
    return prisma.$transaction(
      async (transaction: Prisma.TransactionClient) => {
        const revoked = await transaction.refreshToken.updateMany({
          where: {
            tokenHash: oldTokenHash,
            revokedAt: null,
            expiresAt: {
              gt: new Date(),
            },
          },
          data: {
            revokedAt: new Date(),
          },
        });

        if (revoked.count !== 1) {
          return false;
        }

        await transaction.refreshToken.create({
          data: newToken,
        });

        return true;
      },
    );
  }
}

export const authRepository = new AuthRepository();
