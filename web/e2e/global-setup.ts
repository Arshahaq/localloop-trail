import { execSync } from 'node:child_process';
// Reset to a known seeded state before every run.
export default function setup() {
  execSync('npm run db:seed', { cwd: '../server', stdio: 'inherit', env: { ...process.env, NODE_ENV: 'test' } });
}
