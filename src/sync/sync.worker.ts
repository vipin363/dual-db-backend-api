
import {
  connectDatabases,
  disconnectDatabases,
} from '../config/database.config.js';

import { outboxService } from './outbox.service.js';
import { syncProcessor } from './sync.processor.js';

const POLLING_INTERVAL_MS = 5000;
const BATCH_SIZE = 10;

let isRunning = false;
let isShuttingDown = false;
let databaseConnected = false;

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

async function processBatch(): Promise<void> {
  const events = await outboxService.claimPendingEvents(BATCH_SIZE);

  if (events.length === 0) return;

  console.log(`Processing ${events.length} outbox event(s)...`);

  for (const event of events) {
    try {
      await syncProcessor.process(event.eventType, event.payload);

      const completed = await outboxService.markCompleted(event.id);

      if (!completed) {
        console.error(`Could not complete event ${event.id}`);
        continue;
      }

      console.log(`Event ${event.id} processed successfully`);
    } catch (error) {
      console.error(`Failed to process event ${event.id}:`, error);

      try {
        await outboxService.markFailed(event.id, error);
      } catch (updateError) {
        console.error('Failed to update event status:', updateError);
      }
    }
  }
}

async function startWorker(): Promise<void> {
  if (isRunning) return;

  isRunning = true;

  try {
    console.log('Connecting worker databases...');

    await connectDatabases();
    databaseConnected = true;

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
  } catch (error) {
    console.error('Sync worker startup failed:', error);
    process.exitCode = 1;
  } finally {
    isRunning = false;
    console.log('Sync worker stopped');
  }
}

async function shutdown(signal: string): Promise<void> {
  if (isShuttingDown) return;

  console.log(`${signal} received. Shutting down worker...`);
  isShuttingDown = true;

  while (isRunning) {
    await sleep(100);
  }

  if (databaseConnected) {
    try {
      await disconnectDatabases();
      databaseConnected = false;
    } catch (error) {
      console.error('Database disconnection failed:', error);
      process.exitCode = 1;
    }
  }

  process.exit(process.exitCode ?? 0);
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));

void startWorker();
