import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { get, post } from '../api';
import { useI18n } from '../i18n.jsx';
import { DirectoryView, Empty, Field, Head, Skeleton, Status, ViewToggle, useDirectoryView, useLoad, useToast } from '../ui.jsx';

const TYPES = [
  ['education', 'تعليم', 'Education'],
  ['government', 'جهة حكومية', 'Government'],
  ['nonprofit', 'غير ربحي', 'Nonprofit'],
  ['company', 'شركة', 'Company'],
  ['partner', 'شريك', 'Partner']
];
const RELATIONSHIPS = [
  ['prospect', 'محتمل', 'Prospect'],
  ['active', 'نشط', 'Active'],
  ['inactive', 'غير نشط', 'Inactive'],
  ['ended', 'منتهية', 'Ended']
];

function basePath() {
  return window.location.pathname.startsWith('/admin') ? '/admin/partners' : '/app/partners';
}

function typeLabel(value, n) {
  const row = TYPES.find(([key]) => key === value);
  return row ? n(row[1], row[2]) : (value || '—');
}

function relationshipValue(value) {
  if (value === 'active') return 'active';
  if (value === 'prospect' || value === 'inactive' || value === 'ended') return value;
  return value || 'active';
}

export function PartnerDirectoryPage() {
  const { n, t } = useI18n();
  const nav = useNavigate();
  const root = basePath();
  const [filters, setFilters] = useState({ q: '', type: '', relationship: 'all', region: '' });
  const [applied, setApplied] = useState(filters);
  const directory = useDirectoryView('gi_partner_view');
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const query = new URLSearchParams(Object.entries(applied).filter(([, value]) => value && value !== 'all')).toString();
  const { data, loading, error } = useLoad(() => get(`/api/partners${query ? `?${query}` : ''}`), [query]);
  const rows = data || [];
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const pageRows = rows.slice((page - 1) * pageSize, page * pageSize);
  const from = rows.length ? (page - 1) * pageSize + 1 : 0;
  const to = Math.min(page * pageSize, rows.length);

  return (
    <>
      <Head
        title={n('إدارة علاقات الشركاء', 'Partner CRM')}
        hint={n('دليل الشركاء', 'Partner directory')}
        action={<Link className="btn" to={`${root}/new`}><Plus size={16} /> {n('شريك جديد', 'New partner')}</Link>}
      />
      {error && <div className="alert">{error}</div>}
      <form className="card par-filters" onSubmit={(e) => { e.preventDefault(); setApplied(filters); setPage(1); }}>
        <Field label={t('search')}><input value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} /></Field>
        <Field label={n('نوع الشريك', 'Partner type')}>
          <select value={filters.type} onChange={(e) => setFilters({ ...filters, type: e.target.value })}>
            <option value="">{n('الكل', 'All')}</option>
            {TYPES.map(([value, ar, en]) => <option key={value} value={value}>{n(ar, en)}</option>)}
          </select>
        </Field>
        <Field label={n('حالة العلاقة', 'Relationship status')}>
          <select value={filters.relationship} onChange={(e) => setFilters({ ...filters, relationship: e.target.value })}>
            <option value="all">{n('الكل', 'All')}</option>
            {RELATIONSHIPS.map(([value, ar, en]) => <option key={value} value={value}>{n(ar, en)}</option>)}
          </select>
        </Field>
        <Field label={t('region')}><input value={filters.region} onChange={(e) => setFilters({ ...filters, region: e.target.value })} /></Field>
        <div className="ben-filter-actions">
          <button className="btn">{n('تصفية', 'Filter')}</button>
          <button type="button" className="btn secondary" onClick={() => { const empty = { q: '', type: '', relationship: 'all', region: '' }; setFilters(empty); setApplied(empty); setPage(1); }}>{n('إعادة تعيين', 'Reset')}</button>
        </div>
        <ViewToggle view={directory.view} onChange={directory.changeView} />
      </form>
      <DirectoryView
        storageKey="gi_partner_view"
        directory={directory}
        hideToggle
        loading={loading}
        rows={rows}
        emptyText={n('لا يوجد شركاء مسجلون بعد.', 'No partners registered yet.')}
        onRowClick={(row) => nav(`${root}/${row.id}`)}
        columns={[
          { key: 'code', label: n('الرمز', 'Code'), render: (row) => row.partner_code || '—' },
          { key: 'name', label: t('name'), render: (row) => <button className="ben-name" onClick={() => nav(`${root}/${row.id}`)}>{n(row.name_ar || row.name, row.name_en || row.name)}</button> },
          { key: 'type', label: n('نوع الشريك', 'Partner type'), render: (row) => typeLabel(row.type, n) },
          { key: 'owner', label: n('مسؤول العلاقة', 'Relationship owner'), render: (row) => row.owner_name || '—' },
          { key: 'agreements', label: n('الاتفاقيات', 'Agreements'), render: (row) => row.agreements_count || 0 },
          { key: 'projects', label: n('المشاريع', 'Projects'), render: (row) => row.projects_count || 0 },
          { key: 'status', label: n('حالة العلاقة', 'Relationship status'), render: (row) => <Status value={relationshipValue(row.relationship_status)} /> },
          { key: 'actions', label: t('viewDetail'), render: (row) => <button className="btn secondary" onClick={() => nav(`${root}/${row.id}`)}>{t('viewDetail')}</button> }
        ]}
      />
    </>
  );
}

export function NewPartnerPage() {
  const { n, t } = useI18n();
  const nav = useNavigate();
  const toast = useToast();
  const root = basePath();
  const users = useLoad(() => get('/api/org/team'), []);
  const [form, setForm] = useState({
    name_ar: '', name_en: '', type: 'education', sector: '', registration_number: '', relationship_status: 'prospect',
    owner_id: '', website: '', email: '', phone: '', region: '', city: ''
  });
  function set(key, value) { setForm((prev) => ({ ...prev, [key]: value })); }
  return (
    <>
      <nav className="ben-crumbs">
        <Link to={root}>{n('الشركاء', 'Partners')}</Link>
        <span>/</span>
        <span>{t('create')}</span>
      </nav>
      <Head title={n('شريك جديد', 'New partner')} />
      <form className="card" onSubmit={async (e) => {
        e.preventDefault();
        try {
          const row = await post('/api/partners', form);
          toast(t('toastPartnerCreated'));
          nav(`${root}/${row.id}`);
        } catch (err) { toast(err.message, 'err'); }
      }}>
        <div className="grid grid-3">
          <Field label={n('الاسم بالعربية', 'Arabic name')}><input name="name_ar" required minLength={2} value={form.name_ar} onChange={(e) => set('name_ar', e.target.value)} /></Field>
          <Field label={n('الاسم بالإنجليزية', 'English name')}><input value={form.name_en} onChange={(e) => set('name_en', e.target.value)} /></Field>
          <Field label={n('نوع الشريك', 'Partner type')}>
            <select value={form.type} onChange={(e) => set('type', e.target.value)}>
              {TYPES.map(([value, ar, en]) => <option key={value} value={value}>{n(ar, en)}</option>)}
            </select>
          </Field>
          <Field label={n('القطاع', 'Sector')}><input value={form.sector} onChange={(e) => set('sector', e.target.value)} /></Field>
          <Field label={n('رقم التسجيل', 'Registration number')}><input value={form.registration_number} onChange={(e) => set('registration_number', e.target.value)} /></Field>
          <Field label={n('حالة العلاقة', 'Relationship status')}>
            <select value={form.relationship_status} onChange={(e) => set('relationship_status', e.target.value)}>
              {RELATIONSHIPS.map(([value, ar, en]) => <option key={value} value={value}>{n(ar, en)}</option>)}
            </select>
          </Field>
          <Field label={n('مسؤول العلاقة', 'Relationship owner')}>
            <select value={form.owner_id} onChange={(e) => set('owner_id', e.target.value)}>
              <option value="">{n('اختر مسؤولاً', 'Select an owner')}</option>
              {(users.data || []).map((user) => <option key={user.id} value={user.id}>{user.first_name} {user.last_name}</option>)}
            </select>
          </Field>
          <Field label={n('الموقع', 'Website')}><input value={form.website} onChange={(e) => set('website', e.target.value)} /></Field>
          <Field label={t('email')}><input name="email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} /></Field>
          <Field label={n('الهاتف', 'Phone')}><input name="phone" data-validate="phone" value={form.phone} onChange={(e) => set('phone', e.target.value)} /></Field>
          <Field label={t('region')}><input value={form.region} onChange={(e) => set('region', e.target.value)} /></Field>
          <Field label={n('المدينة', 'City')}><input value={form.city} onChange={(e) => set('city', e.target.value)} /></Field>
        </div>
        <button className="btn">{t('create')}</button>
      </form>
    </>
  );
}

export function PartnerDetailPage() {
  const { id } = useParams();
  const { n, t } = useI18n();
  const root = basePath();
  const { data, loading, error } = useLoad(() => get(`/api/partners/${id}`), [id]);
  if (loading || !data) return <Skeleton rows={4} />;
  return (
    <>
      <Head title={n(data.name_ar || data.name, data.name_en || data.name)} hint={data.partner_code} action={<Link className="btn secondary" to={root}>{n('العودة للدليل', 'Back to directory')}</Link>} />
      {error && <div className="alert">{error}</div>}
      <div className="card detail-grid">
        <div><span className="muted small">{n('الرمز', 'Code')}</span><b dir="ltr">{data.partner_code}</b></div>
        <div><span className="muted small">{n('نوع الشريك', 'Partner type')}</span><b>{typeLabel(data.type, n)}</b></div>
        <div><span className="muted small">{n('مسؤول العلاقة', 'Relationship owner')}</span><b>{data.owner_name}</b></div>
        <div><span className="muted small">{n('حالة العلاقة', 'Relationship status')}</span><Status value={relationshipValue(data.relationship_status)} /></div>
        <div><span className="muted small">{n('الاتفاقيات', 'Agreements')}</span><b dir="ltr">{data.agreements_count}</b></div>
        <div><span className="muted small">{n('المشاريع', 'Projects')}</span><b dir="ltr">{data.projects_count}</b></div>
        <div><span className="muted small">{t('region')}</span><b>{[data.region, data.city].filter(Boolean).join(' — ') || '—'}</b></div>
        <div><span className="muted small">{t('email')}</span><b>{data.email || '—'}</b></div>
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <h3>{n('الاتفاقيات', 'Agreements')}</h3>
        {(data.agreements || []).map((item) => <div className="item-row" key={item.id}><span>{item.title}<div className="muted small" dir="ltr">{item.agreement_number}</div></span><Status value={item.status} /></div>)}
        {!(data.agreements || []).length && <p className="muted">{n('لا توجد اتفاقيات.', 'No agreements.')}</p>}
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <h3>{n('المشاريع', 'Projects')}</h3>
        {(data.projects || []).map((item) => <div className="item-row" key={item.id}><span>{n(item.name_ar, item.name_en)}</span><Status value={item.status} /></div>)}
        {!(data.projects || []).length && <p className="muted">{n('لا توجد مشاريع مرتبطة.', 'No linked projects.')}</p>}
      </div>
    </>
  );
}
