import dotenv from 'dotenv';
dotenv.config();

import http from 'http';
import app from './app.js';
import { getDb } from './config/database.js';

const PORT = process.env.PORT || 3000;

// Initialize the database connection on startup
getDb();

const server = http.createServer(app);

server.listen(PORT, () => {
  console.log(`[server] Running on http://localhost:${PORT}`);
  console.log(`[server] Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`[server] Health: http://localhost:${PORT}/health`);
});

server.on('error', (err) => {
  console.error('[server] Error:', err);
  process.exit(1);
});

process.on('SIGTERM', () => {
  console.log('[server] SIGTERM received, shutting down gracefully');
  server.close(() => {
    console.log('[server] Server closed');
    process.exit(0);
  });
});

export default server;
