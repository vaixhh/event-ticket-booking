import { createApp } from './app.js';
import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';

const HOST = '0.0.0.0';

async function startServer(): Promise<void> {
  const app = createApp();

  // Bind the port immediately so Render detects the listening socket before DB connection completes.
  const server = app.listen(env.port, HOST, () => {
    console.log(`Server listening on http://${HOST}:${env.port}`);
  });

  try {
    await connectDatabase(env.mongodbUri);
    console.log('Connected to MongoDB');
  } catch (err) {
    console.error('Failed to connect to MongoDB:', err);
    server.close();
    process.exit(1);
  }
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
