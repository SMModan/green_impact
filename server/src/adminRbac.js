export const ADMIN_PERMISSIONS = [
  { code: 'dashboard', group: 'operate', label: 'dashboard' },
  { code: 'programs', group: 'projects', label: 'programs' },
  { code: 'projects', group: 'projects', label: 'projects' },
  { code: 'project_types', group: 'projects', label: 'projectTypes' },
  { code: 'my_work', group: 'projects', label: 'myWork' },
  { code: 'organizations', group: 'people', label: 'organizations' },
  { code: 'providers', group: 'people', label: 'providers' },
  { code: 'volunteers', group: 'people', label: 'volunteers' },
  { code: 'finance', group: 'govern', label: 'finance' },
  { code: 'objections', group: 'govern', label: 'objections' },
  { code: 'users', group: 'admin', label: 'platformTeam' },
  { code: 'walkthroughs', group: 'admin', label: 'walkthroughRequests' },
  { code: 'logs', group: 'admin', label: 'logs' },
  { code: 'settings', group: 'admin', label: 'settings' },
  { code: 'cms', group: 'admin', label: 'cms' },
  { code: 'blog', group: 'admin', label: 'blog' },
  { code: 'gallery', group: 'admin', label: 'gallery' },
  { code: 'notifications', group: 'admin', label: 'notifications' }
];

const PERMISSION_CODES = new Set(ADMIN_PERMISSIONS.map((item) => item.code));

const API_RULES = [
  [/^\/api\/admin\/users(?:\/|$)/, 'users'],
  [/^\/api\/admin\/project-types(?:\/|$)/, 'project_types'],
  [/^\/api\/admin\/project-type-kpis(?:\/|$)/, 'project_types'],
  [/^\/api\/admin\/projects(?:\/|$)/, 'projects'],
  [/^\/api\/admin\/programs(?:\/|$)/, 'programs'],
  [/^\/api\/admin\/organizations(?:\/|$)/, 'organizations'],
  [/^\/api\/admin\/providers(?:\/|$)/, 'providers'],
  [/^\/api\/admin\/cms(?:\/|$)/, 'cms'],
  [/^\/api\/admin\/blog(?:\/|$)/, 'blog'],
  [/^\/api\/admin\/gallery(?:\/|$)/, ['gallery', 'blog', 'cms']],
  [/^\/api\/admin\/inbox(?:\/|$)/, 'inbox'],
  [/^\/api\/admin\/walkthroughs(?:\/|$)/, 'walkthroughs'],
  [/^\/api\/admin\/privacy(?:\/|$)/, 'privacy'],
  [/^\/api\/admin\/settings(?:\/|$)/, 'settings'],
  [/^\/api\/admin\/audit(?:\/|$)/, 'logs'],
  [/^\/api\/admin\/finance(?:\/|$)/, 'finance'],
  [/^\/api\/admin\/invoices(?:\/|$)/, 'finance'],
  [/^\/api\/admin(?:\/|$)/, 'dashboard'],
  [/^\/api\/dashboard(?:\/|$)/, 'dashboard'],
  [/^\/api\/projects(?:\/|$)/, 'projects'],
  [/^\/api\/programs(?:\/|$)/, 'programs'],
  [/^\/api\/kpi-sets(?:\/|$)/, 'programs'],
  [/^\/api\/kpi-set-items(?:\/|$)/, 'programs'],
  [/^\/api\/lookups(?:\/|$)/, 'dashboard'],
  [/^\/api\/invoices(?:\/|$)/, 'finance'],
  [/^\/api\/project-indicators(?:\/|$)/, 'projects']
];

export function parseAdminPermissions(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value.map((item) => String(item));
  if (typeof value === 'string') {
    try {
      return parseAdminPermissions(JSON.parse(value));
    } catch {
      return [];
    }
  }
  return [];
}

export function normalizeAdminPermissions(input) {
  const list = parseAdminPermissions(input);
  if (list.includes('*')) return ['*'];
  return [...new Set(list.filter((code) => PERMISSION_CODES.has(code)))];
}

export function isPlatformUser(user) {
  return user?.role === 'super_admin' || user?.role === 'platform_staff';
}

export function adminPermissionsFor(user) {
  if (!user) return [];
  if (user.role === 'super_admin') return ['*', ...ADMIN_PERMISSIONS.map((item) => item.code)];
  if (user.role !== 'platform_staff') return [];
  const stored = parseAdminPermissions(user.permissions_json || user.permissions);
  if (stored.includes('*')) return ['*', ...ADMIN_PERMISSIONS.map((item) => item.code)];
  return [...new Set(['dashboard', 'notifications', ...stored.filter((code) => PERMISSION_CODES.has(code))])];
}

export function hasAdminPermission(user, needed) {
  if (!needed) return isPlatformUser(user);
  if (user?.role === 'super_admin') return true;
  if (user?.role !== 'platform_staff') return false;
  const permissions = adminPermissionsFor(user);
  if (permissions.includes('*')) return true;
  const codes = Array.isArray(needed) ? needed : [needed];
  return codes.some((code) => permissions.includes(code));
}

export function permissionForAdminApi(req) {
  const path = String(req.path || '');
  for (const [pattern, permission] of API_RULES) {
    if (pattern.test(path)) return permission;
  }
  return 'dashboard';
}

export function staffCanAccessAdminRequest(req) {
  if (req.user?.role !== 'platform_staff') return false;
  return hasAdminPermission(req.user, permissionForAdminApi(req));
}

export function presentAdminUser(user) {
  if (!user) return null;
  return {
    ...user,
    permissions: adminPermissionsFor(user)
  };
}
