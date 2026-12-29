const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
const SAUDI_MOBILE_RE = /^(?:\+?966|00966|0)?5\d{8}$/;
const PHONE_RE = /^\+?[\d\s()-]{8,18}$/;

export const VALIDATION_MESSAGES = {
  ar: {
    required: 'هذا الحقل مطلوب.',
    email: 'أدخل بريداً إلكترونياً صحيحاً.',
    phone: 'أدخل رقم جوال صحيحاً، مثل 05XXXXXXXX.',
    cr: 'السجل التجاري يجب أن يتكون من 10 أرقام.',
    password: 'كلمة المرور يجب ألا تقل عن 10 أحرف.',
    passwordMatch: 'كلمتا المرور غير متطابقتين.',
    minLength: 'النص أقصر من الحد المطلوب.',
    maxLength: 'النص أطول من الحد المسموح.',
    min: 'القيمة أقل من الحد المسموح.',
    max: 'القيمة أكبر من الحد المسموح.',
    number: 'أدخل رقماً صحيحاً.',
    date: 'أدخل تاريخاً صحيحاً.',
    dateOrder: 'تاريخ النهاية يجب أن يكون بعد تاريخ البداية.',
    url: 'أدخل رابطاً صحيحاً.',
    file: 'اختر ملفاً للمتابعة.',
    select: 'اختر قيمة من القائمة.',
    consent: 'يلزم الموافقة للمتابعة.',
    form: 'صحّح الحقول المحددة ثم أعد المحاولة.',
    name: 'أدخل اسماً صحيحاً.',
    amount: 'أدخل مبلغاً أكبر من صفر.'
  },
  en: {
    required: 'This field is required.',
    email: 'Enter a valid email address.',
    phone: 'Enter a valid mobile number, such as 05XXXXXXXX.',
    cr: 'Commercial registration must be 10 digits.',
    password: 'Password must be at least 10 characters.',
    passwordMatch: 'Passwords do not match.',
    minLength: 'This value is shorter than allowed.',
    maxLength: 'This value is longer than allowed.',
    min: 'This value is below the allowed minimum.',
    max: 'This value is above the allowed maximum.',
    number: 'Enter a valid number.',
    date: 'Enter a valid date.',
    dateOrder: 'The end date must be after the start date.',
    url: 'Enter a valid URL.',
    file: 'Choose a file to continue.',
    select: 'Choose a value from the list.',
    consent: 'Please accept the terms to continue.',
    form: 'Correct the highlighted fields and try again.',
    name: 'Enter a valid name.',
    amount: 'Enter an amount greater than zero.'
  }
};

export function currentLocale() {
  const lang = document.documentElement.lang || localStorage.getItem('gi_locale') || 'ar';
  return lang === 'en' ? 'en' : 'ar';
}

export function message(key, locale = currentLocale()) {
  return VALIDATION_MESSAGES[locale]?.[key] || VALIDATION_MESSAGES.en[key] || key;
}

export function digitsOnly(value) {
  return String(value || '').replace(/\D/g, '');
}

export function isEmail(value) {
  return EMAIL_RE.test(String(value || '').trim());
}

export function isSaudiMobile(value) {
  const compact = String(value || '').replace(/[\s()-]/g, '');
  return SAUDI_MOBILE_RE.test(compact);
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

function fieldLabel(el) {
  const field = el.closest('.field, label, fieldset');
  return String(field?.querySelector('label, legend')?.textContent || el.getAttribute('aria-label') || '').toLowerCase();
}

function fieldKey(el) {
  return `${el.getAttribute('name') || ''} ${el.id || ''} ${el.getAttribute('autocomplete') || ''} ${fieldLabel(el)}`.toLowerCase();
}

export function inferRule(el) {
  const key = fieldKey(el);
  const explicit = el.dataset.validate;
  if (explicit) return explicit;
  if (el.type === 'email' || /\bemail\b|البريد/.test(key)) return 'email';
  if (el.type === 'tel' || /phone|mobile|جوال|هاتف/.test(key)) return 'phone';
  if (/cr_number|commercial registration|السجل التجاري|رقم السجل/.test(key)) return 'cr';
  if (el.type === 'url') return 'url';
  if (el.type === 'password' || el.dataset.password === 'true') {
    if (/confirm|تأكيد/.test(key)) return 'confirm';
    if (el.autocomplete === 'new-password' || el.minLength >= 10 || /new password|كلمة المرور الجديدة/.test(key)) return 'password';
    return 'login-password';
  }
  if (el.type === 'number' && /amount|budget|مبلغ|ميزانية/.test(key)) return 'amount';
  if (el.type === 'checkbox' && /consent|أوافق|terms|الشروط/.test(key)) return 'consent';
  return '';
}

function isEmpty(el) {
  if (el.type === 'checkbox') return !el.checked;
  if (el.type === 'file') return !(el.files && el.files.length);
  if (el.tagName === 'SELECT') return !String(el.value || '').trim();
  return !String(el.value || '').trim();
}

export function validateControl(el, form) {
  if (!el || el.disabled || el.type === 'hidden' || el.type === 'submit' || el.type === 'button' || el.type === 'reset') return '';
  if (el.closest('[data-skip-validation="true"]')) return '';
  const rule = inferRule(el);
  const required = el.required || el.getAttribute('aria-required') === 'true' || rule === 'consent';
  const empty = isEmpty(el);
  if (required && empty) {
    if (el.type === 'checkbox') return message('consent');
    if (el.tagName === 'SELECT') return message('select');
    if (el.type === 'file') return message('file');
    return message('required');
  }
  if (empty) return '';

  const value = String(el.value || '').trim();
  if (rule === 'email' && !isEmail(value)) return message('email');
  if (rule === 'phone' && !isPhone(value)) return message('phone');
  if (rule === 'cr' && !isCrNumber(value)) return message('cr');
  if (rule === 'password' && !isPassword(el.value)) return message('password');
  if (rule === 'url') {
    try { new URL(value); } catch { return message('url'); }
  }
  if (rule === 'amount') {
    const amount = Number(value);
    if (!Number.isFinite(amount) || amount <= 0) return message('amount');
  }
  if ((rule === 'name' || /first_name|last_name|الاسم الأول|اسم العائلة/.test(fieldKey(el))) && !isName(value) && required) {
    return message('name');
  }

  if (el.minLength > 0 && value.length < el.minLength) {
    return el.type === 'password' || rule === 'password' ? message('password') : message('minLength');
  }
  if (el.maxLength > 0 && value.length > el.maxLength) return message('maxLength');

  if (el.type === 'number') {
    const number = Number(value);
    if (!Number.isFinite(number)) return message('number');
    if (el.min !== '' && number < Number(el.min)) return message('min');
    if (el.max !== '' && number > Number(el.max)) return message('max');
  }

  if (el.type === 'date' && Number.isNaN(new Date(value).getTime())) return message('date');

  if (rule === 'confirm' && form) {
    const passwords = [...form.querySelectorAll('input[type="password"], input[data-password="true"]')];
    const source = passwords.find((item) => item !== el && inferRule(item) !== 'confirm');
    if (source && source.value !== el.value) return message('passwordMatch');
  }

  if (el.pattern) {
    try {
      const pattern = new RegExp(`^(?:${el.pattern})$`);
      if (!pattern.test(value)) return el.title || message('required');
    } catch {
      // Ignore invalid pattern attributes.
    }
  }
  return '';
}

export function validateDateOrder(form) {
  const start = form.querySelector('input[type="date"][name*="start"], input[type="date"][name="start_date"]');
  const end = form.querySelector('input[type="date"][name*="end"], input[type="date"][name="end_date"]');
  if (start?.value && end?.value && end.value <= start.value) {
    return { el: end, error: message('dateOrder') };
  }
  return null;
}

export function validateForm(form) {
  const controls = [...form.querySelectorAll('input, select, textarea')];
  const results = [];
  for (const el of controls) {
    const error = validateControl(el, form);
    if (error) results.push({ el, error });
  }
  const dateOrder = validateDateOrder(form);
  if (dateOrder) results.push(dateOrder);
  return results;
}
