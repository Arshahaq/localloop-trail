export const config = {
  port: Number(process.env.PORT ?? 4000),
  databaseUrl: process.env.DATABASE_URL ?? '',
  jwtSecret: process.env.JWT_SECRET || (process.env.NODE_ENV === 'production' ? '' : 'dev-only-secret-change-me'),
  webOrigin: process.env.WEB_ORIGIN ?? 'http://localhost:5180',
  isProd: process.env.NODE_ENV === 'production',
};
if (!config.databaseUrl) throw new Error('DATABASE_URL is not set. Copy .env.example to .env (in the project root) and fill it in.');
if (!config.jwtSecret) throw new Error('JWT_SECRET must be set in production');
