
import app from './app.js';
import { env } from './config/env.config.js';
import {
  connectDatabases,
  disconnectDatabases,
} from './config/database.config.js';

const startServer = async (): Promise<void> => {
  try {
    await connectDatabases();

    const server = app.listen(env.PORT, () => {
      console.log(`Server running on port ${env.PORT}`);
      console.log(`Environment: ${env.NODE_ENV}`);
      console.log(`Health: http://localhost:${env.PORT}${env.API_PREFIX}/health`);
    });

    const shutdown = async (signal: string): Promise<void> => {
      console.log(`${signal} received. Shutting down server...`);

      server.close(async () => {
        try {
          await disconnectDatabases();
          console.log('Server shut down successfully');
          process.exit(0);
        } catch (error) {
          console.error('Error during shutdown:', error);
          process.exit(1);
        }
      });
    };

    process.once('SIGINT', () => void shutdown('SIGINT'));
    process.once('SIGTERM', () => void shutdown('SIGTERM'));
  } catch (error) {
    console.error('Server startup failed:', error);

    await disconnectDatabases().catch(() => undefined);

    process.exit(1);
  }
};

void startServer();

