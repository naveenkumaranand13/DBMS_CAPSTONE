// Load environment variables before anything reads process.env.
require('dotenv').config();

const app = require('./app');
const { connectDB, disconnectDB } = require('./config/db');

const PORT = process.env.PORT || 5000;

let server;

async function start() {
  if (!process.env.JWT_SECRET) {
    throw new Error(
      'JWT_SECRET is missing. Copy server/.env.example to server/.env and set a secret.'
    );
  }

  await connectDB();

  server = app.listen(PORT, () => {
    console.log(`[api] Hostel Hub API listening on http://localhost:${PORT}`);
    console.log(`[api] Health check: http://localhost:${PORT}/api/health`);
  });
}

async function shutdown(signal) {
  console.log(`\n[api] ${signal} received, shutting down...`);

  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }

  await disconnectDB();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

process.on('unhandledRejection', (reason) => {
  console.error('[api] Unhandled rejection:', reason);
  if (server) {
    server.close(() => process.exit(1));
  } else {
    process.exit(1);
  }
});

start().catch((error) => {
  console.error('[api] Failed to start:', error.message);
  process.exit(1);
});
