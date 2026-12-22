import express from 'express';
import { apiRouter } from './routes/api.ts';

const app = express();
app.use(express.json({ limit: '1mb' }));
app.use('/api', apiRouter);
export default app;