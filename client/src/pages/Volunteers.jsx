import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Award, Briefcase, Clock, Landmark, Plus } from 'lucide-react';
import { get, patch, post } from '../api';
import { useI18n } from '../i18n.jsx';
import { DirectoryView, Empty, Field, Head, Modal, Skeleton, Status, ViewToggle, useDirectoryView, useLoad, useToast } from '../ui.jsx';
import { VolunteerWorkPanel } from './VolunteerAdmin.jsx';

function basePath() {
  return window.location.pathname.startsWith('/admin') ? '/admin/volunteers' : '/app/volunteers';
}

function hours(value) {
  return Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

export function VolunteerHubPage() {
  const { n, t, statusLabel } = useI18n();
  const nav = useNavigate();
  const toast = useToast();
  const root = basePath();
  const isAdmin = root.startsWith('/admin');
  const [searchParams, setSearchParams] = useSearchParams();
  const statusTabs = ['all', 'pending', 'info_requested', 'active', 'suspended', 'rejected'];
  const workTabs = ['interests', 'submissions', 'recognitions'];
  const urlTab = searchParams.get('tab');
  const initialStatus = statusTabs.includes(urlTab) ? urlTab : 'all';
  const [filters, setFilters] = useState({ q: '', skill: '', region: '', availability: '', status: initialStatus });
  const [applied, setApplied] = useState(filters);
  const directory = useDirectoryView('gi_volunteer_view');
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const query = new URLSearchParams(Object.entries(applied).filter(([, value]) => value && value !== 'all')).toString();
  const { data, reload, loading, error } = useLoad(() => get(isAdmin ? '/api/admin/volunteers' : `/api/volunteers${query ? `?${query}` : ''}`), [query, isAdmin]);
  const interests = useLoad(() => (isAdmin ? get('/api/admin/volunteer-interests') : Promise.resolve([])), [isAdmin]);
  const submissions = useLoad(() => (isAdmin ? get('/api/admin/volunteer-submissions') : Promise.resolve([])), [isAdmin]);
  const recognitions = useLoad(() => (isAdmin ? get('/api/admin/volunteer-recognitions') : Promise.resolve([])), [isAdmin]);
  const [review, setReview] = useState(null);
  const [reviewMode, setReviewMode] = useState(null);
  const [reason, setReason] = useState('');
  const currentTab = isAdmin && urlTab && (statusTabs.includes(urlTab) || workTabs.includes(urlTab)) ? urlTab : applied.status;
  const isWorkTab = workTabs.includes(currentTab);
  const workCounts = {
    interests: (interests.data || []).filter((row) => row.status === 'pending').length,
    submissions: (submissions.data || []).filter((row) => row.status === 'submitted').length,
    recognitions: (recognitions.data || []).length
  };
  const workLabels = {
    interests: n('طلبات الاهتمام', 'Interest requests'),
    submissions: n('تسليم العمل', 'Work submissions'),
    recognitions: n('الاعتراف', 'Recognition')
  };
  const rows = (data || []).filter((row) => {
    if (!isAdmin) return true;
    const statusOk = applied.status === 'all' || row.status === applied.status;
    const q = String(applied.q || '').trim().toLowerCase();
    const skillOk = !applied.skill || String(row.skills || '').toLowerCase().includes(applied.skill.toLowerCase());
    const regionOk = !applied.region || `${row.region || ''} ${row.city || ''}`.toLowerCase().includes(applied.region.toLowerCase());
    const availabilityOk = !applied.availability || String(row.availability || '').toLowerCase().includes(applied.availability.toLowerCase());
    const queryOk = !q || [row.name, row.email, row.volunteer_code, row.skills].some((value) => String(value || '').toLowerCase().includes(q));
    return statusOk && skillOk && regionOk && availabilityOk && queryOk;
  });
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const pageRows = rows.slice((page - 1) * pageSize, page * pageSize);
  const from = rows.length ? (page - 1) * pageSize + 1 : 0;
  const to = Math.min(page * pageSize, rows.length);

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab && statusTabs.includes(tab) && tab !== filters.status) {
      const next = { ...filters, status: tab };
      setFilters(next);
      setApplied(next);
    }
    const volunteerId = searchParams.get('volunteer');
    if (volunteerId) nav(`${root}/${volunteerId}`, { replace: true });
  }, [searchParams]);

  function changeStatus(next) {
    setPage(1);
    if (workTabs.includes(next)) {
      if (isAdmin) setSearchParams({ tab: next }, { replace: true });
      return;
    }
    const updated = { ...filters, status: next };
    setFilters(updated);
    setApplied(updated);
    if (isAdmin) setSearchParams(next === 'all' ? {} : { tab: next }, { replace: true });
  }

  async function approve(row) {
    await post(`/api/admin/volunteers/${row.id}/approve`, {});
    toast(n('تم اعتماد المتطوع.', 'Volunteer approved.'));
    reload();
  }

  return (
    <>
      <Head
        title={n('مركز التطوع', 'Volunteer Hub')}
        hint={n('دليل المتطوعين', 'Volunteer directory')}
        action={(
          <div className="ben-actions">
            <Link className="btn secondary" to={`${root}/opportunities`}><Briefcase size={16} /> {n('الفرص', 'Opportunities')}</Link>
            <Link className="btn secondary" to={`${root}/hours`}><Clock size={16} /> {n('الساعات', 'Hours')}</Link>
            {isAdmin && <Link className="btn secondary" to={`${root}/national`}><Landmark size={16} /> {n('المنصة الوطنية', 'National platform')}</Link>}
            <Link className="btn" to={`${root}/new`}><Plus size={16} /> {n('متطوع جديد', 'New volunteer')}</Link>
          </div>
        )}
      />
      {error && <div className="alert">{error}</div>}
      {isAdmin && (
        <div className="live-tabs status-tabs" role="tablist">
          {statusTabs.map((key) => (
            <button key={key} type="button" className={currentTab === key ? 'active' : ''} onClick={() => changeStatus(key)}>
              {key === 'all' ? t('all') : statusLabel(key)}
              <span className="tab-count">{key === 'all' ? (data || []).length : (data || []).filter((row) => row.status === key).length}</span>
            </button>
          ))}
          {workTabs.map((key) => (
            <button key={key} type="button" className={currentTab === key ? 'active' : ''} onClick={() => changeStatus(key)}>
              {workLabels[key]}
              <span className="tab-count">{workCounts[key]}</span>
            </button>
          ))}
        </div>
      )}
      {isWorkTab ? <VolunteerWorkPanel tab={currentTab} onChanged={() => { interests.reload(); submissions.reload(); recognitions.reload(); }} /> : (
      <>
      <form className="card vol-filters" onSubmit={(e) => { e.preventDefault(); setApplied(filters); setPage(1); }}>
        <Field label={t('search')}><input value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} /></Field>
        <Field label={n('المهارات', 'Skills')}><input value={filters.skill} onChange={(e) => setFilters({ ...filters, skill: e.target.value })} /></Field>
        <Field label={t('region')}><input value={filters.region} onChange={(e) => setFilters({ ...filters, region: e.target.value })} /></Field>
        <Field label={n('التفرغ', 'Availability')}><input value={filters.availability} onChange={(e) => setFilters({ ...filters, availability: e.target.value })} /></Field>
        {!isAdmin && (
        <Field label={t('status')}>
          <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
            <option value="all">{n('الكل', 'All')}</option>
            <option value="pending">{n('قيد المراجعة', 'Pending')}</option>
            <option value="info_requested">{n('بانتظار معلومات', 'Information requested')}</option>
            <option value="active">{n('نشط', 'Active')}</option>
            <option value="inactive">{n('غير نشط', 'Inactive')}</option>
            <option value="suspended">{n('موقوف', 'Suspended')}</option>
            <option value="rejected">{n('مرفوض', 'Rejected')}</option>
            <option value="archived">{n('مؤرشف', 'Archived')}</option>
          </select>
        </Field>
        )}
        <div className="ben-filter-actions">
          <button className="btn">{n('تصفية', 'Filter')}</button>
          <button type="button" className="btn secondary" onClick={() => { const empty = { q: '', skill: '', region: '', availability: '', status: 'all' }; setFilters(empty); setApplied(empty); setPage(1); if (isAdmin) setSearchParams({}, { replace: true }); }}>{n('إعادة تعيين', 'Reset')}</button>
        </div>
        <ViewToggle view={directory.view} onChange={directory.changeView} />
      </form>
      <DirectoryView
        storageKey="gi_volunteer_view"
        directory={directory}
        hideToggle
        loading={loading}
        rows={rows}
        emptyText={n('لا يوجد متطوعون مسجّلون بعد.', 'No volunteers registered yet.')}
        onRowClick={(row) => nav(`${root}/${row.id}`)}
        columns={[
          { key: 'code', label: n('الرمز', 'Code'), render: (row) => row.volunteer_code || '—' },
          { key: 'name', label: t('name'), render: (row) => <button className="ben-name" onClick={() => nav(`${root}/${row.id}`)}>{row.display_name || row.name}</button> },
          { key: 'skills', label: n('المهارات', 'Skills'), render: (row) => (
            <div className="vol-skills">
              {(row.skills_list || []).slice(0, 4).map((skill) => <span className="badge neutral" key={skill}>{skill}</span>)}
              {!(row.skills_list || []).length && '—'}
            </div>
          ) },
          { key: 'region', label: t('region'), render: (row) => row.region_label || '—' },
          { key: 'verified', label: n('الساعات الموثقة', 'Verified hours'), render: (row) => hours(row.verified_hours) },
          { key: 'pending', label: n('ساعات معلّقة', 'Pending hours'), render: (row) => hours(row.pending_hours) },
          { key: 'status', label: t('status'), render: (row) => <Status value={row.status || 'active'} /> },
          { key: 'actions', label: t('actions'), render: (row) => (
            <div className="row">
              {isAdmin && ['pending', 'info_requested'].includes(row.status) && <button className="btn" onClick={(e) => { e.stopPropagation(); approve(row); }}>{t('approve')}</button>}
              {isAdmin && ['pending', 'info_requested'].includes(row.status) && <button className="btn danger" onClick={(e) => { e.stopPropagation(); setReview(row); setReason(''); setReviewMode('reject'); }}>{t('reject')}</button>}
              {isAdmin && ['pending', 'info_requested'].includes(row.status) && <button className="btn secondary" onClick={(e) => { e.stopPropagation(); setReview(row); setReason(''); setReviewMode('info'); }}>{t('requestInfo')}</button>}
              <button className="btn secondary" onClick={() => nav(`${root}/${row.id}`)}>{t('viewDetail')}</button>
            </div>
          ) }
        ]}
      />
      </>
      )}
      {review && reviewMode && (
        <Modal title={reviewMode === 'reject' ? t('reject') : t('requestInfo')} onClose={() => { setReview(null); setReviewMode(null); }}>
          <p className="muted">{review.display_name || review.name}</p>
          <Field label={reviewMode === 'info' ? n('المعلومات المطلوبة', 'Required information') : t('rejectionReason')}>
            <textarea value={reason} onChange={(e) => setReason(e.target.value)} required />
          </Field>
          <button className="btn" onClick={async () => {
            if (!reason.trim()) return toast(t('reasonRequired'), 'err');
            try {
              if (reviewMode === 'reject') await post(`/api/admin/volunteers/${review.id}/reject`, { reason: reason.trim() });
              if (reviewMode === 'info') await post(`/api/admin/volunteers/${review.id}/request-info`, { message: reason.trim() });
              toast(n('تم حفظ الإجراء.', 'Action saved.'));
              setReview(null);
              setReviewMode(null);
              reload();
            } catch (err) { toast(err.message, 'err'); }
          }}>{t('save')}</button>
        </Modal>
      )}
    </>
  );
}

export function NewVolunteerPage() {
  const { n, t } = useI18n();
  const nav = useNavigate();
  const toast = useToast();
  const root = basePath();
  const [form, setForm] = useState({
    first_name: '', middle_name: '', last_name: '', phone: '', email: '', region: '', city: '', skills: '', interests: '', availability: ''
  });
  function set(key, value) { setForm((prev) => ({ ...prev, [key]: value })); }
  return (
    <>
      <nav className="ben-crumbs">
        <Link to={root}>{n('المتطوعون', 'Volunteers')}</Link>
        <span>/</span>
        <span>{t('create')}</span>
      </nav>
      <Head title={n('متطوع جديد', 'New volunteer')} />
      <form className="card" onSubmit={async (e) => {
        e.preventDefault();
        try {
          const row = await post('/api/volunteers', form);
          toast(t('toastVolunteerCreated'));
          nav(`${root}/${row.id}`);
        } catch (err) { toast(err.message, 'err'); }
      }}>
        <div className="grid grid-3">
          <Field label={n('الاسم الأول', 'First name')}><input name="first_name" required minLength={2} value={form.first_name} onChange={(e) => set('first_name', e.target.value)} /></Field>
          <Field label={n('اسم الأب', 'Middle name')}><input name="middle_name" value={form.middle_name} onChange={(e) => set('middle_name', e.target.value)} /></Field>
          <Field label={n('اسم العائلة', 'Last name')}><input name="last_name" required minLength={2} value={form.last_name} onChange={(e) => set('last_name', e.target.value)} /></Field>
          <Field label={n('الجوال', 'Mobile')}><input name="phone" data-validate="phone" value={form.phone} onChange={(e) => set('phone', e.target.value)} /></Field>
          <Field label={t('email')}><input name="email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} /></Field>
          <Field label={t('region')}><input value={form.region} onChange={(e) => set('region', e.target.value)} /></Field>
          <Field label={n('المدينة', 'City')}><input value={form.city} onChange={(e) => set('city', e.target.value)} /></Field>
          <Field label={n('المهارات', 'Skills')}><input placeholder={n('افصل المهارات بفاصلة', 'Separate skills with commas')} value={form.skills} onChange={(e) => set('skills', e.target.value)} /></Field>
          <Field label={n('الاهتمامات', 'Interests')}><input value={form.interests} onChange={(e) => set('interests', e.target.value)} /></Field>
          <Field label={n('التفرغ', 'Availability')}><input value={form.availability} onChange={(e) => set('availability', e.target.value)} /></Field>
        </div>
        <button className="btn">{t('create')}</button>
      </form>
    </>
  );
}

export function VolunteerDetailPage() {
  const { id } = useParams();
  const { n, t, locale } = useI18n();
  const toast = useToast();
  const root = basePath();
  const isAdmin = root.startsWith('/admin');
  const { data, reload, loading, error } = useLoad(() => get(isAdmin ? `/api/admin/volunteers/${id}` : `/api/volunteers/${id}`), [id, isAdmin]);
  const [mode, setMode] = useState(null);
  const [reason, setReason] = useState('');
  if (loading || !data) return <Skeleton rows={4} />;
  const pending = ['pending', 'info_requested'].includes(data.status);
  return (
    <>
      <Head title={data.display_name || data.name} hint={data.volunteer_code} action={<Link className="btn secondary" to={root}>{n('العودة للدليل', 'Back to directory')}</Link>} />
      {error && <div className="alert">{error}</div>}
      <div className="card detail-grid">
        <div><span className="muted small">{n('الرمز', 'Code')}</span><b dir="ltr">{data.volunteer_code}</b></div>
        <div><span className="muted small">{t('name')}</span><b>{data.display_name}</b></div>
        <div><span className="muted small">{t('region')}</span><b>{data.region_label}</b></div>
        <div><span className="muted small">{n('المهارات', 'Skills')}</span><b>{data.skills || '—'}</b></div>
        <div><span className="muted small">{n('الساعات الموثقة', 'Verified hours')}</span><b dir="ltr">{hours(data.verified_hours)}</b></div>
        <div><span className="muted small">{n('ساعات معلّقة', 'Pending hours')}</span><b dir="ltr">{hours(data.pending_hours)}</b></div>
        <div><span className="muted small">{t('status')}</span><Status value={data.status || 'active'} /></div>
        <div><span className="muted small">{t('email')}</span><b>{data.email || '—'}</b></div>
        <div><span className="muted small">{n('الاهتمامات', 'Interests')}</span><b>{typeof data.interests === 'string' ? data.interests : '—'}</b></div>
        <div><span className="muted small">{n('التفرغ', 'Availability')}</span><b>{data.availability || '—'}</b></div>
      </div>
      {isAdmin && (
        <div className="card" style={{ marginTop: 16 }}>
          <div className="row">
            {pending && <button className="btn" onClick={async () => { await post(`/api/admin/volunteers/${data.id}/approve`, {}); toast(n('تم اعتماد المتطوع.', 'Volunteer approved.')); reload(); }}>{t('approve')}</button>}
            {pending && <button className="btn danger" onClick={() => { setReason(''); setMode('reject'); }}>{t('reject')}</button>}
            {pending && <button className="btn secondary" onClick={() => { setReason(''); setMode('info'); }}>{t('requestInfo')}</button>}
            {data.status === 'active' && <button className="btn secondary" onClick={() => { setReason(''); setMode('suspend'); }}>{n('إيقاف الحساب', 'Suspend account')}</button>}
            {data.status === 'suspended' && <button className="btn" onClick={() => { setReason(''); setMode('activate'); }}>{n('تفعيل الحساب', 'Activate account')}</button>}
          </div>
          {data.info_request && <p className="muted">{n('طلب المعلومات', 'Information request')}: {data.info_request}</p>}
          {data.info_response && <p>{n('رد المتطوع', 'Volunteer reply')}: {data.info_response}</p>}
        </div>
      )}
      {mode && (
        <Modal title={mode === 'reject' ? t('reject') : mode === 'info' ? t('requestInfo') : mode === 'suspend' ? n('إيقاف الحساب', 'Suspend account') : n('تفعيل الحساب', 'Activate account')} onClose={() => setMode(null)}>
          <Field label={mode === 'info' ? n('المعلومات المطلوبة', 'Required information') : t('rejectionReason')}>
            <textarea value={reason} onChange={(e) => setReason(e.target.value)} required />
          </Field>
          <button className="btn" onClick={async () => {
            if (!reason.trim()) return toast(t('reasonRequired'), 'err');
            try {
              if (mode === 'reject') await post(`/api/admin/volunteers/${data.id}/reject`, { reason: reason.trim() });
              if (mode === 'info') await post(`/api/admin/volunteers/${data.id}/request-info`, { message: reason.trim() });
              if (mode === 'suspend') await post(`/api/admin/volunteers/${data.id}/suspend`, { reason: reason.trim() });
              if (mode === 'activate') await post(`/api/admin/volunteers/${data.id}/activate`, { reason: reason.trim() });
              toast(n('تم حفظ الإجراء.', 'Action saved.'));
              setMode(null);
              reload();
            } catch (err) { toast(err.message, 'err'); }
          }}>{t('save')}</button>
        </Modal>
      )}
      <div className="card" style={{ marginTop: 16 }}>
        <h3>{n('الساعات', 'Hours')}</h3>
        {(data.logs || []).map((log) => (
          <div className="item-row" key={log.id}>
            <span>{log.activity || '—'} · {n(log.name_ar, log.name_en) || '—'}<div className="muted small">{new Date(log.logged_at).toLocaleDateString(locale === 'ar' ? 'ar-SA' : 'en-GB')}</div></span>
            <span className="row"><b>{hours(log.hours)}</b><Status value={log.verified ? 'verified' : 'pending'} /></span>
          </div>
        ))}
        {!(data.logs || []).length && <p className="muted">{n('لا توجد ساعات مسجلة.', 'No hours recorded.')}</p>}
      </div>
    </>
  );
}

export function VolunteerHoursPage() {
  const { n, t, locale } = useI18n();
  const toast = useToast();
  const root = basePath();
  const { data, reload, loading } = useLoad(() => get('/api/volunteers/hours'), []);
  return (
    <>
      <nav className="ben-crumbs">
        <Link to={root}>{n('مركز التطوع', 'Volunteer Hub')}</Link>
        <span>/</span>
        <span>{n('الساعات', 'Hours')}</span>
      </nav>
      <Head title={n('طابور التوثيق', 'Verification queue')} hint={n('التقارير الرسمية تعتمد الساعات الموثقة فقط', 'Official reporting uses verified hours only')} />
      <div className="alert" style={{ background: '#e8f3ff', color: '#1d4f91' }}>{n('لا يمكن لمن قدّم الساعات توثيقها (فصل المهام)', 'The submitter of hours cannot verify them (separation of duties)')}</div>
      <DirectoryView
        storageKey="gi_volunteer_hours_view"
        loading={loading}
        rows={data || []}
        emptyText={n('لا توجد ساعات مسجلة.', 'No hours recorded.')}
        columns={[
          { key: 'date', label: n('التاريخ', 'Date'), render: (row) => new Date(row.logged_at).toLocaleDateString(locale === 'ar' ? 'ar-SA' : 'en-GB') },
          { key: 'name', label: n('المتطوع', 'Volunteer') },
          { key: 'project', label: n('المشروع', 'Project'), render: (row) => n(row.name_ar, row.name_en) || '—' },
          { key: 'hours', label: n('الساعات', 'Hours'), render: (row) => hours(row.hours) },
          { key: 'activity', label: n('النشاط', 'Activity'), render: (row) => row.activity || '—' },
          { key: 'actions', label: t('actions') || n('إجراءات', 'Actions'), render: (row) => <button className="btn secondary" onClick={async () => { await patch(`/api/volunteer/logs/${row.id}/verify`); toast(t('toastHoursVerified')); reload(); }}>{n('توثيق', 'Verify')}</button> }
        ]}
      />
    </>
  );
}

export function VolunteerOpportunitiesPage() {
  const { n, t } = useI18n();
  const toast = useToast();
  const root = basePath();
  const projects = useLoad(() => get('/api/projects'), []);
  const { data, reload, loading } = useLoad(() => get('/api/volunteers/opportunities'), []);
  const [form, setForm] = useState({ title_ar: '', title_en: '', project_id: '', required_volunteers: 8, required_skills: '', region: '' });
  return (
    <>
      <nav className="ben-crumbs">
        <Link to={root}>{n('مركز التطوع', 'Volunteer Hub')}</Link>
        <span>/</span>
        <span>{n('الفرص', 'Opportunities')}</span>
      </nav>
      <Head title={n('فرص التطوع', 'Volunteer opportunities')} />
      <form className="card grid grid-3" style={{ marginBottom: 16 }} onSubmit={async (e) => {
        e.preventDefault();
        try {
          await post('/api/volunteers/opportunities', form);
          toast(t('toastOpportunityCreated'));
          setForm({ title_ar: '', title_en: '', project_id: '', required_volunteers: 8, required_skills: '', region: '' });
          reload();
        } catch (err) { toast(err.message, 'err'); }
      }}>
        <Field label={n('العنوان بالعربية', 'Arabic title')}><input required value={form.title_ar} onChange={(e) => setForm({ ...form, title_ar: e.target.value })} /></Field>
        <Field label={n('العنوان بالإنجليزية', 'English title')}><input value={form.title_en} onChange={(e) => setForm({ ...form, title_en: e.target.value })} /></Field>
        <Field label={n('المشروع', 'Project')}>
          <select value={form.project_id} onChange={(e) => setForm({ ...form, project_id: e.target.value })}>
            <option value="">{n('اختر مشروعاً', 'Select a project')}</option>
            {(projects.data || []).map((p) => <option key={p.id} value={p.id}>{n(p.name_ar, p.name_en)}</option>)}
          </select>
        </Field>
        <Field label={n('المتطوعون المطلوبون', 'Volunteers needed')}><input type="number" min="1" value={form.required_volunteers} onChange={(e) => setForm({ ...form, required_volunteers: e.target.value })} /></Field>
        <Field label={n('المهارات المطلوبة', 'Required skills')}><input value={form.required_skills} onChange={(e) => setForm({ ...form, required_skills: e.target.value })} /></Field>
        <Field label={t('region')}><input value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} /></Field>
        <button className="btn">{n('فرصة جديدة', 'New opportunity')}</button>
      </form>
      <DirectoryView
        storageKey="gi_volunteer_opp_view"
        loading={loading}
        rows={data || []}
        emptyText={n('لا توجد فرص تطوع.', 'No volunteer opportunities.')}
        columns={[
          { key: 'title', label: n('الفرصة', 'Opportunity'), render: (row) => n(row.title_ar, row.title_en) },
          { key: 'project', label: n('المشروع', 'Project'), render: (row) => n(row.name_ar, row.name_en) || '—' },
          { key: 'region', label: t('region'), render: (row) => row.region || '—' },
          { key: 'needed', label: n('المتطوعون المطلوبون', 'Volunteers needed'), render: (row) => row.required_volunteers },
          { key: 'status', label: t('status'), render: (row) => <Status value={row.status === 'open' ? 'open' : row.status} /> }
        ]}
      />
    </>
  );
}

export function VolunteerNationalPage() {
  const { n } = useI18n();
  const root = basePath();
  const { data, loading } = useLoad(() => get('/api/volunteers'), []);
  const verified = (data || []).reduce((sum, row) => sum + Number(row.verified_hours || 0), 0);
  return (
    <>
      <nav className="ben-crumbs">
        <Link to={root}>{n('مركز التطوع', 'Volunteer Hub')}</Link>
        <span>/</span>
        <span>{n('المنصة الوطنية', 'National platform')}</span>
      </nav>
      <Head title={n('المنصة الوطنية للعمل التطوعي', 'National volunteering platform')} hint={n('تُدخل الساعات الموثقة يدوياً في المنصة الوطنية.', 'Verified hours are entered manually on the national platform.')} />
      {loading ? <Skeleton /> : (
        <div className="card">
          <p>{n('إجمالي الساعات الموثقة الجاهزة للتسجيل', 'Total verified hours ready to record')}: <b dir="ltr">{hours(verified)}</b></p>
          <DirectoryView
            storageKey="gi_volunteer_national_view"
            rows={(data || []).filter((row) => Number(row.verified_hours) > 0)}
            columns={[
              { key: 'code', label: n('الرمز', 'Code'), render: (row) => row.volunteer_code },
              { key: 'name', label: n('المتطوع', 'Volunteer') },
              { key: 'hours', label: n('الساعات الموثقة', 'Verified hours'), render: (row) => hours(row.verified_hours) }
            ]}
          />
        </div>
      )}
    </>
  );
}

export function VolunteerPortalOpportunities() {
  const { n, t } = useI18n();
  const toast = useToast();
  const { data, reload, loading, error } = useLoad(() => get('/api/volunteer/opportunities'), []);
  const [message, setMessage] = useState('');
  const [current, setCurrent] = useState(null);
  return (
    <>
      <Head title={n('فرص العمل التطوعي', 'Volunteer work opportunities')} hint={n('التطوع يعني الانضمام إلى مشروع معتمد: أبدِ الاهتمام، انتظر منح العمل، ثم سلّم الإنجاز مع الوقت. يمكن للمتطوع ومدير المشروع المشاركة.', 'Volunteering means joining an approved project: submit interest, wait for the work to be granted, then submit delivery with a timestamp. Volunteers and project managers can participate.')} />
      <div className="volunteer-workflow">
        <div className="step"><b>1</b>{n('أبدِ الاهتمام', 'Submit interest')}</div>
        <div className="step"><b>2</b>{n('يُمنح العمل', 'Work is granted')}</div>
        <div className="step"><b>3</b>{n('سلّم مع الوقت', 'Submit with timestamp')}</div>
        <div className="step"><b>4</b>{n('احصل على الاعتراف', 'Receive recognition')}</div>
      </div>
      {error && <div className="alert">{error}</div>}
      <DirectoryView
        storageKey="gi_volunteer_portal_opp"
        loading={loading}
        rows={data || []}
        emptyText={n('لا توجد فرص تطوع مفتوحة.', 'No open volunteer opportunities.')}
        columns={[
          { key: 'title', label: n('العمل', 'Work'), render: (row) => n(row.title_ar, row.title_en) },
          { key: 'project', label: n('المشروع', 'Project'), render: (row) => n(row.name_ar, row.name_en) || '—' },
          { key: 'org', label: t('organisation'), render: (row) => n(row.org_name_ar, row.org_name_en) || '—' },
          { key: 'region', label: t('region'), render: (row) => row.region || '—' },
          { key: 'skills', label: n('المهارات', 'Skills'), render: (row) => row.required_skills || '—' },
          { key: 'status', label: t('status'), render: (row) => <Status value={row.interest?.status || 'open'} /> },
          { key: 'actions', label: t('actions'), render: (row) => row.interest ? <Status value={row.interest.status} /> : <button className="btn" onClick={() => { setCurrent(row); setMessage(''); }}>{n('إبداء الاهتمام', 'Submit interest')}</button> }
        ]}
      />
      {current && (
        <div className="card" style={{ marginTop: 16 }}>
          <h3>{n(current.title_ar, current.title_en)}</h3>
          <p>{current.description}</p>
          <Field label={n('رسالة الاهتمام', 'Interest message')}><textarea value={message} onChange={(e) => setMessage(e.target.value)} /></Field>
          <div className="row">
            <button className="btn" onClick={async () => {
              try {
                await post(`/api/volunteer/opportunities/${current.id}/interest`, { message });
                toast(n('تم إرسال الاهتمام.', 'Interest submitted.'));
                setCurrent(null);
                reload();
              } catch (err) { toast(err.message, 'err'); }
            }}>{n('إرسال الاهتمام', 'Submit interest')}</button>
            <button className="btn secondary" onClick={() => setCurrent(null)}>{n('إلغاء', 'Cancel')}</button>
          </div>
        </div>
      )}
    </>
  );
}

export function VolunteerWorkPage() {
  const { n, t, locale } = useI18n();
  const toast = useToast();
  const { data, reload, loading, error } = useLoad(() => get('/api/volunteer/work'), []);
  const [form, setForm] = useState({ hours: 2, activity: '', notes: '' });
  const [current, setCurrent] = useState(null);
  const assignments = data?.assignments || [];
  return (
    <>
      <Head title={n('عملي التطوعي', 'My volunteer work')} hint={n('بعد منح العمل قدّم ما أنجزته مع الوقت.', 'After work is granted, submit what you completed with a timestamp.')} />
      <p className="muted" style={{ marginBottom: 12 }}>
        <Link to={window.location.pathname.startsWith('/app') ? '/app/volunteer-recognition' : '/volunteer/recognition'}>{n('الاعتراف', 'Recognition')}</Link>
      </p>
      {error && <div className="alert">{error}</div>}
      {loading ? <Skeleton /> : (
        <>
          <div className="card">
            <h3>{n('طلبات الاهتمام', 'Interest requests')}</h3>
            {(data?.interests || []).map((row) => (
              <div className="item-row" key={row.id}>
                <span>{n(row.title_ar, row.title_en)}<div className="muted small">{row.created_at ? new Date(row.created_at).toLocaleString(locale === 'en' ? 'en-GB' : 'ar-SA') : ''}</div></span>
                <Status value={row.status} />
              </div>
            ))}
            {!(data?.interests || []).length && <p className="muted">{n('لم تقدّم اهتماماً بعد.', 'No interest submitted yet.')}</p>}
          </div>
          <div className="card" style={{ marginTop: 16 }}>
            <h3>{n('العمل الممنوح', 'Granted work')}</h3>
            {assignments.map((row) => (
              <div className="item-row" key={row.id}>
                <span>
                  {n(row.title_ar, row.title_en)}
                  <div className="muted small">{row.granted_at ? new Date(row.granted_at).toLocaleString(locale === 'en' ? 'en-GB' : 'ar-SA') : ''}</div>
                  {row.submitted_at && <div className="muted small">{n('وقت التسليم', 'Submitted at')}: {new Date(row.submitted_at).toLocaleString(locale === 'en' ? 'en-GB' : 'ar-SA')}</div>}
                  {row.review_note && <div className="muted small">{row.review_note}</div>}
                </span>
                <div className="row">
                  <Status value={row.status} />
                  {['granted', 'returned'].includes(row.status) && <button className="btn" onClick={() => { setCurrent(row); setForm({ hours: 2, activity: n(row.title_ar, row.title_en), notes: '' }); }}>{n('تسليم العمل', 'Submit work')}</button>}
                </div>
              </div>
            ))}
            {!assignments.length && <p className="muted">{n('لا يوجد عمل ممنوح بعد.', 'No granted work yet.')}</p>}
          </div>
        </>
      )}
      {current && (
        <form className="card" style={{ marginTop: 16 }} onSubmit={async (e) => {
          e.preventDefault();
          try {
            await post(`/api/volunteer/assignments/${current.id}/submit`, form);
            toast(n('تم تسليم العمل مع الوقت.', 'Work submitted with timestamp.'));
            setCurrent(null);
            reload();
          } catch (err) { toast(err.message, 'err'); }
        }}>
          <h3>{n('تسليم العمل', 'Submit work')}: {n(current.title_ar, current.title_en)}</h3>
          <div className="grid grid-3">
            <Field label={n('الساعات', 'Hours')}><input type="number" min="0.5" step="0.5" value={form.hours} onChange={(e) => setForm({ ...form, hours: e.target.value })} required /></Field>
            <Field label={t('activity')}><input value={form.activity} onChange={(e) => setForm({ ...form, activity: e.target.value })} required /></Field>
            <Field label={n('ملاحظات', 'Notes')}><input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
          </div>
          <button className="btn">{n('تسليم مع الوقت الحالي', 'Submit with current timestamp')}</button>
        </form>
      )}
    </>
  );
}

export function VolunteerRecognitionPage() {
  const { n, locale } = useI18n();
  const { data, loading, error } = useLoad(() => get('/api/volunteer/recognitions'), []);
  return (
    <>
      <Head title={n('الاعتراف', 'Recognition')} hint={n('تظهر شهادات الاعتراف بعد مراجعة العمل المسلّم.', 'Recognition records appear after submitted work is reviewed.')} />
      {error && <div className="alert">{error}</div>}
      {loading ? <Skeleton /> : !(data || []).length ? <p className="muted">{n('لا يوجد اعتراف بعد.', 'No recognition yet.')}</p> : (
        <div className="grid">
          {(data || []).map((row) => (
            <article className="volunteer-recognition-card" key={row.id}>
              <div className="row"><Award size={18} /><h3>{n(row.title_ar, row.title_en)}</h3></div>
              <p>{row.hours} {n('ساعة موثّقة', 'verified hours')}</p>
              <p className="muted">{row.issued_at ? new Date(row.issued_at).toLocaleString(locale === 'en' ? 'en-GB' : 'ar-SA') : ''}</p>
              {row.note && <p>{row.note}</p>}
            </article>
          ))}
        </div>
      )}
    </>
  );
}
