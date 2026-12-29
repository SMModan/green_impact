const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
const SAUDI_MOBILE_RE = /^(?:\+?966|00966|0)?5\d{8}$/;
const PHONE_RE = /^\+?[\d\s()-]{8,18}$/;

export function digitsOnly(value) {
  return String(value || '').replace(/\D/g, '');
}

export function isEmail(value) {
  return EMAIL_RE.test(String(value || '').trim());
}

export function isSaudiMobile(value) {
  return SAUDI_MOBILE_RE.test(String(value || '').replace(/[\s()-]/g, ''));
}

export function isPhone(value) {
  const raw = String(value || '').trim();
  if (!raw) return false;
  if (isSaudiMobile(raw)) return true;
  if (!PHONE_RE.test(raw)) return false;
  const digits = digitsOnly(raw);
  return digits.length >= 8 && digits.length <= 15;
}

export function isCrNumber(value) {
  return digitsOnly(value).length === 10;
}

export function isPassword(value) {
  return String(value || '').length >= 10;
}

export function isName(value) {
  return String(value || '').trim().length >= 2;
}

export function requiredText(value) {
  return String(value || '').trim().length > 0;
}

function present(value) {
  return value != null && String(value).trim() !== '';
}

export function validateCommonBody(body = {}, { path = '' } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const loginPath = path === '/api/auth/login' || path === '/api/auth/forgot';

  if (present(body.email) && !isEmail(body.email)) return 'Enter a valid email address';
  if (present(body.admin_email) && !isEmail(body.admin_email)) return 'Enter a valid email address';
  if (present(body.contact_email) && !isEmail(body.contact_email)) return 'Enter a valid email address';
  if (present(body.user_email) && !isEmail(body.user_email)) return 'Enter a valid email address';
  if (present(body.phone) && !isPhone(body.phone)) return 'Enter a valid mobile number';
  if (present(body.cr_number) && !isCrNumber(body.cr_number)) return 'Commercial registration must be 10 digits';

  const passwordFields = ['password', 'next', 'admin_password', 'new_password', 'user_password'];
  if (!loginPath) {
    for (const field of passwordFields) {
      if (present(body[field]) && !isPassword(body[field])) return 'Password must be at least 10 characters';
    }
    if (present(body.confirm) && present(body.password) && body.confirm !== body.password) return 'Passwords do not match';
  }

  if (present(body.first_name) && String(body.first_name).trim().length < 1) return 'First name is required';
  if (present(body.last_name) && String(body.last_name).trim().length < 1) return 'Last name is required';

  if (present(body.start_date) && present(body.end_date) && String(body.end_date) <= String(body.start_date)) {
    return 'The end date must be after the start date';
  }

  for (const field of ['amount_sar', 'budget_sar', 'value_sar', 'expected_amount_sar']) {
    if (!present(body[field])) continue;
    const amount = Number(body[field]);
    if (!Number.isFinite(amount) || amount < 0) return 'Enter a valid amount';
  }

  return null;
}

export function validateWriteRequest(req) {
  if (!['POST', 'PUT', 'PATCH'].includes(String(req.method || '').toUpperCase())) return null;
  const path = String(req.path || '');
  if (!path.startsWith('/api/')) return null;
  if (req.is && req.is('multipart/form-data')) return null;
  return validateCommonBody(req.body || {}, { path });
}
