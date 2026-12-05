import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

let _db: PostgresJsDatabase<typeof schema> | null = null;

function getDb(): PostgresJsDatabase<typeof schema> {
    if (!_db) {
        const connectionString = process.env.DATABASE_URL;
        if (!connectionString) {
            throw new Error('DATABASE_URL environment variable is not set');
        }
        const client = postgres(connectionString, {
            prepare: false, // Works with both Supabase Session (5432) and Transaction (6543) poolers
        });
        _db = drizzle(client, { schema });
    }
    return _db;
}

export const db = new Proxy({} as PostgresJsDatabase<typeof schema>, {
    get(_target, prop, receiver) {
        return Reflect.get(getDb(), prop, receiver);
    },
});