import net from 'node:net';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const PORT = 5432;
const HOST = '127.0.0.1';
const PG_CTL = 'C:\\Users\\mnhaq\\pgsql\\bin\\pg_ctl.exe';
const PG_DATA = 'C:\\Users\\mnhaq\\pgsql-data';
const PG_LOG = 'C:\\Users\\mnhaq\\pgsql-pg.log';

function isPortOpen() {
  return new Promise(resolve => {
    const s = net.createConnection({ port: PORT, host: HOST });
    s.setTimeout(1000);
    s.on('connect', () => { s.destroy(); resolve(true); });
    s.on('error', () => { s.destroy(); resolve(false); });
    s.on('timeout', () => { s.destroy(); resolve(false); });
  });
}

if (await isPortOpen()) {
  console.log('PostgreSQL is already running on :5432.');
  process.exit(0);
}

if (fs.existsSync(PG_CTL) && fs.existsSync(PG_DATA)) {
  const pidFile = path.join(PG_DATA, 'postmaster.pid');
  if (fs.existsSync(pidFile)) {
    fs.unlinkSync(pidFile);
  }
  console.log('Starting local PostgreSQL 16...');
  try {
    execFileSync(PG_CTL, ['-D', PG_DATA, '-l', PG_LOG, '-o', `-p ${PORT}`, 'start'], { stdio: 'inherit' });
  } catch (err) {
    console.error('Could not start PostgreSQL automatically:', err.message);
    process.exit(1);
  }
} else {
  console.warn('PostgreSQL is not listening on :5432. Start your PostgreSQL service before running the API.');
}
