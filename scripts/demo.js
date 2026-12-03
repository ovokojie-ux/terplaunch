// One command, any OS: seed fictional demo data and start the site in demo mode.
//   npm run demo   →  http://localhost:3000
import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const env = { ...process.env, DEMO: '1', SCHEDULER: '0', DB_PATH: process.env.DB_PATH || path.join(root, 'data', 'demo.db') };
const node = process.execPath;

const seed = spawnSync(node, ['--no-warnings', path.join(root, 'scripts', 'seed-demo.js')], { env, stdio: 'inherit' });
if (seed.status !== 0) process.exit(seed.status ?? 1);
const server = spawn(node, ['--no-warnings', path.join(root, 'server', 'index.js')], { env, stdio: 'inherit' });
server.on('exit', code => process.exit(code ?? 0));
process.on('SIGINT', () => server.kill('SIGINT'));
