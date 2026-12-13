import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from './pool.js';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../db/migrations');
await pool.query('create table if not exists schema_migrations (name text primary key, applied_at timestamptz default now())');
const done = new Set((await pool.query('select name from schema_migrations')).rows.map(r => r.name));
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.sql')).sort()) {
  if (done.has(f)) continue;
  const client = await pool.connect();
  try {
    await client.query('begin');
    await client.query(fs.readFileSync(path.join(dir, f), 'utf8'));
    await client.query('insert into schema_migrations(name) values($1)', [f]);
    await client.query('commit');
    console.log('applied', f);
  } catch (e) { await client.query('rollback'); console.error('FAILED', f, e); process.exit(1); }
  finally { client.release(); }
}
await pool.end();
