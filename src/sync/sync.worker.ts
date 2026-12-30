
import { outboxService } from './outbox.service.js';
import { syncProcessor } from './sync.processor.js';
import { disconnectDatabases } from '../config/database.config.js';

const POLLING_INTERVAL_MS = 5000;
const BATCH_SIZE = 10;

let isRunning = false;
let isShuttingDown = false;

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

async function processBatch(): Promise<void> {
  const events = await outboxService.claimPendingEvents(BATCH_SIZE);

  if (events.length === 0) {
    return;
  }

  console.log(`Processing ${events.length} outbox event(s)...`);

  for (const event of events) {
    try {
      await syncProcessor.process(
        event.eventType,
        event.payload,
      );

      const completed = await outboxService.markCompleted(event.id);

      if (!completed) {
        console.error(`Could not mark event ${event.id} as completed`);
        continue;
      }

      console.log(`Event ${event.id} processed successfully`);
    } catch (error) {
      console.error(`Failed to process event ${event.id}:`, error);

      try {
        const marked = await outboxService.markFailed(
          event.id,
          error,
        );

        if (!marked) {
          console.error(`Could not update failed event ${event.id}`);
        }
      } catch (updateError) {
        console.error(
          `Could not record failure for event ${event.id}:`,
          updateError,
        );
      }
    }
  }
}

async function startWorker(): Promise<void> {
  if (isRunning) {
    console.log('Sync worker is already running');
    return;
  }

  isRunning = true;

  console.log('MongoDB sync worker started');

  while (!isShuttingDown) {
    try {
      await processBatch();
    } catch (error) {
      console.error('Sync worker batch error:', error);
    }

    if (!isShuttingDown) {
      await sleep(POLLING_INTERVAL_MS);
    }
  }

  isRunning = false;
  console.log('Sync worker stopped');
}

async function shutdown(signal: string): Promise<void> {
  if (isShuttingDown) {
    return;
  }

  console.log(`${signal} received. Shutting down sync worker...`);

  isShuttingDown = true;

  while (isRunning) {
    await sleep(100);
  }

  try {
    await disconnectDatabases();
    console.log('Database connections closed');
    process.exit(0);
  } catch (error) {
    console.error('Error during worker shutdown:', error);
    process.exit(1);
  }
}

process.on('SIGINT', () => {
  void shutdown('SIGINT');
});

process.on('SIGTERM', () => {
  void shutdown('SIGTERM');
});

void startWorker();
