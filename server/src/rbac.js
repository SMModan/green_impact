import { many, one, run } from './db.js';

export const ORG_PERMISSIONS = [
  { code: 'programs', group: 'operate' },
  { code: 'projects', group: 'operate' },
  { code: 'my_work', group: 'operate' },
  { code: 'volunteer_opportunities', group: 'operate' },
  { code: 'volunteer_work', group: 'operate' },
  { code: 'tenders', group: 'operate' },
  { code: 'contracts', group: 'operate' },
  { code: 'evidence', group: 'delivery' },
  { code: 'indicators', group: 'measure' },
  { code: 'finance', group: 'govern' },
  { code: 'invoices', group: 'govern' },
  { code: 'org_profile', group: 'admin' }
];

export const ALWAYS_PERMISSIONS = ['dashboard', 'notifications', 'account'];
const PERMISSION_CODES = new Set(ORG_PERMISSIONS.map((item) => item.code));

const API_RULES = [
  [/^\/api\/org\/permissions(?:\/|$)/, 'team'],
  [/^\/api\/org\/audit(?:\/|$)/, 'team'],
  [/^\/api\/org\/team(?:\/|$)/, 'team'],
  [/^\/api\/org\/subscription(?:\/|$)/, 'org_profile'],
  [/^\/api\/org\/indicators(?:\/|$)/, 'indicators'],
  [/^\/api\/org(?:\/|$)/, 'org_profile'],
  [/^\/api\/programs(?:\/|$)/, 'programs'],
  [/^\/api\/projects(?:\/|$)/, 'projects'],
  [/^\/api\/tasks(?:\/|$)/, 'my_work'],
  [/^\/api\/my-work(?:\/|$)/, 'my_work'],
  [/^\/api\/tenders(?:\/|$)/, 'tenders'],
  [/^\/api\/bids(?:\/|$)/, 'tenders'],
  [/^\/api\/contracts(?:\/|$)/, 'contracts'],
  [/^\/api\/evidence(?:\/|$)/, 'evidence'],
  [/^\/api\/planting(?:\/|$)/, 'indicators'],
  [/^\/api\/plants(?:\/|$)/, 'indicators'],
  [/^\/api\/indicators(?:\/|$)/, 'indicators'],
  [/^\/api\/project-indicators(?:\/|$)/, 'indicators'],
  [/^\/api\/references(?:\/|$)/, 'indicators'],
  [/^\/api\/compliance(?:\/|$)/, 'indicators'],
  [/^\/api\/sroi(?:\/|$)/, 'indicators'],
  [/^\/api\/esg(?:\/|$)/, 'indicators'],
  [/^\/api\/reports(?:\/|$)/, 'reports'],
  [/^\/api\/finance(?:\/|$)/, ['finance', 'invoices']],
  [/^\/api\/export(?:\/|$)/, 'finance'],
  [/^\/api\/invoices(?:\/|$)/, 'invoices'],
  [/^\/api\/volunteer(?:\/|$)/, ['volunteer_opportunities', 'volunteer_work']],
  [/^\/api\/volunteers(?:\/|$)/, ['volunteer_opportunities', 'volunteer_work']],
  [/^\/api\/beneficiaries(?:\/|$)/, 'projects'],
  [/^\/api\/partners(?:\/|$)/, 'projects'],
  [/^\/api\/risks(?:\/|$)/, 'projects']
];

export function parsePermissions(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value.map((item) => String(item));
  if (typeof value === 'string') {
    try {
      return parsePermissions(JSON.parse(value));
    } catch {
      return [];
    }
  }
  return [];
}

export function normalizePermissions(input) {
  const list = parsePermissions(input);
  if (list.includes('*')) return ['*'];
  return [...new Set(list.filter((code) => PERMISSION_CODES.has(code)))];
}

export function permissionCatalog() {
  return ORG_PERMISSIONS;
}

export function hasOrgPermission(access, needed) {
  if (!needed) return true;
  if (!access) return false;
  if (needed === 'team') return access.role === 'org_admin' || access.role === 'super_admin';
  if (access.full) return true;
  if (ALWAYS_PERMISSIONS.includes(needed)) return true;
  const codes = Array.isArray(needed) ? needed : [needed];
  return codes.some((code) => ALWAYS_PERMISSIONS.includes(code) || (access.permissions || []).includes(code) || (access.permissions || []).includes('*'));
}

export function permissionForApi(req) {
  const path = String(req.path || '');
  const method = String(req.method || 'GET').toUpperCase();
  if (!path.startsWith('/api/')) return null;
  if (
    path.startsWith('/api/public')
    || path.startsWith('/api/auth')
    || path.startsWith('/api/admin')
    || path.startsWith('/api/provider')
    || path.startsWith('/api/government')
    || path.startsWith('/api/notifications')
    || path === '/api/dashboard'
    || path === '/api/health'
  ) {
    return null;
  }
  if (path === '/api/org' && method === 'GET') return null;
  if (path === '/api/org/team' && method === 'GET') return null;
  for (const [pattern, permission] of API_RULES) {
    if (pattern.test(path)) return permission;
  }
  return null;
}

export async function attachOrgAccess(req) {
  const user = req.user;
  if (!user || !['org_admin', 'org_member'].includes(user.role)) {
    req.access = { full: true, role: user?.role || null, permissions: ['*'], membershipStatus: 'active' };
    return req.access;
  }
  const membership = user.organization_id
    ? await one(
      'SELECT role, permissions_json, status FROM memberships WHERE user_id = ? AND organization_id = ?',
      [user.id, user.organization_id]
    )
    : null;
  const stored = parsePermissions(membership?.permissions_json);
  const full = user.role === 'org_admin' || stored.includes('*');
  const permissions = full
    ? ['*', 'team', ...ALWAYS_PERMISSIONS, ...ORG_PERMISSIONS.map((item) => item.code)]
    : [...ALWAYS_PERMISSIONS, ...stored.filter((code) => PERMISSION_CODES.has(code))];
  req.access = {
    full,
    role: user.role,
    membershipStatus: membership?.status || 'active',
    permissions
  };
  req.user.permissions = permissions;
  return req.access;
}

export function denyOrgAccess(req) {
  if (!req.user || !['org_admin', 'org_member'].includes(req.user.role)) return null;
  if (req.access?.membershipStatus === 'suspended') {
    return 'This team account is suspended';
  }
  const needed = permissionForApi(req);
  if (!hasOrgPermission(req.access, needed)) return 'You do not have permission for this action';
  return null;
}

export async function ensureOrgRbac() {
  const done = await one(`SELECT id FROM schema_migrations WHERE id = 'org_rbac_backfill'`);
  if (done) return;
  await run(`UPDATE memberships SET permissions_json = '["*"]'::jsonb WHERE role IN ('org_admin', 'org_member') AND (permissions_json IS NULL OR permissions_json = '[]'::jsonb)`);
  await run(`INSERT INTO schema_migrations (id) VALUES ('org_rbac_backfill') ON CONFLICT DO NOTHING`);
}

export async function loadTeamMember(organizationId, userId) {
  return one(
    `SELECT u.id, u.email, u.first_name, u.last_name, u.phone, u.role, u.status, u.last_login_at, u.created_at,
            m.id AS membership_id, m.role AS membership_role, m.status AS membership_status, m.permissions_json
     FROM memberships m
     JOIN users u ON u.id = m.user_id
     WHERE m.organization_id = ? AND u.id = ? AND u.role IN ('org_admin', 'org_member')`,
    [organizationId, userId]
  );
}

export function presentTeamMember(row) {
  if (!row) return null;
  const permissions = row.role === 'org_admin' || parsePermissions(row.permissions_json).includes('*')
    ? ['*']
    : normalizePermissions(row.permissions_json);
  return {
    id: row.id,
    email: row.email,
    first_name: row.first_name,
    last_name: row.last_name,
    phone: row.phone || '',
    role: row.role,
    status: row.status,
    membership_status: row.membership_status,
    last_login_at: row.last_login_at,
    created_at: row.created_at,
    permissions
  };
}

export async function listTeam(organizationId) {
  const rows = await many(
    `SELECT u.id, u.email, u.first_name, u.last_name, u.phone, u.role, u.status, u.last_login_at, u.created_at,
            m.role AS membership_role, m.status AS membership_status, m.permissions_json
     FROM memberships m
     JOIN users u ON u.id = m.user_id
     WHERE m.organization_id = ? AND u.role IN ('org_admin', 'org_member')
     ORDER BY CASE WHEN u.role = 'org_admin' THEN 0 ELSE 1 END, u.created_at`,
    [organizationId]
  );
  return rows.map(presentTeamMember);
}
