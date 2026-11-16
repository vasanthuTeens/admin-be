import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

import { config } from '../config/env';
import * as schema from './schema/admin';

export const pool = new Pool({
  ...(config.databaseUrl
    ? { connectionString: config.databaseUrl }
    : {
        host: config.databaseHost,
        port: config.databasePort,
        user: config.databaseUser,
        password: config.databasePassword,
        database: config.databaseName,
      }),
  max: 10,
});

export const db = drizzle(pool, { schema });
