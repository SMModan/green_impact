import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { applySchema, one, many, run, now, id, audit, notify, UPLOAD_DIR, exec, emailTaken, findLoginUser, normalizeEmail, runWithAuditScope, auditAlreadyLogged, clientIp, normalizeIp, ensureAuditIps } from './db.js';
import { seedIfNeeded, ensureDemoExtras, ensureSampleData, ensureNotificationData } from './seed.js';
import { registerAdminPortal, ensureAdminPortalData } from './adminPortal.js';
import { registerBeneficiaries, ensureBeneficiaryData } from './beneficiaries.js';
import { registerVolunteers, ensureVolunteerData, ensureProjectVolunteerOpportunity } from './volunteers.js';
import { registerPartners, ensurePartnerData } from './partners.js';
import { registerContracts, ensureContractData, nextContractNumber } from './contracts.js';
import { buildFinanceOverview, ensureFinanceLedger, ensureProjectBudget, ensureAwardMilestone, recordInvoicePayment } from './finance.js';
import { ensureInvoiceBranding, listInvoices, loadInvoice, registerInvoices, sendInvoicePaidNotice } from './invoices.js';
import { cmsUploadOptions, ensureCms, registerCms } from './cms.js';
import { attachProjectTypeKpis, ensureProjectTypeData, findProjectType, listProjectTypes, registerProjectTypes, typeHasKpis } from './projectTypes.js';
import { ensureKpiDeliveryPlan, kpiCoverage, projectKpiRows, registerProjectKpis } from './projectKpis.js';
import { registerBlog } from './blog.js';
import { registerGallery, ensureGalleryCategories } from './gallery.js';
import { ensureCatalogDisplay, registerCatalog } from './catalog.js';
import { attachBidKpis, ensureKpiWorkflowData, ensureTenderKpis, freezeTenderKpis, projectKpiChecklist, publishedKpiSetForProgram, registerKpiSets, saveBidKpiAnswers, tenderKpiItems, validateBidKpiSelection } from './kpiSets.js';
import { ADMIN_PERMISSIONS, isPlatformUser, normalizeAdminPermissions } from './adminRbac.js';
import {
  ensureOrgRbac, listTeam, loadTeamMember, normalizePermissions, permissionCatalog, presentTeamMember
} from './rbac.js';
import { isEmail, isName, isPhone, validateWriteRequest } from './validate.js';
import {
  authRequired, optionalAuth, requireRoles, hashPassword, checkPassword,
  signUser, publicUser, touchLogin, assertOrgAccess
} from './auth.js';
import { adminMailLocale, adminNotifyRecipients, appUrl, explicitLocale, organisationLocale, organisationRecipients, requestLocale, saveUserLocale, sendMail } from './mail.js';
import { adminRegistrationEmail, organisationActivatedEmail, organisationApprovedEmail, organisationInfoRequestEmail, organisationReceivedEmail, organisationRejectedEmail, organisationSuspendedEmail, projectCompletedEmail, providerApprovedEmail, providerInfoRequestEmail, providerReceivedEmail, providerRejectedEmail, reviewNoticeEmail, taskDueDigestEmail } from './mailTemplates.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.set('trust proxy', 'loopback');
const PORT = process.env.PORT || 4000;

for (const method of ['get', 'post', 'put', 'patch', 'delete']) {
  const original = app[method].bind(app);
  app[method] = (pathName, ...handlers) => original(pathName, ...handlers.map((handler) => {
    if (typeof handler !== 'function' || handler.length === 4) return handler;
    return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
  }));
}

await applySchema();
await ensureAuditIps();
await seedIfNeeded();
await ensureDemoExtras();
await ensureSampleData();
await ensureAdminPortalData();
await ensureBeneficiaryData();
await ensureVolunteerData();
await ensurePartnerData();
await ensureContractData();
await ensureFinanceLedger();
await ensureInvoiceBranding();
await ensureNotificationData();
await ensureCms();
await ensureGalleryCategories();
await ensureCatalogDisplay();
await ensureProjectTypeData();
await ensureOrganisationHistory();
await ensureAwardWorkflow();
await ensureOrgRbac();
await ensureKpiWorkflowData();


app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '8mb' }));
app.use((req, res, next) => {
  const error = validateWriteRequest(req);
  if (error) return fail(res, 400, error);
  next();
});
app.use('/uploads', express.static(UPLOAD_DIR));
app.use((req, res, next) => runWithAuditScope(req, next));
app.use(captureRequestLogs);

const upload = multer({ dest: UPLOAD_DIR });
const logoUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase() || '.png';
      cb(null, `${id('logo')}${ext}`);
    }
  }),
  limits: { fileSize: 4 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const okType = /^image\/(jpeg|png|webp|gif|svg\+xml)$/i.test(file.mimetype || '');
    cb(okType ? null : new Error('Logo must be a JPG, PNG, WEBP, GIF, or SVG image'), okType);
  }
});
const evidenceUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
      cb(null, `${id('evd')}${ext}`);
    }
  }),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const okType = /^image\/(jpeg|png|webp|gif)$/i.test(file.mimetype || '');
    cb(okType ? null : new Error('Photo must be a JPG, PNG, WEBP, or GIF image'), okType);
  }
});
const bidUpload = upload.any();

function bidFileMap(req) {
  if (Array.isArray(req.files)) {
    const map = {};
    for (const file of req.files) {
      if (!map[file.fieldname]) map[file.fieldname] = [];
      map[file.fieldname].push(file);
    }
    return map;
  }
  return req.files || {};
}
const csvUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 } });
const cmsDir = cmsUploadOptions().dir;
const cmsUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, cmsDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase() || '.bin';
      cb(null, `${id('img')}${ext}`);
    }
  }),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const okType = /^(image\/(jpeg|png|webp|gif|svg\+xml)|application\/pdf)$/.test(file.mimetype);
    cb(okType ? null : new Error('Unsupported file type'), okType);
  }
});
registerAdminPortal(app, { authRequired, requireRoles, upload: csvUpload });
registerCms(app, { authRequired, requireRoles, upload: cmsUpload });
registerProjectTypes(app, { authRequired, requireRoles });

function ok(res, data, extra = {}) {
  res.json({ ok: true, data, ...extra });
}
function fail(res, status, error) {
  res.status(status).json({ ok: false, error });
}
registerProjectKpis(app, { authRequired, requireRoles, ok, fail });
registerBlog(app, { authRequired, requireRoles, ok, fail, upload: cmsUpload });
registerGallery(app, { authRequired, requireRoles, ok, fail, upload: cmsUpload });
registerCatalog(app, { authRequired, requireRoles, ok, fail });
registerKpiSets(app, { authRequired, requireRoles, ok, fail, upload: cmsUpload });


const SECRET_FIELD = /password|token|secret|authorization|confirm|otp|code_hash/i;
const SKIP_CAPTURE = [
  /^\/api\/notifications(?:\/|$)/,
  /^\/api\/public\/calculator$/,
  /^\/api\/public\/selector$/
];

function sanitizeLogValue(value, depth = 0) {
  if (value == null || depth > 4) return value;
  if (Array.isArray(value)) return value.slice(0, 20).map((item) => sanitizeLogValue(item, depth + 1));
  if (typeof value !== 'object') return typeof value === 'string' ? value.slice(0, 500) : value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => !SECRET_FIELD.test(key))
      .slice(0, 40)
      .map(([key, item]) => [key, sanitizeLogValue(item, depth + 1)])
  );
}

function isRecordId(part) {
  return /_/.test(part) || /^\d+$/.test(part) || /^[0-9a-f-]{16,}$/i.test(part);
}

const ACTION_WORDS = new Set([
  'approve', 'reject', 'pay', 'invite', 'award', 'submit', 'complete', 'activate', 'suspend',
  'return', 'decline', 'verify', 'recognize', 'grant', 'remind', 'read', 'reset', 'login',
  'register', 'forgot', 'offer', 'accept', 'terminate', 'escalate', 'withdraw', 'resolve',
  'mediate', 'enroll', 'interest', 'join'
]);

function captureAction(req) {
  const parts = String(req.path || '').replace(/^\/api\//, '').split('/').filter(Boolean);
  const names = parts.filter((part) => !isRecordId(part));
  const last = names[names.length - 1] || 'request';
  const verb = { POST: 'create', PUT: 'update', PATCH: 'update', DELETE: 'delete' }[req.method] || req.method.toLowerCase();
  if (req.method === 'POST' && names.length > 1 && ACTION_WORDS.has(last)) {
    return `${names.slice(0, -1).join('.')}.${last}`;
  }
  return `${(names.join('.') || 'request')}.${verb}`;
}

function captureEntity(req) {
  const parts = String(req.path || '').replace(/^\/api\//, '').split('/').filter(Boolean);
  return parts.find((part) => !isRecordId(part)) || null;
}

function captureEntityId(req) {
  const parts = String(req.path || '').split('/').filter(Boolean);
  return [...parts].reverse().find((part) => isRecordId(part)) || null;
}

function localeOnlyProfileUpdate(req) {
  if (req.path !== '/api/auth/profile' || req.method !== 'PATCH') return false;
  const body = req.body || {};
  const keys = Object.keys(body).filter((key) => body[key] != null && body[key] !== '');
  return keys.length === 1 && keys[0] === 'locale';
}

function captureRequestLogs(req, res, next) {
  res.on('finish', () => {
    captureFinishedRequest(req, res).catch((err) => console.error('[audit-capture]', err.message));
  });
  next();
}

async function captureFinishedRequest(req, res) {
  const pathName = String(req.path || '');
  if (!pathName.startsWith('/api/')) return;
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return;
  if (SKIP_CAPTURE.some((pattern) => pattern.test(pathName))) return;
  if (localeOnlyProfileUpdate(req)) return;

  const failedLogin = pathName === '/api/auth/login' && res.statusCode >= 400;
  if (res.statusCode >= 400 && !failedLogin) return;
  if (!failedLogin && auditAlreadyLogged(req)) return;

  const body = req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body) ? sanitizeLogValue(req.body) : {};
  if (req.file?.originalname) body.file = req.file.originalname;
  if (Array.isArray(req.files) && req.files.length) body.files = req.files.map((file) => file.originalname).filter(Boolean);

  await audit({
    actorId: req.user?.id || null,
    organizationId: req.user?.organization_id || body.organization_id || null,
    action: failedLogin ? 'auth.login_failed' : captureAction(req),
    entity: failedLogin ? 'user' : captureEntity(req),
    entityId: captureEntityId(req),
    details: {
      method: req.method,
      path: pathName,
      status: res.statusCode,
      body
    },
    ip: clientIp(req)
  });
}
function parseJson(value, fallback) {
  if (value == null || value === '') return fallback;
  if (typeof value === 'object') return value;
  try { return JSON.parse(value); } catch { return fallback; }
}

function isEmptyDetails(details) {
  return !details || typeof details !== 'object' || Array.isArray(details) || !Object.keys(details).length;
}

function fallbackAuditDetails(row) {
  const details = {};
  if (row.action === 'auth.login') {
    details.result = 'signed_in';
    details.sign_in_method = 'password';
    details.mfa = false;
  } else if (row.action === 'auth.login_failed') {
    details.result = 'sign_in_failed';
    if (row.email) details.email = row.email;
  } else {
    if (row.action) details.action = row.action;
    if (row.entity) details.entity = row.entity;
    if (row.entity_id) details.entity_id = row.entity_id;
  }
  return details;
}

function enrichAuditDetails(row, stored) {
  const details = isEmptyDetails(stored) ? fallbackAuditDetails(row) : { ...stored };
  if (row.action === 'auth.login') {
    details.result = details.result || 'signed_in';
    details.mfa = Boolean(details.mfa);
    details.sign_in_method = details.sign_in_method || (details.mfa ? 'two_step' : 'password');
  }
  if (row.action === 'auth.login_failed') {
    details.result = details.result || 'sign_in_failed';
    if (!details.email && details.body?.email) details.email = details.body.email;
  }
  return details;
}

function presentAuditRow(row) {
  const stored = parseJson(row.details_json, {});
  return {
    ...row,
    ip: normalizeIp(row.ip),
    details_json: enrichAuditDetails(row, stored)
  };
}

function personName(user) {
  if (!user) return null;
  return [user.first_name, user.last_name].filter(Boolean).join(' ').trim() || user.email || null;
}

async function actorLabel(userId) {
  if (!userId) return null;
  return personName(await one('SELECT first_name, last_name, email FROM users WHERE id = ?', [userId]));
}

async function recordOrgEvent({ organizationId, kind, actorRole = 'system', actorId = null, actorName = null, message = null, createdAt = null }) {
  await run(
    `INSERT INTO organization_events (id, organization_id, kind, actor_role, actor_id, actor_name, message, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [id('oev'), organizationId, kind, actorRole, actorId, actorName || await actorLabel(actorId), message || null, createdAt || now()]
  );
}

async function organisationHistory(organizationId) {
  return many(
    `SELECT id, kind, actor_role, actor_id, actor_name, message, created_at
     FROM organization_events WHERE organization_id = ? ORDER BY created_at ASC, id ASC`,
    [organizationId]
  );
}

function organisationConversation(history) {
  return (history || []).filter((event) => (event.kind === 'request_info' || event.kind === 'info_response') && event.message);
}

async function ensureOrganisationHistory() {
  const orgs = await many('SELECT * FROM organizations');
  for (const org of orgs) {
    if (await one('SELECT id FROM organization_events WHERE organization_id = ? LIMIT 1', [org.id])) continue;
    const audits = await many(
      `SELECT a.actor_id, a.action, a.details_json, a.created_at, u.first_name, u.last_name, u.email
       FROM audit_logs a LEFT JOIN users u ON u.id = a.actor_id
       WHERE a.entity_id = ? AND a.action IN (
         'auth.register', 'admin.organization.create', 'admin.organization.request_info',
         'admin.organization.approve', 'admin.organization.reject', 'admin.organization.suspend',
         'admin.organization.activate', 'admin.organization.update'
       )
       ORDER BY a.created_at ASC`,
      [org.id]
    );
    if (!audits.some((row) => row.action === 'auth.register' || row.action === 'admin.organization.create')) {
      await recordOrgEvent({
        organizationId: org.id,
        kind: 'registered',
        actorRole: 'org',
        actorName: org.name_en || org.name_ar,
        createdAt: org.created_at
      });
    }
    const requestAudits = audits.filter((row) => row.action === 'admin.organization.request_info');
    let requestIndex = 0;
    let lastRequestAt = null;
    for (const row of audits) {
      const details = parseJson(row.details_json, {});
      const actorName = personName(row);
      if (row.action === 'auth.register') {
        await recordOrgEvent({ organizationId: org.id, kind: 'registered', actorRole: 'org', actorId: row.actor_id, actorName: actorName || org.name_en || org.name_ar, createdAt: row.created_at });
      } else if (row.action === 'admin.organization.create') {
        await recordOrgEvent({ organizationId: org.id, kind: 'created', actorRole: 'admin', actorId: row.actor_id, actorName, createdAt: row.created_at });
      } else if (row.action === 'admin.organization.request_info') {
        requestIndex += 1;
        lastRequestAt = row.created_at;
        await recordOrgEvent({
          organizationId: org.id,
          kind: 'request_info',
          actorRole: 'admin',
          actorId: row.actor_id,
          actorName,
          message: requestIndex === requestAudits.length ? org.info_request : (details.message || null),
          createdAt: row.created_at
        });
      } else if (row.action === 'admin.organization.approve') {
        await recordOrgEvent({ organizationId: org.id, kind: 'approved', actorRole: 'admin', actorId: row.actor_id, actorName, message: details.note || null, createdAt: row.created_at });
      } else if (row.action === 'admin.organization.reject') {
        await recordOrgEvent({ organizationId: org.id, kind: 'rejected', actorRole: 'admin', actorId: row.actor_id, actorName, message: details.reason || org.review_note, createdAt: row.created_at });
      } else if (row.action === 'admin.organization.suspend') {
        await recordOrgEvent({ organizationId: org.id, kind: 'suspended', actorRole: 'admin', actorId: row.actor_id, actorName, message: details.reason || null, createdAt: row.created_at });
      } else if (row.action === 'admin.organization.activate') {
        await recordOrgEvent({ organizationId: org.id, kind: 'activated', actorRole: 'admin', actorId: row.actor_id, actorName, message: details.reason || null, createdAt: row.created_at });
      } else if (row.action === 'admin.organization.update' && details.status === 'suspended') {
        await recordOrgEvent({ organizationId: org.id, kind: 'suspended', actorRole: 'admin', actorId: row.actor_id, actorName, message: details.reason || details.note || null, createdAt: row.created_at });
      } else if (row.action === 'admin.organization.update' && details.status === 'active' && (details.reason || details.note)) {
        await recordOrgEvent({ organizationId: org.id, kind: 'activated', actorRole: 'admin', actorId: row.actor_id, actorName, message: details.reason || details.note, createdAt: row.created_at });
      }
    }
    if (org.info_request && !requestAudits.length) {
      lastRequestAt = org.reviewed_at || org.updated_at || org.created_at;
      await recordOrgEvent({ organizationId: org.id, kind: 'request_info', actorRole: 'admin', message: org.info_request, createdAt: lastRequestAt });
    }
    if (org.info_response) {
      const responseAt = lastRequestAt ? new Date(new Date(lastRequestAt).getTime() + 1000).toISOString() : (org.updated_at || org.created_at);
      await recordOrgEvent({
        organizationId: org.id,
        kind: 'info_response',
        actorRole: 'org',
        actorName: org.name_en || org.name_ar,
        message: org.info_response,
        createdAt: responseAt
      });
    }
  }
}

app.get('/api/health', (_req, res) => ok(res, { status: 'up', time: now() }));

// ---------- Auth ----------
const mfaChallenges = new Map();
const LOGIN_OTP = process.env.LOGIN_OTP || '232999';

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return fail(res, 400, 'Email and password are required');
  if (!isEmail(email)) return fail(res, 400, 'Enter a valid email address');
  const user = await findLoginUser(email);
  if (!user || !checkPassword(password || '', user.password_hash)) return fail(res, 401, 'Invalid email or password');
  if (user.status === 'pending') {
    if (user.role === 'volunteer') {
      const volunteer = await one('SELECT status FROM volunteers WHERE user_id = ?', [user.id]);
      if (volunteer?.status === 'info_requested') return fail(res, 403, 'Additional information is required. Check your email.');
      if (volunteer?.status === 'rejected') return fail(res, 403, 'This volunteer account was not approved');
      return fail(res, 403, 'This volunteer account is awaiting approval');
    }
    if (user.role === 'provider') {
      const provider = user.provider_id ? await one('SELECT verification_status FROM providers WHERE id = ?', [user.provider_id]) : null;
      if (provider?.verification_status === 'info_requested') return fail(res, 403, 'Additional information is required. Check your email.');
      if (provider?.verification_status === 'rejected') return fail(res, 403, 'This provider account was not approved');
      if (provider?.verification_status === 'suspended') return fail(res, 403, 'This provider account is suspended');
      return fail(res, 403, 'This provider account is awaiting approval');
    }
    const org = user.organization_id ? await one('SELECT status FROM organizations WHERE id = ?', [user.organization_id]) : null;
    if (org?.status === 'info_requested') return fail(res, 403, 'Additional information is required. Check your email.');
    if (org?.status === 'rejected') return fail(res, 403, 'This organisation account was not approved');
    return fail(res, 403, 'This organisation account is awaiting approval');
  }
  if (user.status !== 'active') return fail(res, 403, 'Account is inactive');
  if (user.role === 'provider' && user.provider_id) {
    const provider = await one('SELECT verification_status FROM providers WHERE id = ?', [user.provider_id]);
    if (provider?.verification_status === 'info_requested') return fail(res, 403, 'Additional information is required. Check your email.');
    if (provider?.verification_status === 'rejected') return fail(res, 403, 'This provider account was not approved');
    if (provider?.verification_status === 'suspended') return fail(res, 403, 'This provider account is suspended');
    if (provider && provider.verification_status !== 'verified') return fail(res, 403, 'This provider account is awaiting approval');
  }
  if (user.organization_id) {
    const org = await one('SELECT status FROM organizations WHERE id = ?', [user.organization_id]);
    if (org?.status === 'suspended') return fail(res, 403, 'This organisation account is suspended');
    if (['org_admin', 'org_member'].includes(user.role)) {
      const membership = await one('SELECT status FROM memberships WHERE user_id = ? AND organization_id = ?', [user.id, user.organization_id]);
      if (membership?.status === 'suspended') return fail(res, 403, 'This team account is suspended');
    }
  }
  const loginLocale = explicitLocale(req);
  if (loginLocale) await saveUserLocale(user.id, loginLocale);
  await touchLogin(user.id);
  await audit({
    actorId: user.id,
    organizationId: user.organization_id,
    action: 'auth.login',
    entity: 'user',
    entityId: user.id,
    details: {
      email: user.email,
      role: user.role,
      result: 'signed_in',
      sign_in_method: 'password',
      mfa: false,
      user_agent: req.headers['user-agent'] || null
    },
    ip: clientIp(req)
  });
  ok(res, { token: signUser(user), user: publicUser(user) });
});

app.post('/api/auth/mfa/verify', async (req, res) => {
  const { challenge, code } = req.body || {};
  const pending = mfaChallenges.get(challenge);
  if (!pending || pending.exp < Date.now()) return fail(res, 401, 'Sign-in expired. Please sign in again.');
  if (String(code || '').trim() !== LOGIN_OTP) return fail(res, 401, 'Invalid sign-in code');
  mfaChallenges.delete(challenge);
  const user = await one('SELECT * FROM users WHERE id = ?', [pending.userId]);
  if (!user || user.status !== 'active') return fail(res, 403, 'Account is inactive');
  if (user.organization_id && ['org_admin', 'org_member'].includes(user.role)) {
    const membership = await one('SELECT status FROM memberships WHERE user_id = ? AND organization_id = ?', [user.id, user.organization_id]);
    if (membership?.status === 'suspended') return fail(res, 403, 'This team account is suspended');
  }
  const loginLocale = explicitLocale(req);
  if (loginLocale) await saveUserLocale(user.id, loginLocale);
  await touchLogin(user.id);
  await audit({
    actorId: user.id,
    organizationId: user.organization_id,
    action: 'auth.login',
    entity: 'user',
    entityId: user.id,
    details: {
      email: user.email,
      role: user.role,
      result: 'signed_in',
      sign_in_method: 'two_step',
      mfa: true,
      user_agent: req.headers['user-agent'] || null
    },
    ip: clientIp(req)
  });
  ok(res, { token: signUser(user), user: publicUser(user) });
});

app.post('/api/auth/register', async (req, res) => {
  const { email, password, confirm, first_name, last_name, org_name, org_type, plan_id, sector, consent, signature_name, signature_data } = req.body || {};
  if (!isEmail(email)) return fail(res, 400, 'Enter a valid email address');
  if (!String(org_name || '').trim()) return fail(res, 400, 'Organisation name is required');
  if (!isName(first_name) || !isName(last_name)) return fail(res, 400, 'First and last name are required');
  if (!password || password.length < 10) return fail(res, 400, 'Password must be at least 10 characters');
  if (confirm != null && confirm !== password) return fail(res, 400, 'Passwords do not match');
  if (consent === false) return fail(res, 400, 'Please accept the terms');
  if (!String(signature_name || '').trim() || !String(signature_data || '').startsWith('data:image/')) return fail(res, 400, 'Signature is required');
  if (await emailTaken(email)) return fail(res, 409, 'Email already registered');
  const allowedTypes = ['nonprofit', 'company', 'public', 'partner', 'government', 'private', 'university', 'other'];
  const orgType = allowedTypes.includes(org_type) ? org_type : 'nonprofit';
  const locale = requestLocale(req);
  const orgId = id('org');
  const userId = id('usr');
  const t = now();
  await run(`INSERT INTO organizations (id, name_ar, name_en, type, email, status, plan_id, trial_ends_at, sector, signature_name, signature_data, signed_at, created_at)
       VALUES (?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?)`,
    [orgId, org_name || 'منظمة جديدة', org_name || 'New organisation', orgType, email, plan_id || 'plan_basic', new Date(Date.now() + 14 * 86400000).toISOString(), sector || null, String(signature_name).trim(), signature_data, t, t]);
  await run(`INSERT INTO users (id, email, password_hash, first_name, last_name, role, organization_id, locale, status, created_at)
       VALUES (?, ?, ?, ?, ?, 'org_admin', ?, ?, 'pending', ?)`,
    [userId, email.toLowerCase(), hashPassword(password), first_name || (locale === 'en' ? 'User' : 'مستخدم'), last_name || (locale === 'en' ? 'New' : 'جديد'), orgId, locale, t]);
  await run(`INSERT INTO memberships (id, user_id, organization_id, role, permissions_json, status) VALUES (?, ?, ?, 'org_admin', '["*"]', 'invited')`,
    [id('mem'), userId, orgId]);
  await run(`INSERT INTO subscriptions (id, organization_id, plan_id, status, starts_at, ends_at) VALUES (?, ?, ?, 'trial', ?, ?)`,
    [id('sub'), orgId, plan_id || 'plan_basic', t, new Date(Date.now() + 14 * 86400000).toISOString()]);
  await run(`UPDATE organizations SET admin_new = TRUE WHERE id = ?`, [orgId]);
  await notifyAdmins('طلب تسجيل جهة جديد', `${org_name || email} · ${email}`, `/admin/organizations?tab=pending&org=${orgId}`, {
    kind: 'organization',
    name: org_name || email,
    email: email.toLowerCase(),
    details: `Type: ${orgType}${sector ? ` · Sector: ${sector}` : ''}`,
    relatedType: 'organization',
    relatedId: orgId
  });
  const receivedMail = organisationReceivedEmail({
    firstName: first_name || '',
    orgName: org_name || (locale === 'en' ? 'your organisation' : 'جهتك'),
    loginUrl: appUrl('/login'),
    locale
  });
  await sendMail({
    to: email.toLowerCase(),
    subject: receivedMail.subject,
    body: receivedMail.text,
    html: receivedMail.html,
    relatedType: 'organization',
    relatedId: orgId
  });
  await recordOrgEvent({ organizationId: orgId, kind: 'registered', actorRole: 'org', actorId: userId, actorName: [first_name, last_name].filter(Boolean).join(' ').trim() || email.toLowerCase() });
  await audit({ actorId: userId, organizationId: orgId, action: 'auth.register', entity: 'organization', entityId: orgId, ip: clientIp(req) });
  ok(res, { pending: true, email: email.toLowerCase(), organization_id: orgId });
});

app.post('/api/auth/forgot', async (req, res) => {
  if (!isEmail(req.body?.email)) return fail(res, 400, 'Enter a valid email address');
  const user = await findLoginUser(req.body?.email);
  if (user) {
    const token = id('rst');
    await run('INSERT INTO password_resets (id, user_id, token, expires_at, used) VALUES (?, ?, ?, ?, FALSE)',
      [id('pr'), user.id, token, new Date(Date.now() + 3600000).toISOString()]);
    return ok(res, { message: 'If the account exists, a reset token was issued.', demo_token: token });
  }
  ok(res, { message: 'If the account exists, a reset token was issued.' });
});

app.post('/api/auth/reset', async (req, res) => {
  const row = await one('SELECT * FROM password_resets WHERE token = ? AND used IS FALSE', [req.body?.token]);
  if (!row || row.expires_at < now()) return fail(res, 400, 'Reset token is invalid or expired');
  if (!req.body?.password || req.body.password.length < 10) return fail(res, 400, 'Password must be at least 10 characters');
  await run('UPDATE users SET password_hash = ? WHERE id = ?', [hashPassword(req.body.password), row.user_id]);
  await run('UPDATE password_resets SET used = TRUE WHERE id = ?', [row.id]);
  ok(res, { message: 'Password updated' });
});

app.get('/api/auth/me', authRequired, async (req, res) => {
  const org = req.user.organization_id ? await one('SELECT * FROM organizations WHERE id = ?', [req.user.organization_id]) : null;
  const provider = req.user.provider_id ? await one('SELECT * FROM providers WHERE id = ?', [req.user.provider_id]) : null;
  const user = publicUser(req.user);
  if (req.user.role !== 'platform_staff' && req.access?.permissions) user.permissions = req.access.permissions;
  ok(res, { user, organization: org, provider });
});

app.post('/api/auth/password', authRequired, async (req, res) => {
  if (!checkPassword(req.body?.current || '', req.user.password_hash)) return fail(res, 400, 'Current password is incorrect');
  if (!req.body?.next || req.body.next.length < 10) return fail(res, 400, 'Password must be at least 10 characters');
  await run('UPDATE users SET password_hash = ? WHERE id = ?', [hashPassword(req.body.next), req.user.id]);
  ok(res, { message: 'Password changed' });
});

// ---------- Public ----------
app.get('/api/public/bootstrap', async (_req, res) => {
  ok(res, {
    plans: await many('SELECT * FROM plans ORDER BY sort_order, price_sar'),
    sectors: await many('SELECT * FROM sectors ORDER BY sort_order'),
    regions: await many('SELECT * FROM regions'),
    stats: {
      references: (await one('SELECT COUNT(*) AS c FROM ref_library')).c,
      indicators: (await one('SELECT COUNT(*) AS c FROM indicators')).c,
      compliance: (await one('SELECT COUNT(*) AS c FROM compliance_items')).c,
      plants: (await one('SELECT COUNT(*) AS c FROM plants')).c
    },
    news: await many(`SELECT * FROM news_items WHERE COALESCE(status, 'published') = 'published' ORDER BY published_at DESC NULLS LAST`),
    services: await many('SELECT * FROM service_catalog ORDER BY sort_order, name_en'),
    cms_updated_at: (await one('SELECT updated_at FROM cms_site WHERE id = ?', ['site']))?.updated_at || null
  });
});

app.get('/api/public/sectors/:code', async (req, res) => {
  const sector = await one('SELECT * FROM sectors WHERE code = ?', [req.params.code]);
  if (!sector) return fail(res, 404, 'Sector not found');
  ok(res, {
    sector,
    indicators: await many('SELECT * FROM indicators WHERE sector_id = ?', [sector.id]),
    references: await many('SELECT * FROM ref_library'),
    tenders: await many(`SELECT t.id, t.title_ar, t.title_en, t.budget_sar, t.deadline, t.status FROM tenders t WHERE t.sector_id = ? AND t.status = 'open' AND t.visibility != 'private'`, [sector.id])
  });
});

app.get('/api/public/plants', async (req, res) => {
  let rows = await many('SELECT * FROM plants');
  const q = String(req.query.q || '').toLowerCase();
  if (q) rows = rows.filter((p) => `${p.name_ar} ${p.name_en} ${p.scientific}`.toLowerCase().includes(q));
  if (req.query.origin) rows = rows.filter((p) => p.origin === req.query.origin);
  ok(res, rows.map((p) => ({ ...p, habitats: parseJson(p.habitats_json, []) })));
});

app.post('/api/public/selector', async (req, res) => {
  const { habitat, salinity = 4000, irrigation = 'low', origin } = req.body || {};
  const plants = (await many('SELECT * FROM plants')).map((p) => {
    let score = 0;
    const reasons = [];
    const habitats = parseJson(p.habitats_json, []);
    if (habitat && habitats.includes(habitat)) { score += 3; reasons.push('habitat'); }
    if (p.salinity_ppm >= Number(salinity)) { score += 2; reasons.push('salinity'); } else { score -= 2; }
    if (irrigation === 'rainfed' || p.irrigation === 'low') { score += 1; reasons.push('water'); }
    if (p.growth === 'fast') { score += 1; reasons.push('growth'); }
    if (p.origin === 'native') { score += 1; reasons.push('native'); }
    if (origin && p.origin !== origin) score -= 1;
    return { ...p, habitats, score, reasons };
  }).sort((a, b) => b.score - a.score);
  ok(res, plants);
});

app.post('/api/public/calculator', async (req, res) => {
  const qty = Number(req.body?.quantity || 0);
  const plant = req.body?.plant_id ? await one('SELECT * FROM plants WHERE id = ?', [req.body.plant_id]) : null;
  const carbon = (plant?.carbon_kg_year || 15) * qty / 1000;
  const water = (plant?.water_m3_year || 1.2) * qty;
  const survival = plant?.survival_rate || 0.8;
  ok(res, {
    quantity: qty,
    carbon_tco2e_year: Number(carbon.toFixed(2)),
    water_m3_year: Number(water.toFixed(1)),
    expected_survival_pct: Number((survival * 100).toFixed(1)),
    method: 'Simplified IPCC Tier-1 growth class + regional ET0 × Kc. Indicative only.'
  });
});

async function publicProviderPayload(provider) {
  const [sectors, regions, licenses] = await Promise.all([
    many(`SELECT s.id, s.code, s.name_ar, s.name_en FROM provider_sectors ps JOIN sectors s ON s.id = ps.sector_id WHERE ps.provider_id = ? ORDER BY s.sort_order`, [provider.id]),
    many(`SELECT r.id, r.name_ar, r.name_en FROM provider_regions pr JOIN regions r ON r.id = pr.region_id WHERE pr.provider_id = ?`, [provider.id]),
    many(`SELECT id, title, license_no, expires_at, status FROM provider_licenses WHERE provider_id = ? AND status = 'verified'`, [provider.id])
  ]);
  return {
    id: provider.id,
    name_ar: provider.name_ar,
    name_en: provider.name_en,
    cr_number: provider.cr_number,
    city: provider.city,
    bio_ar: provider.bio_ar,
    bio_en: provider.bio_en,
    nationwide: Boolean(provider.nationwide),
    verification_status: provider.verification_status,
    verified_at: provider.verified_at,
    sectors,
    regions,
    licenses,
    sectors_ar: sectors.map((sector) => sector.name_ar).join(', '),
    sectors_en: sectors.map((sector) => sector.name_en).join(', '),
    sector_codes: sectors.map((sector) => sector.code),
    regions_ar: regions.map((region) => region.name_ar).join(', '),
    regions_en: regions.map((region) => region.name_en).join(', ')
  };
}

app.get('/api/public/providers', async (_req, res) => {
  const rows = await many(`SELECT * FROM providers WHERE verification_status = 'verified' ORDER BY name_en, name_ar`);
  ok(res, await Promise.all(rows.map((row) => publicProviderPayload(row))));
});

app.get('/api/public/providers/:id', async (req, res) => {
  const provider = await one(`SELECT * FROM providers WHERE id = ? AND verification_status = 'verified'`, [req.params.id]);
  if (!provider) return fail(res, 404, 'Provider not found');
  ok(res, await publicProviderPayload(provider));
});

const REGION_BY_CODE = {
  RIYADH: 'reg_ruh', MAKKAH: 'reg_mak', MADINAH: 'reg_mad', QASSIM: 'reg_qas',
  EASTERN: 'reg_eas', ASIR: 'reg_asr', BAHA: 'reg_bah', TABUK: 'reg_tab',
  HAIL: 'reg_hai', NORTHERN: 'reg_shu', JOUF: 'reg_jaw', JAZAN: 'reg_jaz', NAJRAN: 'reg_naj'
};

async function attachProviderCoverage(providerId, sectorKeys = [], regionKeys = [], nationwide = false) {
  for (const key of sectorKeys) {
    const sector = await one('SELECT id FROM sectors WHERE id = ? OR code = ?', [key, key]);
    if (sector) await run('INSERT OR IGNORE INTO provider_sectors (provider_id, sector_id) VALUES (?, ?)', [providerId, sector.id]);
  }
  if (nationwide) {
    const allRegions = await many('SELECT id FROM regions');
    for (const region of allRegions) {
      await run('INSERT OR IGNORE INTO provider_regions (provider_id, region_id) VALUES (?, ?)', [providerId, region.id]);
    }
    return;
  }
  for (const key of regionKeys) {
    const mapped = REGION_BY_CODE[String(key).toUpperCase()] || key;
    const region = await one('SELECT id FROM regions WHERE id = ? OR name_en = ? OR name_ar = ?', [mapped, key, key]);
    if (region) await run('INSERT OR IGNORE INTO provider_regions (provider_id, region_id) VALUES (?, ?)', [providerId, region.id]);
  }
}

async function providerOnboardingPayload(providerId) {
  const provider = await one('SELECT * FROM providers WHERE id = ?', [providerId]);
  if (!provider) return null;
  const licenses = await many('SELECT * FROM provider_licenses WHERE provider_id = ? ORDER BY created_at DESC NULLS LAST', [providerId]);
  const sectors = await many(`SELECT s.* FROM provider_sectors ps JOIN sectors s ON s.id = ps.sector_id WHERE ps.provider_id = ?`, [providerId]);
  const regions = await many(`SELECT r.* FROM provider_regions pr JOIN regions r ON r.id = pr.region_id WHERE pr.provider_id = ?`, [providerId]);
  let step = 2;
  if (provider.verification_status === 'verified') step = 4;
  else if (licenses.length) step = 3;
  return { provider, licenses, sectors, regions, step };
}

async function notifyAdmins(title, body, link = '/admin/providers', mail = null) {
  const admins = await many(`SELECT id FROM users WHERE role = 'super_admin'`);
  for (const admin of admins) await notify(admin.id, title, body, link, mail ? 'REGISTRATION' : null, mail ? 'HIGH' : 'NORMAL');
  if (!mail) return;
  const recipients = await adminNotifyRecipients();
  if (!recipients.to) return;
  const content = adminRegistrationEmail({
    kind: mail.kind,
    name: mail.name,
    email: mail.email,
    details: mail.details,
    locale: await adminMailLocale()
  });
  await sendMail({
    to: recipients.to,
    cc: recipients.cc,
    subject: content.subject,
    body: content.text,
    html: content.html,
    relatedType: mail.relatedType,
    relatedId: mail.relatedId
  });
}

async function notifyOrgUsers(organizationId, title, body, link, type = null) {
  const users = await many(`SELECT id FROM users WHERE organization_id = ? AND status = 'active' AND role IN ('org_admin', 'org_member')`, [organizationId]);
  for (const user of users) await notify(user.id, title, body, link, type);
}

function normalizeMailAddress(email) {
  return String(email || '').trim().toLowerCase();
}

async function sendProjectCompletionEmails(project) {
  const organisation = await one('SELECT * FROM organizations WHERE id = ?', [project.organization_id]);
  const contracts = await many(`SELECT c.*, p.name_ar AS provider_ar, p.name_en AS provider_en, p.email AS provider_email
    FROM contracts c
    LEFT JOIN providers p ON p.id = c.provider_id
    WHERE c.project_id = ? AND c.status IN ('offered', 'active', 'completed')
    ORDER BY c.created_at DESC`, [project.id]);
  const provider = contracts[0]
    ? { id: contracts[0].provider_id, name_ar: contracts[0].provider_ar, name_en: contracts[0].provider_en, email: contracts[0].provider_email }
    : null;
  const milestones = await many('SELECT * FROM milestones WHERE project_id = ? ORDER BY sort_order, due_date', [project.id]);
  const tasks = await many('SELECT * FROM tasks WHERE project_id = ? ORDER BY due_date NULLS LAST, created_at', [project.id]);
  const evidence = await many(`SELECT id, title, notes, file_path, created_at
    FROM evidence
    WHERE project_id = ? AND file_path IS NOT NULL AND file_path <> ''
    ORDER BY created_at DESC`, [project.id]);
  const images = evidence.map((item) => ({
    title: item.title,
    file_path: item.file_path,
    url: appUrl(item.file_path)
  }));
  const galleryUrl = appUrl(`/projects/${project.id}`);
  const recipients = [];
  const seen = new Set();
  const addRecipient = (email, locale, party, userId, actionPath) => {
    const address = normalizeMailAddress(email);
    if (!address || seen.has(address)) return;
    seen.add(address);
    recipients.push({ email: address, locale: locale || 'ar', party, userId: userId || null, actionPath });
  };

  const admins = await many(`SELECT id, email, locale FROM users WHERE role = 'super_admin' AND status = 'active' AND email IS NOT NULL ORDER BY created_at`);
  for (const admin of admins) addRecipient(admin.email, admin.locale, 'admin', admin.id, `/admin/projects/${project.id}`);
  const adminMail = await adminNotifyRecipients();
  const adminLocale = await adminMailLocale();
  addRecipient(adminMail.to, adminLocale, 'admin', null, `/admin/projects/${project.id}`);
  for (const cc of adminMail.cc || []) addRecipient(cc, adminLocale, 'admin', null, `/admin/projects/${project.id}`);

  if (organisation?.email) addRecipient(organisation.email, await organisationLocale(organisation), 'org', null, `/app/projects/${project.id}`);
  const orgUsers = await many(`SELECT id, email, locale FROM users WHERE organization_id = ? AND status = 'active' AND role IN ('org_admin', 'org_member') AND email IS NOT NULL ORDER BY created_at`, [project.organization_id]);
  for (const user of orgUsers) addRecipient(user.email, user.locale, 'org', user.id, `/app/projects/${project.id}`);

  const providerIds = [...new Set(contracts.map((row) => row.provider_id).filter(Boolean))];
  for (const providerId of providerIds) {
    const company = await one('SELECT id, email FROM providers WHERE id = ?', [providerId]);
    const providerUsers = await many(`SELECT id, email, locale FROM users WHERE provider_id = ? AND status = 'active' AND email IS NOT NULL ORDER BY created_at`, [providerId]);
    const locale = providerUsers[0]?.locale || 'ar';
    if (company?.email) addRecipient(company.email, locale, 'provider', providerUsers[0]?.id || null, `/provider/projects/${project.id}`);
    for (const user of providerUsers) addRecipient(user.email, user.locale, 'provider', user.id, `/provider/projects/${project.id}`);
  }

  const projectName = project.name_ar || project.name_en || project.code || project.id;
  for (const admin of admins) await notify(admin.id, 'اكتمل المشروع', projectName, `/admin/projects/${project.id}`, 'PROJECT_COMPLETED');
  await notifyOrgUsers(project.organization_id, 'اكتمل المشروع', projectName, `/app/projects/${project.id}`, 'PROJECT_COMPLETED');
  for (const providerId of providerIds) {
    const providerUsers = await many(`SELECT id FROM users WHERE provider_id = ? AND status = 'active'`, [providerId]);
    for (const user of providerUsers) await notify(user.id, 'اكتمل المشروع', projectName, `/provider/projects/${project.id}`, 'PROJECT_COMPLETED');
  }

  for (const recipient of recipients) {
    const mail = projectCompletedEmail({
      locale: recipient.locale,
      project,
      organisation,
      provider,
      milestones,
      tasks,
      images,
      actionUrl: appUrl(recipient.actionPath),
      galleryUrl
    });
    await sendMail({
      to: recipient.email,
      subject: mail.subject,
      body: mail.text,
      html: mail.html,
      relatedType: 'project',
      relatedId: project.id
    });
  }
  return { recipients: recipients.map((row) => row.email), images: images.length, milestones: milestones.length, tasks: tasks.length };
}

async function markProjectCompleted(project) {
  if (project.status === 'completed') return one('SELECT * FROM projects WHERE id = ?', [project.id]);
  await run(`UPDATE projects SET status = 'completed', updated_at = ? WHERE id = ?`, [now(), project.id]);
  await run(`UPDATE volunteer_opportunities SET status = 'closed' WHERE project_id = ? AND status = 'open'`, [project.id]);
  await run(`UPDATE tasks SET status = 'done' WHERE project_id = ? AND title = 'Confirm project completion after delivery' AND status NOT IN ('done', 'cancelled')`, [project.id]);
  const updated = await one('SELECT * FROM projects WHERE id = ?', [project.id]);
  try {
    await sendProjectCompletionEmails(updated);
  } catch (err) {
    console.error('[project-complete-mail]', err.message);
  }
  return updated;
}

function completionBlocker(project) {
  if (!isApproved(project)) return 'The project must be approved before it can be completed';
  if (project.status === 'completed') return 'This project is already completed';
  if (!['active', 'on_hold'].includes(project.status)) return 'Only an active or on-hold project can be completed';
  return null;
}

async function projectDeliveryBlockers(projectId) {
  const tasks = await many(`SELECT id, title, status, owner_role, start_date, end_date, due_date
    FROM tasks
    WHERE project_id = ? AND status IN ('open', 'in_progress')
      AND COALESCE(title, '') <> 'Confirm project completion after delivery'
    ORDER BY created_at`, [projectId]);
  const milestones = await many(`SELECT id, title_ar, title_en, status, start_date, due_date
    FROM milestones
    WHERE project_id = ? AND status NOT IN ('accepted', 'invoiced', 'paid')
    ORDER BY sort_order, due_date`, [projectId]);
  return { tasks, milestones, blocked: tasks.length > 0 || milestones.length > 0 };
}

async function notifyProviderToFinishDelivery(project) {
  const contracts = await many(`SELECT DISTINCT provider_id FROM contracts WHERE project_id = ? AND provider_id IS NOT NULL AND status IN ('offered', 'active', 'completed')`, [project.id]);
  const name = project.name_ar || project.name_en || project.code || project.id;
  for (const row of contracts) {
    const users = await many(`SELECT id FROM users WHERE provider_id = ? AND status = 'active'`, [row.provider_id]);
    for (const user of users) {
      await notify(user.id, 'أكمل المهام والمعالم أولاً', name, `/provider/projects/${project.id}`, 'TASK_ASSIGNED');
    }
  }
}

async function orgOwnerId(organizationId) {
  const owner = await one(`SELECT id FROM users WHERE organization_id = ? AND role = 'org_admin' AND status = 'active' ORDER BY created_at ASC LIMIT 1`, [organizationId]);
  return owner?.id || null;
}

async function ensureWorkTask({ projectId, title, description, assigneeId, ownerRole, kind, link, relatedId, dueDate, district, startDate, endDate }) {
  const existing = relatedId
    ? await one(`SELECT id FROM tasks WHERE kind = ? AND related_id = ?`, [kind, relatedId])
    : await one(`SELECT id FROM tasks WHERE project_id = ? AND kind = ? AND title = ?`, [projectId, kind, title]);
  if (existing) return existing.id;
  const taskId = id('tsk');
  await run(`INSERT INTO tasks (id, project_id, title, status, assignee_id, due_date, district, start_date, end_date, description, owner_role, kind, link, related_id, created_at)
       VALUES (?, ?, ?, 'open', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [taskId, projectId, title, assigneeId || null, dueDate || null, district || '', startDate || null, endDate || null, description || '', ownerRole || null, kind || null, link || null, relatedId || null, now()]);
  return taskId;
}

async function createBidReviewTask(tender, bid) {
  if (!tender?.project_id || !bid?.id) return;
  const provider = bid.provider_id ? await one('SELECT name_ar, name_en FROM providers WHERE id = ?', [bid.provider_id]) : null;
  const project = await one('SELECT city, start_date, end_date FROM projects WHERE id = ?', [tender.project_id]);
  const providerName = provider?.name_en || provider?.name_ar || 'provider';
  await ensureWorkTask({
    projectId: tender.project_id,
    title: `Review bid from ${providerName}`,
    description: `مراجعة عرض ${provider?.name_ar || providerName} · ${Number(bid.amount_sar || 0).toLocaleString('en-US')} SAR`,
    assigneeId: await orgOwnerId(tender.organization_id),
    ownerRole: 'org',
    kind: 'bid_review',
    link: `/app/tenders/${tender.id}`,
    relatedId: bid.id,
    dueDate: tender.deadline || project?.end_date || null,
    district: project?.city || '',
    startDate: project?.start_date || null,
    endDate: tender.deadline || project?.end_date || null
  });
}

async function closeBidReviewTask(bidId, status = 'done') {
  if (!bidId) return;
  await run(`UPDATE tasks SET status = ? WHERE kind = 'bid_review' AND related_id = ? AND status <> 'done'`, [status, bidId]);
}

async function createAwardTasks(tender, bid, contractId) {
  if (!tender?.project_id) return;
  const project = await one('SELECT * FROM projects WHERE id = ?', [tender.project_id]);
  const orgUserId = await orgOwnerId(tender.organization_id);
  const providerUser = bid?.provider_id ? await one('SELECT id FROM users WHERE provider_id = ?', [bid.provider_id]) : null;
  const shared = {
    projectId: tender.project_id,
    dueDate: project?.end_date || null,
    district: project?.city || '',
    startDate: project?.start_date || null,
    endDate: project?.end_date || null
  };
  const orgTasks = [
    ['Review and send the awarded contract', 'مراجعة العقد وإرساله للمزوّد', `/app/contracts/${contractId}`],
    ['Review delivery evidence and milestones', 'مراجعة أدلة التنفيذ والمعالم', `/app/contracts/${contractId}`],
    ['Confirm project completion after delivery', 'تأكيد اكتمال المشروع بعد التسليم', `/app/projects/${tender.project_id}`]
  ];
  const providerTasks = [
    ['Accept the awarded contract', 'الموافقة على العقد المُرسى', `/provider/contracts/${contractId}`],
    ['Start site delivery', 'بدء التنفيذ في الموقع', `/provider/projects/${tender.project_id}`],
    ['Submit delivery evidence', 'رفع أدلة التنفيذ', '/provider/evidence'],
    ['Issue the milestone invoice', 'إصدار فاتورة المعلم', '/provider/invoices']
  ];
  for (const [title, description, link] of orgTasks) {
    await ensureWorkTask({ ...shared, title, description, assigneeId: orgUserId, ownerRole: 'org', kind: 'award_org', link, relatedId: `${contractId}:${title}` });
  }
  for (const [title, description, link] of providerTasks) {
    await ensureWorkTask({ ...shared, title, description, assigneeId: providerUser?.id || null, ownerRole: 'provider', kind: 'award_provider', link, relatedId: `${contractId}:${title}` });
  }
  const openBids = await many(`SELECT id FROM bids WHERE tender_id = ?`, [tender.id]);
  for (const row of openBids) await closeBidReviewTask(row.id, row.id === bid.id ? 'done' : 'cancelled');
}

async function ensureAwardWorkflow() {
  await run(`UPDATE tasks SET owner_role = 'provider', kind = COALESCE(kind, 'award_provider'), status = 'cancelled'
    WHERE title IN ('Start delivery after award', 'Prepare the site and field coordination', 'Deliver the contracted scope')
      AND COALESCE(kind, 'award_provider') = 'award_provider'`);
  const awarded = await many(`SELECT t.*, b.id AS bid_id, b.provider_id, b.amount_sar, c.id AS contract_id
    FROM tenders t
    JOIN bids b ON b.id = t.awarded_bid_id
    LEFT JOIN contracts c ON c.tender_id = t.id
    WHERE t.status = 'awarded' OR t.awarded_bid_id IS NOT NULL`);
  for (const row of awarded) {
    if (row.contract_id) {
      await createAwardTasks(row, { id: row.bid_id, provider_id: row.provider_id, amount_sar: row.amount_sar }, row.contract_id);
      const contract = await one('SELECT status, agreement_text FROM contracts WHERE id = ?', [row.contract_id]);
      if (contract?.status === 'draft' || String(contract?.agreement_text || '').includes('مسودة اتفاقية')) {
        const organization = await one('SELECT signature_name, signature_data, signed_at FROM organizations WHERE id = ?', [row.organization_id]);
        await run(`UPDATE contracts SET status = CASE WHEN status = 'draft' THEN 'offered' ELSE status END, offered_at = COALESCE(offered_at, ?), agreement_text = ?, org_signature_name = COALESCE(org_signature_name, ?), org_signature_data = COALESCE(org_signature_data, ?), org_signed_at = COALESCE(org_signed_at, ?) WHERE id = ?`,
          [now(), 'اتفاقية خدمة أُرسلت تلقائياً بعد ترسية المنافسة. المنصة ليست طرفاً في التعاقد بين الجهة والمزوّد.', organization?.signature_name || null, organization?.signature_data || null, organization?.signed_at || now(), row.contract_id]);
      }
      await run(`UPDATE tasks SET status = 'done' WHERE kind = 'award_org' AND related_id = ? AND status = 'open'`, [`${row.contract_id}:Review and send the awarded contract`]);
    }
  }
  const pendingBids = await many(`SELECT b.*, t.organization_id, t.project_id, t.deadline, t.id AS tender_id
    FROM bids b JOIN tenders t ON t.id = b.tender_id
    WHERE b.status = 'submitted' AND b.org_responded_at IS NULL AND t.status = 'open'`);
  for (const bid of pendingBids) {
    await createBidReviewTask({ id: bid.tender_id, organization_id: bid.organization_id, project_id: bid.project_id, deadline: bid.deadline }, bid);
  }
}

function isApproved(row) {
  return !row?.approval_status || row.approval_status === 'approved';
}

async function loadBidContext(bidId) {
  return one(`SELECT b.*, t.organization_id, t.project_id, t.status AS tender_status, t.title_ar, t.title_en, t.kpi_snapshot_json,
      o.name_ar AS org_ar, o.name_en AS org_en, o.email AS org_email,
      p.name_ar AS provider_ar, p.name_en AS provider_en, p.email AS provider_email
    FROM bids b
    JOIN tenders t ON t.id = b.tender_id
    JOIN organizations o ON o.id = t.organization_id
    LEFT JOIN providers p ON p.id = b.provider_id
    WHERE b.id = ?`, [bidId]);
}

function uploadedPath(file) {
  return file ? `/uploads/${file.filename}` : null;
}

async function readBidPack(req, existing = null) {
  const b = req.body || {};
  const files = bidFileMap(req);
  const confirmed = b.profile_confirmed === true || b.profile_confirmed === 'true' || b.profile_confirmed === '1' || Boolean(existing?.profile_confirmed);
  const pack = {
    amount_sar: Number(b.amount_sar ?? existing?.amount_sar ?? 0),
    duration_days: Number(b.duration_days ?? existing?.duration_days ?? 0),
    methodology: String(b.methodology ?? existing?.methodology ?? '').trim(),
    profile_confirmed: confirmed,
    cr_copy_path: uploadedPath(files.cr_copy?.[0]) || existing?.cr_copy_path || null,
    experience_text: String(b.experience_text ?? existing?.experience_text ?? '').trim(),
    experience_path: uploadedPath(files.experience_file?.[0]) || existing?.experience_path || null,
    technical_proposal: String(b.technical_proposal ?? existing?.technical_proposal ?? '').trim(),
    technical_path: uploadedPath(files.technical_file?.[0]) || existing?.technical_path || null,
    financial_proposal: String(b.financial_proposal ?? existing?.financial_proposal ?? '').trim(),
    financial_path: uploadedPath(files.financial_file?.[0]) || existing?.financial_path || null
  };
  if (!pack.profile_confirmed) return { error: 'Confirm the service provider profile before submitting the bid' };
  if (!pack.cr_copy_path) return { error: 'Upload the commercial registration copy' };
  if (!pack.experience_text) return { error: 'Add the relevant experience project list' };
  if (!pack.technical_proposal || !pack.technical_path) return { error: 'Add the technical proposal and upload the technical document' };
  if (!pack.financial_proposal || !pack.financial_path) return { error: 'Add the financial proposal and upload the financial document' };
  if (!(pack.amount_sar > 0)) return { error: 'Enter the quoted price separately' };
  return { pack };
}

async function providerReviewProfile(providerId) {
  if (!providerId) return null;
  const payload = await providerOnboardingPayload(providerId);
  if (!payload?.provider) return null;
  const users = await many('SELECT id, email, first_name, last_name, phone, status FROM users WHERE provider_id = ?', [providerId]);
  const provider = payload.provider;
  return {
    id: provider.id,
    name_ar: provider.name_ar,
    name_en: provider.name_en,
    cr_number: provider.cr_number,
    city: provider.city,
    email: provider.email,
    phone: provider.phone,
    bio_ar: provider.bio_ar,
    bio_en: provider.bio_en,
    logo_path: provider.logo_path,
    vat_number: provider.vat_number,
    verification_status: provider.verification_status,
    nationwide: Boolean(provider.nationwide),
    verified_at: provider.verified_at,
    sectors: payload.sectors || [],
    regions: payload.regions || [],
    licenses: payload.licenses || [],
    users
  };
}

async function providerProfileSnapshot(providerId) {
  const profile = await providerReviewProfile(providerId);
  return profile ? JSON.stringify(profile) : null;
}

async function withBidProfiles(bids) {
  const rows = [];
  for (const bid of bids) {
    const live = await providerReviewProfile(bid.provider_id);
    const snapshot = parseJson(bid.profile_snapshot_json, null);
    rows.push({ ...bid, provider_profile: live || snapshot, profile_snapshot: snapshot });
  }
  return rows;
}

function canAccessBid(req, bid) {
  if (!bid) return false;
  if (req.user.role === 'super_admin') return true;
  if (assertOrgAccess(req, bid.organization_id)) return true;
  return req.user.role === 'provider' && bid.provider_id === req.user.provider_id;
}

async function markBidResponded(bidId, response) {
  await run(`UPDATE bids SET org_responded_at = COALESCE(org_responded_at, ?), org_response = COALESCE(?, org_response), updated_at = ? WHERE id = ?`,
    [now(), response || null, now(), bidId]);
}

function parseListField(value) {
  if (Array.isArray(value)) return value;
  if (value == null || value === '') return [];
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed;
    } catch { /* comma-separated fallback */ }
    return value.split(',').map((item) => item.trim()).filter(Boolean);
  }
  return [];
}

function parseLicensesField(value) {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string' && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

async function recordProviderEvent({ providerId, kind, actorRole = 'system', actorId = null, actorName = null, message = null }) {
  await run(
    `INSERT INTO provider_events (id, provider_id, kind, actor_role, actor_id, actor_name, message, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [id('pev'), providerId, kind, actorRole, actorId, actorName, message, now()]
  );
}

async function providerHistory(providerId) {
  return many(`SELECT * FROM provider_events WHERE provider_id = ? ORDER BY created_at ASC`, [providerId]);
}

app.post('/api/public/providers/join', upload.any(), async (req, res) => {
  const body = req.body || {};
  const name = body.name;
  const name_en = body.name_en;
  const cr_number = body.cr_number;
  const city = body.city;
  const email = body.email;
  const contact_email = body.contact_email;
  const phone = body.phone;
  const password = body.password;
  const first_name = body.first_name;
  const last_name = body.last_name;
  const sectorKeys = parseListField(body.sectors);
  const regionKeys = parseListField(body.regions);
  const nationwide = body.nationwide === true || body.nationwide === 'true' || body.nationwide === '1';
  const licenses = parseLicensesField(body.licenses);
  const signInEmail = String(email || '').trim().toLowerCase();
  if (!name || !cr_number || !signInEmail || !password) return fail(res, 400, 'Missing required fields');
  if (!isEmail(signInEmail) || (contact_email && !isEmail(contact_email))) return fail(res, 400, 'Enter a valid email address');
  if (phone && !isPhone(phone)) return fail(res, 400, 'Enter a valid mobile number');
  if (!isName(first_name) || !isName(last_name)) return fail(res, 400, 'First and last name are required');
  if (String(password).length < 10) return fail(res, 400, 'Password must be at least 10 characters');
  if (body.confirm != null && body.confirm !== password) return fail(res, 400, 'Passwords do not match');
  if (body.consent === false || body.consent === 'false') return fail(res, 400, 'Please accept the terms');
  if (!String(body.signature_name || '').trim() || !String(body.signature_data || '').startsWith('data:image/')) return fail(res, 400, 'Signature is required');
  if (String(cr_number).replace(/\D/g, '').length !== 10) return fail(res, 400, 'Commercial registration must be 10 digits');
  if (!sectorKeys.length) return fail(res, 400, 'Choose at least one sector');
  if (!nationwide && !regionKeys.length) return fail(res, 400, 'Choose at least one region');
  const licenseRows = licenses.filter((item) => String(item?.title || '').trim());
  if (!licenseRows.length) return fail(res, 400, 'Add at least one licence or certificate');
  const contactEmail = normalizeEmail(contact_email || signInEmail);
  if (await emailTaken(signInEmail) || (contactEmail && contactEmail !== signInEmail && await emailTaken(contactEmail))) {
    return fail(res, 409, 'Email already registered');
  }
  if (await one('SELECT id FROM providers WHERE cr_number = ?', [String(cr_number).replace(/\D/g, '')])) return fail(res, 409, 'Commercial registration already registered');
  const providerId = id('prv');
  const userId = id('usr');
  const t = now();
  const cr = String(cr_number).replace(/\D/g, '');
  const locale = requestLocale(req);
  await run(`INSERT INTO providers (id, name_ar, name_en, cr_number, city, email, phone, verification_status, nationwide, locale, signature_name, signature_data, signed_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?)`,
    [providerId, name, name_en || name, cr, city || '', contact_email || signInEmail, phone || '', Boolean(nationwide), locale, String(body.signature_name).trim(), body.signature_data, t, t]);
  await attachProviderCoverage(providerId, sectorKeys, regionKeys, Boolean(nationwide));
  const files = Array.isArray(req.files) ? req.files : [];
  for (let i = 0; i < licenseRows.length; i += 1) {
    const item = licenseRows[i];
    const file = files.find((entry) => entry.fieldname === `license_file_${i}` || entry.fieldname === 'license_file');
    await run(`INSERT INTO provider_licenses (id, provider_id, title, license_no, expires_at, file_path, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 'submitted', ?)`,
      [id('lic'), providerId, String(item.title).trim(), item.license_no || '', item.expires_at || null, file ? `/uploads/${file.filename}` : null, t]);
  }
  await run(`INSERT INTO users (id, email, password_hash, first_name, last_name, phone, role, provider_id, locale, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'provider', ?, ?, 'pending', ?)`,
    [userId, signInEmail, hashPassword(password), first_name || name, last_name || 'Provider', phone || '', providerId, locale, t]);
  await run(`UPDATE providers SET admin_new = TRUE WHERE id = ?`, [providerId]);
  await recordProviderEvent({ providerId, kind: 'registered', actorRole: 'provider', actorId: userId, actorName: [first_name, last_name].filter(Boolean).join(' ').trim() || signInEmail });
  await notifyAdmins('طلب تسجيل مزوّد جديد', `${name} · ${cr}`, `/admin/providers/${providerId}`, {
    kind: 'provider',
    name,
    email: signInEmail,
    details: `CR: ${cr}${city ? ` · City: ${city}` : ''}`,
    relatedType: 'provider',
    relatedId: providerId
  });
  const received = providerReceivedEmail({
    firstName: first_name || '',
    providerName: locale === 'en' ? (name_en || name) : name,
    loginUrl: appUrl('/login'),
    locale
  });
  await sendMail({
    to: signInEmail,
    subject: received.subject,
    body: received.text,
    html: received.html,
    relatedType: 'provider',
    relatedId: providerId
  });
  await audit({ actorId: userId, action: 'provider.registered', entity: 'provider', entityId: providerId, ip: clientIp(req) });
  ok(res, { pending: true, email: signInEmail, provider_id: providerId });
});

app.get('/api/public/tenders', async (_req, res) => {
  const rows = await many(`SELECT t.*, o.name_ar AS org_ar, o.name_en AS org_en, s.name_ar AS sector_ar, s.name_en AS sector_en, r.name_ar AS region_ar
    FROM tenders t
    JOIN organizations o ON o.id = t.organization_id
    LEFT JOIN sectors s ON s.id = t.sector_id
    LEFT JOIN regions r ON r.id = t.region_id
    JOIN projects p ON p.id = t.project_id
    WHERE t.status = 'open' AND t.visibility != 'private'
      AND COALESCE(p.approval_status, 'approved') = 'approved'
      AND NOT EXISTS (SELECT 1 FROM tenders awarded WHERE awarded.project_id = t.project_id AND (awarded.status = 'awarded' OR awarded.awarded_bid_id IS NOT NULL))
    ORDER BY t.posted_at DESC`);
  ok(res, rows.map((t) => ({ ...t, snapshot: parseJson(t.snapshot_json, {}) })));
});

app.get('/api/public/tenders/:id', async (req, res) => {
  const tender = await one(`SELECT t.*, o.name_ar AS org_ar, o.name_en AS org_en, p.approval_status
    FROM tenders t
    JOIN organizations o ON o.id = t.organization_id
    JOIN projects p ON p.id = t.project_id
    WHERE t.id = ?`, [req.params.id]);
  if (!tender || tender.visibility === 'private' || !isApproved(tender)) return fail(res, 404, 'Tender not found');
  const ready = await ensureTenderKpis(tender);
  ok(res, { ...ready, snapshot: parseJson(ready.snapshot_json, {}), kpis: tenderKpiItems(ready), kpi_set_id: ready.kpi_set_id || null });
});

app.post('/api/public/tenders/:id/interest', async (req, res) => {
  const tender = await one('SELECT * FROM tenders WHERE id = ? AND status = ?', [req.params.id, 'open']);
  if (!tender) return fail(res, 404, 'Tender is not open');
  if (await projectAwardedTender(tender.project_id)) return fail(res, 409, 'This project has already been awarded');
  const { org_name, contact_name, email, phone, experience } = req.body || {};
  if (!org_name || !contact_name || !email) return fail(res, 400, 'Missing required fields');
  if (!isEmail(email)) return fail(res, 400, 'Enter a valid email address');
  if (phone && !isPhone(phone)) return fail(res, 400, 'Enter a valid mobile number');
  const interestId = id('int');
  await run(`INSERT INTO tender_interests (id, tender_id, org_name, contact_name, email, phone, experience, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'new', ?)`,
    [interestId, tender.id, org_name, contact_name, email, phone || '', experience || '', now()]);
  const owners = await many(`SELECT id FROM users WHERE organization_id = ? AND role IN ('org_admin','org_member')`, [tender.organization_id]);
  for (const u of owners) await notify(u.id, 'اهتمام جديد بمنافسة', org_name, `/app/tenders/${tender.id}`);
  ok(res, { id: interestId });
});

app.get('/api/public/invite/:token', async (req, res) => {
  const invite = await one('SELECT * FROM tender_invites WHERE token = ?', [req.params.token]);
  if (!invite) return fail(res, 404, 'Invitation not found');
  const tender = await ensureTenderKpis(await one('SELECT * FROM tenders WHERE id = ?', [invite.tender_id]));
  if (!tender || tender.status !== 'open' || (invite.expires_at && invite.expires_at < now().slice(0, 10))) {
    return fail(res, 410, 'Invitation is closed');
  }
  await run(`UPDATE tender_invites SET status = 'opened' WHERE id = ? AND status = 'sent'`, [invite.id]);
  ok(res, {
    invite,
    tender: { ...tender, snapshot: parseJson(tender.snapshot_json, {}), kpis: tenderKpiItems(tender) },
    provider_profile: await providerReviewProfile(invite.provider_id)
  });
});

app.post('/api/public/invite/:token/bid', bidUpload, async (req, res) => {
  const invite = await one('SELECT * FROM tender_invites WHERE token = ?', [req.params.token]);
  if (!invite) return fail(res, 404, 'Invitation not found');
  if (invite.status === 'submitted') return fail(res, 409, 'This invitation already has a bid');
  const tender = await ensureTenderKpis(await one('SELECT * FROM tenders WHERE id = ?', [invite.tender_id]));
  if (!tender || tender.status !== 'open') return fail(res, 410, 'Tender is closed');
  const parsed = await readBidPack(req);
  if (parsed.error) return fail(res, 400, parsed.error);
  const kpiError = validateBidKpiSelection(tender, req);
  if (kpiError) return fail(res, 400, kpiError);
  const bidId = id('bid');
  const pack = parsed.pack;
  await run(`INSERT INTO bids (id, tender_id, provider_id, invite_id, amount_sar, duration_days, methodology, status, submitted_at, profile_confirmed, profile_snapshot_json, cr_copy_path, experience_text, experience_path, technical_proposal, technical_path, financial_proposal, financial_path)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'submitted', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [bidId, tender.id, invite.provider_id, invite.id, pack.amount_sar, pack.duration_days, pack.methodology || pack.technical_proposal, now(), pack.profile_confirmed, await providerProfileSnapshot(invite.provider_id), pack.cr_copy_path, pack.experience_text, pack.experience_path, pack.technical_proposal, pack.technical_path, pack.financial_proposal, pack.financial_path]);
  try {
    await saveBidKpiAnswers(bidId, tender, req);
  } catch (err) {
    await run('DELETE FROM bids WHERE id = ?', [bidId]);
    return fail(res, err.status || 400, err.message);
  }
  await run(`UPDATE tender_invites SET status = 'submitted' WHERE id = ?`, [invite.id]);
  await notifyOrgUsers(tender.organization_id, 'عرض جديد على منافسة', tender.title_ar, `/app/tenders/${tender.id}`, 'BID_SUBMITTED');
  await createBidReviewTask(tender, { id: bidId, provider_id: invite.provider_id, amount_sar: pack.amount_sar });
  await audit({ action: 'bid.submitted', entity: 'bid', entityId: bidId, details: { tender: tender.id } });
  ok(res, { id: bidId });
});

app.post('/api/public/inbox', async (req, res) => {
  const { kind, name, organization, email, phone, subject, message } = req.body || {};
  if (!kind || !email || !message) return fail(res, 400, 'Missing required fields');
  if (!isEmail(email)) return fail(res, 400, 'Enter a valid email address');
  if (phone && !isPhone(phone)) return fail(res, 400, 'Enter a valid mobile number');
  if (!String(name || '').trim() || !String(organization || '').trim()) return fail(res, 400, 'Name and organisation are required');
  const itemId = id('inb');
  await run(`INSERT INTO inbox_items (id, kind, name, organization, email, phone, subject, message, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'new', ?)`,
    [itemId, kind, name || '', organization || '', email, phone || '', subject || '', message, now()]);
  if (kind === 'demo') {
    await notifyAdmins('طلب عرض توضيحي جديد', `${name || email} · ${organization || email}`, `/admin/walkthroughs?item=${itemId}`);
  }
  ok(res, { id: itemId });
});

async function projectAwardedTender(projectId) {
  return one(`SELECT * FROM tenders WHERE project_id = ? AND (status = 'awarded' OR awarded_bid_id IS NOT NULL) ORDER BY posted_at DESC`, [projectId]);
}

async function closeReopenedTenders(projectId, keepId) {
  await run(`UPDATE tenders SET status = 'cancelled' WHERE project_id = ? AND status = 'open' AND id <> ?`, [projectId, keepId]);
}

async function ensureProjectTender(project) {
  if (!project || project.status !== 'active') return null;
  const awarded = await projectAwardedTender(project.id);
  if (awarded) {
    await closeReopenedTenders(project.id, awarded.id);
    return awarded;
  }
  const existing = await one(`SELECT * FROM tenders WHERE project_id = ? AND status = 'open' AND visibility != 'private' ORDER BY posted_at DESC`, [project.id]);
  if (existing) return existing;
  const tenderId = id('tnd');
  const snapshot = {
    project_id: project.id,
    name_ar: project.name_ar,
    name_en: project.name_en,
    summary_ar: project.summary_ar,
    budget_sar: project.budget_sar,
    city: project.city,
    goals: parseJson(project.goals_json, []),
    frozen_at: now()
  };
  await run(`INSERT INTO tenders (id, project_id, organization_id, title_ar, title_en, sector_id, region_id, budget_sar, deadline, visibility, status, snapshot_json, created_by, created_at, posted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'public', 'open', ?, ?, ?, ?)`,
    [tenderId, project.id, project.organization_id, project.name_ar, project.name_en || project.name_ar, (await findProjectType(project.project_type))?.sector_id || 'sec_aff', project.region_id || null, Number(project.budget_sar || 0), project.end_date || null, JSON.stringify(snapshot), project.created_by || null, now(), now()]);
  await freezeTenderKpis(tenderId, project);
  return one('SELECT * FROM tenders WHERE id = ?', [tenderId]);
}

async function publicProjectImages(projectId, status) {
  if (status !== 'completed') return [];
  return many(`SELECT id, title, notes, file_path, created_at
    FROM evidence
    WHERE project_id = ? AND file_path IS NOT NULL AND file_path <> ''
    ORDER BY created_at DESC`, [projectId]);
}

async function publicProjectVolunteer(projectId) {
  let opportunity = await one(
    `SELECT vo.*,
        (SELECT COUNT(*) FROM volunteer_interests vi WHERE vi.opportunity_id = vo.id) AS interest_count,
        (SELECT COUNT(*) FROM volunteer_assignments va WHERE va.opportunity_id = vo.id) AS granted_count
     FROM volunteer_opportunities vo
     WHERE vo.project_id = ? AND vo.status = 'open'
     ORDER BY vo.created_at DESC LIMIT 1`,
    [projectId]
  );
  if (!opportunity) {
    const project = await one('SELECT * FROM projects WHERE id = ?', [projectId]);
    if (project) await ensureProjectVolunteerOpportunity(project);
    opportunity = await one(
      `SELECT vo.*,
          (SELECT COUNT(*) FROM volunteer_interests vi WHERE vi.opportunity_id = vo.id) AS interest_count,
          (SELECT COUNT(*) FROM volunteer_assignments va WHERE va.opportunity_id = vo.id) AS granted_count
       FROM volunteer_opportunities vo
       WHERE vo.project_id = ? AND vo.status = 'open'
       ORDER BY vo.created_at DESC LIMIT 1`,
      [projectId]
    );
  }
  return {
    volunteer_opportunity_id: opportunity?.id || null,
    volunteer_open: Boolean(opportunity),
    volunteer_needed: Number(opportunity?.required_volunteers || 0),
    volunteer_interest_count: Number(opportunity?.interest_count || 0),
    volunteer_title_ar: opportunity?.title_ar || null,
    volunteer_title_en: opportunity?.title_en || null
  };
}

async function publicProjectBidding(projectId) {
  const awarded = await one(`SELECT t.id, t.deadline, t.budget_sar, t.status,
      (SELECT COUNT(*) FROM bids b WHERE b.tender_id = t.id) AS bid_count
    FROM tenders t
    WHERE t.project_id = ? AND (t.status = 'awarded' OR t.awarded_bid_id IS NOT NULL)
    ORDER BY t.posted_at DESC`, [projectId]);
  if (awarded) {
    return {
      tender_id: awarded.id,
      bid_deadline: awarded.deadline || null,
      tender_budget_sar: awarded.budget_sar ?? null,
      bid_count: Number(awarded.bid_count || 0),
      bidding_open: false,
      tender_status: 'awarded'
    };
  }
  const tender = await one(`SELECT t.id, t.deadline, t.budget_sar, t.status,
      (SELECT COUNT(*) FROM bids b WHERE b.tender_id = t.id) AS bid_count
    FROM tenders t
    WHERE t.project_id = ? AND t.status = 'open' AND t.visibility != 'private'
    ORDER BY t.posted_at DESC`, [projectId]);
  const bidCount = (await one(`SELECT COUNT(*) AS c FROM bids b JOIN tenders t ON t.id = b.tender_id WHERE t.project_id = ?`, [projectId]))?.c || 0;
  const deadlineOpen = !tender?.deadline || new Date(tender.deadline).getTime() >= Date.now();
  return {
    tender_id: tender?.id || null,
    bid_deadline: tender?.deadline || null,
    tender_budget_sar: tender?.budget_sar ?? null,
    bid_count: Number(tender?.bid_count ?? bidCount ?? 0),
    bidding_open: Boolean(tender) && deadlineOpen,
    tender_status: tender?.status || null
  };
}

app.get('/api/public/projects', async (_req, res) => {
  const rows = await many(`SELECT p.id, p.code, p.name_ar, p.name_en, p.summary_ar, p.summary_en, p.status, p.budget_sar, p.city, p.start_date, p.end_date, p.project_type,
      o.name_ar AS org_ar, o.name_en AS org_en, pr.name_ar AS program_ar, pr.name_en AS program_en
    FROM projects p
    JOIN organizations o ON o.id = p.organization_id
    LEFT JOIN programs pr ON pr.id = p.program_id
    WHERE COALESCE(p.approval_status, 'approved') = 'approved'
      AND p.status IN ('active', 'on_hold', 'completed')
      AND o.status = 'active'
    ORDER BY p.created_at DESC`);
  const projects = [];
  for (const row of rows) {
    if (row.status === 'active') await ensureProjectTender(await one('SELECT * FROM projects WHERE id = ?', [row.id]));
    const images = await publicProjectImages(row.id, row.status);
    const volunteer = await publicProjectVolunteer(row.id);
    projects.push({ ...row, ...(await publicProjectBidding(row.id)), ...volunteer, images, cover_image: images[0]?.file_path || null });
  }
  ok(res, projects);
});

app.get('/api/public/projects/:id', async (req, res) => {
  const project = await one(`SELECT p.id, p.code, p.name_ar, p.name_en, p.summary_ar, p.summary_en, p.status, p.budget_sar, p.city, p.start_date, p.end_date, p.strategic_objective, p.project_type, p.impact_dimensions_json,
      o.name_ar AS org_ar, o.name_en AS org_en, pr.name_ar AS program_ar, pr.name_en AS program_en,
      r.name_ar AS region_ar, r.name_en AS region_en
    FROM projects p
    JOIN organizations o ON o.id = p.organization_id
    LEFT JOIN programs pr ON pr.id = p.program_id
    LEFT JOIN regions r ON r.id = p.region_id
    WHERE p.id = ? AND COALESCE(p.approval_status, 'approved') = 'approved'
      AND p.status IN ('active', 'on_hold', 'completed')
      AND o.status = 'active'`, [req.params.id]);
  if (!project) return fail(res, 404, 'Project not found');
  if (project.status === 'active') await ensureProjectTender(await one('SELECT * FROM projects WHERE id = ?', [project.id]));
  const owner = await one('SELECT pr.program_type FROM projects p LEFT JOIN programs pr ON pr.id = p.program_id WHERE p.id = ?', [project.id]);
  const type = await findProjectType(project.project_type || owner?.program_type);
  const bidding = await publicProjectBidding(project.id);
  const tender = bidding.tender_id ? await ensureTenderKpis(await one('SELECT * FROM tenders WHERE id = ?', [bidding.tender_id])) : null;
  const frozenKpis = tenderKpiItems(tender);
  ok(res, {
    ...project,
    project_type_ar: type?.name_ar || project.project_type || '',
    project_type_en: type?.name_en || project.project_type || '',
    impact_dimensions: parseJson(project.impact_dimensions_json, []).map((code) => IMPACT_DIMENSIONS.find((item) => item.code === code) || { code, name_ar: code, name_en: code }),
    kpis: frozenKpis.length ? frozenKpis : (await projectKpiChecklist(project.id)).items,
    ...bidding,
    ...(await publicProjectVolunteer(project.id)),
    images: await publicProjectImages(project.id, project.status)
  });
});

app.get('/api/public/search', async (req, res) => {
  const q = `%${String(req.query.q || '').trim()}%`;
  if (q === '%%') return ok(res, { sectors: [], tenders: [], plants: [], providers: [], projects: [] });
  ok(res, {
    sectors: await many('SELECT id, code, name_ar, name_en FROM sectors WHERE name_ar LIKE ? OR name_en LIKE ?', [q, q]),
    tenders: await many(`SELECT t.id, t.title_ar, t.title_en, t.budget_sar FROM tenders t JOIN projects p ON p.id = t.project_id
      WHERE t.status = 'open' AND t.visibility != 'private' AND COALESCE(p.approval_status, 'approved') = 'approved'
        AND NOT EXISTS (SELECT 1 FROM tenders awarded WHERE awarded.project_id = t.project_id AND (awarded.status = 'awarded' OR awarded.awarded_bid_id IS NOT NULL))
        AND (t.title_ar LIKE ? OR t.title_en LIKE ?)`, [q, q]),
    plants: await many('SELECT id, name_ar, name_en, scientific FROM plants WHERE name_ar LIKE ? OR name_en LIKE ? OR scientific LIKE ?', [q, q, q]),
    providers: await many(`SELECT id, name_ar, name_en, city FROM providers WHERE verification_status = 'verified' AND (name_ar LIKE ? OR name_en LIKE ?)`, [q, q]),
    projects: await many(`SELECT id, name_ar, name_en, city FROM projects
      WHERE COALESCE(approval_status, 'approved') = 'approved' AND status IN ('active', 'on_hold', 'completed')
        AND (name_ar LIKE ? OR name_en LIKE ?)`, [q, q])
  });
});

app.get('/api/public/references', async (_req, res) => ok(res, await many('SELECT * FROM ref_library')));
app.get('/api/public/indicators', async (_req, res) => ok(res, await many('SELECT * FROM indicators')));
app.get('/api/public/compliance', async (_req, res) => ok(res, await many('SELECT * FROM compliance_items')));

// ---------- Shared authenticated ----------
app.get('/api/notifications', authRequired, async (req, res) => {
  const unreadOnly = req.query.unread === '1';
  const rows = await many(
    `SELECT * FROM notifications
     WHERE user_id = ? ${unreadOnly ? 'AND read_at IS NULL' : ''}
     ORDER BY created_at DESC LIMIT 50`,
    [req.user.id]
  );
  ok(res, rows.map((row) => ({ ...row, href: row.link || null, priority: row.priority || 'NORMAL' })));
});
app.get('/api/notifications/unread', authRequired, async (req, res) => {
  ok(res, { count: (await one('SELECT COUNT(*) AS c FROM notifications WHERE user_id = ? AND read_at IS NULL', [req.user.id])).c });
});
app.post('/api/notifications/read-all', authRequired, async (req, res) => {
  await run('UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL', [now(), req.user.id]);
  ok(res, { read: true });
});
app.post('/api/notifications/:id/read', authRequired, async (req, res) => {
  await run('UPDATE notifications SET read_at = ? WHERE id = ? AND user_id = ?', [now(), req.params.id, req.user.id]);
  ok(res, { read: true });
});

function todayStamp() {
  return new Date().toISOString().slice(0, 10);
}

function projectHealth({ status, endDate, overdueTasks, openTasks, missedMilestones, openHighRisks, openCriticalRisks, day }) {
  if (status === 'archived' || status === 'completed') return 'healthy';
  const pastDue = endDate && String(endDate).slice(0, 10) < day && status !== 'completed';
  if (openCriticalRisks > 0 || pastDue) return 'critical';
  const overdueShare = openTasks >= 3 ? overdueTasks / openTasks : 0;
  if (missedMilestones > 0 || openHighRisks > 0 || overdueShare >= 0.25) return 'at_risk';
  if (overdueTasks > 0) return 'watch';
  return 'healthy';
}

async function dataQualityWarnings() {
  const warnings = [];
  const enrolledMissingConsent = (await one(`
    SELECT COUNT(DISTINCT bp.beneficiary_id) AS c
    FROM beneficiary_projects bp
    JOIN beneficiaries b ON b.id = bp.beneficiary_id
    WHERE bp.status IN ('enrolled', 'active')
      AND COALESCE(b.consent, FALSE) IS FALSE
      AND NOT EXISTS (
        SELECT 1 FROM consent_records cr
        WHERE cr.beneficiary_id = b.id AND cr.status = 'granted'
      )`))?.c || 0;
  if (enrolledMissingConsent) warnings.push({ code: 'BENEFICIARY_WITHOUT_CONSENT', count: enrolledMissingConsent, href: '/admin' });

  const pendingHours = (await one('SELECT COUNT(*) AS c FROM volunteer_logs WHERE verified IS FALSE'))?.c || 0;
  if (pendingHours) warnings.push({ code: 'HOURS_PENDING_VERIFICATION', count: pendingHours, href: '/admin/volunteers/hours' });

  const soon = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
  const expiring = (await one(`SELECT COUNT(*) AS c FROM partner_agreements WHERE status = 'active' AND ends_at IS NOT NULL AND ends_at <= ?`, [soon]))?.c || 0;
  if (expiring) warnings.push({ code: 'AGREEMENT_EXPIRING', count: expiring, href: '/admin/organizations' });

  const dupMobile = (await one(`SELECT COUNT(*) AS c FROM (SELECT phone FROM beneficiaries WHERE phone IS NOT NULL AND phone <> '' GROUP BY phone HAVING COUNT(*) > 1) d`))?.c || 0;
  const dupEmail = (await one(`SELECT COUNT(*) AS c FROM (SELECT email FROM beneficiaries WHERE email IS NOT NULL AND email <> '' GROUP BY email HAVING COUNT(*) > 1) d`))?.c || 0;
  if (dupMobile + dupEmail) warnings.push({ code: 'DUPLICATE_BENEFICIARY_CANDIDATES', count: dupMobile + dupEmail, href: '/admin' });

  const incompleteBen = (await one(`SELECT COUNT(*) AS c FROM beneficiaries WHERE (phone IS NULL OR phone = '') AND (email IS NULL OR email = '')`))?.c || 0;
  if (incompleteBen) warnings.push({ code: 'INCOMPLETE_BENEFICIARY_CONTACT', count: incompleteBen, href: '/admin' });

  const incompletePartner = (await one(`SELECT COUNT(*) AS c FROM partners WHERE (phone IS NULL OR phone = '') AND (email IS NULL OR email = '')`))?.c || 0;
  if (incompletePartner) warnings.push({ code: 'INCOMPLETE_PARTNER_CONTACT', count: incompletePartner, href: '/admin/organizations' });

  const baselineGap = (await one(`
    SELECT COUNT(*) AS c FROM (
      SELECT DISTINCT ar.beneficiary_id, ar.project_id
      FROM assessment_responses ar
      JOIN assessment_definitions ad ON ad.id = ar.definition_id
      JOIN projects p ON p.id = ar.project_id
      WHERE LOWER(ad.assessment_type) = 'baseline' AND p.status = 'completed'
        AND NOT EXISTS (
          SELECT 1 FROM assessment_responses er
          JOIN assessment_definitions ed ON ed.id = er.definition_id
          WHERE er.beneficiary_id = ar.beneficiary_id AND er.project_id = ar.project_id
            AND LOWER(ed.assessment_type) = 'endline'
        )
    ) g`))?.c || 0;
  if (baselineGap) warnings.push({ code: 'BASELINE_WITHOUT_ENDLINE', count: baselineGap, href: '/admin' });

  return warnings;
}

async function commandCenter() {
  const day = todayStamp();
  const totalProjects = (await one('SELECT COUNT(*) AS c FROM projects'))?.c || 0;
  const activeProjects = (await one(`SELECT COUNT(*) AS c FROM projects WHERE status = 'active'`))?.c || 0;
  const beneficiaries = (await one('SELECT COUNT(*) AS c FROM beneficiaries'))?.c || 0;
  const beneficiariesActive = (await one(`SELECT COUNT(*) AS c FROM beneficiaries WHERE status = 'active'`))?.c || 0;
  const beneficiariesEnrolled = (await one(`SELECT COUNT(*) AS c FROM beneficiary_projects WHERE status IN ('enrolled', 'active')`))?.c || 0;
  const verifiedOutcomes = (await one(`SELECT COUNT(*) AS c FROM milestones WHERE status = 'accepted'`))?.c || 0;
  const reportedOutcomes = (await one('SELECT COUNT(*) AS c FROM milestones'))?.c || 0;
  const approvedOutcomes = (await one(`SELECT COUNT(*) AS c FROM reports WHERE kind = 'impact' AND status = 'approved'`))?.c || 0;
  const projectsWithEvidence = (await one('SELECT COUNT(DISTINCT project_id) AS c FROM evidence WHERE project_id IS NOT NULL'))?.c || 0;
  const evidenceCoverage = totalProjects ? Math.round((projectsWithEvidence / totalProjects) * 100) : 0;
  const sroiApproved = (await one(`SELECT COUNT(DISTINCT project_id) AS c FROM reports WHERE kind = 'sroi' AND status = 'approved' AND project_id IS NOT NULL`))?.c
    || (await one(`SELECT COUNT(*) AS c FROM reports WHERE kind = 'sroi' AND status = 'approved'`))?.c || 0;
  const awaitingReview = ((await one(`SELECT COUNT(*) AS c FROM reports WHERE status = 'in_review'`))?.c || 0)
    + ((await one(`SELECT COUNT(*) AS c FROM milestones WHERE status = 'submitted'`))?.c || 0)
    + ((await one(`SELECT COUNT(*) AS c FROM projects WHERE approval_status = 'pending'`))?.c || 0)
    + ((await one(`SELECT COUNT(*) AS c FROM programs WHERE approval_status = 'pending'`))?.c || 0);
  const openTasks = (await one(`SELECT COUNT(*) AS c FROM tasks WHERE status NOT IN ('done', 'cancelled')`))?.c || 0;
  const completedTasks = (await one(`SELECT COUNT(*) AS c FROM tasks WHERE status = 'done'`))?.c || 0;
  const overdueTasks = (await one(`SELECT COUNT(*) AS c FROM tasks WHERE status NOT IN ('done', 'cancelled') AND due_date IS NOT NULL AND due_date < ?`, [day]))?.c || 0;
  const upcomingMilestones = (await one(`SELECT COUNT(*) AS c FROM milestones WHERE status IN ('pending', 'submitted', 'returned') AND (due_date IS NULL OR due_date >= ?)`, [day]))?.c || 0;
  const missedMilestones = (await one(`SELECT COUNT(*) AS c FROM milestones WHERE status != 'accepted' AND due_date IS NOT NULL AND due_date < ?`, [day]))?.c || 0;
  const criticalRisks = (await one(`SELECT COUNT(*) AS c FROM risks WHERE status = 'open' AND severity = 'critical'`))?.c || 0;
  const highRisks = (await one(`SELECT COUNT(*) AS c FROM risks WHERE status = 'open' AND severity = 'high'`))?.c || 0;
  const recent = await many(`SELECT p.id, p.code, p.name_ar, p.name_en, p.status, p.organization_id, o.name_ar AS org_name_ar, o.name_en AS org_name_en
                       FROM projects p JOIN organizations o ON o.id = p.organization_id
                       ORDER BY p.updated_at DESC, p.created_at DESC LIMIT 6`);
  const health = { healthy: 0, watch: 0, at_risk: 0, critical: 0 };
  for (const project of await many('SELECT id, status, end_date FROM projects')) {
    const openCriticalRisks = (await one(`SELECT COUNT(*) AS c FROM risks WHERE project_id = ? AND status = 'open' AND severity = 'critical'`, [project.id]))?.c || 0;
    const openHighRisks = (await one(`SELECT COUNT(*) AS c FROM risks WHERE project_id = ? AND status = 'open' AND severity = 'high'`, [project.id]))?.c || 0;
    const projectOpenTasks = (await one(`SELECT COUNT(*) AS c FROM tasks WHERE project_id = ? AND status NOT IN ('done', 'cancelled')`, [project.id]))?.c || 0;
    const projectOverdueTasks = (await one(`SELECT COUNT(*) AS c FROM tasks WHERE project_id = ? AND status NOT IN ('done', 'cancelled') AND due_date IS NOT NULL AND due_date < ?`, [project.id, day]))?.c || 0;
    const projectMissed = (await one(`SELECT COUNT(*) AS c FROM milestones WHERE project_id = ? AND status != 'accepted' AND due_date IS NOT NULL AND due_date < ?`, [project.id, day]))?.c || 0;
    health[projectHealth({
      status: project.status,
      endDate: project.end_date,
      overdueTasks: projectOverdueTasks,
      openTasks: projectOpenTasks,
      missedMilestones: projectMissed,
      openHighRisks,
      openCriticalRisks,
      day
    })] += 1;
  }
  const atRisk = health.at_risk + health.critical;
  const statusRows = await many('SELECT status, COUNT(*) AS c FROM projects GROUP BY status');
  const projectStatus = { draft: 0, active: 0, completed: 0, on_hold: 0, archived: 0 };
  for (const row of statusRows) projectStatus[row.status] = Number(row.c || 0);
  const pendingApproval = (await one(`SELECT COUNT(*) AS c FROM projects WHERE approval_status = 'pending'`))?.c || 0;
  const financeOverview = await buildFinanceOverview({ superAdmin: true });
  const approvedBudget = financeOverview.approved_budget;
  const actualExpense = financeOverview.actual_expenses;
  const confirmedRevenue = financeOverview.confirmed_revenue;
  const approvedRatios = (await many(`SELECT ratio FROM sroi_studies WHERE status = 'approved' AND ratio IS NOT NULL ORDER BY ratio`)).map((row) => Number(row.ratio));
  const median = approvedRatios.length
    ? (approvedRatios.length % 2 ? approvedRatios[Math.floor(approvedRatios.length / 2)] : (approvedRatios[approvedRatios.length / 2 - 1] + approvedRatios[approvedRatios.length / 2]) / 2)
    : null;
  const quality = await dataQualityWarnings();
  return {
    organizations: (await one('SELECT COUNT(*) AS c FROM organizations'))?.c || 0,
    users: (await one('SELECT COUNT(*) AS c FROM users'))?.c || 0,
    providers_pending: (await one(`SELECT COUNT(*) AS c FROM providers WHERE verification_status = 'pending'`))?.c || 0,
    tenders_open: (await one(`SELECT COUNT(*) AS c FROM tenders WHERE status = 'open'`))?.c || 0,
    inbox_new: (await one(`SELECT COUNT(*) AS c FROM inbox_items WHERE status = 'new'`))?.c || 0,
    audit: await many('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 12'),
    key: {
      active_projects: activeProjects,
      total_projects: totalProjects,
      beneficiaries,
      beneficiaries_active: beneficiariesActive,
      beneficiaries_enrolled: beneficiariesEnrolled,
      verified_outcomes: verifiedOutcomes,
      evidence_coverage: evidenceCoverage,
      sroi_approved: sroiApproved
    },
    projects: { total: totalProjects, active: activeProjects, at_risk: atRisk, awaiting_review: awaitingReview, pending: pendingApproval, status: projectStatus },
    tasks: {
      open: openTasks,
      completed: completedTasks,
      overdue: overdueTasks,
      upcoming_milestones: upcomingMilestones,
      missed_milestones: missedMilestones,
      critical_risks: criticalRisks,
      high_risks: highRisks
    },
    recent_projects: await Promise.all(recent.map(async (project) => {
      const planned = (await one('SELECT COALESCE(SUM(planned_qty),0) AS c FROM planting_lines WHERE project_id = ?', [project.id]))?.c || 0;
      const planted = (await one('SELECT COALESCE(SUM(planted_qty),0) AS c FROM planting_lines WHERE project_id = ?', [project.id]))?.c || 0;
      const msTotal = (await one('SELECT COUNT(*) AS c FROM milestones WHERE project_id = ?', [project.id]))?.c || 0;
      const msDone = (await one(`SELECT COUNT(*) AS c FROM milestones WHERE project_id = ? AND status = 'accepted'`, [project.id]))?.c || 0;
      const taskTotal = (await one(`SELECT COUNT(*) AS c FROM tasks WHERE project_id = ? AND status != 'cancelled'`, [project.id]))?.c || 0;
      const taskDone = (await one(`SELECT COUNT(*) AS c FROM tasks WHERE project_id = ? AND status = 'done'`, [project.id]))?.c || 0;
      const progress = planned ? Math.round((planted / planned) * 100) : (msTotal ? Math.round((msDone / msTotal) * 100) : (taskTotal ? Math.round((taskDone / taskTotal) * 100) : 0));
      return { ...project, progress };
    })),
    health,
    risks: await many(`SELECT r.*, p.name_ar, p.name_en FROM risks r JOIN projects p ON p.id = r.project_id ORDER BY r.created_at DESC`),
    data_quality: quality,
    stakeholders: {
      volunteers: (await one('SELECT COUNT(*) AS c FROM volunteers'))?.c || 0,
      verified_hours: (await one('SELECT COALESCE(SUM(hours),0) AS c FROM volunteer_logs WHERE verified IS TRUE'))?.c || 0,
      pending_hours: (await one('SELECT COALESCE(SUM(hours),0) AS c FROM volunteer_logs WHERE verified IS FALSE'))?.c || 0,
      partners: (await one('SELECT COUNT(*) AS c FROM partners'))?.c || 0,
      active_agreements: (await one(`SELECT COUNT(*) AS c FROM partner_agreements WHERE status = 'active'`))?.c || 0
    },
    impact: {
      indicators_tracked: (await one('SELECT COUNT(*) AS c FROM project_indicators'))?.c || 0,
      verified_indicators: (await one('SELECT COUNT(*) AS c FROM indicator_readings'))?.c || 0,
      projects_measured: (await one('SELECT COUNT(DISTINCT project_id) AS c FROM project_indicators'))?.c || 0,
      outcomes: verifiedOutcomes,
      outcomes_reported: reportedOutcomes,
      outcomes_approved: approvedOutcomes,
      statements_verified: (await one(`SELECT COUNT(*) AS c FROM reports WHERE status = 'approved'`))?.c || 0,
      statements_reported: (await one('SELECT COUNT(*) AS c FROM reports'))?.c || 0,
      statements_approved: (await one(`SELECT COUNT(*) AS c FROM reports WHERE status = 'approved'`))?.c || 0
    },
    sroi: {
      approved: sroiApproved,
      under_review: (await one(`SELECT COUNT(*) AS c FROM sroi_studies WHERE status IN ('draft', 'in_review')`))?.c || 0,
      recalculation_required: 0,
      median
    },
    finance: {
      approved_budget: approvedBudget,
      confirmed_revenue: confirmedRevenue,
      outstanding_invoices: financeOverview.outstanding_invoices,
      outstanding_amount: financeOverview.outstanding_amount,
      pending_amount: financeOverview.pending_amount,
      utilization: financeOverview.utilization
    },
    governance: {
      critical_risks: criticalRisks,
      compliance_gaps: 0,
      pending_decisions: (await one(`SELECT COUNT(*) AS c FROM governance_decisions WHERE status = 'pending'`))?.c || 0
    },
    esg: {
      metrics: (await one('SELECT COUNT(*) AS c FROM esg_assessments'))?.c || 0,
      targets_on_track: (await one(`SELECT COUNT(*) AS c FROM esg_assessments WHERE status IN ('approved', 'on_track')`))?.c || 0,
      targets_off_track: (await one(`SELECT COUNT(*) AS c FROM esg_assessments WHERE status IN ('off_track', 'rejected')`))?.c || 0
    },
    unread_alerts: (await one(`SELECT COUNT(*) AS c FROM notifications WHERE read_at IS NULL`))?.c || 0
  };
}

async function attachProjectSignals(rows) {
  const day = todayStamp();
  const healthById = {};
  for (const project of await many('SELECT id, status, end_date FROM projects')) {
    const openCriticalRisks = (await one(`SELECT COUNT(*) AS c FROM risks WHERE project_id = ? AND status = 'open' AND severity = 'critical'`, [project.id]))?.c || 0;
    const openHighRisks = (await one(`SELECT COUNT(*) AS c FROM risks WHERE project_id = ? AND status = 'open' AND severity = 'high'`, [project.id]))?.c || 0;
    const projectOpenTasks = (await one(`SELECT COUNT(*) AS c FROM tasks WHERE project_id = ? AND status NOT IN ('done', 'cancelled')`, [project.id]))?.c || 0;
    const projectOverdueTasks = (await one(`SELECT COUNT(*) AS c FROM tasks WHERE project_id = ? AND status NOT IN ('done', 'cancelled') AND due_date IS NOT NULL AND due_date < ?`, [project.id, day]))?.c || 0;
    const projectMissed = (await one(`SELECT COUNT(*) AS c FROM milestones WHERE project_id = ? AND status != 'accepted' AND due_date IS NOT NULL AND due_date < ?`, [project.id, day]))?.c || 0;
    healthById[project.id] = projectHealth({
      status: project.status,
      endDate: project.end_date,
      overdueTasks: projectOverdueTasks,
      openTasks: projectOpenTasks,
      missedMilestones: projectMissed,
      openHighRisks,
      openCriticalRisks,
      day
    });
  }
  return rows.map((row) => ({ ...row, health: healthById[row.id] || 'healthy' }));
}

app.get('/api/admin/dashboard/records', authRequired, requireRoles('super_admin', 'platform_staff'), async (req, res) => {
  const kind = String(req.query.kind || '');
  const day = todayStamp();
  if (kind === 'outcomes') {
    return ok(res, await many(`SELECT m.id, m.project_id, m.title_ar, m.title_en, m.status, m.due_date, m.amount_sar,
        p.code AS project_code, p.name_ar AS project_ar, p.name_en AS project_en, o.name_en AS org_name
      FROM milestones m JOIN projects p ON p.id = m.project_id
      JOIN organizations o ON o.id = p.organization_id
      WHERE m.status = 'accepted'
      ORDER BY p.name_en, m.sort_order`));
  }
  if (kind === 'sroi') {
    return ok(res, await many(`SELECT r.id, r.project_id, r.title, r.status, r.approved_at, r.created_at,
        p.code AS project_code, p.name_ar AS project_ar, p.name_en AS project_en, o.name_en AS org_name
      FROM reports r
      LEFT JOIN projects p ON p.id = r.project_id
      LEFT JOIN organizations o ON o.id = r.organization_id
      WHERE r.kind = 'sroi' AND r.status = 'approved'
      ORDER BY r.approved_at DESC NULLS LAST, r.created_at DESC`));
  }
  if (kind === 'milestones') {
    return ok(res, await many(`SELECT m.id, m.project_id, m.title_ar, m.title_en, m.status, m.due_date, m.amount_sar,
        p.code AS project_code, p.name_ar AS project_ar, p.name_en AS project_en, o.name_en AS org_name
      FROM milestones m JOIN projects p ON p.id = m.project_id
      JOIN organizations o ON o.id = p.organization_id
      WHERE m.status IN ('pending', 'submitted', 'returned') AND (m.due_date IS NULL OR m.due_date >= ?)
      ORDER BY m.due_date NULLS LAST, p.name_en`, [day]));
  }
  if (kind === 'missed') {
    return ok(res, await many(`SELECT m.id, m.project_id, m.title_ar, m.title_en, m.status, m.due_date, m.amount_sar,
        p.code AS project_code, p.name_ar AS project_ar, p.name_en AS project_en, o.name_en AS org_name
      FROM milestones m JOIN projects p ON p.id = m.project_id
      JOIN organizations o ON o.id = p.organization_id
      WHERE m.status != 'accepted' AND m.due_date IS NOT NULL AND m.due_date < ?
      ORDER BY m.due_date, p.name_en`, [day]));
  }
  if (kind === 'risks') {
    return ok(res, await many(`SELECT r.id, r.project_id, r.title, r.severity, r.status, r.notes, r.created_at,
        p.code AS project_code, p.name_ar AS project_ar, p.name_en AS project_en, o.name_en AS org_name
      FROM risks r JOIN projects p ON p.id = r.project_id
      JOIN organizations o ON o.id = p.organization_id
      WHERE r.status = 'open' AND r.severity IN ('critical', 'high')
      ORDER BY CASE r.severity WHEN 'critical' THEN 0 ELSE 1 END, r.created_at DESC`));
  }
  if (kind === 'review') {
    const projects = await many(`SELECT p.id, p.code, p.name_ar, p.name_en, p.approval_status AS status, o.name_en AS org_name
      FROM projects p JOIN organizations o ON o.id = p.organization_id
      WHERE p.approval_status = 'pending' ORDER BY p.created_at DESC`);
    const programs = await many(`SELECT p.id, p.code, p.name_ar, p.name_en, p.approval_status AS status, o.name_en AS org_name
      FROM programs p JOIN organizations o ON o.id = p.organization_id
      WHERE p.approval_status = 'pending' ORDER BY p.created_at DESC`);
    const milestones = await many(`SELECT m.id, m.project_id, m.title_ar, m.title_en, m.status, m.due_date,
        p.code AS project_code, p.name_ar AS project_ar, p.name_en AS project_en
      FROM milestones m JOIN projects p ON p.id = m.project_id
      WHERE m.status = 'submitted' ORDER BY m.due_date NULLS LAST`);
    const reports = await many(`SELECT r.id, r.project_id, r.title, r.kind, r.status, r.created_at,
        p.code AS project_code, p.name_ar AS project_ar, p.name_en AS project_en
      FROM reports r LEFT JOIN projects p ON p.id = r.project_id
      WHERE r.status = 'in_review' ORDER BY r.created_at DESC`);
    return ok(res, { projects, programs, milestones, reports });
  }
  return fail(res, 400, 'Unknown dashboard list');
});

app.get('/api/dashboard', authRequired, async (req, res) => {
  const role = req.user.role;
  if (role === 'super_admin' || role === 'platform_staff') {
    return ok(res, await commandCenter());
  }
  if (role === 'provider') {
    return ok(res, {
      opportunities: (await one(`SELECT COUNT(*) AS c FROM tenders WHERE status = 'open'`)).c,
      bids: (await one('SELECT COUNT(*) AS c FROM bids WHERE provider_id = ?', [req.user.provider_id])).c,
      contracts: (await one('SELECT COUNT(*) AS c FROM contracts WHERE provider_id = ?', [req.user.provider_id])).c,
      invoices: (await one('SELECT COUNT(*) AS c FROM invoices WHERE provider_id = ?', [req.user.provider_id])).c,
      tasks: (await one(`SELECT COUNT(*) AS c FROM tasks t WHERE t.status != 'done' AND (t.assignee_id = ? OR t.project_id IN (SELECT project_id FROM contracts WHERE provider_id = ?))`, [req.user.id, req.user.provider_id])).c,
      provider: await one('SELECT * FROM providers WHERE id = ?', [req.user.provider_id])
    });
  }
  if (role === 'partner') {
    return ok(res, {
      projects: (await one(`SELECT COUNT(DISTINCT p.id) AS c FROM projects p JOIN partners pr ON pr.organization_id = p.organization_id WHERE pr.partner_org_id = ? OR pr.organization_id = ?`, [req.user.organization_id, req.user.organization_id])).c,
      partners: (await one('SELECT COUNT(*) AS c FROM partners WHERE partner_org_id = ? OR organization_id = ?', [req.user.organization_id, req.user.organization_id])).c
    });
  }
  if (role === 'volunteer') {
    const vol = await one('SELECT * FROM volunteers WHERE user_id = ?', [req.user.id]);
    return ok(res, {
      hours: vol?.hours_total || 0,
      logs: (await one('SELECT COUNT(*) AS c FROM volunteer_logs WHERE volunteer_id = ?', [vol?.id || ''])).c,
      pending: (await one(`SELECT COUNT(*) AS c FROM volunteer_logs WHERE volunteer_id = ? AND verified IS FALSE`, [vol?.id || ''])).c,
      interests: (await one(`SELECT COUNT(*) AS c FROM volunteer_interests WHERE volunteer_id = ?`, [vol?.id || ''])).c,
      granted: (await one(`SELECT COUNT(*) AS c FROM volunteer_assignments WHERE volunteer_id = ? AND status IN ('granted', 'returned')`, [vol?.id || ''])).c,
      recognitions: (await one(`SELECT COUNT(*) AS c FROM volunteer_recognitions WHERE volunteer_id = ?`, [vol?.id || ''])).c
    });
  }
  if (role === 'beneficiary') {
    return ok(res, {
      records: (await one('SELECT COUNT(*) AS c FROM beneficiaries WHERE organization_id = ?', [req.user.organization_id])).c,
      consented: (await one('SELECT COUNT(*) AS c FROM beneficiaries WHERE organization_id = ? AND consent IS TRUE', [req.user.organization_id])).c
    });
  }
  const orgId = req.user.organization_id;
  ok(res, {
    projects: (await one('SELECT COUNT(*) AS c FROM projects WHERE organization_id = ?', [orgId]))?.c || 0,
    tenders: (await one('SELECT COUNT(*) AS c FROM tenders WHERE organization_id = ?', [orgId]))?.c || 0,
    contracts: (await one('SELECT COUNT(*) AS c FROM contracts WHERE organization_id = ?', [orgId]))?.c || 0,
    volunteers: (await one('SELECT COUNT(*) AS c FROM volunteers WHERE organization_id = ?', [orgId]))?.c || 0,
    beneficiaries: (await one('SELECT COUNT(*) AS c FROM beneficiaries WHERE organization_id = ?', [orgId]))?.c || 0,
    trees: (await one(`SELECT COALESCE(SUM(planted_qty),0) AS c FROM planting_lines pl JOIN projects p ON p.id = pl.project_id WHERE p.organization_id = ?`, [orgId]))?.c || 0
  });
});

// ---------- Super admin ----------
const USER_ROLES = ['super_admin', 'platform_staff', 'org_admin', 'org_member', 'provider', 'partner', 'volunteer', 'beneficiary', 'government'];
const USER_LIST_SQL = `SELECT u.id, u.email, u.first_name, u.last_name, u.phone, u.role, u.status, u.organization_id, u.provider_id,
  u.permissions_json, u.last_login_at, u.created_at, o.name_ar AS org_name_ar, o.name_en AS org_name_en, p.name_ar AS provider_name_ar, p.name_en AS provider_name_en
  FROM users u
  LEFT JOIN organizations o ON o.id = u.organization_id
  LEFT JOIN providers p ON p.id = u.provider_id`;

async function adminUser(idValue) {
  const row = await one(`${USER_LIST_SQL} WHERE u.id = ?`, [idValue]);
  if (!row) return null;
  return { ...row, permissions: row.role === 'super_admin' ? ['*'] : normalizeAdminPermissions(row.permissions_json) };
}

app.get('/api/admin/lookups', authRequired, requireRoles('super_admin'), async (_req, res) => {
  ok(res, {
    organizations: await many('SELECT id, name_ar, name_en FROM organizations ORDER BY name_en'),
    providers: await many('SELECT id, name_ar, name_en FROM providers ORDER BY name_en'),
    plans: await many('SELECT id, code, name_ar, name_en FROM plans ORDER BY sort_order, price_sar'),
    sectors: await many('SELECT id, code, name_ar, name_en FROM sectors ORDER BY sort_order'),
    regions: await many('SELECT id, name_ar, name_en FROM regions ORDER BY name_en'),
    roles: USER_ROLES
  });
});
app.get('/api/admin/permissions', authRequired, requireRoles('super_admin'), async (_req, res) => {
  ok(res, ADMIN_PERMISSIONS);
});
app.get('/api/admin/users', authRequired, requireRoles('super_admin'), async (_req, res) => {
  const rows = await many(`${USER_LIST_SQL} ORDER BY u.created_at DESC`);
  ok(res, rows.map((row) => ({ ...row, permissions: row.role === 'super_admin' ? ['*'] : normalizeAdminPermissions(row.permissions_json) })));
});
app.get('/api/admin/users/:id', authRequired, requireRoles('super_admin'), async (req, res) => {
  const user = await adminUser(req.params.id);
  if (!user) return fail(res, 404, 'User not found');
  ok(res, {
    ...user,
    memberships: await many(`SELECT m.*, o.name_ar, o.name_en FROM memberships m JOIN organizations o ON o.id = m.organization_id WHERE m.user_id = ?`, [user.id])
  });
});
app.post('/api/admin/users', authRequired, requireRoles('super_admin'), async (req, res) => {
  const { email, password, first_name, last_name, phone, role, organization_id, provider_id, status, permissions } = req.body || {};
  if (!email || !password || !first_name || !last_name) return fail(res, 400, 'Email, password, first name and last name are required');
  if (!isEmail(email)) return fail(res, 400, 'Enter a valid email address');
  if (!isName(first_name) || !isName(last_name)) return fail(res, 400, 'First and last name are required');
  if (phone && !isPhone(phone)) return fail(res, 400, 'Enter a valid mobile number');
  if (String(password).length < 10) return fail(res, 400, 'Password must be at least 10 characters');
  if (!USER_ROLES.includes(role)) return fail(res, 400, 'Invalid role');
  if (await emailTaken(email)) return fail(res, 409, 'Email already registered');
  if (organization_id && !await one('SELECT id FROM organizations WHERE id = ?', [organization_id])) return fail(res, 400, 'Organisation not found');
  if (provider_id && !await one('SELECT id FROM providers WHERE id = ?', [provider_id])) return fail(res, 400, 'Provider not found');
  const staffPermissions = role === 'platform_staff' ? normalizeAdminPermissions(permissions) : [];
  if (role === 'platform_staff' && !staffPermissions.length) return fail(res, 400, 'Select at least one permission for the internal user');
  const userId = id('usr');
  await run(`INSERT INTO users (id, email, password_hash, first_name, last_name, phone, role, organization_id, provider_id, status, permissions_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?::jsonb, ?)`,
    [userId, String(email).trim().toLowerCase(), hashPassword(password), first_name, last_name, phone || '', role, organization_id || null, provider_id || null, status === 'suspended' ? 'suspended' : 'active', JSON.stringify(role === 'super_admin' ? ['*'] : staffPermissions), now()]);
  if (organization_id) {
    await run(`INSERT OR IGNORE INTO memberships (id, user_id, organization_id, role, permissions_json, status) VALUES (?, ?, ?, ?, '[]', 'active')`,
      [id('mem'), userId, organization_id, role === 'org_admin' ? 'org_admin' : 'org_member']);
  }
  await audit({ actorId: req.user.id, action: 'admin.user.create', entity: 'user', entityId: userId, details: { email, role } });
  ok(res, await adminUser(userId));
});
app.patch('/api/admin/users/:id', authRequired, requireRoles('super_admin'), async (req, res) => {
  const current = await one('SELECT * FROM users WHERE id = ?', [req.params.id]);
  if (!current) return fail(res, 404, 'User not found');
  const { status, role, email, first_name, last_name, phone, organization_id, provider_id, password, permissions } = req.body || {};
  if (role && !USER_ROLES.includes(role)) return fail(res, 400, 'Invalid role');
  if (email) {
    if (await emailTaken(email, { userId: current.id, organizationId: current.organization_id, providerId: current.provider_id })) {
      return fail(res, 409, 'Email already registered');
    }
  }
  if (password && String(password).length < 10) return fail(res, 400, 'Password must be at least 10 characters');
  if (current.role === 'super_admin' && ((role && role !== 'super_admin') || status === 'suspended')) {
    const others = (await one(`SELECT COUNT(*) AS c FROM users WHERE role = 'super_admin' AND status = 'active' AND id != ?`, [current.id]))?.c || 0;
    if (!others) return fail(res, 400, 'Keep at least one active super admin');
  }
  await run(`UPDATE users SET
        email = COALESCE(?, email), first_name = COALESCE(?, first_name), last_name = COALESCE(?, last_name),
        phone = COALESCE(?, phone), role = COALESCE(?, role), status = COALESCE(?, status),
        organization_id = ?, provider_id = ?
       WHERE id = ?`,
    [email ? String(email).trim().toLowerCase() : null, first_name || null, last_name || null, phone ?? null, role || null, status || null,
      organization_id === undefined ? current.organization_id : (organization_id || null),
      provider_id === undefined ? current.provider_id : (provider_id || null),
      current.id]);
  if (password) await run('UPDATE users SET password_hash = ? WHERE id = ?', [hashPassword(password), current.id]);
  if (permissions && (role || current.role) === 'platform_staff') {
    const staffPermissions = normalizeAdminPermissions(permissions);
    if (!staffPermissions.length) return fail(res, 400, 'Select at least one permission for the internal user');
    await run('UPDATE users SET permissions_json = ?::jsonb WHERE id = ?', [JSON.stringify(staffPermissions), current.id]);
  }
  if ((role || current.role) === 'super_admin') {
    await run(`UPDATE users SET permissions_json = '["*"]'::jsonb WHERE id = ?`, [current.id]);
  }
  const nextOrg = organization_id === undefined ? current.organization_id : (organization_id || null);
  if (nextOrg) {
    await run(`INSERT OR IGNORE INTO memberships (id, user_id, organization_id, role, permissions_json, status) VALUES (?, ?, ?, ?, '[]', 'active')`,
      [id('mem'), current.id, nextOrg, (role || current.role) === 'org_admin' ? 'org_admin' : 'org_member']);
  }
  await audit({ actorId: req.user.id, action: 'admin.user.update', entity: 'user', entityId: current.id, details: { email, role, status } });
  ok(res, await adminUser(current.id));
});
app.delete('/api/admin/users/:id', authRequired, requireRoles('super_admin'), async (req, res) => {
  const current = await one('SELECT * FROM users WHERE id = ?', [req.params.id]);
  if (!current) return fail(res, 404, 'User not found');
  if (current.id === req.user.id) return fail(res, 400, 'You cannot delete your own account');
  if (current.role === 'super_admin') {
    const others = (await one(`SELECT COUNT(*) AS c FROM users WHERE role = 'super_admin' AND id != ?`, [current.id]))?.c || 0;
    if (!others) return fail(res, 400, 'Keep at least one super admin');
  }
  await run('DELETE FROM memberships WHERE user_id = ?', [current.id]);
  await run('DELETE FROM notifications WHERE user_id = ?', [current.id]);
  await run('DELETE FROM password_resets WHERE user_id = ?', [current.id]);
  await run('UPDATE volunteers SET user_id = NULL WHERE user_id = ?', [current.id]);
  await run('DELETE FROM users WHERE id = ?', [current.id]);
  await audit({ actorId: req.user.id, action: 'admin.user.delete', entity: 'user', entityId: current.id, details: { email: current.email } });
  ok(res, { deleted: true });
});
app.get('/api/admin/organizations', authRequired, requireRoles('super_admin', 'government'), async (_req, res) => {
  ok(res, await many(`SELECT o.*, p.name_ar AS plan_name_ar, p.name_en AS plan_name, p.name_en AS plan_name_en,
                (SELECT COUNT(*) FROM users u WHERE u.organization_id = o.id) AS user_count,
                (SELECT COUNT(*) FROM projects pr WHERE pr.organization_id = o.id) AS project_count,
                (SELECT u.email FROM users u WHERE u.organization_id = o.id AND u.role = 'org_admin' ORDER BY u.created_at LIMIT 1) AS admin_email,
                (SELECT u.first_name FROM users u WHERE u.organization_id = o.id AND u.role = 'org_admin' ORDER BY u.created_at LIMIT 1) AS admin_first_name,
                (SELECT u.last_name FROM users u WHERE u.organization_id = o.id AND u.role = 'org_admin' ORDER BY u.created_at LIMIT 1) AS admin_last_name
                FROM organizations o LEFT JOIN plans p ON p.id = o.plan_id
                ORDER BY CASE WHEN o.admin_new THEN 0 ELSE 1 END, CASE o.status WHEN 'pending' THEN 0 WHEN 'info_requested' THEN 1 ELSE 2 END, o.created_at DESC`));
});
app.get('/api/admin/organizations/:id', authRequired, requireRoles('super_admin', 'government'), async (req, res) => {
  const org = await one(`SELECT o.*, p.name_ar AS plan_name_ar, p.name_en AS plan_name FROM organizations o LEFT JOIN plans p ON p.id = o.plan_id WHERE o.id = ?`, [req.params.id]);
  if (!org) return fail(res, 404, 'Organisation not found');
  if (org.admin_new) await run(`UPDATE organizations SET admin_new = FALSE WHERE id = ?`, [org.id]);
  ok(res, {
    ...org,
    users: await many(`SELECT id, email, first_name, last_name, role, status FROM users WHERE organization_id = ? ORDER BY created_at DESC`, [org.id]),
    projects: await many(`SELECT id, name_ar, name_en, status, budget_sar, city FROM projects WHERE organization_id = ? ORDER BY created_at DESC`, [org.id]),
    subscription: await one('SELECT * FROM subscriptions WHERE organization_id = ? ORDER BY starts_at DESC', [org.id]),
    emails: await many(`SELECT id, to_email, subject, status, error, created_at, sent_at FROM outbound_emails WHERE related_type = 'organization' AND related_id = ? ORDER BY created_at DESC`, [org.id]),
    history: await organisationHistory(org.id)
  });
});
app.post('/api/admin/organizations', authRequired, requireRoles('super_admin'), async (req, res) => {
  const { name_ar, name_en, type, cr_number, city, email, phone, plan_id, status, admin_email, admin_password, admin_first_name, admin_last_name } = req.body || {};
  if (!name_ar && !name_en) return fail(res, 400, 'Organisation name is required');
  if (plan_id && !await one('SELECT id FROM plans WHERE id = ?', [plan_id])) return fail(res, 400, 'Plan not found');
  if (email && await emailTaken(email)) return fail(res, 409, 'Email already registered');
  if (admin_email) {
    if (!admin_password || String(admin_password).length < 10) return fail(res, 400, 'Admin password must be at least 10 characters');
    if (normalizeEmail(admin_email) !== normalizeEmail(email) && await emailTaken(admin_email)) return fail(res, 409, 'Email already registered');
  }
  const orgId = id('org');
  const t = now();
  const plan = plan_id || 'plan_basic';
  await run(`INSERT INTO organizations (id, name_ar, name_en, type, cr_number, city, email, phone, status, plan_id, trial_ends_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [orgId, name_ar || name_en, name_en || name_ar, type || 'nonprofit', cr_number || '', city || '', email || '', phone || '', status === 'suspended' ? 'suspended' : 'active', plan, new Date(Date.now() + 14 * 86400000).toISOString(), t]);
  await run(`INSERT INTO subscriptions (id, organization_id, plan_id, status, starts_at, ends_at) VALUES (?, ?, ?, 'trial', ?, ?)`,
    [id('sub'), orgId, plan, t, new Date(Date.now() + 14 * 86400000).toISOString()]);
  if (admin_email) {
    const userId = id('usr');
    await run(`INSERT INTO users (id, email, password_hash, first_name, last_name, role, organization_id, status, created_at)
         VALUES (?, ?, ?, ?, ?, 'org_admin', ?, 'active', ?)`,
      [userId, String(admin_email).trim().toLowerCase(), hashPassword(admin_password), admin_first_name || 'Admin', admin_last_name || 'User', orgId, t]);
    await run(`INSERT INTO memberships (id, user_id, organization_id, role, permissions_json, status) VALUES (?, ?, ?, 'org_admin', '["*"]', 'active')`,
      [id('mem'), userId, orgId]);
  }
  await recordOrgEvent({ organizationId: orgId, kind: 'created', actorRole: 'admin', actorId: req.user.id });
  await audit({ actorId: req.user.id, organizationId: orgId, action: 'admin.organization.create', entity: 'organization', entityId: orgId });
  ok(res, await one('SELECT * FROM organizations WHERE id = ?', [orgId]));
});
app.patch('/api/admin/organizations/:id', authRequired, requireRoles('super_admin'), async (req, res) => {
  const current = await one('SELECT * FROM organizations WHERE id = ?', [req.params.id]);
  if (!current) return fail(res, 404, 'Organisation not found');
  const { status, plan_id, name_ar, name_en, type, cr_number, city, email, phone, sector, admin_first_name, admin_last_name, admin_email } = req.body || {};
  if (plan_id && !await one('SELECT id FROM plans WHERE id = ?', [plan_id])) return fail(res, 400, 'Plan not found');
  const allowedStatus = ['pending', 'info_requested', 'active', 'suspended', 'archived', 'rejected'];
  if (status && !allowedStatus.includes(status)) return fail(res, 400, 'Invalid status');
  const suspending = status === 'suspended' && current.status !== 'suspended';
  const activating = status === 'active' && current.status === 'suspended';
  const statusReason = String(req.body?.reason || req.body?.note || '').trim();
  if (suspending && !statusReason) return fail(res, 400, 'Suspension comment is required');
  if (activating && !statusReason) return fail(res, 400, 'Activation comment is required');
  if (email && await emailTaken(email, { organizationId: current.id })) return fail(res, 409, 'Email already registered');
  await run(`UPDATE organizations SET
        status = COALESCE(?, status), plan_id = COALESCE(?, plan_id), name_ar = COALESCE(?, name_ar), name_en = COALESCE(?, name_en),
        type = COALESCE(?, type), cr_number = COALESCE(?, cr_number), city = COALESCE(?, city), email = COALESCE(?, email), phone = COALESCE(?, phone),
        sector = COALESCE(?, sector), updated_at = ?
       WHERE id = ?`,
    [status || null, plan_id || null, name_ar || null, name_en || null, type || null, cr_number ?? null, city ?? null, email ?? null, phone ?? null, sector ?? null, now(), current.id]);
  if (plan_id) await run('UPDATE subscriptions SET plan_id = ? WHERE organization_id = ?', [plan_id, current.id]);
  const admin = await one(`SELECT * FROM users WHERE organization_id = ? AND role = 'org_admin' ORDER BY created_at LIMIT 1`, [current.id]);
  if (admin && (admin_first_name || admin_last_name || admin_email)) {
    if (admin_email && await emailTaken(admin_email, { userId: admin.id, organizationId: current.id })) {
      return fail(res, 409, 'Email already registered');
    }
    await run(`UPDATE users SET first_name = COALESCE(?, first_name), last_name = COALESCE(?, last_name), email = COALESCE(?, email) WHERE id = ?`,
      [admin_first_name || null, admin_last_name || null, admin_email ? String(admin_email).trim().toLowerCase() : null, admin.id]);
  }
  if (status === 'active') {
    await run(`UPDATE users SET status = 'active' WHERE organization_id = ?`, [current.id]);
    await run(`UPDATE memberships SET status = 'active' WHERE organization_id = ?`, [current.id]);
  }
  if (suspending) await suspendOrganisation(current, statusReason, req.user.id);
  if (activating) await activateOrganisation(current, statusReason, req.user.id);
  else if (!suspending) await recordOrgEvent({ organizationId: current.id, kind: 'updated', actorRole: 'admin', actorId: req.user.id });
  await audit({ actorId: req.user.id, organizationId: current.id, action: 'admin.organization.update', entity: 'organization', entityId: current.id, details: req.body });
  ok(res, await one('SELECT * FROM organizations WHERE id = ?', [current.id]));
});

app.post('/api/admin/organizations/:id/approve', authRequired, requireRoles('super_admin'), async (req, res) => {
  const org = await one('SELECT * FROM organizations WHERE id = ?', [req.params.id]);
  if (!org) return fail(res, 404, 'Organisation not found');
  await run(`UPDATE organizations SET status = 'active', admin_new = FALSE, review_note = ?, reviewed_at = ?, reviewed_by = ?, info_token = NULL, updated_at = ? WHERE id = ?`,
    [req.body?.note || null, now(), req.user.id, now(), org.id]);
  await run(`UPDATE users SET status = 'active' WHERE organization_id = ?`, [org.id]);
  await run(`UPDATE memberships SET status = 'active' WHERE organization_id = ?`, [org.id]);
  const locale = await organisationLocale(org);
  const approvedMail = organisationApprovedEmail({
    orgName: locale === 'en' ? (org.name_en || org.name_ar) : (org.name_ar || org.name_en),
    loginUrl: appUrl('/login'),
    locale
  });
  for (const to of await organisationRecipients(org)) {
    await sendMail({
      to,
      subject: approvedMail.subject,
      body: approvedMail.text,
      html: approvedMail.html,
      relatedType: 'organization',
      relatedId: org.id
    });
  }
  await recordOrgEvent({ organizationId: org.id, kind: 'approved', actorRole: 'admin', actorId: req.user.id, message: req.body?.note || null });
  await audit({ actorId: req.user.id, organizationId: org.id, action: 'admin.organization.approve', entity: 'organization', entityId: org.id });
  ok(res, await one('SELECT * FROM organizations WHERE id = ?', [org.id]));
});

async function suspendOrganisation(org, reason, actorId) {
  await run(`UPDATE organizations SET status = 'suspended', review_note = ?, reviewed_at = ?, reviewed_by = ?, updated_at = ? WHERE id = ?`,
    [reason, now(), actorId, now(), org.id]);
  await run(`UPDATE users SET status = 'inactive' WHERE organization_id = ? AND status = 'active'`, [org.id]);
  await run(`UPDATE memberships SET status = 'suspended' WHERE organization_id = ? AND status = 'active'`, [org.id]);
  const locale = await organisationLocale(org);
  const suspendedMail = organisationSuspendedEmail({
    orgName: locale === 'en' ? (org.name_en || org.name_ar) : (org.name_ar || org.name_en),
    reason,
    locale
  });
  const mail = [];
  for (const to of await organisationRecipients(org)) {
    mail.push(await sendMail({
      to,
      subject: suspendedMail.subject,
      body: suspendedMail.text,
      html: suspendedMail.html,
      relatedType: 'organization',
      relatedId: org.id
    }));
  }
  const users = await many(`SELECT id FROM users WHERE organization_id = ?`, [org.id]);
  for (const user of users) await notify(user.id, locale === 'en' ? 'Organisation account suspended' : 'تم إيقاف حساب الجهة', reason, '/login');
  await recordOrgEvent({ organizationId: org.id, kind: 'suspended', actorRole: 'admin', actorId, message: reason });
  return mail;
}

async function activateOrganisation(org, reason, actorId) {
  await run(`UPDATE organizations SET status = 'active', review_note = ?, reviewed_at = ?, reviewed_by = ?, updated_at = ? WHERE id = ?`,
    [reason, now(), actorId, now(), org.id]);
  await run(`UPDATE users SET status = 'active' WHERE organization_id = ?`, [org.id]);
  await run(`UPDATE memberships SET status = 'active' WHERE organization_id = ?`, [org.id]);
  const locale = await organisationLocale(org);
  const activatedMail = organisationActivatedEmail({
    orgName: locale === 'en' ? (org.name_en || org.name_ar) : (org.name_ar || org.name_en),
    reason,
    loginUrl: appUrl('/login'),
    locale
  });
  const mail = [];
  for (const to of await organisationRecipients(org)) {
    mail.push(await sendMail({
      to,
      subject: activatedMail.subject,
      body: activatedMail.text,
      html: activatedMail.html,
      relatedType: 'organization',
      relatedId: org.id
    }));
  }
  const users = await many(`SELECT id FROM users WHERE organization_id = ?`, [org.id]);
  for (const user of users) await notify(user.id, locale === 'en' ? 'Organisation account activated' : 'تم تفعيل حساب الجهة', reason, '/login');
  await recordOrgEvent({ organizationId: org.id, kind: 'activated', actorRole: 'admin', actorId, message: reason });
  return mail;
}

app.post('/api/admin/organizations/:id/activate', authRequired, requireRoles('super_admin'), async (req, res) => {
  const org = await one('SELECT * FROM organizations WHERE id = ?', [req.params.id]);
  if (!org) return fail(res, 404, 'Organisation not found');
  if (org.status !== 'suspended') return fail(res, 400, 'Only a suspended organisation can be activated');
  const reason = String(req.body?.reason || req.body?.note || '').trim();
  if (!reason) return fail(res, 400, 'Activation comment is required');
  const mail = await activateOrganisation(org, reason, req.user.id);
  await audit({ actorId: req.user.id, organizationId: org.id, action: 'admin.organization.activate', entity: 'organization', entityId: org.id, details: { reason } });
  ok(res, { ...(await one('SELECT * FROM organizations WHERE id = ?', [org.id])), mail });
});

app.post('/api/admin/organizations/:id/suspend', authRequired, requireRoles('super_admin'), async (req, res) => {
  const org = await one('SELECT * FROM organizations WHERE id = ?', [req.params.id]);
  if (!org) return fail(res, 404, 'Organisation not found');
  if (org.status !== 'active') return fail(res, 400, 'Only an active organisation can be suspended');
  const reason = String(req.body?.reason || req.body?.note || '').trim();
  if (!reason) return fail(res, 400, 'Suspension comment is required');
  const mail = await suspendOrganisation(org, reason, req.user.id);
  await audit({ actorId: req.user.id, organizationId: org.id, action: 'admin.organization.suspend', entity: 'organization', entityId: org.id, details: { reason } });
  ok(res, { ...(await one('SELECT * FROM organizations WHERE id = ?', [org.id])), mail });
});

app.post('/api/admin/organizations/:id/reject', authRequired, requireRoles('super_admin'), async (req, res) => {
  const org = await one('SELECT * FROM organizations WHERE id = ?', [req.params.id]);
  if (!org) return fail(res, 404, 'Organisation not found');
  const reason = String(req.body?.reason || '').trim();
  if (!reason) return fail(res, 400, 'Rejection reason is required');
  await run(`UPDATE organizations SET status = 'rejected', admin_new = FALSE, review_note = ?, reviewed_at = ?, reviewed_by = ?, info_token = NULL, updated_at = ? WHERE id = ?`,
    [reason, now(), req.user.id, now(), org.id]);
  await run(`UPDATE users SET status = 'inactive' WHERE organization_id = ?`, [org.id]);
  const locale = await organisationLocale(org);
  const rejectedMail = organisationRejectedEmail({
    orgName: locale === 'en' ? (org.name_en || org.name_ar) : (org.name_ar || org.name_en),
    reason,
    locale
  });
  for (const to of await organisationRecipients(org)) {
    await sendMail({
      to,
      subject: rejectedMail.subject,
      body: rejectedMail.text,
      html: rejectedMail.html,
      relatedType: 'organization',
      relatedId: org.id
    });
  }
  await recordOrgEvent({ organizationId: org.id, kind: 'rejected', actorRole: 'admin', actorId: req.user.id, message: reason });
  await audit({ actorId: req.user.id, organizationId: org.id, action: 'admin.organization.reject', entity: 'organization', entityId: org.id, details: { reason } });
  ok(res, await one('SELECT * FROM organizations WHERE id = ?', [org.id]));
});

app.post('/api/admin/organizations/:id/request-info', authRequired, requireRoles('super_admin'), async (req, res) => {
  const org = await one('SELECT * FROM organizations WHERE id = ?', [req.params.id]);
  if (!org) return fail(res, 404, 'Organisation not found');
  if (!['pending', 'info_requested'].includes(org.status)) return fail(res, 400, 'Information can be requested only while the organisation is under review');
  const message = String(req.body?.message || '').trim();
  if (!message) return fail(res, 400, 'Describe the information required');
  const recipients = await organisationRecipients(org);
  if (!recipients.length) return fail(res, 400, 'This organisation has no email address to send the request to');
  const token = org.status === 'info_requested' && org.info_token ? org.info_token : id('inf');
  await run(`UPDATE organizations SET status = 'info_requested', admin_new = FALSE, info_request = ?, info_token = ?, reviewed_at = ?, reviewed_by = ?, updated_at = ? WHERE id = ?`,
    [message, token, now(), req.user.id, now(), org.id]);
  const locale = await organisationLocale(org);
  const infoMail = organisationInfoRequestEmail({
    orgName: locale === 'en' ? (org.name_en || org.name_ar) : (org.name_ar || org.name_en),
    message,
    completeUrl: appUrl(`/signup/complete?token=${token}`),
    locale
  });
  const mail = [];
  for (const to of recipients) {
    mail.push(await sendMail({
      to,
      subject: infoMail.subject,
      body: infoMail.text,
      html: infoMail.html,
      relatedType: 'organization',
      relatedId: org.id
    }));
  }
  await recordOrgEvent({ organizationId: org.id, kind: 'request_info', actorRole: 'admin', actorId: req.user.id, message });
  await audit({ actorId: req.user.id, organizationId: org.id, action: 'admin.organization.request_info', entity: 'organization', entityId: org.id, details: { message } });
  const updated = await one('SELECT * FROM organizations WHERE id = ?', [org.id]);
  ok(res, { ...updated, mail, history: await organisationHistory(org.id) });
});

app.get('/api/admin/emails/:id', authRequired, requireRoles('super_admin'), async (req, res) => {
  const mail = await one(`SELECT id, to_email, subject, body, html, status, error, created_at, sent_at FROM outbound_emails WHERE id = ?`, [req.params.id]);
  if (!mail) return fail(res, 404, 'Email not found');
  if (mail.html) {
    mail.html = mail.html.replace(/<tr>\s*<td[^>]*>\s*<a[^>]*>\s*(?:Open admin review|فتح لوحة الإدارة)\s*<\/a>[\s\S]*?<\/td>\s*<\/tr>/i, '');
  }
  ok(res, mail);
});

app.get('/api/public/org-info/:token', async (req, res) => {
  const org = await one(`SELECT id, name_ar, name_en, email, status, info_request FROM organizations WHERE info_token = ?`, [req.params.token]);
  if (!org || org.status !== 'info_requested') return fail(res, 404, 'This information request is no longer available');
  const history = await organisationHistory(org.id);
  ok(res, { ...org, messages: organisationConversation(history) });
});

app.post('/api/public/org-info/:token', async (req, res) => {
  const org = await one(`SELECT * FROM organizations WHERE info_token = ?`, [req.params.token]);
  if (!org || org.status !== 'info_requested') return fail(res, 404, 'This information request is no longer available');
  const response = String(req.body?.response || '').trim();
  if (!response) return fail(res, 400, 'Enter the requested information');
  await run(`UPDATE organizations SET status = 'pending', admin_new = TRUE, info_response = ?, phone = COALESCE(?, phone), city = COALESCE(?, city), cr_number = COALESCE(?, cr_number), updated_at = ? WHERE id = ?`,
    [response, req.body?.phone || null, req.body?.city || null, req.body?.cr_number || null, now(), org.id]);
  await recordOrgEvent({ organizationId: org.id, kind: 'info_response', actorRole: 'org', actorName: org.name_en || org.name_ar, message: response });
  await run(`UPDATE users SET status = 'pending' WHERE organization_id = ? AND status <> 'active'`, [org.id]);
  const locale = explicitLocale(req);
  if (locale) await run(`UPDATE users SET locale = ? WHERE organization_id = ?`, [locale, org.id]);
  await notifyAdmins('رد جهة على طلب معلومات', `${org.name_ar} · ${org.email}`, `/admin/organizations?tab=pending&org=${org.id}`, {
    kind: 'info',
    name: org.name_en || org.name_ar,
    email: org.email,
    details: response,
    relatedType: 'organization',
    relatedId: org.id
  });
  ok(res, { submitted: true });
});
app.delete('/api/admin/organizations/:id', authRequired, requireRoles('super_admin'), async (req, res) => {
  const current = await one('SELECT * FROM organizations WHERE id = ?', [req.params.id]);
  if (!current) return fail(res, 404, 'Organisation not found');
  const projects = (await one('SELECT COUNT(*) AS c FROM projects WHERE organization_id = ?', [current.id]))?.c || 0;
  if (projects) return fail(res, 400, 'This organisation has projects. Suspend it instead of deleting.');
  const members = await many('SELECT id FROM users WHERE organization_id = ?', [current.id]);
  for (const member of members) {
    await run('DELETE FROM memberships WHERE user_id = ?', [member.id]);
    await run('UPDATE users SET organization_id = NULL WHERE id = ?', [member.id]);
  }
  await run('DELETE FROM memberships WHERE organization_id = ?', [current.id]);
  await run('DELETE FROM subscriptions WHERE organization_id = ?', [current.id]);
  await run('DELETE FROM organization_events WHERE organization_id = ?', [current.id]);
  await run('DELETE FROM organizations WHERE id = ?', [current.id]);
  await audit({ actorId: req.user.id, action: 'admin.organization.delete', entity: 'organization', entityId: current.id });
  ok(res, { deleted: true });
});
app.get('/api/admin/providers', authRequired, requireRoles('super_admin'), async (_req, res) => {
  ok(res, await many(`SELECT p.*,
    (SELECT COUNT(*) FROM users u WHERE u.provider_id = p.id) AS user_count,
    (SELECT COUNT(*) FROM bids b WHERE b.provider_id = p.id) AS bid_count,
    (SELECT COUNT(*) FROM provider_licenses l WHERE l.provider_id = p.id) AS license_count,
    (SELECT GROUP_CONCAT(s.name_ar) FROM provider_sectors ps JOIN sectors s ON s.id = ps.sector_id WHERE ps.provider_id = p.id) AS sectors_ar,
    (SELECT GROUP_CONCAT(s.name_en) FROM provider_sectors ps JOIN sectors s ON s.id = ps.sector_id WHERE ps.provider_id = p.id) AS sectors_en,
    (SELECT GROUP_CONCAT(r.name_ar) FROM provider_regions pr JOIN regions r ON r.id = pr.region_id WHERE pr.provider_id = p.id) AS regions_ar,
    (SELECT GROUP_CONCAT(r.name_en) FROM provider_regions pr JOIN regions r ON r.id = pr.region_id WHERE pr.provider_id = p.id) AS regions_en,
    (SELECT u.first_name FROM users u WHERE u.provider_id = p.id ORDER BY u.created_at LIMIT 1) AS contact_first_name,
    (SELECT u.last_name FROM users u WHERE u.provider_id = p.id ORDER BY u.created_at LIMIT 1) AS contact_last_name
    FROM providers p ORDER BY CASE WHEN p.admin_new THEN 0 ELSE 1 END,
      CASE p.verification_status WHEN 'pending' THEN 0 WHEN 'info_requested' THEN 1 ELSE 2 END, p.created_at DESC`));
});
app.get('/api/admin/providers/:id', authRequired, requireRoles('super_admin'), async (req, res) => {
  const provider = await one('SELECT * FROM providers WHERE id = ?', [req.params.id]);
  if (!provider) return fail(res, 404, 'Provider not found');
  if (provider.admin_new) await run(`UPDATE providers SET admin_new = FALSE WHERE id = ?`, [provider.id]);
  ok(res, {
    ...provider,
    licenses: await many('SELECT * FROM provider_licenses WHERE provider_id = ?', [provider.id]),
    sectors: await many(`SELECT s.* FROM provider_sectors ps JOIN sectors s ON s.id = ps.sector_id WHERE ps.provider_id = ?`, [provider.id]),
    regions: await many(`SELECT r.* FROM provider_regions pr JOIN regions r ON r.id = pr.region_id WHERE pr.provider_id = ?`, [provider.id]),
    users: await many('SELECT id, email, first_name, last_name, phone, status FROM users WHERE provider_id = ?', [provider.id]),
    bids: await many('SELECT id, tender_id, amount_sar, status, submitted_at FROM bids WHERE provider_id = ? ORDER BY submitted_at DESC', [provider.id]),
    contracts: await many('SELECT id, title, status, value_sar FROM contracts WHERE provider_id = ?', [provider.id]),
    emails: await many(`SELECT id, to_email, subject, status, error, created_at, sent_at FROM outbound_emails WHERE related_type = 'provider' AND related_id = ? ORDER BY created_at DESC`, [provider.id]),
    history: await providerHistory(provider.id)
  });
});
app.post('/api/admin/providers', authRequired, requireRoles('super_admin'), async (req, res) => {
  const { name_ar, name_en, cr_number, city, email, phone, bio_ar, bio_en, verification_status, user_email, user_password, first_name, last_name, sectors = [], regions = [], nationwide, license_title, license_no, license_expires } = req.body || {};
  if (!name_ar && !name_en) return fail(res, 400, 'Provider name is required');
  if (!cr_number) return fail(res, 400, 'Commercial registration is required');
  if (!Array.isArray(sectors) || !sectors.length) return fail(res, 400, 'Choose at least one sector');
  if (!nationwide && (!Array.isArray(regions) || !regions.length)) return fail(res, 400, 'Choose at least one region');
  if (email && await emailTaken(email)) return fail(res, 409, 'Email already registered');
  if (user_email) {
    if (!user_password || String(user_password).length < 10) return fail(res, 400, 'Password must be at least 10 characters');
    if (normalizeEmail(user_email) !== normalizeEmail(email) && await emailTaken(user_email)) return fail(res, 409, 'Email already registered');
  }
  const providerId = id('prv');
  const t = now();
  const status = ['verified', 'rejected', 'pending'].includes(verification_status) ? verification_status : 'pending';
  await run(`INSERT INTO providers (id, name_ar, name_en, cr_number, city, email, phone, bio_ar, bio_en, verification_status, nationwide, verified_at, verified_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [providerId, name_ar || name_en, name_en || name_ar, cr_number, city || '', email || '', phone || '', bio_ar || '', bio_en || '', status, Boolean(nationwide), status === 'verified' ? t : null, status === 'verified' ? req.user.id : null, t]);
  await attachProviderCoverage(providerId, sectors, regions, Boolean(nationwide));
  if (user_email) {
    await run(`INSERT INTO users (id, email, password_hash, first_name, last_name, phone, role, provider_id, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 'provider', ?, 'active', ?)`,
      [id('usr'), String(user_email).trim().toLowerCase(), hashPassword(user_password), first_name || name_en || name_ar, last_name || 'Provider', phone || '', providerId, t]);
  }
  if (String(license_title || '').trim()) {
    await run(`INSERT INTO provider_licenses (id, provider_id, title, license_no, expires_at, status, created_at)
         VALUES (?, ?, ?, ?, ?, 'submitted', ?)`,
      [id('lic'), providerId, String(license_title).trim(), license_no || '', license_expires || null, t]);
  }
  await audit({ actorId: req.user.id, action: 'admin.provider.create', entity: 'provider', entityId: providerId });
  ok(res, await one('SELECT * FROM providers WHERE id = ?', [providerId]));
});
app.patch('/api/admin/providers/:id', authRequired, requireRoles('super_admin'), async (req, res) => {
  const current = await one('SELECT * FROM providers WHERE id = ?', [req.params.id]);
  if (!current) return fail(res, 404, 'Provider not found');
  const { name_ar, name_en, cr_number, city, email, phone, bio_ar, bio_en, verification_status, rejection_reason, sectors, regions, nationwide, user_id, first_name, last_name, user_email } = req.body || {};
  if (Array.isArray(sectors) && !sectors.length) return fail(res, 400, 'Choose at least one sector');
  if (!nationwide && Array.isArray(regions) && !regions.length) return fail(res, 400, 'Choose at least one region');
  const status = verification_status && ['verified', 'rejected', 'pending', 'info_requested', 'suspended'].includes(verification_status) ? verification_status : null;
  if (email && await emailTaken(email, { providerId: current.id })) return fail(res, 409, 'Email already registered');
  await run(`UPDATE providers SET
        name_ar = COALESCE(?, name_ar), name_en = COALESCE(?, name_en), cr_number = COALESCE(?, cr_number),
        city = COALESCE(?, city), email = COALESCE(?, email), phone = COALESCE(?, phone),
        bio_ar = COALESCE(?, bio_ar), bio_en = COALESCE(?, bio_en),
        verification_status = COALESCE(?, verification_status), rejection_reason = COALESCE(?, rejection_reason),
        nationwide = COALESCE(?, nationwide),
        verified_at = CASE WHEN ? = 'verified' THEN ? ELSE verified_at END,
        verified_by = CASE WHEN ? = 'verified' THEN ? ELSE verified_by END
       WHERE id = ?`,
    [name_ar || null, name_en || null, cr_number || null, city ?? null, email ?? null, phone ?? null, bio_ar ?? null, bio_en ?? null,
      status, rejection_reason ?? null, nationwide == null ? null : Boolean(nationwide), status, now(), status, req.user.id, current.id]);
  if (Array.isArray(sectors) || Array.isArray(regions) || nationwide != null) {
    await run('DELETE FROM provider_sectors WHERE provider_id = ?', [current.id]);
    await run('DELETE FROM provider_regions WHERE provider_id = ?', [current.id]);
    await attachProviderCoverage(current.id, Array.isArray(sectors) ? sectors : [], Array.isArray(regions) ? regions : [], Boolean(nationwide ?? current.nationwide));
  }
  if (user_id) {
    const account = await one('SELECT * FROM users WHERE id = ? AND provider_id = ?', [user_id, current.id]);
    if (account) {
      const nextEmail = user_email ? String(user_email).trim().toLowerCase() : account.email;
      if (nextEmail !== account.email && await emailTaken(nextEmail, { userId: account.id, providerId: current.id })) {
        return fail(res, 409, 'Email already registered');
      }
      await run(`UPDATE users SET first_name = COALESCE(?, first_name), last_name = COALESCE(?, last_name), email = ?, phone = COALESCE(?, phone) WHERE id = ?`,
        [first_name || null, last_name || null, nextEmail, phone ?? null, account.id]);
    }
  }
  await audit({ actorId: req.user.id, action: 'admin.provider.update', entity: 'provider', entityId: current.id, details: req.body });
  ok(res, await one('SELECT * FROM providers WHERE id = ?', [current.id]));
});
async function mailProviderUsers(provider, buildMail) {
  const users = await many(`SELECT email, locale FROM users WHERE provider_id = ? AND email IS NOT NULL`, [provider.id]);
  const locale = users[0]?.locale || 'ar';
  const mail = buildMail(locale);
  const recipients = [...new Set([provider.email, ...users.map((user) => user.email)].filter(Boolean).map((email) => String(email).trim().toLowerCase()))];
  const results = [];
  for (const to of recipients) {
    results.push(await sendMail({
      to,
      subject: mail.subject,
      body: mail.text,
      html: mail.html,
      relatedType: 'provider',
      relatedId: provider.id
    }));
  }
  return results;
}

app.post('/api/admin/providers/:id/verify', authRequired, requireRoles('super_admin'), async (req, res) => {
  const provider = await one('SELECT * FROM providers WHERE id = ?', [req.params.id]);
  if (!provider) return fail(res, 404, 'Provider not found');
  const status = req.body?.status === 'rejected' ? 'rejected' : 'verified';
  const reason = String(req.body?.reason || '').trim();
  if (status === 'rejected' && !reason) return fail(res, 400, 'Rejection reason is required');
  const licenses = await many('SELECT * FROM provider_licenses WHERE provider_id = ?', [provider.id]);
  if (status === 'verified' && !licenses.length) return fail(res, 400, 'This provider has not submitted licences yet');
  if (status === 'verified' && licenses.every((lic) => lic.status === 'rejected')) {
    return fail(res, 400, 'All submitted licences were rejected');
  }
  await run(`UPDATE providers SET verification_status = ?, admin_new = FALSE, verified_at = ?, verified_by = ?, rejection_reason = ?, review_note = ?, reviewed_at = ?, reviewed_by = ?, info_token = NULL WHERE id = ?`,
    [status, status === 'verified' ? now() : null, req.user.id, status === 'rejected' ? reason : null, reason || null, now(), req.user.id, provider.id]);
  if (status === 'verified') {
    await run(`UPDATE provider_licenses SET status = 'verified', review_note = COALESCE(review_note, ?) WHERE provider_id = ? AND status <> 'rejected'`,
      ['Verified with provider registration', provider.id]);
    await run(`UPDATE users SET status = 'active' WHERE provider_id = ?`, [provider.id]);
  }
  if (status === 'rejected') {
    await run(`UPDATE users SET status = 'inactive' WHERE provider_id = ?`, [provider.id]);
  }
  const providerUsers = await many('SELECT id FROM users WHERE provider_id = ?', [provider.id]);
  for (const u of providerUsers) {
    await notify(
      u.id,
      status === 'verified' ? 'تم توثيق منشأتك' : 'رُفض طلب التوثيق',
      status === 'verified' ? 'يمكنك الآن تسجيل الدخول واستلام المنافسات المطابقة وتقديم العروض.' : reason,
      status === 'verified' ? '/login' : '/login'
    );
  }
  if (status === 'verified') {
    await mailProviderUsers(provider, (locale) => providerApprovedEmail({
      providerName: locale === 'en' ? (provider.name_en || provider.name_ar) : (provider.name_ar || provider.name_en),
      loginUrl: appUrl('/login'),
      locale
    }));
  }
  if (status === 'rejected') {
    await mailProviderUsers(provider, (locale) => providerRejectedEmail({
      providerName: provider.name_en || provider.name_ar,
      reason,
      locale,
      actionUrl: appUrl('/login')
    }));
  }
  await recordProviderEvent({
    providerId: provider.id,
    kind: status === 'verified' ? 'approved' : 'rejected',
    actorRole: 'admin',
    actorId: req.user.id,
    message: reason || null
  });
  await audit({ actorId: req.user.id, action: `provider.${status}`, entity: 'provider', entityId: provider.id, details: { reason: reason || null } });
  ok(res, await providerOnboardingPayload(provider.id));
});

app.post('/api/admin/providers/:id/suspend', authRequired, requireRoles('super_admin'), async (req, res) => {
  const provider = await one('SELECT * FROM providers WHERE id = ?', [req.params.id]);
  if (!provider) return fail(res, 404, 'Provider not found');
  if (provider.verification_status !== 'verified') return fail(res, 400, 'Only a verified provider can be suspended');
  const reason = String(req.body?.reason || '').trim();
  if (!reason) return fail(res, 400, 'Suspension reason is required');
  await run(`UPDATE providers SET verification_status = 'suspended', review_note = ?, reviewed_at = ?, reviewed_by = ? WHERE id = ?`,
    [reason, now(), req.user.id, provider.id]);
  await run(`UPDATE users SET status = 'inactive' WHERE provider_id = ? AND status = 'active'`, [provider.id]);
  const users = await many('SELECT id FROM users WHERE provider_id = ?', [provider.id]);
  for (const user of users) await notify(user.id, 'تم إيقاف حساب مزوّد الخدمة', reason, '/login');
  await recordProviderEvent({ providerId: provider.id, kind: 'suspended', actorRole: 'admin', actorId: req.user.id, message: reason });
  await audit({ actorId: req.user.id, action: 'provider.suspended', entity: 'provider', entityId: provider.id, details: { reason } });
  ok(res, await one('SELECT * FROM providers WHERE id = ?', [provider.id]));
});

app.post('/api/admin/providers/:id/activate', authRequired, requireRoles('super_admin'), async (req, res) => {
  const provider = await one('SELECT * FROM providers WHERE id = ?', [req.params.id]);
  if (!provider) return fail(res, 404, 'Provider not found');
  if (provider.verification_status !== 'suspended') return fail(res, 400, 'Only a suspended provider can be activated');
  const note = String(req.body?.note || req.body?.reason || '').trim();
  await run(`UPDATE providers SET verification_status = 'verified', review_note = ?, reviewed_at = ?, reviewed_by = ? WHERE id = ?`,
    [note || null, now(), req.user.id, provider.id]);
  await run(`UPDATE users SET status = 'active' WHERE provider_id = ?`, [provider.id]);
  const users = await many('SELECT id FROM users WHERE provider_id = ?', [provider.id]);
  for (const user of users) await notify(user.id, 'تم تفعيل حساب مزوّد الخدمة', note || 'يمكنك تسجيل الدخول مرة أخرى.', '/login');
  await recordProviderEvent({ providerId: provider.id, kind: 'activated', actorRole: 'admin', actorId: req.user.id, message: note || null });
  await audit({ actorId: req.user.id, action: 'provider.activated', entity: 'provider', entityId: provider.id, details: { note: note || null } });
  ok(res, await one('SELECT * FROM providers WHERE id = ?', [provider.id]));
});

app.post('/api/admin/providers/:id/request-info', authRequired, requireRoles('super_admin'), async (req, res) => {
  const provider = await one('SELECT * FROM providers WHERE id = ?', [req.params.id]);
  if (!provider) return fail(res, 404, 'Provider not found');
  if (!['pending', 'info_requested'].includes(provider.verification_status)) return fail(res, 400, 'Information can be requested only while the provider is under review');
  const message = String(req.body?.message || '').trim();
  if (!message) return fail(res, 400, 'Describe the information required');
  const users = await many(`SELECT email, locale FROM users WHERE provider_id = ? AND email IS NOT NULL`, [provider.id]);
  const recipients = [...new Set([provider.email, ...users.map((user) => user.email)].filter(Boolean).map((email) => String(email).trim().toLowerCase()))];
  if (!recipients.length) return fail(res, 400, 'This provider has no email address to send the request to');
  const token = provider.verification_status === 'info_requested' && provider.info_token ? provider.info_token : id('pinf');
  await run(`UPDATE providers SET verification_status = 'info_requested', admin_new = FALSE, info_request = ?, info_token = ?, reviewed_at = ?, reviewed_by = ?, updated_at = ? WHERE id = ?`,
    [message, token, now(), req.user.id, now(), provider.id]);
  await run(`UPDATE users SET status = 'pending' WHERE provider_id = ? AND status <> 'active'`, [provider.id]);
  const locale = users[0]?.locale || provider.locale || 'ar';
  const infoMail = providerInfoRequestEmail({
    providerName: locale === 'en' ? (provider.name_en || provider.name_ar) : (provider.name_ar || provider.name_en),
    message,
    completeUrl: appUrl(`/providers/join/complete?token=${token}`),
    locale
  });
  const mail = [];
  for (const to of recipients) {
    mail.push(await sendMail({
      to,
      subject: infoMail.subject,
      body: infoMail.text,
      html: infoMail.html,
      relatedType: 'provider',
      relatedId: provider.id
    }));
  }
  await recordProviderEvent({ providerId: provider.id, kind: 'request_info', actorRole: 'admin', actorId: req.user.id, message });
  await audit({ actorId: req.user.id, action: 'admin.provider.request_info', entity: 'provider', entityId: provider.id, details: { message } });
  ok(res, { ...(await one('SELECT * FROM providers WHERE id = ?', [provider.id])), mail, history: await providerHistory(provider.id) });
});

app.get('/api/public/provider-info/:token', async (req, res) => {
  const provider = await one(`SELECT id, name_ar, name_en, email, verification_status, info_request, phone, city, cr_number FROM providers WHERE info_token = ?`, [req.params.token]);
  if (!provider || provider.verification_status !== 'info_requested') return fail(res, 404, 'This information request is no longer available');
  ok(res, {
    ...provider,
    licenses: await many('SELECT id, title, license_no, expires_at, status FROM provider_licenses WHERE provider_id = ?', [provider.id]),
    messages: await providerHistory(provider.id)
  });
});

app.post('/api/public/provider-info/:token', upload.any(), async (req, res) => {
  const provider = await one(`SELECT * FROM providers WHERE info_token = ?`, [req.params.token]);
  if (!provider || provider.verification_status !== 'info_requested') return fail(res, 404, 'This information request is no longer available');
  const response = String(req.body?.response || '').trim();
  if (!response) return fail(res, 400, 'Enter the requested information');
  await run(`UPDATE providers SET verification_status = 'pending', admin_new = TRUE, info_response = ?, phone = COALESCE(?, phone), city = COALESCE(?, city), cr_number = COALESCE(?, cr_number), updated_at = ? WHERE id = ?`,
    [response, req.body?.phone || null, req.body?.city || null, req.body?.cr_number || null, now(), provider.id]);
  const licenses = parseLicensesField(req.body?.licenses);
  const files = Array.isArray(req.files) ? req.files : [];
  for (let i = 0; i < licenses.length; i += 1) {
    const item = licenses[i];
    if (!String(item?.title || '').trim()) continue;
    const file = files.find((entry) => entry.fieldname === `license_file_${i}`);
    await run(`INSERT INTO provider_licenses (id, provider_id, title, license_no, expires_at, file_path, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 'submitted', ?)`,
      [id('lic'), provider.id, String(item.title).trim(), item.license_no || '', item.expires_at || null, file ? `/uploads/${file.filename}` : null, now()]);
  }
  await recordProviderEvent({ providerId: provider.id, kind: 'info_response', actorRole: 'provider', actorName: provider.name_en || provider.name_ar, message: response });
  await notifyAdmins('رد مزوّد على طلب معلومات', `${provider.name_ar} · ${provider.email}`, `/admin/providers/${provider.id}`, {
    kind: 'info',
    name: provider.name_en || provider.name_ar,
    email: provider.email,
    details: response,
    relatedType: 'provider',
    relatedId: provider.id
  });
  ok(res, { submitted: true });
});
app.post('/api/admin/providers/:id/licenses/:licenseId/review', authRequired, requireRoles('super_admin'), async (req, res) => {
  const license = await one('SELECT * FROM provider_licenses WHERE id = ? AND provider_id = ?', [req.params.licenseId, req.params.id]);
  if (!license) return fail(res, 404, 'Licence not found');
  const status = req.body?.status === 'rejected' ? 'rejected' : 'verified';
  const note = String(req.body?.note || req.body?.reason || '').trim();
  if (status === 'rejected' && !note) return fail(res, 400, 'Rejection reason is required');
  await run('UPDATE provider_licenses SET status = ?, review_note = ? WHERE id = ?', [status, note || null, license.id]);
  if (status === 'rejected') {
    const provider = await one('SELECT * FROM providers WHERE id = ?', [req.params.id]);
    const providerUsers = await many('SELECT id FROM users WHERE provider_id = ?', [provider.id]);
    for (const u of providerUsers) await notify(u.id, 'رُفض ترخيص', `${license.title}: ${note}`, '/provider/profile');
    await mailProviderUsers(provider, (locale) => providerRejectedEmail({
      providerName: `${provider.name_en || provider.name_ar} · ${license.title}`,
      reason: note,
      locale,
      actionUrl: appUrl('/provider/profile')
    }));
  }
  await audit({ actorId: req.user.id, action: `provider.license.${status}`, entity: 'provider_license', entityId: license.id });
  ok(res, await one('SELECT * FROM provider_licenses WHERE id = ?', [license.id]));
});
app.delete('/api/admin/providers/:id', authRequired, requireRoles('super_admin'), async (req, res) => {
  const current = await one('SELECT * FROM providers WHERE id = ?', [req.params.id]);
  if (!current) return fail(res, 404, 'Provider not found');
  const bids = (await one('SELECT COUNT(*) AS c FROM bids WHERE provider_id = ?', [current.id]))?.c || 0;
  const contracts = (await one('SELECT COUNT(*) AS c FROM contracts WHERE provider_id = ?', [current.id]))?.c || 0;
  if (bids || contracts) return fail(res, 400, 'This provider has bids or contracts. Reject or keep the record instead of deleting.');
  await run('DELETE FROM provider_licenses WHERE provider_id = ?', [current.id]);
  await run('DELETE FROM provider_sectors WHERE provider_id = ?', [current.id]);
  await run('DELETE FROM provider_regions WHERE provider_id = ?', [current.id]);
  await run('UPDATE users SET provider_id = NULL WHERE provider_id = ?', [current.id]);
  await run('DELETE FROM providers WHERE id = ?', [current.id]);
  await audit({ actorId: req.user.id, action: 'admin.provider.delete', entity: 'provider', entityId: current.id });
  ok(res, { deleted: true });
});
app.get('/api/admin/inbox', authRequired, requireRoles('super_admin'), async (req, res) => {
  if (req.query.kind) {
    return ok(res, await many('SELECT * FROM inbox_items WHERE kind = ? ORDER BY created_at DESC', [req.query.kind]));
  }
  ok(res, await many(`SELECT * FROM inbox_items WHERE kind <> 'demo' ORDER BY created_at DESC`));
});
app.get('/api/admin/inbox/:id', authRequired, requireRoles('super_admin'), async (req, res) => {
  const item = await one('SELECT * FROM inbox_items WHERE id = ?', [req.params.id]);
  if (!item) return fail(res, 404, 'Inbox item not found');
  ok(res, item);
});
app.patch('/api/admin/inbox/:id', authRequired, requireRoles('super_admin'), async (req, res) => {
  await run('UPDATE inbox_items SET status = ? WHERE id = ?', [req.body?.status || 'closed', req.params.id]);
  ok(res, await one('SELECT * FROM inbox_items WHERE id = ?', [req.params.id]));
});
app.delete('/api/admin/inbox/:id', authRequired, requireRoles('super_admin'), async (req, res) => {
  const item = await one('SELECT * FROM inbox_items WHERE id = ?', [req.params.id]);
  if (!item) return fail(res, 404, 'Inbox item not found');
  await run('DELETE FROM inbox_items WHERE id = ?', [req.params.id]);
  await audit({ actorId: req.user.id, action: 'admin.inbox.delete', entity: 'inbox', entityId: req.params.id });
  ok(res, { deleted: true });
});
app.get('/api/admin/audit', authRequired, requireRoles('super_admin'), async (_req, res) => {
  const rows = await many(
    `SELECT a.id, a.actor_id, a.organization_id, a.action, a.entity, a.entity_id, a.details_json, a.ip, a.created_at,
            u.first_name, u.last_name, u.email, u.role AS actor_role,
            o.name_ar AS org_name_ar, o.name_en AS org_name_en
     FROM audit_logs a
     LEFT JOIN users u ON u.id = a.actor_id
     LEFT JOIN organizations o ON o.id = a.organization_id
     ORDER BY a.created_at DESC`
  );
  ok(res, rows.map(presentAuditRow));
});
app.get('/api/admin/invoices', authRequired, requireRoles('super_admin'), async (req, res) => {
  ok(res, await listInvoices(req.user));
});
app.get('/api/admin/invoices/:id', authRequired, requireRoles('super_admin'), async (req, res) => {
  const result = await loadInvoice(req.user, req.params.id);
  if (result.error === 404) return fail(res, 404, 'Invoice not found');
  ok(res, result.invoice);
});
app.patch('/api/admin/invoices/:id', authRequired, requireRoles('super_admin'), async (req, res) => {
  const current = await one('SELECT * FROM invoices WHERE id = ?', [req.params.id]);
  if (!current) return fail(res, 404, 'Invoice not found');
  const status = req.body?.status;
  if (status && !['draft', 'issued', 'paid', 'overdue'].includes(status)) return fail(res, 400, 'Invalid invoice status');
  if (status === 'paid') {
    await recordInvoicePayment({
      invoice: current,
      reference: req.body?.payment_reference || current.payment_reference || current.number,
      paidAt: req.body?.paid_at || now(),
      method: req.body?.method || 'bank_transfer'
    });
    await sendInvoicePaidNotice(current.id);
  } else if (status) {
    await run('UPDATE invoices SET status = ?, paid_at = CASE WHEN ? = \'paid\' THEN ? ELSE paid_at END WHERE id = ?', [status, status, now(), current.id]);
  }
  await audit({ actorId: req.user.id, action: 'admin.invoice.update', entity: 'invoice', entityId: current.id, details: req.body });
  ok(res, await one('SELECT * FROM invoices WHERE id = ?', [current.id]));
});
app.delete('/api/admin/invoices/:id', authRequired, requireRoles('super_admin'), async (req, res) => {
  const current = await one('SELECT * FROM invoices WHERE id = ?', [req.params.id]);
  if (!current) return fail(res, 404, 'Invoice not found');
  await run('DELETE FROM invoices WHERE id = ?', [current.id]);
  await audit({ actorId: req.user.id, action: 'admin.invoice.delete', entity: 'invoice', entityId: current.id });
  ok(res, { deleted: true });
});
app.get('/api/admin/settings', authRequired, requireRoles('super_admin'), async (_req, res) => {
  ok(res, await many('SELECT * FROM settings'));
});
app.put('/api/admin/settings', authRequired, requireRoles('super_admin'), async (req, res) => {
  for (const [key, value] of Object.entries(req.body || {})) {
    await run('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', [key, String(value)]);
  }
  ok(res, await many('SELECT * FROM settings'));
});

// ---------- Organisation workspace ----------
function orgIdOf(req) {
  return isPlatformUser(req.user) ? (req.query.org || req.body?.organization_id || req.user.organization_id) : req.user.organization_id;
}

app.get('/api/org', authRequired, async (req, res) => {
  const org = await one('SELECT * FROM organizations WHERE id = ?', [orgIdOf(req)]);
  ok(res, org);
});
app.get('/api/org/subscription', authRequired, async (req, res) => {
  const orgId = orgIdOf(req);
  const organization = await one(`SELECT o.*, p.name_ar AS plan_name_ar, p.name_en AS plan_name_en, p.code AS plan_code, p.price_sar AS plan_price_sar
    FROM organizations o LEFT JOIN plans p ON p.id = o.plan_id WHERE o.id = ?`, [orgId]);
  const subscription = await one('SELECT * FROM subscriptions WHERE organization_id = ? ORDER BY starts_at DESC LIMIT 1', [orgId]);
  ok(res, { organization, subscription });
});
app.patch('/api/org', authRequired, requireRoles('org_admin', 'super_admin'), async (req, res) => {
  const orgId = orgIdOf(req);
  const { name_ar, name_en, city, phone, email } = req.body || {};
  if (email && await emailTaken(email, { organizationId: orgId, userId: req.user.id })) return fail(res, 409, 'Email already registered');
  await run(`UPDATE organizations SET name_ar = COALESCE(?, name_ar), name_en = COALESCE(?, name_en), city = COALESCE(?, city), phone = COALESCE(?, phone), email = COALESCE(?, email) WHERE id = ?`,
    [name_ar, name_en, city, phone, email, orgId]);
  ok(res, await one('SELECT * FROM organizations WHERE id = ?', [orgId]));
});
app.get('/api/org/permissions', authRequired, requireRoles('org_admin', 'super_admin'), async (_req, res) => {
  ok(res, permissionCatalog());
});
app.get('/api/org/team', authRequired, async (req, res) => {
  ok(res, await listTeam(orgIdOf(req)));
});
app.post('/api/org/team', authRequired, requireRoles('org_admin', 'super_admin'), async (req, res) => {
  const { email, first_name, last_name, phone, password, permissions } = req.body || {};
  if (!email || !password) return fail(res, 400, 'Email and password required');
  if (!isEmail(email)) return fail(res, 400, 'Enter a valid email address');
  if (!isName(first_name) || !isName(last_name)) return fail(res, 400, 'First and last name are required');
  if (phone && !isPhone(phone)) return fail(res, 400, 'Enter a valid mobile number');
  if (String(password).length < 10) return fail(res, 400, 'Password must be at least 10 characters');
  if (!normalizePermissions(permissions).length) return fail(res, 400, 'Choose at least one permission');
  if (await emailTaken(email)) return fail(res, 409, 'Email already registered');
  const orgId = orgIdOf(req);
  const userId = id('usr');
  const assigned = normalizePermissions(permissions);
  await run(`INSERT INTO users (id, email, password_hash, first_name, last_name, phone, role, organization_id, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'org_member', ?, 'active', ?)`,
    [userId, normalizeEmail(email), hashPassword(password), first_name || 'عضو', last_name || 'فريق', phone || '', orgId, now()]);
  await run(`INSERT INTO memberships (id, user_id, organization_id, role, permissions_json, status) VALUES (?, ?, ?, 'org_member', ?, 'active')`,
    [id('mem'), userId, orgId, JSON.stringify(assigned)]);
  await audit({ actorId: req.user.id, organizationId: orgId, action: 'org.team.create', entity: 'user', entityId: userId, details: { email: normalizeEmail(email), permissions: assigned } });
  await notify(userId, 'Team account ready', 'Your organisation team account is ready. Sign in with the email and password shared by your administrator.', '/app');
  ok(res, presentTeamMember(await loadTeamMember(orgId, userId)));
});
app.patch('/api/org/team/:id', authRequired, requireRoles('org_admin', 'super_admin'), async (req, res) => {
  const orgId = orgIdOf(req);
  const current = await loadTeamMember(orgId, req.params.id);
  if (!current) return fail(res, 404, 'Team member not found');
  const { first_name, last_name, phone, permissions, password, status } = req.body || {};
  if (password && String(password).length < 10) return fail(res, 400, 'Password must be at least 10 characters');
  if (phone && !isPhone(phone)) return fail(res, 400, 'Enter a valid mobile number');
  if (first_name != null && !isName(first_name)) return fail(res, 400, 'First name is required');
  if (last_name != null && !isName(last_name)) return fail(res, 400, 'Last name is required');
  if (current.role !== 'org_admin' && permissions && !normalizePermissions(permissions).length) return fail(res, 400, 'Choose at least one permission');
  if (current.role === 'org_admin' && status && status !== 'active') return fail(res, 400, 'The organisation admin cannot be suspended');
  const nextStatus = status === 'inactive' || status === 'suspended' ? 'inactive' : status === 'active' ? 'active' : current.status;
  const membershipStatus = nextStatus === 'active' ? 'active' : 'suspended';
  await run(`UPDATE users SET first_name = COALESCE(?, first_name), last_name = COALESCE(?, last_name), phone = COALESCE(?, phone),
              status = ?, password_hash = COALESCE(?, password_hash), updated_at = ? WHERE id = ?`,
    [first_name || null, last_name || null, phone ?? null, nextStatus, password ? hashPassword(password) : null, now(), current.id]);
  if (current.role !== 'org_admin' && permissions) {
    await run('UPDATE memberships SET permissions_json = ?, status = ? WHERE id = ?',
      [JSON.stringify(normalizePermissions(permissions)), membershipStatus, current.membership_id]);
  } else {
    await run('UPDATE memberships SET status = ? WHERE id = ?', [membershipStatus, current.membership_id]);
  }
  await audit({ actorId: req.user.id, organizationId: orgId, action: 'org.team.update', entity: 'user', entityId: current.id, details: { permissions, status: nextStatus } });
  ok(res, presentTeamMember(await loadTeamMember(orgId, current.id)));
});
app.delete('/api/org/team/:id', authRequired, requireRoles('org_admin', 'super_admin'), async (req, res) => {
  const orgId = orgIdOf(req);
  const current = await loadTeamMember(orgId, req.params.id);
  if (!current) return fail(res, 404, 'Team member not found');
  if (current.role === 'org_admin') return fail(res, 400, 'The organisation admin cannot be removed');
  if (current.id === req.user.id) return fail(res, 400, 'You cannot remove your own account');
  await run('DELETE FROM memberships WHERE user_id = ? AND organization_id = ?', [current.id, orgId]);
  await run(`UPDATE users SET status = 'inactive', organization_id = NULL, updated_at = ? WHERE id = ?`, [now(), current.id]);
  await audit({ actorId: req.user.id, organizationId: orgId, action: 'org.team.delete', entity: 'user', entityId: current.id, details: { email: current.email } });
  ok(res, { id: current.id });
});
app.get('/api/org/audit', authRequired, requireRoles('org_admin', 'super_admin'), async (req, res) => {
  const orgId = orgIdOf(req);
  const rows = await many(
    `SELECT a.id, a.actor_id, a.organization_id, a.action, a.entity, a.entity_id, a.details_json, a.ip, a.created_at,
            u.first_name, u.last_name, u.email, u.role AS actor_role,
            o.name_ar AS org_name_ar, o.name_en AS org_name_en
     FROM audit_logs a
     LEFT JOIN users u ON u.id = a.actor_id
     LEFT JOIN organizations o ON o.id = COALESCE(a.organization_id, u.organization_id)
     WHERE a.organization_id = ?
        OR (a.organization_id IS NULL AND u.organization_id = ?)
     ORDER BY a.created_at DESC`,
    [orgId, orgId]
  );
  ok(res, rows.map(presentAuditRow));
});

const IMPACT_DIMENSIONS = [
  { code: 'ENVIRONMENTAL', name_ar: 'بيئي', name_en: 'Environmental' },
  { code: 'SOCIAL', name_ar: 'اجتماعي', name_en: 'Social' },
  { code: 'TOURISM', name_ar: 'سياحي', name_en: 'Tourism' },
  { code: 'TECHNOLOGICAL', name_ar: 'تقني', name_en: 'Technological' },
  { code: 'ECONOMIC', name_ar: 'اقتصادي', name_en: 'Economic' }
];

app.get('/api/projects', authRequired, async (req, res) => {
  if (req.user.role === 'super_admin' || req.user.role === 'platform_staff' || req.user.role === 'government') {
    return ok(res, await attachProjectSignals(await many(`SELECT p.*, o.name_en AS org_name, pr.name_ar AS program_ar, pr.name_en AS program_en, pr.code AS program_code
      FROM projects p JOIN organizations o ON o.id = p.organization_id
      LEFT JOIN programs pr ON pr.id = p.program_id
      ORDER BY p.created_at DESC`)));
  }
  if (req.user.role === 'provider') {
    return ok(res, await many(`SELECT DISTINCT p.* FROM projects p JOIN contracts c ON c.project_id = p.id WHERE c.provider_id = ?`, [req.user.provider_id]));
  }
  if (req.user.role === 'partner') {
    return ok(res, await many(`SELECT DISTINCT p.* FROM projects p JOIN partners pr ON pr.organization_id = p.organization_id WHERE pr.partner_org_id = ? OR pr.organization_id = ?`, [req.user.organization_id, req.user.organization_id]));
  }
  ok(res, await many(`SELECT p.*, pr.name_ar AS program_ar, pr.name_en AS program_en, pr.code AS program_code
    FROM projects p LEFT JOIN programs pr ON pr.id = p.program_id
    WHERE p.organization_id = ? ORDER BY p.created_at DESC`, [req.user.organization_id]));
});

app.get('/api/projects/wizard-meta', authRequired, async (req, res) => {
  const orgId = isPlatformUser(req.user) ? (req.query.org || 'org_client') : req.user.organization_id;
  ok(res, {
    organizations: isPlatformUser(req.user)
      ? await many(`SELECT id, name_ar, name_en, city FROM organizations WHERE type != 'partner' AND status = 'active' ORDER BY name_en, city`)
      : [],
    programs: await many(`SELECT p.id, p.code, p.name_ar, p.name_en, p.organization_id, p.approval_status, p.program_type,
        o.name_ar AS org_name_ar, o.name_en AS org_name_en
      FROM programs p
      JOIN organizations o ON o.id = p.organization_id
      WHERE p.status != 'archived'
        AND COALESCE(p.approval_status, 'approved') = 'approved'
        AND o.status = 'active'
      ORDER BY CASE WHEN p.organization_id = ? THEN 0 ELSE 1 END, o.name_en, p.code`, [orgId]),
    pending_programs: await many(`SELECT id, code, name_ar, name_en, organization_id, approval_status FROM programs WHERE organization_id = ? AND status != 'archived' AND approval_status = 'pending' ORDER BY code`, [orgId]),
    managers: await many(`SELECT id, first_name, last_name, email, role FROM users WHERE organization_id = ? AND status = 'active' AND role IN ('org_admin', 'org_member', 'super_admin') ORDER BY first_name, last_name`, [orgId]),
    regions: await many('SELECT * FROM regions ORDER BY name_en'),
    project_types: await listProjectTypes(),
    impact_dimensions: IMPACT_DIMENSIONS
  });
});

app.post('/api/projects', authRequired, requireRoles('org_admin', 'org_member', 'super_admin', 'platform_staff'), async (req, res) => {
  const orgId = orgIdOf(req);
  const org = await one('SELECT status FROM organizations WHERE id = ?', [orgId]);
  if (!org || org.status !== 'active') return fail(res, 403, 'The organisation must be approved before a project can be posted');
  const plan = await one(`SELECT pl.* FROM organizations o JOIN plans pl ON pl.id = o.plan_id WHERE o.id = ?`, [orgId]);
  const count = (await one('SELECT COUNT(*) AS c FROM projects WHERE organization_id = ?', [orgId])).c;
  if (plan?.max_projects && count >= plan.max_projects) return fail(res, 403, 'Plan project limit reached');
  const projectId = id('prj');
  const b = req.body || {};
  if (!(b.name_ar || b.name_en)) return fail(res, 400, 'Arabic name is required');
  if (!b.program_id) return fail(res, 400, 'Select an approved program before creating a project');
  const program = await one(`SELECT p.* FROM programs p JOIN organizations o ON o.id = p.organization_id
    WHERE p.id = ? AND p.status != 'archived' AND o.status = 'active'`, [b.program_id]);
  if (!program) return fail(res, 400, 'Select an approved program before creating a project');
  if ((program.approval_status || 'approved') !== 'approved') return fail(res, 400, 'The selected program must be approved before a project can be created');
  if (b.start_date && b.end_date && String(b.end_date) <= String(b.start_date)) return fail(res, 400, 'End date must be after start date');
  const programType = await findProjectType(program.program_type);
  const projectType = programType?.code || null;
  const kpiIds = Array.isArray(b.kpi_ids) ? b.kpi_ids : null;
  if (projectType && kpiIds && !kpiIds.length && await typeHasKpis(projectType)) {
    return fail(res, 400, 'Select the KPIs this project will cover');
  }
  const fromAdmin = isPlatformUser(req.user);
  const status = fromAdmin && ['draft', 'active', 'on_hold', 'completed', 'archived'].includes(b.status) ? b.status : 'draft';
  const approval = fromAdmin ? 'approved' : 'pending';
  const progressMode = b.progress_mode === 'TASK_BASED' ? 'TASK_BASED' : 'MANUAL';
  await run(`INSERT INTO projects (id, organization_id, program_id, code, name_ar, name_en, summary_ar, summary_en, status, budget_sar, start_date, end_date, region_id, city, goals_json, project_type, strategic_objective, impact_dimensions_json, manager_id, progress_mode, created_by, created_at, approval_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [projectId, orgId, b.program_id, b.code || projectId.slice(-6).toUpperCase(), b.name_ar || b.name_en, b.name_en || b.name_ar, b.summary_ar || b.description || '', b.summary_en || b.description || '', status, Number(b.budget_sar || 0), b.start_date || null, b.end_date || null, b.region_id || 'reg_ruh', b.city || '', JSON.stringify(b.goals || []), projectType, b.strategic_objective || '', JSON.stringify(b.impact_dimensions || []), b.manager_id || null, progressMode, req.user.id, now(), approval]);
  if (!fromAdmin) {
    await notifyAdmins('طلب اعتماد مشروع', `${b.name_ar || b.name_en} · ${b.code || projectId}`, `/admin/projects/${projectId}`);
    const recipients = await adminNotifyRecipients();
    if (recipients.to) {
      const mail = reviewNoticeEmail({
        locale: await adminMailLocale(),
        kind: 'project',
        name: b.name_en || b.name_ar,
        details: `${b.code || projectId} · ${program.name_en || program.name_ar} · ${Number(b.budget_sar || 0)} SAR`,
        actionUrl: appUrl(`/admin/projects/${projectId}`)
      });
      await sendMail({ to: recipients.to, cc: recipients.cc, subject: mail.subject, body: mail.text, html: mail.html, relatedType: 'project', relatedId: projectId });
    }
  }
  if (projectType) await attachProjectTypeKpis(projectId, projectType, kpiIds, { approved: fromAdmin });
  const sectorIds = (b.sector_ids || []).length ? b.sector_ids : (programType?.sector_id ? [programType.sector_id] : []);
  for (const sid of sectorIds) await run('INSERT INTO project_sectors (project_id, sector_id) VALUES (?, ?)', [projectId, sid]);
  for (const member of b.team || []) {
    if (!member.user_id) continue;
    await run(`INSERT INTO project_team (id, project_id, user_id, project_role, allocation_percentage) VALUES (?, ?, ?, ?, ?) ON CONFLICT (project_id, user_id) DO NOTHING`,
      [id('ptm'), projectId, member.user_id, member.project_role || '', member.allocation_percentage == null || member.allocation_percentage === '' ? null : Number(member.allocation_percentage)]);
  }
  await audit({ actorId: req.user.id, organizationId: orgId, action: 'project.created', entity: 'project', entityId: projectId });
  const created = await one('SELECT * FROM projects WHERE id = ?', [projectId]);
  if (fromAdmin) {
    await ensureProjectBudget(created);
    await ensureKpiDeliveryPlan(created);
  }
  ok(res, created);
});

app.get('/api/projects/:id', authRequired, async (req, res) => {
  const project = await one(`SELECT p.*,
      o.name_ar AS org_name_ar, o.name_en AS org_name_en,
      pr.code AS program_code, pr.name_ar AS program_ar, pr.name_en AS program_en,
      r.name_ar AS region_ar, r.name_en AS region_en,
      u.first_name AS manager_first_name, u.last_name AS manager_last_name, u.email AS manager_email
    FROM projects p
    JOIN organizations o ON o.id = p.organization_id
    LEFT JOIN programs pr ON pr.id = p.program_id
    LEFT JOIN regions r ON r.id = p.region_id
    LEFT JOIN users u ON u.id = p.manager_id
    WHERE p.id = ?`, [req.params.id]);
  if (!project) return fail(res, 404, 'Project not found');
  const partnerShare = req.user.role === 'partner' && await one(
    'SELECT id FROM partners WHERE organization_id = ? AND (partner_org_id = ? OR organization_id = ?)',
    [project.organization_id, req.user.organization_id, req.user.organization_id]
  );
  const providerShare = req.user.role === 'provider' && await one(
    'SELECT id FROM contracts WHERE project_id = ? AND provider_id = ?',
    [project.id, req.user.provider_id]
  );
  if (!assertOrgAccess(req, project.organization_id) && !partnerShare && !providerShare) {
    return fail(res, 403, 'Forbidden');
  }
  await ensureProjectVolunteerOpportunity(project);
  const impactCodes = parseJson(project.impact_dimensions_json, []);
  const projectType = await findProjectType(project.project_type);
  ok(res, {
    project: {
      ...project,
      goals: parseJson(project.goals_json, []),
      impact_dimensions: impactCodes,
      project_type_ar: projectType?.name_ar || project.project_type || '',
      project_type_en: projectType?.name_en || project.project_type || '',
      impact_dimension_items: impactCodes.map((code) => IMPACT_DIMENSIONS.find((item) => item.code === code) || { code, name_ar: code, name_en: code })
    },
    team: await many(`SELECT pt.*, u.first_name, u.last_name, u.email FROM project_team pt JOIN users u ON u.id = pt.user_id WHERE pt.project_id = ?`, [project.id]),
    sectors: await many(`SELECT s.* FROM project_sectors ps JOIN sectors s ON s.id = ps.sector_id WHERE ps.project_id = ?`, [project.id]),
    activities: await many('SELECT * FROM activities WHERE project_id = ?', [project.id]),
    tasks: await many(`SELECT t.*, u.first_name, u.last_name, u.email AS assignee_email
      FROM tasks t
      LEFT JOIN users u ON u.id = t.assignee_id
      WHERE t.project_id = ?
      ORDER BY CASE WHEN t.status IN ('done', 'cancelled') THEN 1 ELSE 0 END, COALESCE(t.end_date, t.due_date) NULLS LAST, t.created_at`, [project.id]),
    milestones: await many('SELECT * FROM milestones WHERE project_id = ? ORDER BY sort_order', [project.id]),
    contracts: await many('SELECT id, status, provider_id FROM contracts WHERE project_id = ? ORDER BY created_at DESC', [project.id]),
    planting: await many(`SELECT pl.*, p.name_ar, p.name_en, p.scientific, p.carbon_kg_year, p.water_m3_year FROM planting_lines pl JOIN plants p ON p.id = pl.plant_id WHERE pl.project_id = ?`, [project.id]),
    indicators: await projectKpiRows(project.id),
    program_kpis: project.program_id ? await publishedKpiSetForProgram(project.program_id) : null,
    project_kpis: (await projectKpiChecklist(project.id)).items,
    kpi_coverage: await kpiCoverage(project),
    tenders: await many('SELECT * FROM tenders WHERE project_id = ?', [project.id]),
    volunteer_opportunities: await many(`SELECT vo.*,
        (SELECT COUNT(*) FROM volunteer_interests vi WHERE vi.opportunity_id = vo.id) AS interest_count,
        (SELECT COUNT(*) FROM volunteer_assignments va WHERE va.opportunity_id = vo.id) AS granted_count
      FROM volunteer_opportunities vo WHERE vo.project_id = ? ORDER BY vo.created_at DESC`, [project.id]),
    evidence: await many(`SELECT e.*, m.title_ar AS milestone_ar, m.title_en AS milestone_en
      FROM evidence e
      LEFT JOIN milestones m ON m.id = e.milestone_id
      WHERE e.project_id = ?
      ORDER BY e.created_at DESC`, [project.id])
  });
});

app.post('/api/projects/:id/milestones', authRequired, requireRoles('org_admin', 'org_member', 'super_admin'), async (req, res) => {
  const project = await one('SELECT * FROM projects WHERE id = ?', [req.params.id]);
  if (!project || !assertOrgAccess(req, project.organization_id)) return fail(res, 403, 'Forbidden');
  const titleAr = String(req.body?.title_ar || req.body?.title || '').trim();
  const titleEn = String(req.body?.title_en || req.body?.title || titleAr).trim();
  if (!titleAr && !titleEn) return fail(res, 400, 'Milestone title is required');
  const startDate = req.body?.start_date || null;
  const dueDate = req.body?.due_date || req.body?.end_date || null;
  if (startDate && dueDate && String(dueDate) < String(startDate)) return fail(res, 400, 'End date must be on or after start date');
  const contract = await one(`SELECT id FROM contracts WHERE project_id = ? ORDER BY created_at DESC LIMIT 1`, [project.id]);
  const last = await one(`SELECT COALESCE(MAX(sort_order), 0) AS n FROM milestones WHERE project_id = ?`, [project.id]);
  const msId = id('ms');
  await run(`INSERT INTO milestones (id, project_id, contract_id, title_ar, title_en, start_date, due_date, amount_sar, status, criterion, description, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'evidence', ?, ?)`,
    [msId, project.id, contract?.id || null, titleAr || titleEn, titleEn || titleAr, startDate, dueDate, Number(req.body?.amount_sar || 0), req.body?.description || '', Number(last?.n || 0) + 1]);
  const provider = contract ? await one(`SELECT u.id FROM contracts c JOIN users u ON u.provider_id = c.provider_id WHERE c.id = ? AND u.status = 'active' LIMIT 1`, [contract.id]) : null;
  await notify(provider?.id, 'معلم جديد في المشروع', titleAr || titleEn, `/provider/projects/${project.id}`, 'TASK_ASSIGNED');
  await audit({ actorId: req.user.id, organizationId: project.organization_id, action: 'project.milestone.add', entity: 'milestone', entityId: msId });
  ok(res, await one('SELECT * FROM milestones WHERE id = ?', [msId]));
});

app.post('/api/projects/:id/activities', authRequired, requireRoles('org_admin', 'org_member', 'super_admin'), async (req, res) => {
  const actId = id('act');
  await run(`INSERT INTO activities (id, project_id, name_ar, name_en, status, start_date, end_date, owner_id) VALUES (?, ?, ?, ?, 'planned', ?, ?, ?)`,
    [actId, req.params.id, req.body?.name_ar || req.body?.name_en, req.body?.name_en || req.body?.name_ar, req.body?.start_date || null, req.body?.end_date || null, req.user.id]);
  ok(res, await one('SELECT * FROM activities WHERE id = ?', [actId]));
});

app.post('/api/projects/:id/tasks', authRequired, async (req, res) => {
  const project = await one('SELECT * FROM projects WHERE id = ?', [req.params.id]);
  if (!project) return fail(res, 404, 'Project not found');
  const providerShare = req.user.role === 'provider' && await one('SELECT id FROM contracts WHERE project_id = ? AND provider_id = ?', [project.id, req.user.provider_id]);
  if (req.user.role !== 'super_admin' && !assertOrgAccess(req, project.organization_id) && !providerShare) {
    return fail(res, 403, 'Forbidden');
  }
  const title = String(req.body?.title || '').trim();
  if (!title) return fail(res, 400, 'Task title is required');
  const startDate = req.body?.start_date || null;
  const endDate = req.body?.end_date || req.body?.due_date || null;
  if (startDate && endDate && String(endDate) < String(startDate)) return fail(res, 400, 'End date must be on or after start date');
  const ownerRole = req.body?.owner_role === 'org' ? 'org' : 'provider';
  let assigneeId = req.body?.assignee_id || null;
  if (!assigneeId && ownerRole === 'provider') {
    const providerUser = await one(`SELECT u.id FROM contracts c JOIN users u ON u.provider_id = c.provider_id WHERE c.project_id = ? AND u.status = 'active' ORDER BY u.created_at LIMIT 1`, [project.id]);
    assigneeId = providerUser?.id || null;
  }
  if (!assigneeId) assigneeId = req.user.id;
  const taskId = id('tsk');
  await run(`INSERT INTO tasks (id, project_id, activity_id, title, status, assignee_id, due_date, district, start_date, end_date, description, owner_role, created_at)
       VALUES (?, ?, ?, ?, 'open', ?, ?, ?, ?, ?, ?, ?, ?)`,
    [taskId, req.params.id, req.body?.activity_id || null, title, assigneeId, endDate, req.body?.district || project.city || '', startDate, endDate, req.body?.description || '', ownerRole, now()]);
  if (assigneeId && assigneeId !== req.user.id) await notify(assigneeId, 'مهمة جديدة', title, ownerRole === 'provider' ? `/provider/my-work/${taskId}` : `/app/my-work/${taskId}`, 'TASK_ASSIGNED');
  ok(res, await one('SELECT * FROM tasks WHERE id = ?', [taskId]));
});

async function loadTaskDetail(taskId) {
  return one(`SELECT t.*,
      p.name_ar AS project_ar, p.name_en AS project_en, p.organization_id, p.status AS project_status, p.city AS project_city,
      a.name_ar AS activity_ar, a.name_en AS activity_en, a.status AS activity_status,
      u.first_name, u.last_name, u.email AS assignee_email
    FROM tasks t
    LEFT JOIN projects p ON p.id = t.project_id
    LEFT JOIN activities a ON a.id = t.activity_id
    LEFT JOIN users u ON u.id = t.assignee_id
    WHERE t.id = ?`, [taskId]);
}

async function canAccessTask(req, task) {
  if (!task) return false;
  if (req.user.role === 'super_admin' || req.user.role === 'government') return true;
  if (task.assignee_id === req.user.id) return true;
  if (req.user.role === 'provider' && task.project_id) {
    const share = await one('SELECT id FROM contracts WHERE project_id = ? AND provider_id = ?', [task.project_id, req.user.provider_id]);
    if (share) return true;
  }
  return Boolean(task.organization_id && assertOrgAccess(req, task.organization_id));
}

app.get('/api/tasks/:id', authRequired, async (req, res) => {
  const task = await loadTaskDetail(req.params.id);
  if (!task) return fail(res, 404, 'Task not found');
  if (!(await canAccessTask(req, task))) return fail(res, 403, 'Forbidden');
  ok(res, task);
});

app.patch('/api/tasks/:id', authRequired, async (req, res) => {
  const task = await loadTaskDetail(req.params.id);
  if (!task) return fail(res, 404, 'Task not found');
  if (!(await canAccessTask(req, task))) return fail(res, 403, 'Forbidden');
  const allowed = ['open', 'in_progress', 'done', 'cancelled'];
  if (req.body?.status && !allowed.includes(req.body.status)) return fail(res, 400, 'Invalid status');
  const startDate = req.body?.start_date === undefined ? task.start_date : (req.body.start_date || null);
  const endDate = req.body?.end_date === undefined ? (task.end_date || task.due_date) : (req.body.end_date || null);
  if (startDate && endDate && String(endDate) < String(startDate)) return fail(res, 400, 'End date must be on or after start date');
  await run(`UPDATE tasks SET status = COALESCE(?, status), title = COALESCE(?, title), district = COALESCE(?, district),
      start_date = ?, end_date = ?, due_date = ?, description = COALESCE(?, description) WHERE id = ?`,
    [req.body?.status, req.body?.title, req.body?.district, startDate, endDate, endDate, req.body?.description, task.id]);
  ok(res, await loadTaskDetail(task.id));
});

function plantingCounts(body, current = {}) {
  const planned = Number(body.planned_qty ?? current.planned_qty ?? 0);
  const planted = Number(body.planted_qty ?? current.planted_qty ?? 0);
  const surviving = Number(body.surviving_qty ?? current.surviving_qty ?? 0);
  if (![planned, planted, surviving].every((value) => Number.isFinite(value) && value >= 0)) return { error: 'Planting quantities must be zero or more' };
  if (surviving > planted) return { error: 'Surviving quantity cannot exceed planted quantity' };
  return { planned, planted, surviving };
}

async function syncPlantingIndicator(projectId) {
  const planted = (await one('SELECT COALESCE(SUM(planted_qty),0) AS c FROM planting_lines WHERE project_id = ?', [projectId])).c;
  const pi = await one(`SELECT pi.id FROM project_indicators pi JOIN indicators i ON i.id = pi.indicator_id WHERE pi.project_id = ? AND i.code = 'ENV-TREES-01'`, [projectId]);
  if (pi) await run('UPDATE project_indicators SET current_value = ? WHERE id = ?', [planted, pi.id]);
}

app.post('/api/projects/:id/planting', authRequired, requireRoles('org_admin', 'org_member', 'super_admin'), async (req, res) => {
  if (!req.body?.plant_id) return fail(res, 400, 'Select a species');
  const counts = plantingCounts(req.body || {});
  if (counts.error) return fail(res, 400, counts.error);
  if (!counts.planned) return fail(res, 400, 'Planned quantity is required');
  const lineId = id('pln');
  await run(`INSERT INTO planting_lines (id, project_id, plant_id, planned_qty, planted_qty, surviving_qty, habitat, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [lineId, req.params.id, req.body.plant_id, counts.planned, counts.planted, counts.surviving, req.body.habitat || '', req.body.notes || '']);
  await syncPlantingIndicator(req.params.id);
  ok(res, await one('SELECT * FROM planting_lines WHERE id = ?', [lineId]));
});

app.patch('/api/planting/:id', authRequired, async (req, res) => {
  const current = await one('SELECT * FROM planting_lines WHERE id = ?', [req.params.id]);
  if (!current) return fail(res, 404, 'Planting line not found');
  const counts = plantingCounts(req.body || {}, current);
  if (counts.error) return fail(res, 400, counts.error);
  await run(`UPDATE planting_lines SET plant_id = COALESCE(?, plant_id), planned_qty = ?, planted_qty = ?, surviving_qty = ?, habitat = COALESCE(?, habitat), notes = COALESCE(?, notes) WHERE id = ?`,
    [req.body?.plant_id || null, counts.planned, counts.planted, counts.surviving, req.body?.habitat, req.body?.notes, req.params.id]);
  await syncPlantingIndicator(current.project_id);
  ok(res, await one('SELECT * FROM planting_lines WHERE id = ?', [req.params.id]));
});

app.post('/api/projects/:id/indicators', authRequired, requireRoles('org_admin', 'org_member', 'super_admin'), async (req, res) => {
  const project = await one('SELECT * FROM projects WHERE id = ?', [req.params.id]);
  if (!project || !assertOrgAccess(req, project.organization_id)) return fail(res, 403, 'Forbidden');
  if (!req.body?.indicator_id) return fail(res, 400, 'Select an indicator');
  const existing = await one('SELECT id FROM project_indicators WHERE project_id = ? AND indicator_id = ?', [project.id, req.body.indicator_id]);
  if (existing) return fail(res, 400, 'This indicator is already on the project');
  const baseline = Number(req.body.baseline || 0);
  const target = Number(req.body.target || 0);
  const current = Number(req.body.current_value || 0);
  if (![baseline, target, current].every((value) => Number.isFinite(value) && value >= 0)) return fail(res, 400, 'Indicator values must be zero or more');
  if (target <= 0) return fail(res, 400, 'Target is required');
  const rowId = id('pi');
  await run(`INSERT INTO project_indicators (id, project_id, indicator_id, baseline, target, current_value, approval_status) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [rowId, project.id, req.body.indicator_id, baseline, target, current, (project.approval_status || 'approved') === 'approved' ? 'approved' : 'pending']);
  if (current) {
    await run(`INSERT INTO indicator_readings (id, project_indicator_id, value, recorded_at, notes, recorded_by) VALUES (?, ?, ?, ?, ?, ?)`,
      [id('rd'), rowId, current, now(), req.body.notes || '', req.user.id]);
  }
  ok(res, await one(`SELECT pi.*, i.code, i.name_ar, i.name_en, i.unit FROM project_indicators pi JOIN indicators i ON i.id = pi.indicator_id WHERE pi.id = ?`, [rowId]));
});

app.post('/api/project-indicators/:id/readings', authRequired, async (req, res) => {
  const readingId = id('rd');
  await run(`INSERT INTO indicator_readings (id, project_indicator_id, value, recorded_at, notes, recorded_by) VALUES (?, ?, ?, ?, ?, ?)`,
    [readingId, req.params.id, Number(req.body.value), now(), req.body.notes || '', req.user.id]);
  await run('UPDATE project_indicators SET current_value = ? WHERE id = ?', [Number(req.body.value), req.params.id]);
  ok(res, { id: readingId });
});

app.get('/api/org/indicators', authRequired, async (req, res) => {
  if (req.user.role === 'super_admin') {
    return ok(res, await many(`SELECT pi.*, i.code, i.name_ar, i.name_en, i.unit, p.name_ar AS project_ar, p.name_en AS project_en
                FROM project_indicators pi
                JOIN indicators i ON i.id = pi.indicator_id
                JOIN projects p ON p.id = pi.project_id
                ORDER BY i.code`));
  }
  ok(res, await many(`SELECT pi.*, i.code, i.name_ar, i.name_en, i.unit, p.name_ar AS project_ar, p.name_en AS project_en
                FROM project_indicators pi
                JOIN indicators i ON i.id = pi.indicator_id
                JOIN projects p ON p.id = pi.project_id
                WHERE p.organization_id = ?
                ORDER BY i.code`, [orgIdOf(req)]));
});
app.get('/api/indicators', authRequired, async (_req, res) => ok(res, await many('SELECT * FROM indicators')));
app.get('/api/references', authRequired, async (_req, res) => ok(res, await many('SELECT * FROM ref_library')));
app.get('/api/compliance', authRequired, async (_req, res) => ok(res, await many('SELECT * FROM compliance_items')));
app.get('/api/plants', authRequired, async (_req, res) => ok(res, await many('SELECT * FROM plants')));
app.get('/api/planting', authRequired, async (req, res) => {
  const orgId = orgIdOf(req);
  const rows = req.user.role === 'super_admin'
    ? await many(`SELECT pl.*, p.name_ar AS project_ar, p.name_en AS project_en, pln.name_ar, pln.name_en, pln.scientific, pln.carbon_kg_year, pln.water_m3_year, pln.survival_rate
    FROM planting_lines pl
    JOIN projects p ON p.id = pl.project_id
    JOIN plants pln ON pln.id = pl.plant_id
    ORDER BY p.created_at DESC`)
    : await many(`SELECT pl.*, p.name_ar AS project_ar, p.name_en AS project_en, pln.name_ar, pln.name_en, pln.scientific, pln.carbon_kg_year, pln.water_m3_year, pln.survival_rate
    FROM planting_lines pl
    JOIN projects p ON p.id = pl.project_id
    JOIN plants pln ON pln.id = pl.plant_id
    WHERE p.organization_id = ?
    ORDER BY p.created_at DESC`, [orgId]);
  const totals = rows.reduce((acc, row) => {
    acc.planned += Number(row.planned_qty || 0);
    acc.planted += Number(row.planted_qty || 0);
    acc.surviving += Number(row.surviving_qty || 0);
    acc.carbon += (Number(row.carbon_kg_year || 0) * Number(row.planted_qty || 0)) / 1000;
    acc.water += Number(row.water_m3_year || 0) * Number(row.planted_qty || 0);
    return acc;
  }, { planned: 0, planted: 0, surviving: 0, carbon: 0, water: 0 });
  ok(res, { rows, totals });
});

const TENDER_LIST_SQL = `SELECT t.*,
    o.name_ar AS org_ar, o.name_en AS org_en, o.name_en AS org_name,
    p.name_ar AS project_ar, p.name_en AS project_en, p.code AS project_code, p.city AS city,
    s.name_ar AS sector_ar, s.name_en AS sector_en,
    r.name_ar AS region_ar, r.name_en AS region_en,
    (SELECT COUNT(*) FROM bids b WHERE b.tender_id = t.id) AS bid_count,
    (SELECT COUNT(*) FROM bids b WHERE b.tender_id = t.id AND b.status = 'submitted' AND b.org_responded_at IS NULL) AS unanswered_bids
  FROM tenders t
  JOIN organizations o ON o.id = t.organization_id
  LEFT JOIN projects p ON p.id = t.project_id
  LEFT JOIN sectors s ON s.id = t.sector_id
  LEFT JOIN regions r ON r.id = t.region_id`;

// Tenders
app.get('/api/tenders', authRequired, async (req, res) => {
  if (req.user.role === 'provider') {
    const provider = await one('SELECT * FROM providers WHERE id = ?', [req.user.provider_id]);
    if (!provider || provider.verification_status !== 'verified') return ok(res, []);
    return ok(res, await many(`${TENDER_LIST_SQL}
      WHERE t.status = 'open'
        AND NOT EXISTS (SELECT 1 FROM tenders awarded WHERE awarded.project_id = t.project_id AND (awarded.status = 'awarded' OR awarded.awarded_bid_id IS NOT NULL))
        AND (
          t.sector_id IS NULL
          OR t.sector_id IN (SELECT sector_id FROM provider_sectors WHERE provider_id = ?)
        )
        AND (
          ? = TRUE
          OR t.region_id IS NULL
          OR t.region_id IN (SELECT region_id FROM provider_regions WHERE provider_id = ?)
        )
      ORDER BY t.posted_at DESC`, [provider.id, Boolean(provider.nationwide), provider.id]));
  }
  if (req.user.role === 'super_admin') return ok(res, await many(`${TENDER_LIST_SQL} ORDER BY t.created_at DESC`));
  ok(res, await many(`${TENDER_LIST_SQL} WHERE t.organization_id = ? AND t.status <> 'cancelled' ORDER BY t.created_at DESC`, [req.user.organization_id]));
});

app.post('/api/projects/:id/tenders', authRequired, requireRoles('org_admin', 'org_member', 'super_admin'), async (req, res) => {
  const project = await one('SELECT * FROM projects WHERE id = ?', [req.params.id]);
  if (!project || !assertOrgAccess(req, project.organization_id)) return fail(res, 403, 'Forbidden');
  if (!isApproved(project)) return fail(res, 403, 'This project must be approved before a tender can be posted');
  const tenderId = id('tnd');
  const snapshot = {
    project_id: project.id,
    name_ar: project.name_ar,
    name_en: project.name_en,
    summary_ar: project.summary_ar,
    budget_sar: project.budget_sar,
    city: project.city,
    goals: parseJson(project.goals_json, []),
    frozen_at: now()
  };
  const b = req.body || {};
  await run(`INSERT INTO tenders (id, project_id, organization_id, title_ar, title_en, sector_id, region_id, budget_sar, deadline, visibility, status, snapshot_json, created_by, created_at, posted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?, ?, ?, ?)`,
    [tenderId, project.id, project.organization_id, b.title_ar || b.title_en, b.title_en || b.title_ar, b.sector_id || (await findProjectType(project.project_type))?.sector_id || 'sec_aff', project.region_id, Number(b.budget_sar || project.budget_sar), b.deadline, b.visibility || 'public', JSON.stringify(snapshot), req.user.id, now(), now()]);
  await freezeTenderKpis(tenderId, project);
  const matched = await many(`SELECT DISTINCT p.id, u.id AS user_id FROM providers p
    JOIN provider_sectors ps ON ps.provider_id = p.id
    LEFT JOIN users u ON u.provider_id = p.id
    WHERE p.verification_status = 'verified' AND ps.sector_id = ?`, [b.sector_id || 'sec_aff']);
  for (const m of matched) await notify(m.user_id, 'منافسة مطابقة لقطاعك', b.title_ar || b.title_en, `/provider/opportunities`);
  await audit({ actorId: req.user.id, organizationId: project.organization_id, action: 'tender.posted', entity: 'tender', entityId: tenderId });
  ok(res, await one('SELECT * FROM tenders WHERE id = ?', [tenderId]));
});

app.get('/api/tenders/:id', authRequired, async (req, res) => {
  const tender = await ensureTenderKpis(await one('SELECT * FROM tenders WHERE id = ?', [req.params.id]));
  if (!tender) return fail(res, 404, 'Tender not found');
  const isOwner = assertOrgAccess(req, tender.organization_id);
  const bids = isOwner || req.user.role === 'super_admin'
    ? await many(`SELECT b.*, p.name_ar, p.name_en, p.cr_number, p.city, p.email, p.phone FROM bids b LEFT JOIN providers p ON p.id = b.provider_id WHERE b.tender_id = ?`, [tender.id])
    : await many(`SELECT b.*, p.name_ar, p.name_en, p.cr_number, p.city, p.email, p.phone
        FROM bids b LEFT JOIN providers p ON p.id = b.provider_id WHERE b.tender_id = ? AND b.provider_id = ?`, [tender.id, req.user.provider_id]);
  const profiled = await withBidProfiles(bids);
  const withKpis = [];
  for (const bid of profiled) withKpis.push(await attachBidKpis(bid, tender));
  ok(res, {
    tender: { ...tender, snapshot: parseJson(tender.snapshot_json, {}), kpis: tenderKpiItems(tender), kpi_set_id: tender.kpi_set_id || null },
    bids: withKpis,
    interests: isOwner ? await many('SELECT * FROM tender_interests WHERE tender_id = ?', [tender.id]) : [],
    invites: isOwner ? await many('SELECT * FROM tender_invites WHERE tender_id = ?', [tender.id]) : []
  });
});

app.post('/api/tenders/:id/interests/:interestId/invite', authRequired, requireRoles('org_admin', 'org_member', 'super_admin'), async (req, res) => {
  const tender = await one('SELECT * FROM tenders WHERE id = ?', [req.params.id]);
  const interest = await one('SELECT * FROM tender_interests WHERE id = ? AND tender_id = ?', [req.params.interestId, req.params.id]);
  if (!tender || !interest || !assertOrgAccess(req, tender.organization_id)) return fail(res, 403, 'Forbidden');
  const token = id('tok');
  const inviteId = id('inv');
  await run(`INSERT INTO tender_invites (id, tender_id, provider_id, email, token, status, expires_at, created_at) VALUES (?, ?, ?, ?, ?, 'sent', ?, ?)`,
    [inviteId, tender.id, null, interest.email, token, tender.deadline, now()]);
  await run(`UPDATE tender_interests SET status = 'invited' WHERE id = ?`, [interest.id]);
  await audit({ actorId: req.user.id, organizationId: tender.organization_id, action: 'tender.interest.invited', entity: 'tender', entityId: tender.id });
  ok(res, { id: inviteId, token, link: `/invite/${token}` });
});

app.post('/api/tenders/:id/invite', authRequired, requireRoles('org_admin', 'org_member', 'super_admin'), async (req, res) => {
  const tender = await one('SELECT * FROM tenders WHERE id = ?', [req.params.id]);
  if (!tender || !assertOrgAccess(req, tender.organization_id)) return fail(res, 403, 'Forbidden');
  const token = id('tok');
  const inviteId = id('inv');
  await run(`INSERT INTO tender_invites (id, tender_id, provider_id, email, token, status, expires_at, created_at) VALUES (?, ?, ?, ?, ?, 'sent', ?, ?)`,
    [inviteId, tender.id, req.body?.provider_id || null, req.body?.email || '', token, tender.deadline, now()]);
  if (req.body?.provider_id) {
    const u = await one('SELECT id FROM users WHERE provider_id = ?', [req.body.provider_id]);
    await notify(u?.id, 'دعوة خاصة لتقديم عرض', tender.title_ar, `/invite/${token}`);
  }
  await audit({ actorId: req.user.id, organizationId: tender.organization_id, action: 'tender.invited', entity: 'tender', entityId: tender.id });
  ok(res, { id: inviteId, token, link: `/invite/${token}` });
});

app.post('/api/tenders/:id/bids', authRequired, requireRoles('provider', 'super_admin'), bidUpload, async (req, res) => {
  const tender = await ensureTenderKpis(await one('SELECT * FROM tenders WHERE id = ? AND status = ?', [req.params.id, 'open']));
  if (!tender) return fail(res, 404, 'Tender is not open');
  if (await projectAwardedTender(tender.project_id)) return fail(res, 409, 'This project has already been awarded');
  if (req.user.role === 'provider') {
    const provider = await one('SELECT * FROM providers WHERE id = ?', [req.user.provider_id]);
    if (!provider || provider.verification_status !== 'verified') {
      return fail(res, 403, 'Your registration must be verified before you can bid');
    }
  }
  if (await one('SELECT id FROM bids WHERE tender_id = ? AND provider_id = ?', [tender.id, req.user.provider_id])) {
    return fail(res, 409, 'One bid per provider');
  }
  const parsed = await readBidPack(req);
  if (parsed.error) return fail(res, 400, parsed.error);
  const kpiError = validateBidKpiSelection(tender, req);
  if (kpiError) return fail(res, 400, kpiError);
  const pack = parsed.pack;
  const bidId = id('bid');
  await run(`INSERT INTO bids (id, tender_id, provider_id, amount_sar, duration_days, methodology, status, submitted_at, updated_at, profile_confirmed, profile_snapshot_json, cr_copy_path, experience_text, experience_path, technical_proposal, technical_path, financial_proposal, financial_path)
    VALUES (?, ?, ?, ?, ?, ?, 'submitted', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [bidId, tender.id, req.user.provider_id, pack.amount_sar, pack.duration_days, pack.methodology || pack.technical_proposal, now(), now(), pack.profile_confirmed, await providerProfileSnapshot(req.user.provider_id), pack.cr_copy_path, pack.experience_text, pack.experience_path, pack.technical_proposal, pack.technical_path, pack.financial_proposal, pack.financial_path]);
  try {
    await saveBidKpiAnswers(bidId, tender, req);
  } catch (err) {
    await run('DELETE FROM bids WHERE id = ?', [bidId]);
    return fail(res, err.status || 400, err.message);
  }
  await notifyOrgUsers(tender.organization_id, 'عرض جديد على منافسة', tender.title_ar, `/app/tenders/${tender.id}`, 'BID_SUBMITTED');
  await createBidReviewTask(tender, { id: bidId, provider_id: req.user.provider_id, amount_sar: pack.amount_sar });
  const org = await one('SELECT * FROM organizations WHERE id = ?', [tender.organization_id]);
  if (org?.email) {
    const mail = reviewNoticeEmail({
      locale: await organisationLocale(org),
      kind: 'bid',
      name: tender.title_en || tender.title_ar,
      details: `Quoted price: ${pack.amount_sar} SAR`,
      actionUrl: appUrl(`/app/tenders/${tender.id}`)
    });
    await sendMail({ to: org.email, subject: mail.subject, body: mail.text, html: mail.html, relatedType: 'bid', relatedId: bidId });
  }
  await audit({ actorId: req.user.id, action: 'bid.submitted', entity: 'bid', entityId: bidId });
  ok(res, await one('SELECT * FROM bids WHERE id = ?', [bidId]));
});

app.get('/api/provider/bids', authRequired, requireRoles('provider', 'super_admin'), async (req, res) => {
  const providerId = req.user.role === 'super_admin' ? (req.query.provider_id || req.user.provider_id) : req.user.provider_id;
  ok(res, await many(`SELECT b.*, t.title_ar, t.title_en, t.status AS tender_status, t.deadline, o.name_ar AS org_ar, o.name_en AS org_en
    FROM bids b
    JOIN tenders t ON t.id = b.tender_id
    JOIN organizations o ON o.id = t.organization_id
    WHERE b.provider_id = ?
    ORDER BY b.submitted_at DESC`, [providerId]));
});

app.patch('/api/bids/:id', authRequired, requireRoles('provider', 'super_admin'), bidUpload, async (req, res) => {
  const bid = await ensureTenderKpis(await loadBidContext(req.params.id));
  if (!bid || !canAccessBid(req, bid)) return fail(res, 404, 'Bid not found');
  if (req.user.role === 'provider' && bid.provider_id !== req.user.provider_id) return fail(res, 403, 'Forbidden');
  if (!['submitted', 'returned'].includes(bid.status) || bid.tender_status !== 'open') return fail(res, 400, 'This bid can no longer be edited');
  const parsed = await readBidPack(req, bid);
  if (parsed.error) return fail(res, 400, parsed.error);
  const kpiError = validateBidKpiSelection(bid, req);
  if (kpiError) return fail(res, 400, kpiError);
  const pack = parsed.pack;
  await run(`UPDATE bids SET amount_sar = ?, duration_days = ?, methodology = ?, profile_confirmed = ?, profile_snapshot_json = ?, cr_copy_path = ?, experience_text = ?, experience_path = ?, technical_proposal = ?, technical_path = ?, financial_proposal = ?, financial_path = ?, status = 'submitted', updated_at = ? WHERE id = ?`,
    [pack.amount_sar, pack.duration_days, pack.methodology || pack.technical_proposal, pack.profile_confirmed, await providerProfileSnapshot(bid.provider_id), pack.cr_copy_path, pack.experience_text, pack.experience_path, pack.technical_proposal, pack.technical_path, pack.financial_proposal, pack.financial_path, now(), bid.id]);
  try {
    await saveBidKpiAnswers(bid.id, bid, req);
  } catch (err) {
    return fail(res, err.status || 400, err.message);
  }
  await audit({ actorId: req.user.id, organizationId: bid.organization_id, action: 'bid.updated', entity: 'bid', entityId: bid.id });
  ok(res, await one('SELECT * FROM bids WHERE id = ?', [bid.id]));
});

app.post('/api/bids/:id/decline', authRequired, requireRoles('org_admin', 'org_member', 'super_admin'), async (req, res) => {
  const bid = await loadBidContext(req.params.id);
  if (!bid || !assertOrgAccess(req, bid.organization_id)) return fail(res, 403, 'Forbidden');
  if (bid.status !== 'submitted') return fail(res, 400, 'Only submitted bids can be declined');
  const reason = String(req.body?.reason || '').trim();
  if (!reason) return fail(res, 400, 'Rejection reason is required');
  await run(`UPDATE bids SET status = 'declined', org_response = ?, org_responded_at = ?, updated_at = ? WHERE id = ?`, [reason, now(), now(), bid.id]);
  await closeBidReviewTask(bid.id, 'cancelled');
  const providerUser = await one('SELECT id, email, locale FROM users WHERE provider_id = ?', [bid.provider_id]);
  await notify(providerUser?.id, 'تم رفض العرض', reason, `/provider/bids`);
  const providerEmail = bid.provider_email || providerUser?.email;
  if (providerEmail) {
    const mail = reviewNoticeEmail({
      locale: providerUser?.locale || 'ar',
      kind: 'bid',
      name: bid.title_en || bid.title_ar,
      details: bid.provider_en || bid.provider_ar || '',
      actionUrl: appUrl('/provider/bids'),
      approved: false,
      reason
    });
    await sendMail({ to: providerEmail, subject: mail.subject, body: mail.text, html: mail.html, relatedType: 'bid', relatedId: bid.id });
  }
  await audit({ actorId: req.user.id, organizationId: bid.organization_id, action: 'bid.declined', entity: 'bid', entityId: bid.id, details: { reason } });
  ok(res, await one('SELECT * FROM bids WHERE id = ?', [bid.id]));
});

app.get('/api/bids/:id/messages', authRequired, async (req, res) => {
  const bid = await loadBidContext(req.params.id);
  if (!bid || !canAccessBid(req, bid)) return fail(res, 404, 'Bid not found');
  ok(res, await many(`SELECT m.*, u.first_name, u.last_name FROM bid_messages m LEFT JOIN users u ON u.id = m.sender_id WHERE m.bid_id = ? ORDER BY m.created_at`, [bid.id]));
});

app.post('/api/bids/:id/messages', authRequired, async (req, res) => {
  const bid = await loadBidContext(req.params.id);
  if (!bid || !canAccessBid(req, bid)) return fail(res, 404, 'Bid not found');
  const body = String(req.body?.body || '').trim();
  if (!body) return fail(res, 400, 'Message is required');
  const messageId = id('bmsg');
  await run(`INSERT INTO bid_messages (id, bid_id, sender_id, sender_role, body, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
    [messageId, bid.id, req.user.id, req.user.role, body, now()]);
  if (['org_admin', 'org_member', 'super_admin'].includes(req.user.role) && req.user.role !== 'provider') {
    if (assertOrgAccess(req, bid.organization_id) || req.user.role === 'super_admin') {
      await markBidResponded(bid.id, body);
      const providerUser = await one('SELECT id FROM users WHERE provider_id = ?', [bid.provider_id]);
      await notify(providerUser?.id, 'رسالة من الجهة حول عرضك', body, `/provider/opportunities/${bid.tender_id}`);
    }
  } else if (req.user.role === 'provider') {
    await notifyOrgUsers(bid.organization_id, 'رسالة من مزوّد الخدمة', body, `/app/tenders/${bid.tender_id}`);
  }
  ok(res, await one('SELECT * FROM bid_messages WHERE id = ?', [messageId]));
});

app.get('/api/admin/bid-followups', authRequired, requireRoles('super_admin'), async (_req, res) => {
  ok(res, await many(`SELECT b.*, t.title_ar, t.title_en, t.status AS tender_status, t.organization_id,
      o.name_ar AS org_ar, o.name_en AS org_en, o.email AS org_email,
      p.name_ar AS provider_ar, p.name_en AS provider_en, p.email AS provider_email
    FROM bids b
    JOIN tenders t ON t.id = b.tender_id
    JOIN organizations o ON o.id = t.organization_id
    LEFT JOIN providers p ON p.id = b.provider_id
    WHERE b.status = 'submitted' AND b.org_responded_at IS NULL
    ORDER BY b.submitted_at ASC`));
});

app.post('/api/admin/bid-followups/:id/remind', authRequired, requireRoles('super_admin'), async (req, res) => {
  const bid = await loadBidContext(req.params.id);
  if (!bid) return fail(res, 404, 'Bid not found');
  if (bid.status !== 'submitted' || bid.org_responded_at) return fail(res, 400, 'This bid already has an organisation response');
  const note = String(req.body?.note || '').trim() || `Please respond to the bid from ${bid.provider_en || bid.provider_ar || 'the service provider'} on ${bid.title_en || bid.title_ar}.`;
  await run(`UPDATE bids SET followup_at = ?, followup_note = ?, updated_at = ? WHERE id = ?`, [now(), note, now(), bid.id]);
  await notifyOrgUsers(bid.organization_id, 'يرجى الرد على عرض مزوّد الخدمة', note, `/app/tenders/${bid.tender_id}`);
  if (bid.org_email) {
    await sendMail({
      to: bid.org_email,
      subject: 'GreenImpact: please respond to a service provider bid',
      body: `${note}\n\nOpen the tender: ${appUrl()}/app/tenders/${bid.tender_id}`,
      relatedType: 'bid',
      relatedId: bid.id
    });
  }
  await audit({ actorId: req.user.id, organizationId: bid.organization_id, action: 'bid.followup', entity: 'bid', entityId: bid.id, details: { note } });
  ok(res, await loadBidContext(bid.id));
});

app.post('/api/tenders/:id/award', authRequired, requireRoles('org_admin', 'super_admin'), async (req, res) => {
  const tender = await one('SELECT * FROM tenders WHERE id = ?', [req.params.id]);
  if (!tender || !assertOrgAccess(req, tender.organization_id)) return fail(res, 403, 'Forbidden');
  const bid = await one('SELECT * FROM bids WHERE id = ? AND tender_id = ?', [req.body?.bid_id, tender.id]);
  if (!bid) return fail(res, 404, 'Bid not found');
  const offeredKpis = await one('SELECT COUNT(*) AS c FROM bid_kpi_answers WHERE bid_id = ?', [bid.id]);
  if (tenderKpiItems(tender).length && Number(offeredKpis?.c || 0) > 0 && bid.technical_status !== 'complied') {
    return fail(res, 400, 'Mark the technical proposal Complied before reviewing the financial proposal and awarding');
  }
  await run(`UPDATE bids SET status = 'declined', org_responded_at = COALESCE(org_responded_at, ?), updated_at = ? WHERE tender_id = ? AND id != ?`, [now(), now(), tender.id, bid.id]);
  await run(`UPDATE bids SET status = 'awarded', org_responded_at = ?, org_response = 'awarded', updated_at = ? WHERE id = ?`, [now(), now(), bid.id]);
  await run(`UPDATE tenders SET status = 'awarded', awarded_bid_id = ? WHERE id = ?`, [bid.id, tender.id]);
  const contractId = id('ctr');
  const organization = await one('SELECT signature_name, signature_data, signed_at FROM organizations WHERE id = ?', [tender.organization_id]);
  await run(`INSERT INTO contracts (id, tender_id, project_id, organization_id, provider_id, title, value_sar, status, agreement_text, starts_at, created_at, contract_number, offered_at, org_signature_name, org_signature_data, org_signed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'offered', ?, ?, ?, ?, ?, ?, ?, ?)`,
    [contractId, tender.id, tender.project_id, tender.organization_id, bid.provider_id, tender.title_ar, bid.amount_sar,
      'اتفاقية خدمة أُرسلت تلقائياً بعد ترسية المنافسة. المنصة ليست طرفاً في التعاقد بين الجهة والمزوّد.', now(), now(), await nextContractNumber(), now(),
      organization?.signature_name || null, organization?.signature_data || null, organization?.signed_at || now()]);
  await ensureAwardMilestone(await one('SELECT * FROM contracts WHERE id = ?', [contractId]));
  const providerUser = await one('SELECT id FROM users WHERE provider_id = ?', [bid.provider_id]);
  await createAwardTasks(tender, bid, contractId);
  await run(`UPDATE tasks SET status = 'done' WHERE kind = 'award_org' AND related_id = ?`, [`${contractId}:Review and send the awarded contract`]);
  await notify(providerUser?.id, 'عقد بانتظار موافقتكم', tender.title_ar, `/provider/contracts/${contractId}`, 'TENDER_AWARDED');
  await notifyOrgUsers(tender.organization_id, 'أُرسلت اتفاقية المشروع إلى المزوّد', tender.title_ar, `/app/contracts/${contractId}`, 'TASK_ASSIGNED');
  await audit({ actorId: req.user.id, organizationId: tender.organization_id, action: 'tender.awarded', entity: 'tender', entityId: tender.id, details: { bid: bid.id, contract: contractId } });
  ok(res, { contract_id: contractId });
});

app.post('/api/objections/:id/mediate', authRequired, requireRoles('super_admin'), async (req, res) => {
  await run(`UPDATE objections SET status = 'mediated', ruling = ? WHERE id = ?`, [req.body?.ruling || '', req.params.id]);
  ok(res, await one('SELECT * FROM objections WHERE id = ?', [req.params.id]));
});
app.get('/api/objections', authRequired, async (req, res) => {
  if (req.user.role === 'super_admin') {
    return ok(res, await many(`SELECT o.*, c.title AS contract_title FROM objections o JOIN contracts c ON c.id = o.contract_id ORDER BY o.created_at DESC`));
  }
  if (req.user.role === 'provider') {
    return ok(res, await many(`SELECT o.*, c.title AS contract_title FROM objections o JOIN contracts c ON c.id = o.contract_id WHERE c.provider_id = ? ORDER BY o.created_at DESC`, [req.user.provider_id]));
  }
  ok(res, await many(`SELECT o.*, c.title AS contract_title FROM objections o JOIN contracts c ON c.id = o.contract_id WHERE c.organization_id = ? ORDER BY o.created_at DESC`, [req.user.organization_id]));
});

app.post('/api/evidence', authRequired, evidenceUpload.single('file'), async (req, res) => {
  if (req.user.role !== 'provider' && req.user.role !== 'super_admin') return fail(res, 403, 'Only the service provider or platform admin can add evidence');
  let organizationId = req.user.organization_id;
  let projectId = req.body.project_id || null;
  let contractId = req.body.contract_id || null;
  if (req.user.role === 'provider') {
    const contract = contractId
      ? await one('SELECT * FROM contracts WHERE id = ? AND provider_id = ?', [contractId, req.user.provider_id])
      : await one('SELECT * FROM contracts WHERE project_id = ? AND provider_id = ? ORDER BY created_at DESC LIMIT 1', [projectId, req.user.provider_id]);
    if (!contract) return fail(res, 403, 'Evidence can be added only on an awarded contract');
    organizationId = contract.organization_id;
    projectId = contract.project_id;
    contractId = contract.id;
  } else if (projectId) {
    const project = await one('SELECT id, organization_id FROM projects WHERE id = ?', [projectId]);
    if (!project) return fail(res, 404, 'Project not found');
    organizationId = project.organization_id;
    const contract = await one('SELECT id FROM contracts WHERE project_id = ? ORDER BY created_at DESC LIMIT 1', [projectId]);
    contractId = contract?.id || null;
  }
  if (!req.file) return fail(res, 400, 'Photo is required');
  const milestoneId = req.body.milestone_id || null;
  if (milestoneId) {
    const milestone = await one('SELECT id, project_id FROM milestones WHERE id = ?', [milestoneId]);
    if (!milestone || milestone.project_id !== projectId) return fail(res, 400, 'Select a milestone on this project');
  }
  const evId = id('evd');
  await run(`INSERT INTO evidence (id, organization_id, project_id, contract_id, milestone_id, title, kind, notes, lat, lng, file_path, submitted_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [evId, organizationId, projectId, contractId, milestoneId,
      req.body.title || 'Evidence', req.body.kind || 'photo', req.body.notes || '', req.body.lat || null, req.body.lng || null,
      `/uploads/${req.file.filename}`, req.user.id, now()]);
  const project = projectId ? await one('SELECT name_ar, name_en FROM projects WHERE id = ?', [projectId]) : null;
  const title = req.body.title || project?.name_en || project?.name_ar || 'Evidence';
  if (organizationId) {
    await notifyOrgUsers(organizationId, req.user.role === 'provider' ? 'دليل جديد من المزوّد' : 'دليل جديد من مسؤول المنصة', title, '/app/evidence', 'EVIDENCE_SUBMITTED');
  }
  if (req.user.role === 'provider') await notifyAdmins('دليل جديد من المزوّد', title, '/admin/projects');
  ok(res, await one('SELECT * FROM evidence WHERE id = ?', [evId]));
});
app.get('/api/evidence', authRequired, async (req, res) => {
  const sql = `SELECT e.*, p.code AS project_code, p.name_ar AS project_ar, p.name_en AS project_en, o.name_ar AS org_ar, o.name_en AS org_en,
      m.title_ar AS milestone_ar, m.title_en AS milestone_en
    FROM evidence e
    LEFT JOIN projects p ON p.id = e.project_id
    LEFT JOIN organizations o ON o.id = e.organization_id
    LEFT JOIN milestones m ON m.id = e.milestone_id`;
  if (req.user.role === 'super_admin') return ok(res, await many(`${sql} ORDER BY e.created_at DESC`));
  if (req.user.role === 'provider') {
    return ok(res, await many(`${sql}
      WHERE e.submitted_by = ?
         OR e.contract_id IN (SELECT id FROM contracts WHERE provider_id = ?)
         OR e.project_id IN (SELECT project_id FROM contracts WHERE provider_id = ?)
      ORDER BY e.created_at DESC`, [req.user.id, req.user.provider_id, req.user.provider_id]));
  }
  ok(res, await many(`${sql} WHERE e.organization_id = ? OR e.submitted_by = ? ORDER BY e.created_at DESC`, [req.user.organization_id, req.user.id]));
});

// People
registerVolunteers(app, { authRequired, optionalAuth, requireRoles, orgIdOf, ok, fail, notifyAdmins, sendMail, appUrl, requestLocale, clientIp });
app.get('/api/volunteer/logs', authRequired, async (req, res) => {
  if (req.user.role === 'volunteer') {
    return ok(res, await many(`SELECT vl.*, v.name FROM volunteer_logs vl JOIN volunteers v ON v.id = vl.volunteer_id WHERE v.user_id = ? ORDER BY vl.logged_at DESC`, [req.user.id]));
  }
  if (req.user.role === 'super_admin') {
    return ok(res, await many(`SELECT vl.*, v.name FROM volunteer_logs vl JOIN volunteers v ON v.id = vl.volunteer_id ORDER BY vl.logged_at DESC`));
  }
  ok(res, await many(`SELECT vl.*, v.name FROM volunteer_logs vl JOIN volunteers v ON v.id = vl.volunteer_id WHERE v.organization_id = ? ORDER BY vl.logged_at DESC`, [orgIdOf(req)]));
});
app.post('/api/volunteers/:id/hours', authRequired, async (req, res) => {
  await run(`INSERT INTO volunteer_logs (id, volunteer_id, project_id, hours, activity, logged_at, verified) VALUES (?, ?, ?, ?, ?, ?, FALSE)`,
    [id('vl'), req.params.id, req.body.project_id || null, Number(req.body.hours || 0), req.body.activity || '', now()]);
  await run('UPDATE volunteers SET hours_total = hours_total + ? WHERE id = ?', [Number(req.body.hours || 0), req.params.id]);
  ok(res, await one('SELECT * FROM volunteers WHERE id = ?', [req.params.id]));
});
app.patch('/api/volunteer/logs/:id/verify', authRequired, requireRoles('org_admin', 'org_member', 'super_admin'), async (req, res) => {
  await run('UPDATE volunteer_logs SET verified = TRUE WHERE id = ?', [req.params.id]);
  ok(res, await one('SELECT * FROM volunteer_logs WHERE id = ?', [req.params.id]));
});

registerBeneficiaries(app, { authRequired, requireRoles, orgIdOf, ok, fail });

registerPartners(app, { authRequired, requireRoles, orgIdOf, ok, fail });
registerContracts(app, { authRequired, ok, fail });
registerInvoices(app, { authRequired, requireRoles, ok, fail, logoUpload });

// Impact / finance / reports
app.get('/api/reports', authRequired, async (req, res) => {
  if (req.user.role === 'government') return ok(res, await many(`SELECT * FROM reports WHERE status = 'approved' ORDER BY created_at DESC`));
  if (req.user.role === 'super_admin') return ok(res, await many('SELECT * FROM reports ORDER BY created_at DESC'));
  ok(res, await many('SELECT * FROM reports WHERE organization_id = ? ORDER BY created_at DESC', [req.user.organization_id]));
});
app.get('/api/reports/:id', authRequired, async (req, res) => {
  const report = await one('SELECT * FROM reports WHERE id = ?', [req.params.id]);
  if (!report) return fail(res, 404, 'Report not found');
  if (req.user.role === 'government' && report.status !== 'approved') return fail(res, 403, 'Forbidden');
  if (!['super_admin', 'government'].includes(req.user.role) && report.organization_id !== req.user.organization_id) {
    return fail(res, 403, 'Forbidden');
  }
  ok(res, { ...report, body: parseJson(report.body_json, {}) });
});
app.post('/api/reports', authRequired, requireRoles('org_admin', 'org_member', 'super_admin'), async (req, res) => {
  const rid = id('rpt');
  await run(`INSERT INTO reports (id, organization_id, project_id, kind, title, status, body_json, created_by, created_at) VALUES (?, ?, ?, ?, ?, 'draft', ?, ?, ?)`,
    [rid, orgIdOf(req), req.body.project_id || null, req.body.kind || 'impact', req.body.title, JSON.stringify(req.body.body || {}), req.user.id, now()]);
  ok(res, await one('SELECT * FROM reports WHERE id = ?', [rid]));
});
app.post('/api/reports/:id/submit', authRequired, requireRoles('org_admin', 'org_member', 'super_admin'), async (req, res) => {
  await run(`UPDATE reports SET status = 'in_review' WHERE id = ?`, [req.params.id]);
  ok(res, await one('SELECT * FROM reports WHERE id = ?', [req.params.id]));
});
app.post('/api/reports/:id/approve', authRequired, requireRoles('org_admin', 'super_admin'), async (req, res) => {
  await run(`UPDATE reports SET status = 'approved', approved_at = ? WHERE id = ?`, [now(), req.params.id]);
  ok(res, await one('SELECT * FROM reports WHERE id = ?', [req.params.id]));
});
app.get('/api/sroi', authRequired, async (req, res) => {
  if (req.user.role === 'super_admin') return ok(res, await many('SELECT * FROM sroi_studies ORDER BY id DESC'));
  ok(res, await many('SELECT * FROM sroi_studies WHERE organization_id = ?', [orgIdOf(req)]));
});
app.post('/api/sroi', authRequired, requireRoles('org_admin', 'org_member', 'super_admin'), async (req, res) => {
  const sid = id('sroi');
  const investment = Number(req.body.investment_sar || 0);
  const value = Number(req.body.social_value_sar || 0);
  await run(`INSERT INTO sroi_studies (id, organization_id, project_id, investment_sar, social_value_sar, ratio, assumptions, status) VALUES (?, ?, ?, ?, ?, ?, ?, 'draft')`,
    [sid, orgIdOf(req), req.body.project_id || null, investment, value, investment ? Number((value / investment).toFixed(2)) : 0, req.body.assumptions || '']);
  ok(res, await one('SELECT * FROM sroi_studies WHERE id = ?', [sid]));
});
app.get('/api/esg', authRequired, async (req, res) => {
  if (req.user.role === 'super_admin') return ok(res, await many('SELECT * FROM esg_assessments ORDER BY created_at DESC'));
  ok(res, await many('SELECT * FROM esg_assessments WHERE organization_id = ?', [orgIdOf(req)]));
});
app.post('/api/esg', authRequired, requireRoles('org_admin', 'org_member', 'super_admin'), async (req, res) => {
  const eid = id('esg');
  await run(`INSERT INTO esg_assessments (id, organization_id, environment_score, social_score, governance_score, notes, status, created_at) VALUES (?, ?, ?, ?, ?, ?, 'draft', ?)`,
    [eid, orgIdOf(req), Number(req.body.environment_score || 0), Number(req.body.social_score || 0), Number(req.body.governance_score || 0), req.body.notes || '', now()]);
  ok(res, await one('SELECT * FROM esg_assessments WHERE id = ?', [eid]));
});
app.post('/api/invoices/:id/pay', authRequired, requireRoles('org_admin', 'super_admin', 'platform_staff'), async (req, res) => {
  const invoice = await one('SELECT * FROM invoices WHERE id = ?', [req.params.id]);
  if (!invoice) return fail(res, 404, 'Invoice not found');
  if (!isPlatformUser(req.user) && invoice.organization_id !== req.user.organization_id) return fail(res, 403, 'Forbidden');
  if (invoice.status === 'paid') return ok(res, invoice);
  if (invoice.status !== 'issued' && invoice.status !== 'overdue') return fail(res, 400, 'The invoice is not payable.');
  if (invoice.milestone_id) {
    const milestone = await one('SELECT * FROM milestones WHERE id = ?', [invoice.milestone_id]);
    if (!milestone || !['accepted', 'invoiced', 'paid'].includes(milestone.status)) {
      return fail(res, 400, 'The KPI milestone must be completed before the invoice can be approved');
    }
  }
  const paid = await recordInvoicePayment({
    invoice,
    reference: req.body?.payment_reference || req.body?.reference || invoice.number,
    paidAt: req.body?.paid_at || now(),
    method: req.body?.method || 'bank_transfer'
  });
  await sendInvoicePaidNotice(invoice.id);
  await audit({ actorId: req.user.id, organizationId: invoice.organization_id, action: 'invoice.paid', entity: 'invoice', entityId: invoice.id });
  ok(res, paid);
});
app.get('/api/provider/me', authRequired, requireRoles('provider', 'super_admin'), async (req, res) => {
  if (req.user.role === 'super_admin' && !req.user.provider_id) {
    return ok(res, { providers: await many('SELECT * FROM providers ORDER BY created_at DESC'), provider: null, licenses: [], performance: { visible: false, accepted_milestones: 0 } });
  }
  const onboarding = await providerOnboardingPayload(req.user.provider_id);
  const accepted = (await one(`SELECT COUNT(*) AS c FROM milestones m JOIN contracts c ON c.id = m.contract_id WHERE c.provider_id = ? AND m.status = 'accepted'`, [req.user.provider_id])).c;
  ok(res, {
    ...onboarding,
    performance: accepted >= 3 ? { visible: true, accepted_milestones: accepted } : { visible: false, accepted_milestones: accepted, note: 'Shown after 3 accepted milestones' }
  });
});
app.get('/api/provider/onboarding', authRequired, requireRoles('provider'), async (req, res) => {
  const payload = await providerOnboardingPayload(req.user.provider_id);
  if (!payload) return fail(res, 404, 'Provider not found');
  ok(res, payload);
});
app.post('/api/provider/licenses', authRequired, requireRoles('provider'), upload.single('file'), async (req, res) => {
  const provider = await one('SELECT * FROM providers WHERE id = ?', [req.user.provider_id]);
  if (!provider) return fail(res, 404, 'Provider not found');
  if (provider.verification_status === 'verified') return fail(res, 400, 'Verified providers manage licences from the profile after contacting the platform team');
  const title = String(req.body?.title || '').trim();
  if (!title) return fail(res, 400, 'Licence title is required');
  const licenseId = id('lic');
  await run(`INSERT INTO provider_licenses (id, provider_id, title, license_no, expires_at, file_path, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'submitted', ?)`,
    [licenseId, provider.id, title, req.body?.license_no || '', req.body?.expires_at || null, req.file ? `/uploads/${req.file.filename}` : null, now()]);
  if (provider.verification_status === 'rejected') {
    await run(`UPDATE providers SET verification_status = 'pending', rejection_reason = NULL WHERE id = ?`, [provider.id]);
  }
  await audit({ actorId: req.user.id, action: 'provider.license.add', entity: 'provider_license', entityId: licenseId });
  ok(res, await providerOnboardingPayload(provider.id));
});
app.delete('/api/provider/licenses/:id', authRequired, requireRoles('provider'), async (req, res) => {
  const license = await one('SELECT * FROM provider_licenses WHERE id = ? AND provider_id = ?', [req.params.id, req.user.provider_id]);
  if (!license) return fail(res, 404, 'Licence not found');
  if (license.status === 'verified') return fail(res, 400, 'Verified licences cannot be removed');
  await run('DELETE FROM provider_licenses WHERE id = ?', [license.id]);
  ok(res, await providerOnboardingPayload(req.user.provider_id));
});
app.post('/api/provider/submit-review', authRequired, requireRoles('provider'), async (req, res) => {
  const provider = await one('SELECT * FROM providers WHERE id = ?', [req.user.provider_id]);
  if (!provider) return fail(res, 404, 'Provider not found');
  const licenses = await many('SELECT id FROM provider_licenses WHERE provider_id = ?', [provider.id]);
  if (!licenses.length) return fail(res, 400, 'Add at least one licence or certificate before submitting for review');
  await run(`UPDATE providers SET verification_status = 'pending', admin_new = TRUE, rejection_reason = NULL, updated_at = ? WHERE id = ?`, [now(), provider.id]);
  await notifyAdmins('طلب تحقق مزوّد جاهز للمراجعة', provider.name_ar, `/admin/providers/${provider.id}`, {
    kind: 'provider',
    name: provider.name_en || provider.name_ar,
    email: provider.email,
    details: 'Provider submitted registration details for review.',
    relatedType: 'provider',
    relatedId: provider.id
  });
  await audit({ actorId: req.user.id, action: 'provider.submitted_for_review', entity: 'provider', entityId: provider.id });
  ok(res, await providerOnboardingPayload(provider.id));
});
app.get('/api/my-work', authRequired, async (req, res) => {
  const sql = `SELECT t.*, p.name_ar AS project_ar, p.name_en AS project_en, u.first_name, u.last_name
               FROM tasks t
               LEFT JOIN projects p ON p.id = t.project_id
               LEFT JOIN users u ON u.id = t.assignee_id`;
  if (req.user.role === 'super_admin' || req.user.role === 'platform_staff') {
    return ok(res, await many(`${sql} ORDER BY t.due_date`));
  }
  if (req.user.role === 'provider') {
    return ok(res, await many(`${sql}
      WHERE t.status <> 'cancelled'
        AND (t.assignee_id = ?
         OR (COALESCE(t.owner_role, 'provider') = 'provider' AND t.project_id IN (SELECT project_id FROM contracts WHERE provider_id = ?)))
      ORDER BY CASE WHEN t.status = 'done' THEN 1 ELSE 0 END, t.due_date`, [req.user.id, req.user.provider_id]));
  }
  ok(res, await many(`${sql}
    WHERE t.status <> 'cancelled'
      AND (t.assignee_id = ?
       OR (p.organization_id = ? AND COALESCE(t.owner_role, 'org') = 'org'))
    ORDER BY CASE WHEN t.status = 'done' THEN 1 ELSE 0 END, t.due_date`, [req.user.id, req.user.organization_id]));
});
app.get('/api/export', authRequired, requireRoles('org_admin', 'super_admin'), async (req, res) => {
  if (req.user.role === 'super_admin' && !req.query.org) {
    return ok(res, {
      organizations: await many('SELECT * FROM organizations'),
      projects: await many('SELECT * FROM projects'),
      tenders: await many('SELECT * FROM tenders'),
      contracts: await many('SELECT * FROM contracts'),
      volunteers: await many('SELECT * FROM volunteers'),
      beneficiaries: await many('SELECT * FROM beneficiaries'),
      providers: await many('SELECT * FROM providers'),
      invoices: await many('SELECT * FROM invoices')
    });
  }
  const orgId = orgIdOf(req);
  ok(res, {
    organization: await one('SELECT * FROM organizations WHERE id = ?', [orgId]),
    projects: await many('SELECT * FROM projects WHERE organization_id = ?', [orgId]),
    tenders: await many('SELECT * FROM tenders WHERE organization_id = ?', [orgId]),
    contracts: await many('SELECT * FROM contracts WHERE organization_id = ?', [orgId]),
    volunteers: await many('SELECT * FROM volunteers WHERE organization_id = ?', [orgId]),
    beneficiaries: await many('SELECT * FROM beneficiaries WHERE organization_id = ?', [orgId])
  });
});

app.patch('/api/auth/profile', authRequired, async (req, res) => {
  const { first_name, last_name, phone, locale } = req.body || {};
  if (first_name != null && !isName(first_name)) return fail(res, 400, 'First name is required');
  if (last_name != null && !isName(last_name)) return fail(res, 400, 'Last name is required');
  if (phone && !isPhone(phone)) return fail(res, 400, 'Enter a valid mobile number');
  const nextLocale = locale === 'en' || locale === 'ar' ? locale : null;
  await run('UPDATE users SET first_name = COALESCE(?, first_name), last_name = COALESCE(?, last_name), phone = COALESCE(?, phone), locale = COALESCE(?, locale) WHERE id = ?',
    [first_name, last_name, phone, nextLocale, req.user.id]);
  ok(res, publicUser(await one('SELECT * FROM users WHERE id = ?', [req.user.id])));
});

app.post('/api/admin/projects/:id/approve', authRequired, requireRoles('super_admin'), async (req, res) => {
  const project = await one('SELECT * FROM projects WHERE id = ?', [req.params.id]);
  if (!project) return fail(res, 404, 'Project not found');
  const coverage = await kpiCoverage(project);
  if (coverage.missing) return fail(res, 400, 'KPIs are missing. Reject, cancel, or disapprove the project, or ask the organisation to add KPIs.');
  if (!coverage.allApproved) return fail(res, 400, 'Approve every selected KPI before approving the project');
  await run(`UPDATE projects SET approval_status = 'approved', status = CASE WHEN status = 'draft' THEN 'active' ELSE status END, review_note = ?, reviewed_at = ?, reviewed_by = ?, updated_at = ? WHERE id = ?`,
    [req.body?.note || null, now(), req.user.id, now(), project.id]);
  const approved = await one('SELECT * FROM projects WHERE id = ?', [project.id]);
  await ensureProjectBudget(approved);
  await ensureProjectTender(approved);
  await ensureProjectVolunteerOpportunity(approved);
  await ensureKpiDeliveryPlan(approved);
  await notifyOrgUsers(project.organization_id, 'تم اعتماد المشروع', project.name_ar, `/app/projects/${project.id}`);
  const org = await one('SELECT * FROM organizations WHERE id = ?', [project.organization_id]);
  if (org?.email) {
    const mail = reviewNoticeEmail({
      locale: await organisationLocale(org),
      kind: 'project',
      name: project.name_en || project.name_ar,
      details: `${project.code || project.id} · ${Number(project.budget_sar || 0)} SAR`,
      actionUrl: appUrl(`/app/projects/${project.id}`),
      approved: true
    });
    await sendMail({ to: org.email, subject: mail.subject, body: mail.text, html: mail.html, relatedType: 'project', relatedId: project.id });
  }
  await audit({ actorId: req.user.id, organizationId: project.organization_id, action: 'admin.project.approve', entity: 'project', entityId: project.id });
  ok(res, await one('SELECT * FROM projects WHERE id = ?', [project.id]));
});

app.post('/api/admin/projects/:id/reject', authRequired, requireRoles('super_admin'), async (req, res) => {
  const project = await one('SELECT * FROM projects WHERE id = ?', [req.params.id]);
  if (!project) return fail(res, 404, 'Project not found');
  const reason = String(req.body?.reason || '').trim();
  if (!reason) return fail(res, 400, 'Rejection reason is required');
  await run(`UPDATE projects SET approval_status = 'rejected', review_note = ?, reviewed_at = ?, reviewed_by = ?, updated_at = ? WHERE id = ?`,
    [reason, now(), req.user.id, now(), project.id]);
  await notifyOrgUsers(project.organization_id, 'رُفض المشروع', reason, `/app/projects/${project.id}`);
  const org = await one('SELECT * FROM organizations WHERE id = ?', [project.organization_id]);
  if (org?.email) {
    const mail = reviewNoticeEmail({
      locale: await organisationLocale(org),
      kind: 'project',
      name: project.name_en || project.name_ar,
      details: project.code || project.id,
      actionUrl: appUrl(`/app/projects/${project.id}`),
      approved: false,
      reason
    });
    await sendMail({ to: org.email, subject: mail.subject, body: mail.text, html: mail.html, relatedType: 'project', relatedId: project.id });
  }
  await audit({ actorId: req.user.id, organizationId: project.organization_id, action: 'admin.project.reject', entity: 'project', entityId: project.id, details: { reason } });
  ok(res, await one('SELECT * FROM projects WHERE id = ?', [project.id]));
});

async function closeProjectReview(req, res, approvalStatus, action) {
  const project = await one('SELECT * FROM projects WHERE id = ?', [req.params.id]);
  if (!project) return fail(res, 404, 'Project not found');
  const reason = String(req.body?.reason || '').trim();
  if (!reason) return fail(res, 400, 'A reason is required');
  await run(`UPDATE projects SET approval_status = ?, status = CASE WHEN ? = 'cancelled' THEN 'archived' ELSE status END, review_note = ?, reviewed_at = ?, reviewed_by = ?, updated_at = ? WHERE id = ?`,
    [approvalStatus, approvalStatus, reason, now(), req.user.id, now(), project.id]);
  await notifyOrgUsers(project.organization_id, approvalStatus === 'cancelled' ? 'أُلغي المشروع' : 'رُفض اعتماد المشروع', reason, `/app/projects/${project.id}`);
  await audit({ actorId: req.user.id, organizationId: project.organization_id, action, entity: 'project', entityId: project.id, details: { reason } });
  ok(res, await one('SELECT * FROM projects WHERE id = ?', [project.id]));
}

app.post('/api/admin/projects/:id/cancel', authRequired, requireRoles('super_admin'), async (req, res) => {
  await closeProjectReview(req, res, 'cancelled', 'admin.project.cancel');
});

app.post('/api/admin/projects/:id/disapprove', authRequired, requireRoles('super_admin'), async (req, res) => {
  await closeProjectReview(req, res, 'disapproved', 'admin.project.disapprove');
});

app.patch('/api/projects/:id', authRequired, requireRoles('org_admin', 'org_member', 'super_admin'), async (req, res) => {
  const project = await one('SELECT * FROM projects WHERE id = ?', [req.params.id]);
  if (!project || !assertOrgAccess(req, project.organization_id)) return fail(res, 403, 'Forbidden');
  const b = req.body || {};
  const nextStatus = req.user.role === 'super_admin' || isApproved(project) ? b.status : project.status;
  const completing = project.status !== 'completed' && nextStatus === 'completed';
  if (completing) {
    const blocker = completionBlocker(project);
    if (blocker) return fail(res, 400, blocker);
    const delivery = await projectDeliveryBlockers(project.id);
    if (delivery.blocked) {
      await notifyProviderToFinishDelivery(project);
      return fail(res, 400, 'Ask the provider to complete the open tasks and milestones first');
    }
  }
  await run(`UPDATE projects SET name_ar = COALESCE(?, name_ar), name_en = COALESCE(?, name_en), summary_ar = COALESCE(?, summary_ar),
       summary_en = COALESCE(?, summary_en), status = COALESCE(?, status), budget_sar = COALESCE(?, budget_sar), city = COALESCE(?, city)
       WHERE id = ?`,
    [b.name_ar, b.name_en, b.summary_ar, b.summary_en, completing ? project.status : nextStatus, b.budget_sar, b.city, project.id]);
  let updated = await one('SELECT * FROM projects WHERE id = ?', [project.id]);
  if (completing) updated = await markProjectCompleted(updated);
  await audit({ actorId: req.user.id, organizationId: project.organization_id, action: completing ? 'project.completed' : 'project.updated', entity: 'project', entityId: project.id });
  ok(res, updated);
});

app.post('/api/projects/:id/complete', authRequired, requireRoles('org_admin', 'org_member', 'super_admin'), async (req, res) => {
  const project = await one('SELECT * FROM projects WHERE id = ?', [req.params.id]);
  if (!project || !assertOrgAccess(req, project.organization_id)) return fail(res, 403, 'Forbidden');
  const blocker = completionBlocker(project);
  if (blocker) return fail(res, 400, blocker);
  const delivery = await projectDeliveryBlockers(project.id);
  if (delivery.blocked) {
    await notifyProviderToFinishDelivery(project);
    return fail(res, 400, 'Ask the provider to complete the open tasks and milestones first');
  }
  const updated = await markProjectCompleted(project);
  await audit({ actorId: req.user.id, organizationId: project.organization_id, action: 'project.completed', entity: 'project', entityId: project.id });
  ok(res, updated);
});

app.post('/api/projects/:id/ask-provider-complete', authRequired, requireRoles('org_admin', 'org_member', 'super_admin'), async (req, res) => {
  const project = await one('SELECT * FROM projects WHERE id = ?', [req.params.id]);
  if (!project || !assertOrgAccess(req, project.organization_id)) return fail(res, 403, 'Forbidden');
  const delivery = await projectDeliveryBlockers(project.id);
  if (!delivery.blocked) return fail(res, 400, 'There are no open tasks or milestones');
  await notifyProviderToFinishDelivery(project);
  ok(res, delivery);
});

app.patch('/api/beneficiaries/:id', authRequired, requireRoles('org_admin', 'org_member', 'super_admin'), async (req, res) => {
  const row = await one('SELECT * FROM beneficiaries WHERE id = ?', [req.params.id]);
  if (!row) return fail(res, 404, 'Beneficiary not found');
  if (req.user.role !== 'super_admin' && row.organization_id !== req.user.organization_id) return fail(res, 403, 'Forbidden');
  const b = req.body || {};
  await run(`UPDATE beneficiaries SET
       name = COALESCE(?, name), first_name = COALESCE(?, first_name), last_name = COALESCE(?, last_name),
       preferred_name = COALESCE(?, preferred_name), category = COALESCE(?, category), region = COALESCE(?, region),
       city = COALESCE(?, city), phone = COALESCE(?, phone), email = COALESCE(?, email), notes = COALESCE(?, notes),
       consent = COALESCE(?, consent), status = COALESCE(?, status), updated_at = ?
     WHERE id = ?`,
    [b.name, b.first_name, b.last_name, b.preferred_name, b.category, b.region, b.city, b.phone, b.email, b.notes,
      b.consent == null ? null : Boolean(b.consent), b.status, now(), row.id]);
  ok(res, await one('SELECT * FROM beneficiaries WHERE id = ?', [row.id]));
});
app.delete('/api/beneficiaries/:id', authRequired, requireRoles('org_admin', 'super_admin'), async (req, res) => {
  const row = await one('SELECT * FROM beneficiaries WHERE id = ?', [req.params.id]);
  if (!row) return fail(res, 404, 'Beneficiary not found');
  if (req.user.role !== 'super_admin' && row.organization_id !== req.user.organization_id) return fail(res, 403, 'Forbidden');
  await run('DELETE FROM beneficiaries WHERE id = ?', [row.id]);
  ok(res, { deleted: true });
});

app.patch('/api/volunteers/:id', authRequired, requireRoles('org_admin', 'org_member', 'super_admin'), async (req, res) => {
  const row = await one('SELECT * FROM volunteers WHERE id = ?', [req.params.id]);
  if (!row) return fail(res, 404, 'Volunteer not found');
  if (req.user.role !== 'super_admin' && row.organization_id !== req.user.organization_id) return fail(res, 403, 'Forbidden');
  const b = req.body || {};
  await run(`UPDATE volunteers SET name = COALESCE(?, name), email = COALESCE(?, email), phone = COALESCE(?, phone), skills = COALESCE(?, skills), status = COALESCE(?, status) WHERE id = ?`,
    [b.name, b.email, b.phone, b.skills, b.status, row.id]);
  ok(res, await one('SELECT * FROM volunteers WHERE id = ?', [row.id]));
});
app.delete('/api/volunteers/:id', authRequired, requireRoles('org_admin', 'super_admin'), async (req, res) => {
  const row = await one('SELECT * FROM volunteers WHERE id = ?', [req.params.id]);
  if (!row) return fail(res, 404, 'Volunteer not found');
  if (req.user.role !== 'super_admin' && row.organization_id !== req.user.organization_id) return fail(res, 403, 'Forbidden');
  await run('DELETE FROM volunteer_logs WHERE volunteer_id = ?', [row.id]);
  await run('DELETE FROM volunteers WHERE id = ?', [row.id]);
  ok(res, { deleted: true });
});

app.patch('/api/partners/:id', authRequired, requireRoles('org_admin', 'super_admin'), async (req, res) => {
  const row = await one('SELECT * FROM partners WHERE id = ?', [req.params.id]);
  if (!row) return fail(res, 404, 'Partner not found');
  if (req.user.role !== 'super_admin' && row.organization_id !== req.user.organization_id) return fail(res, 403, 'Forbidden');
  const b = req.body || {};
  await run(`UPDATE partners SET name = COALESCE(?, name), type = COALESCE(?, type), status = COALESCE(?, status), notes = COALESCE(?, notes) WHERE id = ?`,
    [b.name, b.type, b.status, b.notes, row.id]);
  ok(res, await one('SELECT * FROM partners WHERE id = ?', [row.id]));
});
app.delete('/api/partners/:id', authRequired, requireRoles('org_admin', 'super_admin'), async (req, res) => {
  const row = await one('SELECT * FROM partners WHERE id = ?', [req.params.id]);
  if (!row) return fail(res, 404, 'Partner not found');
  if (req.user.role !== 'super_admin' && row.organization_id !== req.user.organization_id) return fail(res, 403, 'Forbidden');
  await run('DELETE FROM partners WHERE id = ?', [row.id]);
  ok(res, { deleted: true });
});

app.get('/api/risks', authRequired, async (req, res) => {
  if (req.user.role === 'super_admin' || req.user.role === 'government') {
    return ok(res, await many(`SELECT r.*, p.name_ar, p.name_en FROM risks r JOIN projects p ON p.id = r.project_id ORDER BY r.created_at DESC`));
  }
  ok(res, await many(`SELECT r.*, p.name_ar, p.name_en FROM risks r JOIN projects p ON p.id = r.project_id WHERE p.organization_id = ? ORDER BY r.created_at DESC`, [req.user.organization_id]));
});
app.post('/api/risks', authRequired, requireRoles('org_admin', 'org_member', 'super_admin'), async (req, res) => {
  const project = await one('SELECT * FROM projects WHERE id = ?', [req.body?.project_id]);
  if (!project || !assertOrgAccess(req, project.organization_id)) return fail(res, 403, 'Forbidden');
  const rid = id('rsk');
  await run(`INSERT INTO risks (id, project_id, title, severity, status, notes, created_at) VALUES (?, ?, ?, ?, 'open', ?, ?)`,
    [rid, project.id, req.body.title, req.body.severity || 'high', req.body.notes || '', now()]);
  ok(res, await one('SELECT * FROM risks WHERE id = ?', [rid]));
});
app.patch('/api/risks/:id', authRequired, requireRoles('org_admin', 'org_member', 'super_admin'), async (req, res) => {
  await run(`UPDATE risks SET title = COALESCE(?, title), severity = COALESCE(?, severity), status = COALESCE(?, status), notes = COALESCE(?, notes) WHERE id = ?`,
    [req.body?.title, req.body?.severity, req.body?.status, req.body?.notes, req.params.id]);
  ok(res, await one('SELECT * FROM risks WHERE id = ?', [req.params.id]));
});

app.get('/api/admin/search', authRequired, requireRoles('super_admin'), async (req, res) => {
  const q = `%${String(req.query.q || '').trim()}%`;
  if (q === '%%') return ok(res, { projects: [], organizations: [], providers: [], users: [], tenders: [] });
  ok(res, {
    projects: await many(`SELECT id, name_ar, name_en, status FROM projects WHERE name_ar LIKE ? OR name_en LIKE ? OR code LIKE ? LIMIT 8`, [q, q, q]),
    organizations: await many(`SELECT id, name_ar, name_en, status FROM organizations WHERE name_ar LIKE ? OR name_en LIKE ? OR email LIKE ? LIMIT 8`, [q, q, q]),
    providers: await many(`SELECT id, name_ar, name_en, verification_status FROM providers WHERE name_ar LIKE ? OR name_en LIKE ? OR cr_number LIKE ? LIMIT 8`, [q, q, q]),
    users: await many(`SELECT id, email, first_name, last_name, role FROM users WHERE email LIKE ? OR first_name LIKE ? OR last_name LIKE ? LIMIT 8`, [q, q, q]),
    tenders: await many(`SELECT id, title_ar, title_en, status FROM tenders WHERE title_ar LIKE ? OR title_en LIKE ? LIMIT 8`, [q, q])
  });
});

app.post('/api/admin/alerts/run', authRequired, requireRoles('super_admin'), async (req, res) => {
  const created = [];
  const pending = await many(`SELECT * FROM providers WHERE verification_status = 'pending'`);
  for (const provider of pending) {
    await notify(req.user.id, 'Provider awaiting verification', provider.name_en || provider.name_ar, '/admin/providers');
    created.push(provider.id);
  }
  const overdue = await many(`SELECT * FROM tasks WHERE status != 'done' AND due_date IS NOT NULL AND due_date < ?`, [todayStamp()]);
  if (overdue.length) await notify(req.user.id, 'Overdue tasks', `${overdue.length} tasks are past due`, '/admin/my-work');
  const inbox = await many(`SELECT * FROM inbox_items WHERE status = 'new'`);
  if (inbox.length) await notify(req.user.id, 'New inbox items', `${inbox.length} requests need review`, '/admin/walkthroughs');
  const objections = await many(`SELECT * FROM objections WHERE status = 'open'`);
  if (objections.length) await notify(req.user.id, 'Open disputes', `${objections.length} objections need mediation`, '/admin/objections');
  await audit({ actorId: req.user.id, organizationId: req.user.organization_id, action: 'alerts.run', entity: 'platform', details: { pending: pending.length, overdue: overdue.length } });
  ok(res, { created: created.length + (overdue.length ? 1 : 0) + (inbox.length ? 1 : 0) + (objections.length ? 1 : 0), pending: pending.length, overdue: overdue.length, inbox: inbox.length, objections: objections.length });
});

app.get('/api/admin/intelligence', authRequired, requireRoles('super_admin'), async (_req, res) => {
  const dash = await commandCenter();
  ok(res, {
    summary: dash,
    attention: [
      dash.providers_pending ? { key: 'providers', count: dash.providers_pending, href: '/admin/providers' } : null,
      dash.inbox_new ? { key: 'inbox', count: dash.inbox_new, href: '/admin/walkthroughs' } : null,
      dash.tasks.overdue ? { key: 'overdue', count: dash.tasks.overdue, href: '/admin/my-work' } : null,
      dash.projects.at_risk ? { key: 'risk', count: dash.projects.at_risk, href: '/admin/projects' } : null
    ].filter(Boolean),
    recent_audit: dash.audit
  });
});

app.post('/api/admin/ask', authRequired, requireRoles('super_admin'), async (req, res) => {
  const dash = await commandCenter();
  const prompt = String(req.body?.prompt || '').toLowerCase();
  let answer = `Active projects: ${dash.key.active_projects} of ${dash.key.total_projects}. Open tasks: ${dash.tasks.open}. Overdue tasks: ${dash.tasks.overdue}. Pending providers: ${dash.providers_pending}.`;
  if (prompt.includes('changed') || prompt.includes('تغير')) {
    const latest = await many('SELECT action, entity, created_at FROM audit_logs ORDER BY created_at DESC LIMIT 5');
    answer = latest.map((row) => `${row.created_at}: ${row.action} ${row.entity || ''}`).join('\n') || 'No recent audit events.';
  } else if (prompt.includes('intervention') || prompt.includes('إدارة') || prompt.includes('needs')) {
    answer = `Needs attention: ${dash.providers_pending} pending providers, ${dash.inbox_new} new inbox items, ${dash.projects.at_risk} projects at risk, ${dash.tasks.overdue} overdue tasks.`;
  } else if (prompt.includes('brief') || prompt.includes('اجتماع') || prompt.includes('meeting')) {
    answer = `Meeting brief: ${dash.key.active_projects} active projects, ${dash.tasks.upcoming_milestones} upcoming milestones, ${dash.providers_pending} providers waiting verification.`;
  }
  ok(res, { answer, figures: dash.key });
});

app.get('/api/admin/platform', authRequired, requireRoles('super_admin'), async (_req, res) => {
  const customers = await many(`SELECT o.*, p.name_ar AS plan_name_ar, p.name_en AS plan_name_en, p.code AS plan_code,
      s.status AS subscription_status, s.starts_at, s.ends_at, o.trial_ends_at,
      (SELECT COUNT(*) FROM users u WHERE u.organization_id = o.id) AS user_count
    FROM organizations o
    LEFT JOIN plans p ON p.id = o.plan_id
    LEFT JOIN subscriptions s ON s.organization_id = o.id
    ORDER BY o.created_at DESC`);
  ok(res, {
    customers,
    plans: await many('SELECT * FROM plans ORDER BY price_sar'),
    services: await many('SELECT * FROM service_catalog ORDER BY name_en'),
    invoices: await many(`SELECT i.*, o.name_ar AS org_name_ar, o.name_en AS org_name_en, pr.name_ar AS provider_name_ar, pr.name_en AS provider_name_en
                    FROM invoices i
                    LEFT JOIN organizations o ON o.id = i.organization_id
                    LEFT JOIN providers pr ON pr.id = i.provider_id
                    ORDER BY i.issued_at DESC`),
    inbox: await many('SELECT * FROM inbox_items ORDER BY created_at DESC'),
    providers: await many('SELECT * FROM providers ORDER BY created_at DESC'),
    disputes: await many(`SELECT ob.*, c.title AS contract_title FROM objections ob JOIN contracts c ON c.id = ob.contract_id ORDER BY ob.created_at DESC`),
    settings: await many('SELECT * FROM settings'),
    subscriptions: await many(`SELECT s.*, o.name_ar, o.name_en, p.name_en AS plan_name FROM subscriptions s JOIN organizations o ON o.id = s.organization_id JOIN plans p ON p.id = s.plan_id ORDER BY s.starts_at DESC`)
  });
});

app.post('/api/admin/plans', authRequired, requireRoles('super_admin'), async (req, res) => {
  const b = req.body || {};
  if (!b.code || !b.name_ar) return fail(res, 400, 'Plan code and Arabic name are required');
  const pid = id('plan');
  await run(`INSERT INTO plans (id, code, name_ar, name_en, billing, price_sar, max_projects, max_users, features_json, trial_days)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [pid, b.code, b.name_ar, b.name_en || b.name_ar, b.billing || 'annual', Number(b.price_sar || 0), b.max_projects || null, b.max_users || null, JSON.stringify(b.features || []), Number(b.trial_days || 14)]);
  await audit({ actorId: req.user.id, action: 'plan.created', entity: 'plan', entityId: pid });
  ok(res, await one('SELECT * FROM plans WHERE id = ?', [pid]));
});
app.patch('/api/admin/plans/:id', authRequired, requireRoles('super_admin'), async (req, res) => {
  const current = await one('SELECT * FROM plans WHERE id = ?', [req.params.id]);
  if (!current) return fail(res, 404, 'Plan not found');
  const b = req.body || {};
  await run(`UPDATE plans SET name_ar = COALESCE(?, name_ar), name_en = COALESCE(?, name_en), billing = COALESCE(?, billing),
       price_sar = COALESCE(?, price_sar), max_projects = COALESCE(?, max_projects), max_users = COALESCE(?, max_users), trial_days = COALESCE(?, trial_days)
       WHERE id = ?`,
    [b.name_ar, b.name_en, b.billing, b.price_sar, b.max_projects, b.max_users, b.trial_days, current.id]);
  ok(res, await one('SELECT * FROM plans WHERE id = ?', [current.id]));
});

app.get('/api/services', authRequired, async (_req, res) => ok(res, await many('SELECT * FROM service_catalog ORDER BY sort_order, name_en')));

app.get('/api/government/overview', authRequired, requireRoles('government', 'super_admin'), async (_req, res) => {
  ok(res, {
    organizations: (await one('SELECT COUNT(*) AS c FROM organizations')).c,
    projects: (await one('SELECT COUNT(*) AS c FROM projects')).c,
    trees: (await one('SELECT COALESCE(SUM(planted_qty),0) AS c FROM planting_lines')).c,
    open_tenders: (await one(`SELECT COUNT(*) AS c FROM tenders WHERE status = 'open'`)).c,
    approved_reports: (await one(`SELECT COUNT(*) AS c FROM reports WHERE status = 'approved'`)).c,
    contracts: (await one('SELECT COUNT(*) AS c FROM contracts')).c,
    reports: await many(`SELECT * FROM reports WHERE status = 'approved'`)
  });
});

// Serve built client if present
const clientDist = path.join(__dirname, '..', '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.use((err, _req, res, _next) => {
  console.error(err);
  fail(res, 500, err.message || 'Server error');
});

function localDay(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function taskDueDay(task) {
  const raw = task.end_date || task.due_date;
  return raw ? String(raw).slice(0, 10) : '';
}

async function sendPendingTaskReminders({ force = false } = {}) {
  const nowDate = new Date();
  if (!force && nowDate.getHours() < 17) return { sent: 0, skipped: 'before_eod' };
  const today = localDay(nowDate);
  const tasks = await many(`    SELECT t.*, p.code AS project_code, p.name_ar AS project_ar, p.name_en AS project_en, p.organization_id,
      u.email AS assignee_email, u.locale AS assignee_locale, u.first_name, u.last_name, u.role AS assignee_role
    FROM tasks t
    LEFT JOIN projects p ON p.id = t.project_id
    LEFT JOIN users u ON u.id = t.assignee_id
    WHERE t.status IN ('open', 'in_progress')
      AND COALESCE(t.end_date, t.due_date) IS NOT NULL
      AND COALESCE(t.end_date, t.due_date) <= ?
      AND (t.reminder_sent_on IS NULL OR t.reminder_sent_on < ?)
    ORDER BY COALESCE(t.end_date, t.due_date), t.created_at`, [today, today]);
  const groups = new Map();
  for (const task of tasks) {
    const recipients = [];
    if (task.assignee_email) {
      recipients.push({ email: task.assignee_email, locale: task.assignee_locale || 'ar', name: [task.first_name, task.last_name].filter(Boolean).join(' '), userId: task.assignee_id, role: task.assignee_role || (task.owner_role === 'provider' ? 'provider' : 'org') });
    } else if (task.owner_role === 'provider' && task.project_id) {
      const users = await many(`SELECT u.id, u.email, u.locale, u.first_name, u.last_name
        FROM contracts c JOIN users u ON u.provider_id = c.provider_id
        WHERE c.project_id = ? AND u.status = 'active' AND u.email IS NOT NULL`, [task.project_id]);
      for (const user of users) recipients.push({ email: user.email, locale: user.locale || 'ar', name: [user.first_name, user.last_name].filter(Boolean).join(' '), userId: user.id, role: 'provider' });
    } else if (task.organization_id) {
      const users = await many(`SELECT id, email, locale, first_name, last_name FROM users WHERE organization_id = ? AND status = 'active' AND role IN ('org_admin', 'org_member') AND email IS NOT NULL`, [task.organization_id]);
      for (const user of users) recipients.push({ email: user.email, locale: user.locale || 'ar', name: [user.first_name, user.last_name].filter(Boolean).join(' '), userId: user.id, role: 'org' });
    }
    for (const recipient of recipients) {
      const key = String(recipient.email).trim().toLowerCase();
      if (!key) continue;
      if (!groups.has(key)) groups.set(key, { ...recipient, email: key, tasks: [] });
      groups.get(key).tasks.push(task);
    }
    await run('UPDATE tasks SET reminder_sent_on = ? WHERE id = ?', [today, task.id]);
    if (task.assignee_id) await notify(task.assignee_id, 'تذكير بمهمة معلّقة', task.title, task.owner_role === 'provider' ? `/provider/my-work/${task.id}` : `/app/my-work/${task.id}`, 'TASK_ASSIGNED');
  }
  let sent = 0;
  for (const group of groups.values()) {
    const mail = taskDueDigestEmail({
      locale: group.locale,
      recipientName: group.name,
      tasks: group.tasks,
      actionUrl: appUrl(group.role === 'provider' ? '/provider/my-work' : group.role === 'super_admin' ? '/admin/my-work' : '/app/my-work')
    });
    await sendMail({ to: group.email, subject: mail.subject, body: mail.text, html: mail.html, relatedType: 'task_reminder', relatedId: today });
    sent += 1;
  }
  if (sent) console.log(`[task-reminders] sent ${sent} end-of-day digests for ${today}`);
  return { sent, tasks: tasks.length, day: today };
}

app.post('/api/admin/task-reminders', authRequired, requireRoles('super_admin'), async (_req, res) => {
  ok(res, await sendPendingTaskReminders({ force: true }));
});

app.listen(PORT, () => {
  console.log(`GreenImpact API running on http://127.0.0.1:${PORT}`);
  sendPendingTaskReminders().catch((err) => console.error('[task-reminders]', err.message));
  setInterval(() => {
    sendPendingTaskReminders().catch((err) => console.error('[task-reminders]', err.message));
  }, 15 * 60 * 1000);
});
