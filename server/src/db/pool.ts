import pg from 'pg';
import { config } from '../config.js';
// Return DATE columns as 'YYYY-MM-DD' strings so timezones can never shift a booking date.
pg.types.setTypeParser(1082, (v: string) => v);
export const pool = new pg.Pool({ connectionString: config.databaseUrl, max: 10 });
export const q = <T = any>(text: string, params: unknown[] = []) => pool.query(text, params).then(r => r.rows as T[]);
