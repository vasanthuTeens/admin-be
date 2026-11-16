import express from 'express';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';

import { config } from './config/env';
import { pool } from './db';
import { runMigrations } from './db/migrations';
import { adminAuthRouter } from './routes/adminAuth';

const app = express();

app.use(morgan('dev'));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

app.get('/health', (_req, res) => {
  res.status(200).json({ success: true, message: 'OK' });
});

app.use('/api/admin/auth', adminAuthRouter);

if (require.main === module) {
  void (async () => {
    try {
      await runMigrations();
      app.listen(config.port, () => {
        console.log(`Admin backend listening on port ${config.port}`);
      });
    } catch (error) {
      console.error('Failed to apply database migrations; server was not started.', error);
      await pool.end();
      process.exitCode = 1;
    }
  })();
}

export { app };
export default app;

