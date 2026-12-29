import { AsyncLocalStorage } from 'node:async_hooks';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { ensurePostgres } from '../scripts/ensure-postgres.js';

const auditScope = new AsyncLocalStorage();

export function runWithAuditScope(req, next) {
  req.auditLogged = false;
  return auditScope.run({ logged: false, req }, next);
}

export function auditAlreadyLogged(req) {
  return Boolean(req?.auditLogged || auditScope.getStore()?.logged);
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DATA_DIR = path.join(__dirname, '..', 'data');
export const SCHEMA_PATH = path.join(__dirname, '..', '..', 'database', 'schema.sql');
export const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

pg.types.setTypeParser(20, (value) => Number(value));
pg.types.setTypeParser(1700, (value) => (value == null ? null : Number(value)));
pg.types.setTypeParser(1082, (value) => value);
pg.types.setTypeParser(1114, (value) => value);
pg.types.setTypeParser(1184, (value) => value);

await ensurePostgres();

const databaseUrl = process.env.DATABASE_URL || '';
const renderDatabase = /render\.com|dpg-/.test(databaseUrl);

export const pool = new pg.Pool({
  connectionString: databaseUrl,
  max: 10,
  ssl: renderDatabase ? { rejectUnauthorized: false } : undefined
});

function rewriteSql(sql) {
  let text = String(sql);
  if (/INSERT\s+OR\s+IGNORE\s+INTO/i.test(text)) {
    text = text.replace(/INSERT\s+OR\s+IGNORE\s+INTO/i, 'INSERT INTO');
    if (!/ON\s+CONFLICT/i.test(text)) text += ' ON CONFLICT DO NOTHING';
  }
  text = text.replace(/GROUP_CONCAT\(([^)]+)\)/gi, "STRING_AGG($1, ',')");
  let index = 0;
  return text.replace(/\?/g, () => `$${++index}`);
}

function serialize(value) {
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(serialize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, serialize(item)]));
  }
  return value;
}

async function query(sql, params = []) {
  const result = await pool.query(rewriteSql(sql), params);
  return {
    ...result,
    rows: result.rows.map(serialize)
  };
}

export async function applySchema() {
  const sql = fs.readFileSync(SCHEMA_PATH, 'utf8');
  await pool.query(sql);
}

export function now() {
  return new Date().toISOString();
}

export function id(prefix = 'id') {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
}

export async function one(sql, params = []) {
  const result = await query(sql, params);
  return result.rows[0];
}

export async function many(sql, params = []) {
  const result = await query(sql, params);
  return result.rows;
}

export async function run(sql, params = []) {
  return query(sql, params);
}

export async function exec(sql) {
  return pool.query(sql);
}

export async function tx(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn();
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export function normalizeIp(value) {
  if (value == null) return null;
  let ip = String(Array.isArray(value) ? value[0] : value).trim();
  if (!ip) return null;
  ip = ip.split(',')[0].trim();
  if (ip.startsWith('[') && ip.includes(']')) ip = ip.slice(1, ip.indexOf(']'));
  const zone = ip.indexOf('%');
  if (zone !== -1) ip = ip.slice(0, zone);
  if (ip.toLowerCase().startsWith('::ffff:')) ip = ip.slice(7);
  if (/^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(ip)) ip = ip.replace(/:\d+$/, '');
  if (ip === '::1' || ip === '0:0:0:0:0:0:0:1') ip = '127.0.0.1';
  return ip || null;
}

export function clientIp(req) {
  if (!req) return null;
  return normalizeIp(req.headers?.['x-forwarded-for'])
    || normalizeIp(req.headers?.['x-real-ip'])
    || normalizeIp(req.ip)
    || normalizeIp(req.socket?.remoteAddress)
    || normalizeIp(req.connection?.remoteAddress);
}

export async function ensureAuditIps() {
  await run(`UPDATE audit_logs SET ip = SUBSTRING(ip FROM 8) WHERE ip LIKE '::ffff:%'`);
  await run(`UPDATE audit_logs SET ip = '127.0.0.1' WHERE ip IN ('::1', '0:0:0:0:0:0:0:1')`);
}

export async function audit({ actorId, organizationId, action, entity, entityId, details, ip }) {
  const store = auditScope.getStore();
  if (store) {
    store.logged = true;
    if (store.req) store.req.auditLogged = true;
  }
  const resolvedIp = normalizeIp(ip) || clientIp(store?.req);
  await run(
    `INSERT INTO audit_logs (id, actor_id, organization_id, action, entity, entity_id, details_json, ip, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id('aud'), actorId || null, organizationId || null, action, entity || null, entityId || null, JSON.stringify(details || {}), resolvedIp, now()]
  );
}

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export async function emailTaken(email, except = {}) {
  const value = normalizeEmail(email);
  if (!value) return false;
  const user = await one('SELECT id, organization_id, provider_id FROM users WHERE lower(email) = ?', [value]);
  if (user && user.id !== except.userId && user.organization_id !== except.organizationId && user.provider_id !== except.providerId) return true;
  const org = await one(`SELECT id FROM organizations WHERE lower(COALESCE(email, '')) = ?`, [value]);
  if (org && org.id !== except.organizationId) return true;
  const provider = await one(`SELECT id FROM providers WHERE lower(COALESCE(email, '')) = ?`, [value]);
  if (provider && provider.id !== except.providerId) return true;
  const volunteer = await one(`SELECT id FROM volunteers WHERE lower(COALESCE(email, '')) = ?`, [value]);
  if (volunteer && volunteer.id !== except.volunteerId) return true;
  return false;
}

export async function findLoginUser(email) {
  const value = normalizeEmail(email);
  if (!value) return null;
  const direct = await one('SELECT * FROM users WHERE lower(email) = ?', [value]);
  if (direct) return direct;

  const providers = await many(`SELECT id FROM providers WHERE lower(COALESCE(email, '')) = ?`, [value]);
  if (providers.length === 1) {
    const linked = await many(`SELECT * FROM users WHERE provider_id = ? AND role = 'provider'`, [providers[0].id]);
    if (linked.length === 1) return linked[0];
  }

  const orgs = await many(`SELECT id FROM organizations WHERE lower(COALESCE(email, '')) = ?`, [value]);
  if (orgs.length === 1) {
    const admin = await one(`SELECT * FROM users WHERE organization_id = ? AND role = 'org_admin' ORDER BY created_at ASC LIMIT 1`, [orgs[0].id]);
    if (admin) return admin;
  }

  const volunteers = await many(`SELECT user_id FROM volunteers WHERE lower(COALESCE(email, '')) = ? AND user_id IS NOT NULL`, [value]);
  if (volunteers.length === 1) return one('SELECT * FROM users WHERE id = ?', [volunteers[0].user_id]);
  return null;
}

export async function notify(userId, title, body, link, type = null, priority = 'NORMAL') {
  if (!userId) return;
  await run(
    `INSERT INTO notifications (id, user_id, title, body, link, type, priority, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [id('ntf'), userId, title, body || '', link || '', type, priority || 'NORMAL', now()]
  );
}
