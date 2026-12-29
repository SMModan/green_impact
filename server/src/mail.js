import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { id, now, run } from './db.js';
import { MAIL_LOGO_CID } from './mailTemplates.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MAIL_DIR = path.join(__dirname, '..', 'data', 'mail');
const MAIL_LOGO_PATH = path.join(__dirname, '..', '..', 'client', 'public', 'brand', 'smart-responsibility.png');

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^([^#=\s]+)=(.*)$/);
    if (match && process.env[match[1]] == null) process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
  }
}

loadEnvFile(path.join(__dirname, '..', '..', '.env'));
loadEnvFile(path.join(__dirname, '..', '.env'));

const APP_URL = process.env.APP_URL || 'http://127.0.0.1:5173';

export function appUrl(pathName = '/') {
  return `${APP_URL.replace(/\/$/, '')}${pathName.startsWith('/') ? pathName : `/${pathName}`}`;
}

function logoDataUri() {
  if (!fs.existsSync(MAIL_LOGO_PATH)) return '';
  return `data:image/png;base64,${fs.readFileSync(MAIL_LOGO_PATH).toString('base64')}`;
}

function previewHtml(html) {
  if (!html) return html;
  const dataUri = logoDataUri();
  return dataUri ? html.replaceAll(`cid:${MAIL_LOGO_CID}`, dataUri) : html;
}

function logoAttachment() {
  if (!fs.existsSync(MAIL_LOGO_PATH)) return [];
  return [{
    filename: 'greenimpact-logo.png',
    path: MAIL_LOGO_PATH,
    cid: MAIL_LOGO_CID
  }];
}

function savePreview(mailId, html, text) {
  fs.mkdirSync(MAIL_DIR, { recursive: true });
  const filePath = path.join(MAIL_DIR, `${mailId}.html`);
  fs.writeFileSync(filePath, previewHtml(html) || `<pre>${String(text || '').replace(/[&<>]/g, '')}</pre>`);
  return filePath;
}

async function deliverSmtp({ to, cc, subject, text, html }) {
  if (!process.env.SMTP_HOST) return { status: 'logged' };
  const nodemailer = await import('nodemailer');
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || '' } : undefined
  });
  await transporter.sendMail({
    from: process.env.SMTP_FROM || 'GreenImpact <noreply@greenimpact.sa>',
    to,
    cc: cc || undefined,
    subject,
    text,
    html,
    attachments: logoAttachment()
  });
  return { status: 'sent' };
}

export async function sendMail({ to, cc = null, subject, body, html = null, relatedType = null, relatedId = null }) {
  const mailId = id('eml');
  const created = now();
  const ccList = Array.isArray(cc) ? cc.filter(Boolean).join(', ') : (cc || null);
  await run(
    `INSERT INTO outbound_emails (id, to_email, subject, body, html, status, related_type, related_id, created_at)
     VALUES (?, ?, ?, ?, ?, 'queued', ?, ?, ?)`,
    [mailId, ccList ? `${to} (cc: ${ccList})` : to, subject, body, html, relatedType, relatedId, created]
  );
  const previewPath = savePreview(mailId, html, body);
  try {
    const result = await deliverSmtp({ to, cc: ccList, subject, text: body, html });
    await run(`UPDATE outbound_emails SET status = ?, sent_at = ?, error = NULL, preview_path = ? WHERE id = ?`, [result.status, now(), previewPath, mailId]);
    if (result.status === 'logged') console.log(`[mail] ${to} · ${subject} · preview ${previewPath}`);
    else console.log(`[mail] sent ${to} · ${subject}`);
    return { id: mailId, status: result.status, preview_path: previewPath };
  } catch (err) {
    await run(`UPDATE outbound_emails SET status = 'failed', error = ?, preview_path = ? WHERE id = ?`, [err.message, previewPath, mailId]);
    console.error('[mail]', err.message);
    return { id: mailId, status: 'failed', error: err.message, preview_path: previewPath };
  }
}

export function normalizeLocale(value) {
  return String(value || '').toLowerCase() === 'en' ? 'en' : 'ar';
}

export function explicitLocale(req) {
  const raw = req?.body?.locale || req?.headers?.['x-locale'] || req?.query?.locale;
  const value = String(raw || '').toLowerCase();
  return value === 'en' || value === 'ar' ? value : null;
}

export function requestLocale(req, fallback = 'ar') {
  return explicitLocale(req) || normalizeLocale(fallback);
}

export async function organisationRecipients(org) {
  const { many } = await import('./db.js');
  const admins = await many(
    `SELECT email FROM users WHERE organization_id = ? AND role = 'org_admin' AND email IS NOT NULL ORDER BY created_at`,
    [org.id]
  );
  return [...new Set([org.email, ...admins.map((row) => row.email)].filter(Boolean).map((email) => String(email).trim().toLowerCase()))];
}

export async function organisationLocale(org) {
  const { one } = await import('./db.js');
  const admin = await one(
    `SELECT locale FROM users WHERE organization_id = ? ORDER BY CASE WHEN role = 'org_admin' THEN 0 ELSE 1 END, created_at LIMIT 1`,
    [org.id]
  );
  return normalizeLocale(admin?.locale);
}

export async function adminMailLocale() {
  const { one } = await import('./db.js');
  const admin = await one(`SELECT locale FROM users WHERE role = 'super_admin' AND status = 'active' ORDER BY created_at LIMIT 1`);
  return normalizeLocale(admin?.locale);
}

export async function saveUserLocale(userId, locale) {
  if (!userId || (locale !== 'en' && locale !== 'ar')) return;
  const { run } = await import('./db.js');
  await run('UPDATE users SET locale = ? WHERE id = ?', [locale, userId]);
}

export async function adminNotifyRecipients() {
  const { many } = await import('./db.js');
  const configured = String(process.env.ADMIN_NOTIFY_EMAIL || '').trim().toLowerCase();
  const cc = String(process.env.ADMIN_NOTIFY_CC || '')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
  if (configured) return { to: configured, cc };
  const admins = await many(`SELECT email FROM users WHERE role = 'super_admin' AND status = 'active' AND email IS NOT NULL ORDER BY created_at`);
  const to = admins.map((row) => String(row.email).trim().toLowerCase()).filter(Boolean);
  return { to: to[0] || null, cc: [...new Set([...to.slice(1), ...cc])] };
}
