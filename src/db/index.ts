import { AsyncLocalStorage } from 'node:async_hooks';
import { cache } from 'react';
import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

type DbInstance = PostgresJsDatabase<typeof schema>;

const dbStorage = new AsyncLocalStorage<DbInstance>();

function createClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL environment variable is not set');
  }

  return postgres(connectionString, {
    prepare: false,
    ssl: 'require',
    max: 1,
    idle_timeout: 5,
    connect_timeout: 10,
    fetch_types: false,
  });
}

// Used by React Server Components (/en, etc.)
const getRscRequestDb = cache((): DbInstance => {
  return drizzle(createClient(), { schema });
});

// Used by API Route Handlers (/api/cron/sync-deals, etc.)
export async function withDbScope<T>(fn: () => Promise<T>): Promise<T> {
  const client = createClient();
  const scopedDb = drizzle(client, { schema });
  try {
    return await dbStorage.run(scopedDb, fn);
  } finally {
    await client.end({ timeout: 1 }).catch(() => {});
  }
}

export const db = new Proxy({} as DbInstance, {
  get(_target, prop, receiver) {
    const activeDb = dbStorage.getStore() ?? getRscRequestDb();
    return Reflect.get(activeDb, prop, receiver);
  },
});