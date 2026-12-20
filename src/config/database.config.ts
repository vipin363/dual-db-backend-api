
import { connectMongoDB } from './mongo.config.js';
import { prisma } from './prisma.config.js';

export const connectDatabases = async (): Promise<void> => {
  try {
    await prisma.$connect();
    console.log('PostgreSQL connected successfully');

    await connectMongoDB();
    console.log('All databases connected successfully');
  } catch (error) {
    console.error('Database connection failed:', error);

    await prisma.$disconnect().catch(() => undefined);

    throw error;
  }
};

export const disconnectDatabases = async (): Promise<void> => {
  try {
    await Promise.all([
      prisma.$disconnect(),
      import('./mongo.config.js').then(({ disconnectMongoDB }) =>
        disconnectMongoDB(),
      ),
    ]);

    console.log('All databases disconnected successfully');
  } catch (error) {
    console.error('Database disconnection failed:', error);

    throw error;
  }
};
