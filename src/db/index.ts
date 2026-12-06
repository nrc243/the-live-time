import { AsyncLocalStorage } from 'node:async_hooks';
import { cache } from 'react';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

type DbInstance = NodePgDatabase<typeof schema>;

const dbStorage = new AsyncLocalStorage<DbInstance>();

function createPool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL environment variable is not set');
  }

  const cleanUrl = connectionString.replace(
    /([?&])sslmode=[^&]*(&|$)/,
    (_match, p1, p2) => (p2 === '&' ? p1 : '')
  );

  return new Pool({
    connectionString: cleanUrl,
    max: 1,
    idleTimeoutMillis: 5000,
    connectionTimeoutMillis: 10000,
    ssl: { rejectUnauthorized: false },
  });
}

const getRscRequestDb = cache((): DbInstance => {
  return drizzle(createPool(), { schema });
});

export async function withDbScope<T>(fn: () => Promise<T>): Promise<T> {
  const pool = createPool();
  const scopedDb = drizzle(pool, { schema });
  try {
    return await dbStorage.run(scopedDb, fn);
  } finally {
    await pool.end().catch(() => {});
  }
}

export const db = new Proxy({} as DbInstance, {
  get(_target, prop, receiver) {
    const activeDb = dbStorage.getStore() ?? getRscRequestDb();
    return Reflect.get(activeDb, prop, receiver);
  },
});