import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { config } from './config.js';
import { q } from './db/pool.js';

export type Role = 'tourist' | 'business_owner' | 'admin';
export interface AuthUser { id: string; role: Role; email: string; full_name: string }
declare module 'express-serve-static-core' { interface Request { user?: AuthUser } }

export const COOKIE = 'll_session';
export const cookieOpts = { httpOnly: true, sameSite: 'lax' as const, secure: config.isProd, maxAge: 7 * 24 * 3600 * 1000, path: '/' };
export const signToken = (id: string) => jwt.sign({ sub: id }, config.jwtSecret, { expiresIn: '7d' });

/** Loads the user from the DB on every request, so role changes and deactivation apply immediately. */
export async function loadUser(req: Request, _res: Response, next: NextFunction) {
  const token = req.cookies?.[COOKIE];
  if (token) {
    try {
      const { sub } = jwt.verify(token, config.jwtSecret) as { sub: string };
      const [u] = await q<AuthUser & { is_active: boolean }>('select id, role, email, full_name, is_active from profiles where id=$1', [sub]);
      if (u?.is_active) req.user = { id: u.id, role: u.role, email: u.email, full_name: u.full_name };
    } catch { /* invalid or expired token = anonymous */ }
  }
  next();
}
export const requireAuth = (req: Request, res: Response, next: NextFunction) =>
  req.user ? next() : res.status(401).json({ error: 'Please log in to continue.' });
export const requireRole = (...roles: Role[]) => (req: Request, res: Response, next: NextFunction) => {
  if (!req.user) return res.status(401).json({ error: 'Please log in to continue.' });
  if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'You do not have access to this area.' });
  next();
};

export class HttpError extends Error { constructor(public status: number, message: string) { super(message); } }
export const wrap = (fn: (req: Request, res: Response) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) => fn(req, res).catch(next);

export function parse<T extends z.ZodTypeAny>(schema: T, data: unknown): z.infer<T> {
  const r = schema.safeParse(data);
  if (!r.success) {
    const first = r.error.issues[0];
    throw new HttpError(400, `${first.path.join('.') || 'Input'}: ${first.message}`);
  }
  return r.data;
}

export const notify = (userId: string, kind: string, title: string, body?: string, link?: string) =>
  q('insert into notifications(user_id,kind,title,body,link) values($1,$2,$3,$4,$5)', [userId, kind, title, body ?? null, link ?? null]);

export const uuid = z.string().uuid();
export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD').refine(s => !Number.isNaN(Date.parse(s)), 'Invalid date');
export const today = () => new Date().toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

/** SQL fragment: approved-review aggregates for a listing column. */
export const ratingCols = (col: 'homestay_id' | 'guide_id' | 'experience_id', alias: string) => `
  coalesce((select round(avg(rating)::numeric,1) from reviews r where r.${col}=${alias}.id and r.status='approved'),null) as avg_rating,
  (select count(*)::int from reviews r where r.${col}=${alias}.id and r.status='approved') as review_count`;
