import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Download, Inbox, Plus, Settings2, X } from 'lucide-react';
import { beginApiActivity, del, endApiActivity, get, getToken, patch, post } from '../api';
import { useI18n } from '../i18n.jsx';
import { DirectoryView, Empty, Field, Head, Modal, Skeleton, Status, ViewToggle, useDirectoryView, useLoad, useToast } from '../ui.jsx';
import { SAUDI_REGIONS } from './sectorCatalogue.js';

const ASSESSMENT_TYPES = [
  ['baseline', 'قبلي (Baseline)', 'Baseline'],
  ['midline', 'منتصف المدة', 'Midline'],
  ['endline', 'بعدي (Endline)', 'Endline'],
  ['follow_up', 'متابعة', 'Follow-up'],
  ['custom', 'مخصص', 'Custom']
];
const SURVEY_PURPOSES = [
  ['satisfaction', 'رضا', 'Satisfaction'],
  ['experience', 'تجربة', 'Experience'],
  ['feedback', 'ملاحظات', 'Feedback'],
  ['needs', 'احتياجات', 'Needs'],
  ['follow_up', 'متابعة', 'Follow-up']
];
const QUESTION_TYPES = [
  ['text', 'نص', 'Text'],
  ['number', 'رقم', 'Number'],
  ['single_choice', 'اختيار واحد', 'Single choice'],
  ['multiple_choice', 'اختيار متعدد', 'Multiple choice'],
  ['boolean', 'نعم/لا', 'Yes/No'],
  ['scale', 'مقياس', 'Scale'],
  ['date', 'تاريخ', 'Date']
];

function emptyQuestion() {
  return { question_ar: '', question_en: '', question_type: 'text', required: false, options: '', min: '', max: '' };
}

function typeLabel(list, value, n) {
  const row = list.find(([key]) => key === value);
  return row ? n(row[1], row[2]) : value;
}

function basePath() {
  return window.location.pathname.startsWith('/admin') ? '/admin/beneficiaries' : '/app/beneficiaries';
}

function formatDate(value, locale) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString(locale === 'ar' ? 'ar-SA' : 'en-GB');
}

async function downloadCsv(path) {
  beginApiActivity('loaderLoading');
  try {
    const res = await fetch(path, { headers: { Authorization: `Bearer ${getToken()}` } });
    if (!res.ok) throw new Error('Export failed');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `beneficiaries-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  } finally {
    endApiActivity();
  }
}

export function BeneficiaryDirectory() {
  const { n, t, locale } = useI18n();
  const nav = useNavigate();
  const toast = useToast();
  const root = basePath();
  const [filters, setFilters] = useState({ q: '', region: '', status: 'all', project_id: '' });
  const [applied, setApplied] = useState(filters);
  const [more, setMore] = useState(false);
  const directory = useDirectoryView('gi_beneficiary_view');
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const query = new URLSearchParams(Object.entries(applied).filter(([, value]) => value && value !== 'all')).toString();
  const { data, loading, error } = useLoad(() => get(`/api/beneficiaries${query ? `?${query}` : ''}`), [query]);
  const projects = useLoad(() => get('/api/projects'), []);
  const rows = data || [];
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const pageRows = rows.slice((page - 1) * pageSize, page * pageSize);
  const from = rows.length ? (page - 1) * pageSize + 1 : 0;
  const to = Math.min(page * pageSize, rows.length);

  return (
    <>
      <Head
        title={n('دليل المستفيدين', 'Beneficiary directory')}
        action={(
          <div className="ben-actions">
            <Link className="btn secondary" to={`${root}/consents`}><Settings2 size={16} /> {n('نماذج الموافقة', 'Consent forms')}</Link>
            <Link className="btn secondary" to={`${root}/assessments`}><Settings2 size={16} /> {n('نماذج التقييم', 'Assessment forms')}</Link>
            <button className="btn secondary" onClick={async () => { try { await downloadCsv(`/api/beneficiaries/export${query ? `?${query}` : ''}`); } catch (err) { toast(err.message, 'err'); } }}>
              <Download size={16} /> {n('تصدير CSV', 'Export CSV')}
            </button>
            <Link className="btn" to={`${root}/new`}><Plus size={16} /> {n('مستفيد جديد', 'New beneficiary')}</Link>
          </div>
        )}
      />
      {error && <div className="alert">{error}</div>}
      <form className="card ben-filters" onSubmit={(e) => { e.preventDefault(); setApplied(filters); setPage(1); }}>
        <Field label={t('search')}><input value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} /></Field>
        <Field label={t('region')}><input value={filters.region} onChange={(e) => setFilters({ ...filters, region: e.target.value })} /></Field>
        <Field label={t('status')}>
          <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
            <option value="all">{n('الكل', 'All')}</option>
            <option value="active">{n('نشط', 'Active')}</option>
            <option value="inactive">{n('غير نشط', 'Inactive')}</option>
            <option value="archived">{n('مؤرشف', 'Archived')}</option>
          </select>
        </Field>
        <div className="ben-filter-actions">
          <button className="btn">{t('search')}</button>
          <button type="button" className="btn secondary" onClick={() => { const empty = { q: '', region: '', status: 'all', project_id: '' }; setFilters(empty); setApplied(empty); setPage(1); }}>{n('إعادة تعيين', 'Reset')}</button>
        </div>
        <ViewToggle view={directory.view} onChange={directory.changeView} />
        <button type="button" className="ben-more" onClick={() => setMore((v) => !v)}>{more ? '▾' : '▸'} {n('مزيد من عوامل التصفية', 'More filters')}</button>
        {more && (
          <Field label={n('المشروع', 'Project')}>
            <select value={filters.project_id} onChange={(e) => setFilters({ ...filters, project_id: e.target.value })}>
              <option value="">{n('كل المشاريع', 'All projects')}</option>
              {(projects.data || []).map((p) => <option key={p.id} value={p.id}>{n(p.name_ar, p.name_en)}</option>)}
            </select>
          </Field>
        )}
      </form>
      <DirectoryView
        storageKey="gi_beneficiary_view"
        directory={directory}
        hideToggle
        loading={loading}
        rows={rows}
        emptyText={n('لا يوجد مستفيدون مطابقون.', 'No matching beneficiaries.')}
        onRowClick={(row) => nav(`${root}/${row.id}`)}
        columns={[
          { key: 'code', label: n('الرمز', 'Code'), render: (row) => row.beneficiary_code || '—' },
          { key: 'name', label: t('name'), render: (row) => <button className="ben-name" onClick={() => nav(`${root}/${row.id}`)}>{row.display_name || row.name}</button> },
          { key: 'region', label: t('region'), render: (row) => row.region_label || '—' },
          { key: 'projects', label: n('المشاريع', 'Projects'), render: (row) => row.projects_count || 0 },
          { key: 'last', label: n('آخر مشاركة', 'Last participation'), render: (row) => formatDate(row.last_participation, locale) },
          { key: 'status', label: t('status'), render: (row) => <Status value={row.status || 'active'} /> },
          { key: 'actions', label: t('viewDetail'), render: (row) => <button className="btn secondary" onClick={() => nav(`${root}/${row.id}`)}>{t('viewDetail')}</button> }
        ]}
      />
    </>
  );
}

export function NewBeneficiaryPage() {
  const { n, t, locale } = useI18n();
  const nav = useNavigate();
  const toast = useToast();
  const root = basePath();
  const consents = useLoad(() => get('/api/consent-definitions'), []);
  const projects = useLoad(() => get('/api/projects'), []);
  const [dupes, setDupes] = useState(null);
  const [form, setForm] = useState({
    first_name: '', middle_name: '', last_name: '', preferred_name: '', gender: '', date_of_birth: '',
    nationality: '', region: '', city: '', phone: '', email: '', preferred_language: 'ar', notes: '',
    project_id: '', consent_definition_id: '', consent_channel: 'in_person'
  });
  function set(key, value) { setForm((prev) => ({ ...prev, [key]: value })); }
  async function save(acknowledge = false) {
    try {
      if (!acknowledge) {
        const found = await post('/api/beneficiaries/duplicates', form);
        if (found.length) { setDupes(found); return; }
      }
      const created = await post('/api/beneficiaries', { ...form, acknowledge_duplicates: true, consent: Boolean(form.consent_definition_id) });
      toast(t('toastBeneficiaryCreated'));
      nav(`${root}/${created.id}`);
    } catch (err) { toast(err.message, 'err'); }
  }
  return (
    <>
      <Head title={n('مستفيد جديد', 'New beneficiary')} hint={n('دليل المستفيدين', 'Beneficiary directory')} />
      <form className="card" onSubmit={(e) => { e.preventDefault(); save(false); }}>
        <div className="grid grid-2">
          <Field label={`${n('الاسم الأول', 'First name')} *`}><input name="first_name" required minLength={2} value={form.first_name} onChange={(e) => set('first_name', e.target.value)} /></Field>
          <Field label={n('اسم الأب', 'Middle name')}><input value={form.middle_name} onChange={(e) => set('middle_name', e.target.value)} /></Field>
          <Field label={`${t('lastName')} *`}><input name="last_name" required minLength={2} value={form.last_name} onChange={(e) => set('last_name', e.target.value)} /></Field>
          <Field label={n('الاسم المفضل', 'Preferred name')}><input value={form.preferred_name} onChange={(e) => set('preferred_name', e.target.value)} /></Field>
          <Field label={n('الجنس', 'Gender')}>
            <select value={form.gender} onChange={(e) => set('gender', e.target.value)}>
              <option value="">{n('غير محدد', 'Unspecified')}</option>
              <option value="male">{n('ذكر', 'Male')}</option>
              <option value="female">{n('أنثى', 'Female')}</option>
            </select>
          </Field>
          <Field label={n('تاريخ الميلاد', 'Date of birth')}><input type="date" value={form.date_of_birth} onChange={(e) => set('date_of_birth', e.target.value)} /></Field>
          <Field label={t('region')}>
            <select value={form.region} onChange={(e) => set('region', e.target.value)}>
              <option value="">{n('اختر المنطقة', 'Select region')}</option>
              {SAUDI_REGIONS.map((r) => <option key={r.code} value={locale === 'ar' ? `منطقة ${r.ar}` : `${r.en} Province`}>{locale === 'ar' ? r.ar : r.en}</option>)}
            </select>
          </Field>
          <Field label={t('city')}><input value={form.city} onChange={(e) => set('city', e.target.value)} /></Field>
          <Field label={n('الجوال', 'Mobile')}><input name="phone" data-validate="phone" value={form.phone} onChange={(e) => set('phone', e.target.value)} /></Field>
          <Field label={t('email')}><input name="email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} /></Field>
          <Field label={n('الجنسية', 'Nationality')}><input value={form.nationality} onChange={(e) => set('nationality', e.target.value)} /></Field>
          <Field label={n('المشروع', 'Project')}>
            <select value={form.project_id} onChange={(e) => set('project_id', e.target.value)}>
              <option value="">{n('بدون مشروع', 'No project')}</option>
              {(projects.data || []).map((p) => <option key={p.id} value={p.id}>{n(p.name_ar, p.name_en)}</option>)}
            </select>
          </Field>
          <Field label={n('نموذج الموافقة', 'Consent form')}>
            <select value={form.consent_definition_id} onChange={(e) => set('consent_definition_id', e.target.value)}>
              <option value="">{n('بدون موافقة الآن', 'No consent yet')}</option>
              {(consents.data || []).filter((d) => d.status === 'active').map((d) => <option key={d.id} value={d.id}>{n(d.title_ar, d.title_en)} · v{d.version}</option>)}
            </select>
          </Field>
          <Field label={n('قناة الموافقة', 'Consent channel')}>
            <select value={form.consent_channel} onChange={(e) => set('consent_channel', e.target.value)}>
              <option value="in_person">{n('حضوري', 'In person')}</option>
              <option value="paper">{n('ورقي', 'Paper')}</option>
              <option value="online">{n('إلكتروني', 'Online')}</option>
              <option value="verbal">{n('شفهي', 'Verbal')}</option>
            </select>
          </Field>
        </div>
        <Field label={n('ملاحظات', 'Notes')}><textarea value={form.notes} onChange={(e) => set('notes', e.target.value)} /></Field>
        {dupes && (
          <div className="alert">
            <b>{n('سجلات مشابهة', 'Possible duplicates')}</b>
            {dupes.map((d) => <div key={d.id}>{d.beneficiary_code} · {d.name}</div>)}
            <button type="button" className="btn" style={{ marginTop: 8 }} onClick={() => save(true)}>{n('المتابعة والحفظ', 'Continue and save')}</button>
          </div>
        )}
        <div className="row">
          <button className="btn">{t('create')}</button>
          <Link className="btn secondary" to={root}>{n('إلغاء', 'Cancel')}</Link>
        </div>
      </form>
    </>
  );
}

export function BeneficiaryDetailPage() {
  const { id } = useParams();
  const { n, t, locale } = useI18n();
  const toast = useToast();
  const root = basePath();
  const { data, reload, loading, error } = useLoad(() => get(`/api/beneficiaries/${id}`), [id]);
  const projects = useLoad(() => get('/api/projects'), []);
  const orgQuery = data?.organization_id ? `?organization_id=${encodeURIComponent(data.organization_id)}` : '';
  const consents = useLoad(() => get('/api/consent-definitions'), []);
  const assessments = useLoad(() => get(`/api/assessment-definitions${orgQuery}`), [orgQuery]);
  const surveys = useLoad(() => get(`/api/survey-definitions${orgQuery}`), [orgQuery]);
  const [tab, setTab] = useState('overview');
  const [enrollId, setEnrollId] = useState('');
  const [consentId, setConsentId] = useState('');
  const [assessment, setAssessment] = useState({ definition_id: '', score: '', notes: '' });
  const [survey, setSurvey] = useState({ definition_id: '', score: '', notes: '' });
  const [attendance, setAttendance] = useState({ attendance_date: '', status: 'present', project_id: '' });
  const [follow, setFollow] = useState({ follow_up_date: '', method: 'phone', notes: '' });
  if (loading || !data) return <Skeleton rows={4} />;
  const tabs = [
    ['overview', n('نظرة عامة', 'Overview')],
    ['projects', n('المشاريع', 'Projects')],
    ['consent', n('الموافقة', 'Consent')],
    ['assessments', n('التقييمات', 'Assessments')],
    ['surveys', n('الاستبيانات', 'Surveys')],
    ['attendance', n('الحضور', 'Attendance')],
    ['followups', n('المتابعة', 'Follow-ups')]
  ];
  return (
    <>
      <Head title={data.display_name || data.name} hint={data.beneficiary_code} action={<Link className="btn secondary" to={root}>{n('العودة للدليل', 'Back to directory')}</Link>} />
      {error && <div className="alert">{error}</div>}
      <div className="card">
        <div className="between">
          <div>
            <Status value={data.status || 'active'} />
            <p className="muted">{data.region_label} · {data.phone || '—'} · {data.email || '—'}</p>
          </div>
          <select value={data.status || 'active'} onChange={async (e) => { await patch(`/api/beneficiaries/${id}`, { status: e.target.value }); reload(); }}>
            <option value="active">{n('نشط', 'Active')}</option>
            <option value="inactive">{n('غير نشط', 'Inactive')}</option>
            <option value="archived">{n('مؤرشف', 'Archived')}</option>
          </select>
        </div>
      </div>
      <div className="tabs" style={{ marginTop: 16 }}>
        {tabs.map(([key, label]) => <button key={key} className={tab === key ? 'active' : ''} onClick={() => setTab(key)}>{label}</button>)}
      </div>
      {tab === 'overview' && (
        <div className="card detail-grid">
          <div><span className="muted small">{n('الرمز', 'Code')}</span><b>{data.beneficiary_code}</b></div>
          <div><span className="muted small">{t('name')}</span><b>{data.display_name}</b></div>
          <div><span className="muted small">{t('region')}</span><b>{data.region_label}</b></div>
          <div><span className="muted small">{n('المشاريع', 'Projects')}</span><b>{data.projects_count}</b></div>
          <div><span className="muted small">{n('آخر مشاركة', 'Last participation')}</span><b>{formatDate(data.last_participation, locale)}</b></div>
          <div><span className="muted small">{t('consent')}</span><b>{data.consent ? t('yes') : t('no')}</b></div>
          <div><span className="muted small">{n('ملاحظات', 'Notes')}</span><b>{data.notes || '—'}</b></div>
        </div>
      )}
      {tab === 'projects' && (
        <div className="card">
          <div className="row" style={{ marginBottom: 12 }}>
            <select value={enrollId} onChange={(e) => setEnrollId(e.target.value)}>
              <option value="">{n('اختر مشروعاً', 'Select a project')}</option>
              {(projects.data || []).map((p) => <option key={p.id} value={p.id}>{n(p.name_ar, p.name_en)}</option>)}
            </select>
            <button className="btn" disabled={!enrollId} onClick={async () => { await post(`/api/beneficiaries/${id}/enroll`, { project_id: enrollId }); toast(t('toastBeneficiaryEnrolled')); reload(); }}>{n('تسجيل في المشروع', 'Enrol in project')}</button>
          </div>
          {(data.projects || []).map((p) => <div className="item-row" key={p.id}><span>{n(p.name_ar, p.name_en)}</span><Status value={p.status} /></div>)}
          {!(data.projects || []).length && <p className="muted">{n('لا توجد مشاريع مرتبطة.', 'No linked projects.')}</p>}
        </div>
      )}
      {tab === 'consent' && (
        <div className="card">
          <div className="row" style={{ marginBottom: 12 }}>
            <select value={consentId} onChange={(e) => setConsentId(e.target.value)}>
              <option value="">{n('اختر نموذج موافقة', 'Select a consent form')}</option>
              {(consents.data || []).map((d) => <option key={d.id} value={d.id}>{n(d.title_ar, d.title_en)}</option>)}
            </select>
            <button className="btn" disabled={!consentId} onClick={async () => { await post(`/api/beneficiaries/${id}/consents`, { definition_id: consentId, channel: 'in_person' }); toast(t('toastConsentRecorded')); reload(); }}>{n('تسجيل الموافقة', 'Record consent')}</button>
          </div>
          {(data.consents || []).map((c) => <div className="item-row" key={c.id}><span>{n(c.title_ar, c.title_en)} · {c.channel}</span><Status value={c.status === 'granted' ? 'approved' : c.status} /></div>)}
        </div>
      )}
      {tab === 'assessments' && (
        <div className="card">
          <div className="grid grid-3" style={{ marginBottom: 12 }}>
            <select value={assessment.definition_id} onChange={(e) => setAssessment({ ...assessment, definition_id: e.target.value })}>
              <option value="">{n('اختر نموذج تقييم', 'Select an assessment form')}</option>
              {(assessments.data || []).filter((d) => d.status === 'active').map((d) => <option key={d.id} value={d.id}>{n(d.name_ar, d.name_en)}</option>)}
            </select>
            <input placeholder={n('الدرجة', 'Score')} value={assessment.score} onChange={(e) => setAssessment({ ...assessment, score: e.target.value })} />
            <button className="btn" disabled={!assessment.definition_id} onClick={async () => { await post(`/api/beneficiaries/${id}/assessments`, { definition_id: assessment.definition_id, score: assessment.score, answers: { notes: assessment.notes } }); toast(t('toastAssessmentSaved')); reload(); }}>{n('حفظ التقييم', 'Save assessment')}</button>
          </div>
          {(data.assessments || []).map((a) => <div className="item-row" key={a.id}><span>{n(a.name_ar, a.name_en)} · {a.assessment_type}</span><b>{a.score ?? '—'}</b></div>)}
        </div>
      )}
      {tab === 'surveys' && (
        <div className="card">
          <div className="grid grid-3" style={{ marginBottom: 12 }}>
            <select value={survey.definition_id} onChange={(e) => setSurvey({ ...survey, definition_id: e.target.value })}>
              <option value="">{n('اختر نموذج استبيان', 'Select a survey form')}</option>
              {(surveys.data || []).filter((d) => d.status === 'active').map((d) => <option key={d.id} value={d.id}>{n(d.name_ar, d.name_en)}</option>)}
            </select>
            <input placeholder={n('الدرجة', 'Score')} value={survey.score} onChange={(e) => setSurvey({ ...survey, score: e.target.value })} />
            <button className="btn" disabled={!survey.definition_id} onClick={async () => { await post(`/api/beneficiaries/${id}/surveys`, { definition_id: survey.definition_id, score: survey.score, answers: { notes: survey.notes } }); toast(t('toastSurveySaved')); reload(); }}>{n('تسجيل استبيان', 'Record survey')}</button>
          </div>
          {(data.surveys || []).map((item) => <div className="item-row" key={item.id}><span>{n(item.name_ar, item.name_en)} · {item.purpose}</span><b>{item.score ?? '—'}</b></div>)}
          {!(data.surveys || []).length && <p className="muted">{n('لا توجد استبيانات مسجلة.', 'No surveys recorded.')}</p>}
        </div>
      )}
      {tab === 'attendance' && (
        <div className="card">
          <div className="grid grid-3" style={{ marginBottom: 12 }}>
            <input type="date" value={attendance.attendance_date} onChange={(e) => setAttendance({ ...attendance, attendance_date: e.target.value })} />
            <select value={attendance.project_id} onChange={(e) => setAttendance({ ...attendance, project_id: e.target.value })}>
              <option value="">{n('المشروع', 'Project')}</option>
              {(data.projects || []).map((p) => <option key={p.project_id} value={p.project_id}>{n(p.name_ar, p.name_en)}</option>)}
            </select>
            <button className="btn" disabled={!attendance.attendance_date} onClick={async () => { await post(`/api/beneficiaries/${id}/attendance`, attendance); toast(t('toastAttendanceSaved')); reload(); }}>{n('تسجيل الحضور', 'Record attendance')}</button>
          </div>
          {(data.attendance || []).map((a) => <div className="item-row" key={a.id}><span>{a.attendance_date}</span><Status value={a.status === 'present' ? 'active' : a.status} /></div>)}
        </div>
      )}
      {tab === 'followups' && (
        <div className="card">
          <div className="grid grid-3" style={{ marginBottom: 12 }}>
            <input type="date" value={follow.follow_up_date} onChange={(e) => setFollow({ ...follow, follow_up_date: e.target.value })} />
            <input placeholder={n('ملاحظات', 'Notes')} value={follow.notes} onChange={(e) => setFollow({ ...follow, notes: e.target.value })} />
            <button className="btn" disabled={!follow.follow_up_date} onClick={async () => { await post(`/api/beneficiaries/${id}/follow-ups`, follow); toast(t('toastFollowUpAdded')); reload(); }}>{n('إضافة متابعة', 'Add follow-up')}</button>
          </div>
          {(data.follow_ups || []).map((f) => <div className="item-row" key={f.id}><span>{f.follow_up_date} · {f.method}</span><Status value={f.status === 'planned' ? 'pending' : f.status} /></div>)}
        </div>
      )}
    </>
  );
}

export function ConsentFormsPage() {
  const { n, t, locale } = useI18n();
  const toast = useToast();
  const root = basePath();
  const { data, reload, loading } = useLoad(() => get('/api/consent-definitions'), []);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ code: '', title_ar: '', title_en: '', purpose_ar: '', purpose_en: '', effective_from: '' });
  return (
    <>
      <nav className="ben-crumbs">
        <Link to={root}>{n('المستفيدون', 'Beneficiaries')}</Link>
        <span>/</span>
        <span>{n('الموافقة', 'Consent')}</span>
      </nav>
      <Head title={n('نماذج الموافقة', 'Consent forms')} action={<button className="btn" onClick={() => setOpen(true)}><Plus size={16} /> {n('نموذج موافقة جديد', 'New consent form')}</button>} />
      <DirectoryView
        storageKey="gi_consent_view"
        loading={loading}
        rows={data || []}
        emptyText={n('لا توجد نماذج موافقة.', 'No consent forms yet.')}
        columns={[
          { key: 'code', label: n('الرمز', 'Code') },
          { key: 'name', label: t('name'), render: (d) => n(d.title_ar, d.title_en) },
          { key: 'version', label: n('الإصدار', 'Version'), render: (d) => `v${d.version}` },
          { key: 'effective', label: n('ساري من', 'Effective from'), render: (d) => formatDate(d.effective_from, locale) },
          { key: 'status', label: t('status'), render: (d) => <Status value={d.status} /> },
          { key: 'purpose', label: n('الغرض', 'Purpose'), render: (d) => n(d.purpose_ar, d.purpose_en) }
        ]}
      />
      {open && (
        <Modal title={n('نموذج موافقة جديد', 'New consent form')} onClose={() => setOpen(false)}>
          <form onSubmit={async (e) => {
            e.preventDefault();
            try { await post('/api/consent-definitions', form); toast(t('toastConsentFormSaved')); setOpen(false); reload(); }
            catch (err) { toast(err.message, 'err'); }
          }}>
            <Field label={n('الرمز', 'Code')}><input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></Field>
            <Field label={n('العنوان بالعربية', 'Arabic title')}><input required value={form.title_ar} onChange={(e) => setForm({ ...form, title_ar: e.target.value })} /></Field>
            <Field label={n('العنوان بالإنجليزية', 'English title')}><input value={form.title_en} onChange={(e) => setForm({ ...form, title_en: e.target.value })} /></Field>
            <Field label={n('الغرض بالعربية', 'Arabic purpose')}><textarea required value={form.purpose_ar} onChange={(e) => setForm({ ...form, purpose_ar: e.target.value })} /></Field>
            <Field label={n('ساري من', 'Effective from')}><input type="date" value={form.effective_from} onChange={(e) => setForm({ ...form, effective_from: e.target.value })} /></Field>
            <button className="btn">{t('create')}</button>
          </form>
        </Modal>
      )}
    </>
  );
}

function DefinitionBuilder({ kind, title, onClose, onSaved }) {
  const { n, t } = useI18n();
  const toast = useToast();
  const kinds = kind === 'assessment' ? ASSESSMENT_TYPES : SURVEY_PURPOSES;
  const [form, setForm] = useState({ name_ar: '', name_en: '', description: '', kind: kinds[0][0] });
  const [questions, setQuestions] = useState([emptyQuestion()]);
  const [busy, setBusy] = useState(false);

  function updateQuestion(index, patch) {
    setQuestions((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  return (
    <Modal title={title} onClose={onClose} wide>
      <form onSubmit={async (e) => {
        e.preventDefault();
        const payloadQuestions = questions
          .filter((item) => item.question_ar.trim())
          .map((item, index) => ({
            id: `q${index + 1}`,
            sequence: index + 1,
            label_ar: item.question_ar.trim(),
            label_en: item.question_en.trim() || item.question_ar.trim(),
            type: item.question_type,
            required: item.required,
            options: item.options,
            min: item.min,
            max: item.max
          }));
        if (!payloadQuestions.length) {
          toast(n('أضف سؤالاً واحداً على الأقل.', 'Add at least one question.'), 'err');
          return;
        }
        setBusy(true);
        try {
          await post(kind === 'assessment' ? '/api/assessment-definitions' : '/api/survey-definitions', {
            name_ar: form.name_ar,
            name_en: form.name_en,
            description: form.description,
            ...(kind === 'assessment' ? { assessment_type: form.kind } : { purpose: form.kind }),
            questions: payloadQuestions
          });
          toast(t('toastFormSaved'));
          onSaved();
        } catch (err) {
          toast(err.message, 'err');
        } finally {
          setBusy(false);
        }
      }}>
        <div className="grid grid-2">
          <Field label={n('الاسم بالعربية', 'Arabic name')}><input required value={form.name_ar} onChange={(e) => setForm({ ...form, name_ar: e.target.value })} /></Field>
          <Field label={n('الاسم بالإنجليزية', 'English name')}><input dir="ltr" value={form.name_en} onChange={(e) => setForm({ ...form, name_en: e.target.value })} /></Field>
          <Field label={kind === 'assessment' ? n('نوع التقييم', 'Assessment type') : n('الغرض', 'Purpose')}>
            <select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
              {kinds.map(([value, ar, en]) => <option key={value} value={value}>{n(ar, en)}</option>)}
            </select>
          </Field>
          <Field label={n('الوصف', 'Description')}><textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
        </div>
        <div className="between" style={{ margin: '8px 0 12px' }}>
          <b>{n('الأسئلة', 'Questions')}</b>
          <button type="button" className="btn secondary" onClick={() => setQuestions((prev) => [...prev, emptyQuestion()])}><Plus size={16} /> {n('إضافة سؤال', 'Add question')}</button>
        </div>
        <ol className="def-questions">
          {questions.map((question, index) => (
            <li key={index}>
              <div className="grid grid-2">
                <Field label={`${index + 1}. ${n('السؤال (عربي)', 'Question (Arabic)')}`}>
                  <input required value={question.question_ar} onChange={(e) => updateQuestion(index, { question_ar: e.target.value })} />
                </Field>
                <Field label={n('السؤال (إنجليزي)', 'Question (English)')}>
                  <input dir="ltr" value={question.question_en} onChange={(e) => updateQuestion(index, { question_en: e.target.value })} />
                </Field>
                <Field label={n('نوع السؤال', 'Question type')}>
                  <select value={question.question_type} onChange={(e) => updateQuestion(index, { question_type: e.target.value })}>
                    {QUESTION_TYPES.map(([value, ar, en]) => <option key={value} value={value}>{n(ar, en)}</option>)}
                  </select>
                </Field>
                <label className="def-required">
                  <input type="checkbox" checked={question.required} onChange={(e) => updateQuestion(index, { required: e.target.checked })} />
                  {n('مطلوب', 'Required')}
                </label>
                {(question.question_type === 'single_choice' || question.question_type === 'multiple_choice') && (
                  <Field label={n('الخيارات', 'Options')}>
                    <textarea dir="ltr" placeholder={n('سطر لكل خيار: القيمة:التسمية:الدرجة', 'One per line: value:label:score')} value={question.options} onChange={(e) => updateQuestion(index, { options: e.target.value })} />
                  </Field>
                )}
                {(question.question_type === 'number' || question.question_type === 'scale') && (
                  <>
                    <Field label={n('الحد الأدنى', 'Minimum')}><input type="number" dir="ltr" value={question.min} onChange={(e) => updateQuestion(index, { min: e.target.value })} /></Field>
                    <Field label={n('الحد الأقصى', 'Maximum')}><input type="number" dir="ltr" value={question.max} onChange={(e) => updateQuestion(index, { max: e.target.value })} /></Field>
                  </>
                )}
              </div>
              {questions.length > 1 && (
                <button type="button" className="def-remove" aria-label={n('حذف', 'Delete')} onClick={() => setQuestions((prev) => prev.filter((_, i) => i !== index))}>
                  <X size={16} />
                </button>
              )}
            </li>
          ))}
        </ol>
        <button className="btn" disabled={busy}>{t('save')}</button>
      </form>
    </Modal>
  );
}

function DefinitionPanel({ title, actionLabel, emptyText, items, loading, kind, onCreate, onRetire }) {
  const { n } = useI18n();
  const kinds = kind === 'assessment' ? ASSESSMENT_TYPES : SURVEY_PURPOSES;
  return (
    <section className="card def-card">
      <header className="def-card-head">
        <h2>{title}</h2>
        <button className="btn def-new" onClick={onCreate}><Plus size={16} /> {actionLabel}</button>
      </header>
      {loading ? <div className="def-empty"><Skeleton rows={1} /></div> : !items.length ? (
        <div className="def-empty">
          <span className="def-empty-icon"><Inbox size={28} /></span>
          <p>{emptyText}</p>
        </div>
      ) : (
        <ul className="def-list">
          {items.map((item) => (
            <li key={item.id}>
              <div>
                <p className="def-name">
                  {n(item.name_ar, item.name_en)}{' '}
                  {kind === 'assessment' && <span className="muted small" dir="ltr">v{item.version}</span>}
                </p>
                <p className="muted small">
                  {typeLabel(kinds, kind === 'assessment' ? item.assessment_type : item.purpose, n)}
                  {' · '}
                  {n('الأسئلة', 'Questions')}: {item.questions_count ?? (item.questions || []).length}
                  {' · '}
                  {kind === 'assessment' ? n('التقييمات', 'Assessments') : n('الاستبيانات', 'Surveys')}: {item.responses_count || 0}
                </p>
              </div>
              <div className="row">
                <Status value={item.status} />
                {item.status === 'active' && (
                  <button type="button" className="btn secondary def-retire" onClick={() => onRetire(item)}>{n('إيقاف', 'Retire')}</button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function AssessmentFormsPage() {
  const { n } = useI18n();
  const toast = useToast();
  const root = basePath();
  const assessments = useLoad(() => get('/api/assessment-definitions'), []);
  const surveys = useLoad(() => get('/api/survey-definitions'), []);
  const [builder, setBuilder] = useState(null);

  async function retire(kind, item) {
    if (!window.confirm(n('هل تريد إيقاف هذا النموذج؟', 'Retire this form?'))) return;
    try {
      await del(kind === 'assessment' ? `/api/assessment-definitions/${item.id}` : `/api/survey-definitions/${item.id}`);
      toast(n('تم إيقاف النموذج.', 'Form retired.'));
      if (kind === 'assessment') assessments.reload();
      else surveys.reload();
    } catch (err) {
      toast(err.message, 'err');
    }
  }

  return (
    <>
      <nav className="ben-crumbs">
        <Link to={root}>{n('المستفيدون', 'Beneficiaries')}</Link>
        <span>/</span>
        <span>{n('التقييمات', 'Assessments')}</span>
      </nav>
      <Head title={n('نماذج التقييم', 'Assessment forms')} />
      <div className="grid grid-2 def-grid">
        <DefinitionPanel
          title={n('نماذج التقييم', 'Assessment forms')}
          actionLabel={n('نموذج تقييم جديد', 'New assessment form')}
          emptyText={n('لا توجد تقييمات مسجلة.', 'No assessments recorded.')}
          items={assessments.data || []}
          loading={assessments.loading}
          kind="assessment"
          onCreate={() => setBuilder('assessment')}
          onRetire={(item) => retire('assessment', item)}
        />
        <DefinitionPanel
          title={n('نماذج الاستبيانات', 'Survey forms')}
          actionLabel={n('نموذج استبيان جديد', 'New survey form')}
          emptyText={n('لا توجد استبيانات مسجلة.', 'No surveys recorded.')}
          items={surveys.data || []}
          loading={surveys.loading}
          kind="survey"
          onCreate={() => setBuilder('survey')}
          onRetire={(item) => retire('survey', item)}
        />
      </div>
      {builder && (
        <DefinitionBuilder
          kind={builder}
          title={builder === 'assessment' ? n('نموذج تقييم جديد', 'New assessment form') : n('نموذج استبيان جديد', 'New survey form')}
          onClose={() => setBuilder(null)}
          onSaved={() => {
            setBuilder(null);
            if (builder === 'assessment') assessments.reload();
            else surveys.reload();
          }}
        />
      )}
    </>
  );
}
