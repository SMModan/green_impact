import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Building2, Handshake, HeartHandshake, X } from 'lucide-react';
import { post } from '../api';
import { homeFor, useAuth } from '../auth.jsx';
import { useI18n } from '../i18n.jsx';
import { Field, LangThemeControls, PageFrame, PasswordInput } from '../ui.jsx';
import { get } from '../api';
import { useLoad } from '../ui.jsx';

function AccountTypeDialog({ onClose }) {
  const { n } = useI18n();
  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div className="account-type-backdrop" onClick={onClose}>
      <div
        className="account-type-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-type-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="account-type-head">
          <div>
            <h2 id="account-type-title">{n('اختر نوع الحساب', 'Choose your account type')}</h2>
            <p>{n('حدّد كيف تريد الانضمام إلى الأثر الأخضر.', 'Select how you want to join GreenImpact.')}</p>
          </div>
          <button type="button" className="account-type-close" onClick={onClose} aria-label={n('إغلاق', 'Close')}>
            <X size={18} />
          </button>
        </div>
        <div className="account-type-grid">
          <Link className="account-type-card" to="/plans">
            <span className="account-type-media">
              <img src="/media/afforestation/park.jpg" alt="" />
              <span className="account-type-icon"><Building2 size={18} /></span>
            </span>
            <span className="account-type-body">
              <span className="account-type-kicker">{n('منظمة', 'Organization')}</span>
              <b>{n('حساب منظمة', 'Organization account')}</b>
              <small>{n('للجمعيات والشركات والجهات العامة التي تخطط للمشاريع وتقيس الأثر.', 'For nonprofits, companies, and public entities that plan projects and measure impact.')}</small>
              <span className="account-type-cta">{n('متابعة كمنظمة', 'Continue as organization')}</span>
            </span>
          </Link>
          <Link className="account-type-card" to="/providers/join">
            <span className="account-type-media">
              <img src="/media/afforestation/mangrove-farm.jpg" alt="" />
              <span className="account-type-icon"><Handshake size={18} /></span>
            </span>
            <span className="account-type-body">
              <span className="account-type-kicker">{n('شركة منفذة', 'Service provider')}</span>
              <b>{n('شركة منفذة أو مزوّد خدمة', 'Implementing company or provider')}</b>
              <small>{n('للمقاولين والمشاتل وفرق الميدان التي تنفّذ التشجير والخدمات المرتبطة.', 'For contractors, nurseries, and field teams that deliver planting and related services.')}</small>
              <span className="account-type-cta">{n('متابعة كمزوّد خدمة', 'Continue as provider')}</span>
            </span>
          </Link>
          <Link className="account-type-card" to="/volunteers/join">
            <span className="account-type-media">
              <img src="/media/afforestation/rehab.jpg" alt="" />
              <span className="account-type-icon"><HeartHandshake size={18} /></span>
            </span>
            <span className="account-type-body">
              <span className="account-type-kicker">{n('متطوع', 'Volunteer')}</span>
              <b>{n('حساب متطوع', 'Volunteer account')}</b>
              <small>{n('للأفراد الذين يريدون إنشاء حساب، وإبداء الاهتمام بالعمل التطوعي، والحصول على الاعتراف بعد الإنجاز.', 'For individuals who want to create an account, submit interest in volunteer work, and receive recognition after delivery.')}</small>
              <span className="account-type-cta">{n('متابعة كمتطوع', 'Continue as volunteer')}</span>
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}

function AuthShell({ children }) {
  const { n } = useI18n();
  return (
    <div className="auth-shell">
      <div className="flag" aria-hidden />
      <div className="auth-top">
        <Link to="/" className="auth-brand">
          <span className="auth-brand-mark"><img src="/brand/smart-responsibility.png" alt="" /></span>
          <span>
            <b>{n('الأثر الأخضر', 'GreenImpact')}</b>
            <small>{n('قياس الأثر الاجتماعي والبيئي', 'Social and environmental impact measurement')}</small>
          </span>
        </Link>
        <div className="auth-top-actions">
          <LangThemeControls labeled />
        </div>
      </div>
      <div className="auth-main">
        <div className="auth-panel"><PageFrame>{children}</PageFrame></div>
      </div>
      <p className="auth-foot">{n('الأثر الأخضر', 'GreenImpact')}</p>
    </div>
  );
}

export default function AuthPages({ mode }) {
  const { t, n, locale } = useI18n();
  const { login, refresh } = useAuth();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const boot = useLoad(() => get('/api/public/bootstrap'), []);
  const [form, setForm] = useState({
    email: '', password: '', first_name: '', last_name: '', org_name: '', org_type: 'nonprofit',
    plan_id: 'plan_basic', name: '', cr_number: '', city: '', phone: '', token: '', next: '', code: ''
  });
  const [chooseAccount, setChooseAccount] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError(''); setOk('');
    try {
      if (mode === 'login') {
        const result = await login(form.email, form.password);
        const next = params.get('next') || '';
        const safeNext = next.startsWith('/') && !next.startsWith('//') ? next : '';
        if (safeNext && result.role === 'provider' && safeNext.startsWith('/provider/')) nav(safeNext);
        else if (safeNext && result.role === 'volunteer' && (safeNext.startsWith('/volunteer') || safeNext.startsWith('/volunteers') || safeNext.startsWith('/projects'))) nav(safeNext);
        else if (safeNext && ['org_admin', 'org_member'].includes(result.role) && (safeNext.startsWith('/app') || safeNext.startsWith('/volunteers') || safeNext.startsWith('/projects'))) nav(safeNext);
        else nav(homeFor(result.role));
      } else if (mode === 'signup') {
        await post('/api/auth/register', { ...form, locale });
        setOk(t('awaitingApproval'));
      } else if (mode === 'provider') {
        await post('/api/public/providers/join', { ...form, locale, sectors: ['afforestation'], licenses: [{ title: 'Commercial registration', license_no: form.cr_number }] });
        setOk(t('awaitingApproval'));
      } else if (mode === 'forgot') {
        const data = await post('/api/auth/forgot', { email: form.email });
        setOk(`${n('رمز تجريبي لإعادة التعيين', 'Demo reset token')}: ${data.demo_token || '—'}`);
      }
    } catch (err) {
      setError(err.message);
    }
  }

  async function reset(e) {
    e.preventDefault();
    try {
      await post('/api/auth/reset', { token: form.token, password: form.next });
      setOk(n('تم تحديث كلمة المرور', 'Password updated'));
    } catch (err) { setError(err.message); }
  }

  return (
    <>
    <AuthShell>
      <h1>{mode === 'login' ? n('مرحباً بك في الأثر الأخضر', 'Welcome to GreenImpact') : mode === 'signup' ? n('إنشاء حساب مؤسستك', 'Create your organisation') : mode === 'provider' ? n('انضم مزوّداً للخدمة', 'Join as a provider') : n('استعادة كلمة المرور', 'Reset password')}</h1>
      {mode === 'login' && <p className="lead">{n('سجّل الدخول للوصول إلى منصة منظمتك', 'Sign in to access your organization workspace')}</p>}
      {error && <div className="alert">{error}</div>}
      {ok && <div className="okbox">{ok}</div>}
      <form onSubmit={submit}>
        {mode === 'signup' && <>
          <Field label={n('الباقة', 'Plan')}><select value={form.plan_id} onChange={(e) => setForm({ ...form, plan_id: e.target.value })}>{(boot.data?.plans || []).map((p) => <option key={p.id} value={p.id}>{n(p.name_ar, p.name_en)}</option>)}</select></Field>
          <Field label={n('نوع المنظمة', 'Organisation type')}><select value={form.org_type} onChange={(e) => setForm({ ...form, org_type: e.target.value })}><option value="nonprofit">nonprofit</option><option value="company">company</option><option value="public">public</option></select></Field>
          <Field label={n('اسم المنظمة', 'Organisation name')}><input value={form.org_name} onChange={(e) => setForm({ ...form, org_name: e.target.value })} required /></Field>
          <Field label={n('الاسم الأول', 'First name')}><input value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} required /></Field>
          <Field label={n('اسم العائلة', 'Last name')}><input value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} required /></Field>
        </>}
        {mode === 'provider' && <>
          <Field label={n('اسم المنشأة', 'Firm name')}><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></Field>
          <Field label={n('السجل التجاري', 'CR number')}><input value={form.cr_number} onChange={(e) => setForm({ ...form, cr_number: e.target.value })} required /></Field>
          <Field label={n('المدينة', 'City')}><input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></Field>
          <Field label={n('الجوال', 'Phone')}><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
        </>}
        <Field label={`${n('البريد الإلكتروني', 'Email')} *`}><input name="email" type="email" dir="ltr" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></Field>
        {mode !== 'forgot' && <Field label={`${n('كلمة المرور', 'Password')} *`}><PasswordInput name="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required /></Field>}
        <button className="btn">{mode === 'login' ? n('تسجيل الدخول', 'Sign in') : mode === 'forgot' ? n('إرسال', 'Send') : t('signup')}</button>
      </form>
      {mode === 'forgot' && (
        <form onSubmit={reset} style={{ marginTop: 16 }}>
          <Field label={n('رمز الإعادة', 'Reset token')}><input name="token" required value={form.token} onChange={(e) => setForm({ ...form, token: e.target.value })} /></Field>
          <Field label={n('كلمة المرور الجديدة', 'New password')}><PasswordInput name="next" required minLength={10} autoComplete="new-password" value={form.next} onChange={(e) => setForm({ ...form, next: e.target.value })} /></Field>
          <button className="btn">{n('تعيين كلمة المرور', 'Set password')}</button>
        </form>
      )}
      {mode === 'login' && (
        <>
          <Link className="auth-link" to="/forgot-password">{n('نسيت كلمة المرور؟', 'Forgot password?')}</Link>
          <p className="auth-note">{n('مشترك جديد؟', 'New here?')} <button type="button" className="auth-text-btn" onClick={() => setChooseAccount(true)}>{n('إنشاء حساب', 'Create account')}</button></p>
        </>
      )}
      {mode !== 'login' && <Link className="auth-link" to="/login">{n('تسجيل الدخول', 'Sign in')}</Link>}
    </AuthShell>
    {mode === 'login' && chooseAccount && <AccountTypeDialog onClose={() => setChooseAccount(false)} />}
    </>
  );
}
