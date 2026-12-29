import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { one, run, now, exec } from './db.js';
import { attachOrgAccess, denyOrgAccess } from './rbac.js';
import { staffCanAccessAdminRequest } from './adminRbac.js';

export const JWT_SECRET = process.env.JWT_SECRET || 'greenimpact-dev-secret-change-in-production';
export const TOKEN_HOURS = 12;

export function hashPassword(password) {
  return bcrypt.hashSync(password, 10);
}

export function checkPassword(password, hash) {
  return bcrypt.compareSync(password, hash);
}

export function signUser(user) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      org: user.organization_id || null,
      provider: user.provider_id || null,
      email: user.email
    },
    JWT_SECRET,
    { expiresIn: `${TOKEN_HOURS}h` }
  );
}

export function publicUser(user) {
  if (!user) return null;
  const { password_hash, permissions_json, ...rest } = user;
  let permissions = [];
  if (user.role === 'super_admin') permissions = ['*'];
  else if (user.role === 'platform_staff') {
    try {
      permissions = Array.isArray(permissions_json) ? permissions_json : JSON.parse(permissions_json || '[]');
    } catch {
      permissions = [];
    }
  } else if (user.permissions) {
    permissions = user.permissions;
  }
  return { ...rest, permissions };
}

export async function authRequired(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Authentication required' });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = await one('SELECT * FROM users WHERE id = ? AND status = ?', [payload.sub, 'active']);
    if (!user) return res.status(401).json({ error: 'Account is inactive' });
    req.user = user;
    req.token = payload;
    await attachOrgAccess(req);
    const denied = denyOrgAccess(req);
    if (denied) return res.status(403).json({ error: denied });
    next();
  } catch {
    return res.status(401).json({ error: 'Session expired or invalid' });
  }
}

export async function optionalAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (token) {
    try {
      const payload = jwt.verify(token, JWT_SECRET);
      req.user = await one('SELECT * FROM users WHERE id = ? AND status = ?', [payload.sub, 'active']);
    } catch {
      req.user = null;
    }
  }
  next();
}

export function requireRoles(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Authentication required' });
    if (roles.includes(req.user.role) || req.user.role === 'super_admin') return next();
    if (req.user.role === 'platform_staff' && roles.includes('super_admin') && staffCanAccessAdminRequest(req)) {
      return next();
    }
    return res.status(403).json({ error: 'You do not have permission for this action' });
  };
}

export function orgScope(req) {
  if (req.user.role === 'super_admin' || req.user.role === 'government') return null;
  return req.user.organization_id;
}

export function assertOrgAccess(req, organizationId) {
  if (req.user.role === 'super_admin' || req.user.role === 'platform_staff' || req.user.role === 'government') return true;
  return req.user.organization_id === organizationId;
}

export async function touchLogin(userId) {
  await run('UPDATE users SET last_login_at = ? WHERE id = ?', [now(), userId]);
}
