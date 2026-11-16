import { readdir, readFile } from 'fs/promises';
import path from 'path';

import { pool } from './index';

const migrationsDirectory = path.resolve(__dirname, '../../src/db/migrations');

export async function runMigrations(): Promise<void> {
  const client = await pool.connect();

  try {
    await client.query('SELECT pg_advisory_lock(20261113, 1)');
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        filename text PRIMARY KEY,
        applied_at timestamptz NOT NULL DEFAULT now()
      )
    `);

    const files = (await readdir(migrationsDirectory))
      .filter((file) => file.endsWith('.sql'))
      .sort();
    const appliedResult = await client.query<{ filename: string }>(
      'SELECT filename FROM schema_migrations',
    );
    const applied = new Set(appliedResult.rows.map((row) => row.filename));

    for (const filename of files) {
      if (applied.has(filename)) {
        continue;
      }

      const sql = await readFile(path.join(migrationsDirectory, filename), 'utf8');

      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query('INSERT INTO schema_migrations (filename) VALUES ($1)', [filename]);
        await client.query('COMMIT');
        console.log(`Applied migration: ${filename}`);
      } catch (error) {
        await client.query('ROLLBACK');
        throw new Error(`Failed to apply migration ${filename}.`, { cause: error });
      }
    }
  } finally {
    try {
      await client.query('SELECT pg_advisory_unlock(20261113, 1)');
    } finally {
      client.release();
    }
  }
}

if (require.main === module) {
  void runMigrations()
    .then(() => pool.end())
    .catch(async (error: unknown) => {
      console.error('Database migrations failed.', error);
      await pool.end();
      process.exitCode = 1;
    });
}
