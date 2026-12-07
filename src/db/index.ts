import { drizzle } from 'drizzle-orm/pg-proxy';
import * as schema from './schema';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO_TS_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/;

function resolveSupabaseUrl(): string {
  const explicit =
    process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (explicit) {
    return explicit.replace(/\/+$/, '').replace(/\/rest\/v1$/i, '');
  }

  const dbUrl = process.env.DATABASE_URL || '';
  const match = dbUrl.match(/postgres\.([a-z0-9]+)/i);
  if (match?.[1]) {
    return `https://${match[1]}.supabase.co`;
  }

  throw new Error('SUPABASE_URL (or DATABASE_URL with project ref) is not set');
}

function serializeParam(param: unknown): { v: string | null; t: string } {
  if (param === null || param === undefined) {
    return { v: null, t: 'null' };
  }
  if (typeof param === 'boolean') {
    return { v: String(param), t: 'bool' };
  }
  if (typeof param === 'number') {
    return {
      v: String(param),
      t: Number.isInteger(param) ? 'int8' : 'numeric',
    };
  }
  if (param instanceof Date) {
    return { v: param.toISOString(), t: 'timestamptz' };
  }
  if (Array.isArray(param)) {
    return { v: JSON.stringify(param), t: 'text[]' };
  }
  if (typeof param === 'string') {
    if (UUID_RE.test(param)) return { v: param, t: 'uuid' };
    if (ISO_TS_RE.test(param)) return { v: param, t: 'timestamptz' };
    return { v: param, t: 'text' };
  }
  return { v: JSON.stringify(param), t: 'jsonb' };
}

function extractSelectKeys(sql: string): string[] | null {
  const trimmed = sql.trim();
  if (!/^select\b/i.test(trimmed)) return null;

  let depth = 0;
  let inQuotes = false;
  let fromIndex = -1;

  for (let i = 6; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
      continue;
    }
    if (inQuotes) continue;
    if (ch === '(') depth++;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    else if (
      depth === 0 &&
      /\s/.test(trimmed[i - 1]) &&
      /^from\b/i.test(trimmed.slice(i))
    ) {
      fromIndex = i;
      break;
    }
  }

  if (fromIndex === -1) return null;

  const projection = trimmed.slice(6, fromIndex).trim();
  if (!projection || projection === '*') return null;

  const parts: string[] = [];
  let current = '';
  depth = 0;
  inQuotes = false;

  for (let i = 0; i < projection.length; i++) {
    const ch = projection[i];
    if (ch === '"') inQuotes = !inQuotes;
    if (!inQuotes) {
      if (ch === '(') depth++;
      else if (ch === ')') depth = Math.max(0, depth - 1);
      else if (ch === ',' && depth === 0) {
        parts.push(current.trim());
        current = '';
        continue;
      }
    }
    current += ch;
  }
  if (current.trim()) parts.push(current.trim());

  const keys: string[] = [];
  for (const part of parts) {
    const aliasMatch = part.match(/\bas\s+"([^"]+)"\s*$/i);
    if (aliasMatch) {
      keys.push(aliasMatch[1]);
      continue;
    }
    const colMatch = part.match(/"([^"]+)"\s*$/);
    if (colMatch) {
      keys.push(colMatch[1]);
      continue;
    }
    return null;
  }

  return keys.length > 0 ? keys : null;
}

export const db = drizzle(
  async (sql, params, method) => {
    const supabaseUrl = resolveSupabaseUrl();
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!serviceRoleKey) {
      throw new Error('SUPABASE_SERVICE_ROLE_KEY environment variable is not set');
    }

    const serializedParams = (params ?? []).map(serializeParam);

    const response = await fetch(`${supabaseUrl}/rest/v1/rpc/pg_proxy_exec`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
      },
      body: JSON.stringify({
        p_sql: sql,
        p_params: serializedParams,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Supabase RPC error (${response.status}): ${errText}`);
    }

    const data = (await response.json()) as {
      tuples?: unknown[][];
      objects?: Record<string, unknown>[];
    };

    if (method === 'execute') {
      return { rows: (data.objects ?? []) as unknown as unknown[][] };
    }

    if (Array.isArray(data.objects) && data.objects.length > 0) {
      const keys = extractSelectKeys(sql);
      if (keys && keys.every((k) => k in data.objects![0])) {
        return {
          rows: data.objects.map((obj) => keys.map((k) => obj[k])),
        };
      }
    }

    return { rows: data.tuples ?? [] };
  },
  { schema }
);

export async function withDbScope<T>(fn: () => Promise<T>): Promise<T> {
  return fn();
}