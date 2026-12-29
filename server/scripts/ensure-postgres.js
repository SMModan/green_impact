import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data', 'pg');
const BIN = path.join(ROOT, 'node_modules', '@embedded-postgres', 'windows-x64', 'native', 'bin');
const PORT = Number(process.env.PGPORT || 55432);
const USER = process.env.PGUSER || 'greenimpact';
const PASSWORD = process.env.PGPASSWORD || 'greenimpact';
const DATABASE = process.env.PGDATABASE || 'greenimpact';

function loadEnv() {
  const envPath = path.join(ROOT, '..', '.env');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^([^#=\s]+)=(.*)$/);
    if (match && process.env[match[1]] == null) process.env[match[1]] = match[2];
  }
}

function bin(name) {
  const exe = process.platform === 'win32' ? `${name}.exe` : name;
  const local = path.join(BIN, exe);
  return fs.existsSync(local) ? local : name;
}

async function canConnect(database = 'postgres') {
  const client = new pg.Client({
    host: '127.0.0.1',
    port: PORT,
    user: USER,
    password: PASSWORD,
    database
  });
  try {
    await client.connect();
    await client.end();
    return true;
  } catch {
    try { await client.end(); } catch { /* ignore */ }
    return false;
  }
}

function runBin(name, args) {
  const result = spawnSync(bin(name), args, { encoding: 'utf8', timeout: 120000 });
  if (result.status !== 0) {
    throw new Error(result.stderr || result.stdout || `${name} failed`);
  }
  return result;
}

export async function ensurePostgres() {
  loadEnv();
  if (process.env.PG_EMBEDDED === '0') {
    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL is required when PG_EMBEDDED=0');
    }
    return process.env.DATABASE_URL;
  }
  fs.mkdirSync(path.dirname(DATA_DIR), { recursive: true });

  if (!fs.existsSync(path.join(DATA_DIR, 'PG_VERSION'))) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const pwFile = path.join(ROOT, 'data', 'pgpass.txt');
    fs.writeFileSync(pwFile, PASSWORD);
    runBin('initdb', ['-D', DATA_DIR, '-U', USER, '--pwfile', pwFile, '--auth=scram-sha-256', '--encoding=UTF8', '--no-locale']);
    fs.unlinkSync(pwFile);
  }

  if (!(await canConnect())) {
    const started = spawnSync(bin('pg_ctl'), ['-D', DATA_DIR, '-l', path.join(ROOT, 'data', 'pg.log'), '-o', `-p ${PORT}`, 'start'], {
      encoding: 'utf8',
      timeout: 15000
    });
    if (!(await canConnect())) {
      for (let i = 0; i < 40; i += 1) {
        if (await canConnect()) break;
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
    }
    if (!(await canConnect())) {
      throw new Error(started.stderr || started.stdout || 'Unable to start PostgreSQL');
    }
  }

  const admin = new pg.Client({
    host: '127.0.0.1',
    port: PORT,
    user: USER,
    password: PASSWORD,
    database: 'postgres'
  });
  await admin.connect();
  const encoding = await admin.query('SHOW server_encoding');
  if (encoding.rows[0].server_encoding !== 'UTF8') {
    await admin.end();
    throw new Error(`PostgreSQL server encoding is ${encoding.rows[0].server_encoding}, expected UTF8`);
  }
  const exists = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [DATABASE]);
  if (!exists.rowCount) await admin.query(`CREATE DATABASE ${DATABASE} ENCODING 'UTF8'`);
  await admin.end();

  process.env.DATABASE_URL = process.env.DATABASE_URL || `postgresql://${USER}:${PASSWORD}@127.0.0.1:${PORT}/${DATABASE}`;
  return process.env.DATABASE_URL;
}

if (process.argv[1] && process.argv[1].endsWith('ensure-postgres.js')) {
  const url = await ensurePostgres();
  console.log(`PostgreSQL ready at ${url}`);
}
