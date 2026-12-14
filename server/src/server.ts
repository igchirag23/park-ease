import app from './app';
import { env } from './config/env';
import { startBookingExpiryJob, stopBookingExpiryJob } from './services/expiryService';
import { prisma } from './utils/prisma';

const server = app.listen(env.port, () => {
  console.log(`ParkEase API server running at http://localhost:${env.port}`);
  startBookingExpiryJob();
});

async function shutdown(signal: string) {
  console.log(`Received ${signal}. Shutting down ParkEase server...`);
  stopBookingExpiryJob();
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
