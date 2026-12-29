export const ORG_PERMISSIONS = [
  { code: 'programs', group: 'operate', label: 'programs' },
  { code: 'projects', group: 'operate', label: 'projects' },
  { code: 'my_work', group: 'operate', label: 'myWork' },
  { code: 'volunteer_opportunities', group: 'operate', label: 'volunteerOpportunities' },
  { code: 'volunteer_work', group: 'operate', label: 'volunteerWork' },
  { code: 'tenders', group: 'operate', label: 'tenders' },
  { code: 'contracts', group: 'operate', label: 'contracts' },
  { code: 'evidence', group: 'delivery', label: 'evidence' },
  { code: 'indicators', group: 'measure', label: 'indicators' },
  { code: 'finance', group: 'govern', label: 'finance' },
  { code: 'invoices', group: 'govern', label: 'invoices' },
  { code: 'org_profile', group: 'admin', label: 'orgProfile' }
];

const APP_PERMISSIONS = {
  programs: 'programs',
  projects: 'projects',
  'my-work': 'my_work',
  'volunteer-opportunities': 'volunteer_opportunities',
  'volunteer-work': 'volunteer_work',
  'volunteer-recognition': 'volunteer_work',
  volunteers: 'volunteer_opportunities',
  tenders: 'tenders',
  contracts: 'contracts',
  planting: 'indicators',
  indicators: 'indicators',
  impact: 'indicators',
  sroi: 'indicators',
  esg: 'indicators',
  reports: 'reports',
  finance: ['finance', 'invoices'],
  invoices: ['finance', 'invoices'],
  evidence: 'evidence',
  team: 'team',
  logs: 'logs',
  org: 'org_profile',
  beneficiaries: 'projects',
  partners: 'projects',
  references: 'indicators',
  services: 'finance',
  governance: 'reports',
  objections: 'contracts'
};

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

const ADMIN_PATHS = {
  programs: 'programs',
  projects: 'projects',
  'program-types': 'project_types',
  'project-types': 'project_types',
  'my-work': 'my_work',
  organizations: 'organizations',
  providers: 'providers',
  volunteers: 'volunteers',
  finance: 'finance',
  invoices: 'finance',
  objections: 'objections',
  users: 'users',
  walkthroughs: 'walkthroughs',
  audit: 'logs',
  settings: 'settings',
  cms: 'cms',
  blog: 'blog',
  gallery: 'gallery',
  notifications: 'notifications'
};

export function isPlatformUser(user) {
  return user?.role === 'super_admin' || user?.role === 'platform_staff';
}

export function userPermissions(user) {
  if (!user) return [];
  if (user.role === 'org_admin' || user.role === 'super_admin') return ['*'];
  return Array.isArray(user.permissions) ? user.permissions : [];
}

export function canAdmin(user, permission) {
  if (!permission) return isPlatformUser(user);
  if (user?.role === 'super_admin') return true;
  if (user?.role !== 'platform_staff') return false;
  const permissions = userPermissions(user);
  if (permissions.includes('*')) return true;
  return permissions.includes(permission) || permission === 'dashboard' || permission === 'notifications' || permission === 'account';
}

export function permissionForAdminPath(pathname) {
  const parts = String(pathname || '').split('/').filter(Boolean);
  if (parts[0] !== 'admin') return null;
  if (parts.length === 1) return 'dashboard';
  if (parts[1] === 'cms' && parts[2] === 'blog') return 'blog';
  if (parts[1] === 'cms' && parts[2] === 'gallery') return 'gallery';
  return ADMIN_PATHS[parts[1]] || null;
}

export function canAccess(user, permission) {
  if (!permission || permission === 'dashboard' || permission === 'notifications' || permission === 'account') return true;
  if (permission === 'team' || permission === 'logs') return user?.role === 'org_admin' || user?.role === 'super_admin';
  const permissions = userPermissions(user);
  if (permissions.includes('*')) return true;
  if (Array.isArray(permission)) return permission.some((code) => canAccess(user, code));
  return permissions.includes(permission);
}

export function permissionForAppPath(pathname) {
  const parts = String(pathname || '').split('/').filter(Boolean);
  if (parts[0] !== 'app') return null;
  if (parts.length === 1) return 'dashboard';
  return APP_PERMISSIONS[parts[1]] || null;
}

export function permissionLabel(code, t) {
  const item = ORG_PERMISSIONS.find((entry) => entry.code === code);
  return item ? t(item.label) : code;
}
