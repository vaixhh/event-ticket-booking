import mongoose from 'mongoose';

/**
 * Connects Mongoose to the provided MongoDB URI.
 */
export async function connectDatabase(uri: string): Promise<void> {
  if (!uri) {
    throw new Error('MongoDB connection URI is required. Set MONGODB_URI in your .env file.');
  }

  if (mongoose.connection.readyState === 1) {
    return;
  }

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });
}

/**
 * Cleanly closes the active Mongoose connection.
 */
export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
