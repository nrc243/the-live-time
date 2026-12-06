import { cache } from 'react';
import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

const getRequestDb = cache((): PostgresJsDatabase<typeof schema> => {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL environment variable is not set');
  }

  const client = postgres(connectionString, {
    prepare: false,
    max: 3,
    idle_timeout: 1,
    connect_timeout: 10,
    fetch_types: false,
  });

  return drizzle(client, { schema });
});

export const db = new Proxy({} as PostgresJsDatabase<typeof schema>, {
  get(_target, prop, receiver) {
    return Reflect.get(getRequestDb(), prop, receiver);
  },
});