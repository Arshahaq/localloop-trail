import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { config } from './config.js';
import { loadUser, HttpError } from './lib.js';
import { router } from './routes.js';
import { biz, admin } from './manage.js';

const app = express();
app.disable('x-powered-by');
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

// Cookie-based sessions: reject cross-site state-changing requests (CSRF defence in depth on top of SameSite=Lax).
app.use((req, res, next) => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    const origin = req.headers.origin;
    if (origin && origin !== config.webOrigin && !origin.startsWith(`http://localhost:${config.port}`)) return res.status(403).json({ error: 'Blocked cross-site request.' });
    if (!req.is('application/json') && !req.is('multipart/form-data') && req.headers['content-length'] !== '0' && req.headers['content-length'] !== undefined)
      return res.status(415).json({ error: 'Unsupported content type.' });
  }
  next();
});
app.use(loadUser);
app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads'), { setHeaders: r => r.setHeader('X-Content-Type-Options', 'nosniff') }));
app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/api/business', biz);
app.use('/api/admin', admin);
app.use('/api', router);
app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found.' }));

app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  if (err?.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'Image must be 2 MB or smaller.' });
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON.' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on our side. Please try again.' });
});

app.listen(config.port, () => console.log(`LocalLoop API on :${config.port}`));
