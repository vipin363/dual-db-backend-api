
import { connectMongoDB, disconnectMongoDB } from './mongo.config.js';
import { prisma } from './prisma.config.js';

export const connectDatabases = async (): Promise<void> => {
  try {
    await prisma.$connect();
    console.log('PostgreSQL connected successfully');

    await connectMongoDB();
    console.log('MongoDB connected successfully');

    console.log('All databases connected successfully');
  } catch (error) {
    console.error('Database connection failed:', error);

    await Promise.allSettled([
      prisma.$disconnect(),
      disconnectMongoDB(),
    ]);

    throw error;
  }
};

export const disconnectDatabases = async (): Promise<void> => {
  try {
    await Promise.all([
      prisma.$disconnect(),
      disconnectMongoDB(),
    ]);

    console.log('All databases disconnected successfully');
  } catch (error) {
    console.error('Database disconnection failed:', error);
    throw error;
  }
};
