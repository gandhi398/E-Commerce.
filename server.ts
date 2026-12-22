import { startServer } from './backend/app.ts';

startServer().catch((err) => {
  console.error('Failed to start UtsavKart server:', err);
  process.exit(1);
});
