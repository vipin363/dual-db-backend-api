
import { Prisma, SyncStatus } from '@prisma/client';
import { prisma } from '../config/prisma.config.js';

const MAX_RETRIES = 5;
const BASE_RETRY_DELAY_MS = 1000;
const MAX_RETRY_DELAY_MS = 5 * 60 * 1000;

export class OutboxService {
  async claimPendingEvents(batchSize = 10) {
    if (!Number.isInteger(batchSize) || batchSize < 1) {
      throw new Error('Batch size must be a positive integer');
    }

    return prisma.$transaction(
      async (transaction) => {
        const now = new Date();

        const events = await transaction.outboxEvent.findMany({
          where: {
            status: SyncStatus.PENDING,
            nextRetryAt: {
              lte: now,
            },
          },
          orderBy: {
            createdAt: 'asc',
          },
          take: batchSize,
        });


        if (events.length === 0) {
          return [];
        }

        const eventIds = events.map((event) => event.id);

        await transaction.outboxEvent.updateMany({
          where: {
            id: { in: eventIds },
            status: SyncStatus.PENDING,
          },
          data: {
            status: SyncStatus.PROCESSING,
            attempts: {
              increment: 1,
            },
          },
        });

        return transaction.outboxEvent.findMany({
          where: {
            id: { in: eventIds },
            status: SyncStatus.PROCESSING,
          },
          orderBy: {
            createdAt: 'asc',
          },
        });
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    );
  }

  async markCompleted(eventId: string): Promise<boolean> {
    const result = await prisma.outboxEvent.updateMany({
      where: {
        id: eventId,
        status: SyncStatus.PROCESSING,
      },
      data: {
        status: SyncStatus.COMPLETED,
        processedAt: new Date(),
        nextRetryAt: new Date(),
        lastError: null,
      },
    });

    return result.count === 1;
  }

  async markFailed(
    eventId: string,
    error: unknown,
  ): Promise<boolean> {
    const event = await prisma.outboxEvent.findUnique({
      where: { id: eventId },
      select: {
        attempts: true,
        status: true,
      },
    });

    if (!event || event.status !== SyncStatus.PROCESSING) {
      return false;
    }

    const errorMessage =
      error instanceof Error ? error.message : String(error);

    const isFinalFailure = event.attempts >= MAX_RETRIES;

    const retryDelay = Math.min(
      BASE_RETRY_DELAY_MS * 2 ** (event.attempts - 1),
      MAX_RETRY_DELAY_MS,
    );

    const result = await prisma.outboxEvent.updateMany({
      where: {
        id: eventId,
        status: SyncStatus.PROCESSING,
      },
      data: {
        status: isFinalFailure
          ? SyncStatus.FAILED
          : SyncStatus.PENDING,
        nextRetryAt: isFinalFailure
          ? new Date()
          : new Date(Date.now() + retryDelay),
        lastError: errorMessage.slice(0, 2000),
      },
    });

    return result.count === 1;
  }
}

export const outboxService = new OutboxService();
