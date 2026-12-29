import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Check, LayoutGrid, List, MessageSquare, X } from 'lucide-react';
import { get, post } from '../api';
import { useI18n } from '../i18n.jsx';
import { Empty, Field, Head, Modal, Pagination, Skeleton, Status, useLoad, useToast } from '../ui.jsx';

function matches(query, values) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return true;
  return values.some((value) => String(value || '').toLowerCase().includes(q));
}

function formatWhen(value, locale) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString(locale === 'en' ? 'en-GB' : 'ar-SA', { dateStyle: 'medium', timeStyle: 'short' });
}

export function AdminVolunteerApprovals() {
  const { n, t, statusLabel, locale } = useI18n();
  const toast = useToast();
  const { data, reload, loading, error } = useLoad(() => get('/api/admin/volunteers'), []);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [view, setView] = useState(() => localStorage.getItem('gi_vol_approval_view') || 'grid');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(view === 'grid' ? 9 : 10);
  const [detail, setDetail] = useState(null);
  const [mode, setMode] = useState(null);
  const [reason, setReason] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const tabs = ['all', 'pending', 'info_requested', 'active', 'suspended', 'rejected'];
  const rows = useMemo(() => (data || []).filter((row) => {
    const statusOk = statusFilter === 'all' || row.status === statusFilter;
    return statusOk && matches(query, [row.name, row.email, row.volunteer_code, row.city, row.region, row.skills, row.status]);
  }), [data, query, statusFilter]);
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageRows = rows.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  useEffect(() => { setPage(1); }, [query, statusFilter]);
  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab && tabs.includes(tab) && tab !== statusFilter) setStatusFilter(tab);
    const volunteerId = searchParams.get('volunteer');
    if (!volunteerId || !data) return;
    const row = data.find((item) => item.id === volunteerId);
    if (row) openDetail(row);
  }, [data, searchParams]);

  async function openDetail(row) {
    setDetail(await get(`/api/admin/volunteers/${row.id}`));
    setMode('detail');
    reload();
  }

  function changeView(next) {
    setView(next);
    localStorage.setItem('gi_vol_approval_view', next);
    setPageSize(next === 'grid' ? 9 : 10);
    setPage(1);
  }

  async function approve(row) {
    await post(`/api/admin/volunteers/${row.id}/approve`, {});
    toast(n('تم اعتماد المتطوع.', 'Volunteer approved.'));
    setMode(null);
    reload();
  }

  const pending = detail && ['pending', 'info_requested'].includes(detail.status);

  return (
    <>
      <Head title={n('اعتماد المتطوعين', 'Volunteer approvals')} hint={n('راجع طلبات تسجيل المتطوعين كما تراجع طلبات المنظمات: اعتمد أو اطلب معلومات أو ارفض مع السبب.', 'Review volunteer signup requests the same way as organisation requests: approve, request information, or reject with a reason.')} />
      {error && <div className="alert">{error}</div>}
      <div className="live-tabs status-tabs" role="tablist">
        {tabs.map((key) => (
          <button key={key} type="button" className={statusFilter === key ? 'active' : ''} onClick={() => { setStatusFilter(key); setSearchParams(key === 'all' ? {} : { tab: key }, { replace: true }); }}>
            {key === 'all' ? t('all') : statusLabel(key)}
            <span className="tab-count">{key === 'all' ? (data || []).length : (data || []).filter((row) => row.status === key).length}</span>
          </button>
        ))}
      </div>
      <div className="admin-toolbar org-toolbar">
        <Field label={t('search')}><input className="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={n('ابحث عن متطوع', 'Search volunteers')} /></Field>
        <div className="view-toggle" role="group" aria-label={t('viewMode')}>
          <button type="button" className={view === 'list' ? 'is-active' : ''} onClick={() => changeView('list')}><List size={16} /><span>{t('listView')}</span></button>
          <button type="button" className={view === 'grid' ? 'is-active' : ''} onClick={() => changeView('grid')}><LayoutGrid size={16} /><span>{t('gridView')}</span></button>
        </div>
      </div>
      {loading ? <Skeleton /> : !rows.length ? <Empty text={n('لا توجد طلبات متطوعين.', 'No volunteer requests.')} /> : view === 'grid' ? (
        <div className="org-grid review-grid">
          {pageRows.map((row) => (
            <article className="card org-card review-card is-clickable compact" key={row.id} onClick={() => openDetail(row)}>
              <div className="org-card-profile">
                <div className="org-avatar" aria-hidden="true">{String(row.name || 'V').slice(0, 2)}</div>
                <h3>{row.name}</h3>
                <div className="org-card-badges">
                  {row.admin_new ? <span className="badge warn">{t('newItem')}</span> : null}
                  <Status value={row.status} />
                </div>
              </div>
              <p className="muted small" dir="ltr">{row.email || '—'}</p>
              <p className="muted">{[row.city, row.region].filter(Boolean).join(' · ') || '—'}</p>
              <p className="muted small">{row.skills || '—'}</p>
              <div className="org-card-footer" onClick={(e) => e.stopPropagation()}>
                <div className="org-card-actions">
                  {['pending', 'info_requested'].includes(row.status) && <button className="btn" onClick={() => approve(row)}>{t('approve')}</button>}
                  {['pending', 'info_requested'].includes(row.status) && <button className="btn danger" onClick={() => { setDetail(row); setReason(''); setMode('reject'); }}>{t('reject')}</button>}
                  <button className="btn secondary" onClick={() => openDetail(row)}>{t('viewDetail')}</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="card table-wrap">
          <table>
            <thead><tr><th>{t('name')}</th><th>{t('email')}</th><th>{n('المدينة', 'City')}</th><th>{t('status')}</th><th>{t('actions')}</th></tr></thead>
            <tbody>
              {pageRows.map((row) => (
                <tr key={row.id} onClick={() => openDetail(row)} style={{ cursor: 'pointer' }}>
                  <td>{row.name} {row.admin_new ? <span className="badge warn">{t('newItem')}</span> : null}<div className="muted small">{row.volunteer_code}</div></td>
                  <td dir="ltr">{row.email || '—'}</td>
                  <td>{row.city || '—'}</td>
                  <td><Status value={row.status} /></td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <div className="admin-actions">
                      <button className="btn secondary" onClick={() => openDetail(row)}>{t('viewDetail')}</button>
                      {['pending', 'info_requested'].includes(row.status) && <button className="btn" onClick={() => approve(row)}>{t('approve')}</button>}
                      {['pending', 'info_requested'].includes(row.status) && <button className="btn danger" onClick={() => { setDetail(row); setReason(''); setMode('reject'); }}>{t('reject')}</button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!loading && rows.length > 0 && (
        <Pagination page={currentPage} pageSize={pageSize} total={rows.length} onPageChange={setPage} pageSizeOptions={view === 'grid' ? [6, 9, 12] : [10, 20, 50]} onPageSizeChange={(next) => { setPageSize(next); setPage(1); }} />
      )}
      {mode === 'detail' && detail && (
        <Modal title={detail.name} onClose={() => setMode(null)} wide>
          <div className="detail-grid">
            <div><span className="muted small">{n('الرمز', 'Code')}</span><b dir="ltr">{detail.volunteer_code}</b></div>
            <div><span className="muted small">{t('email')}</span><b dir="ltr">{detail.email || '—'}</b></div>
            <div><span className="muted small">{n('الجوال', 'Phone')}</span><b>{detail.phone || '—'}</b></div>
            <div><span className="muted small">{n('المدينة', 'City')}</span><b>{detail.city || '—'}</b></div>
            <div><span className="muted small">{t('region')}</span><b>{detail.region || '—'}</b></div>
            <div><span className="muted small">{n('المهارات', 'Skills')}</span><b>{detail.skills || '—'}</b></div>
            <div><span className="muted small">{n('الاهتمامات', 'Interests')}</span><b>{typeof detail.interests === 'string' ? detail.interests : '—'}</b></div>
            <div><span className="muted small">{n('التفرغ', 'Availability')}</span><b>{detail.availability || '—'}</b></div>
            <div><span className="muted small">{t('status')}</span><Status value={detail.status} /></div>
            <div><span className="muted small">{t('createdAt')}</span><b>{formatWhen(detail.created_at, locale)}</b></div>
          </div>
          {pending && (
            <div className="row" style={{ margin: '16px 0' }}>
              <button className="btn" onClick={() => approve(detail)}><Check size={15} /> {t('approve')}</button>
              <button className="btn danger" onClick={() => { setReason(''); setMode('reject'); }}><X size={15} /> {t('reject')}</button>
              <button className="btn secondary" onClick={() => { setReason(''); setMode('info'); }}><MessageSquare size={15} /> {t('requestInfo')}</button>
            </div>
          )}
          {detail.status === 'active' && <button className="btn secondary" onClick={() => { setReason(''); setMode('suspend'); }}>{n('إيقاف الحساب', 'Suspend account')}</button>}
          {detail.status === 'suspended' && <button className="btn" onClick={() => { setReason(''); setMode('activate'); }}>{n('تفعيل الحساب', 'Activate account')}</button>}
          {detail.info_request && <p className="muted">{n('طلب المعلومات', 'Information request')}: {detail.info_request}</p>}
          {detail.info_response && <p>{n('رد المتطوع', 'Volunteer reply')}: {detail.info_response}</p>}
          <h3>{n('سجل المراجعة', 'Review history')}</h3>
          {(detail.history || []).map((event) => (
            <div className="item-row" key={event.id}>
              <span>{event.kind}{event.message ? ` · ${event.message}` : ''}<div className="muted small">{formatWhen(event.created_at, locale)}</div></span>
            </div>
          ))}
          <h3>{n('الرسائل المرسلة', 'Sent emails')}</h3>
          {(detail.emails || []).map((mail) => (
            <div className="item-row" key={mail.id}><span>{mail.subject}<div className="muted small">{mail.to_email}</div></span><Status value={mail.status} /></div>
          ))}
        </Modal>
      )}
      {['reject', 'info', 'suspend', 'activate'].includes(mode) && detail && (
        <Modal title={mode === 'reject' ? t('reject') : mode === 'info' ? t('requestInfo') : mode === 'suspend' ? n('إيقاف الحساب', 'Suspend account') : n('تفعيل الحساب', 'Activate account')} onClose={() => setMode('detail')}>
          <Field label={mode === 'info' ? n('المعلومات المطلوبة', 'Required information') : t('rejectionReason')}>
            <textarea value={reason} onChange={(e) => setReason(e.target.value)} required />
          </Field>
          <button className="btn" onClick={async () => {
            if (!reason.trim()) return toast(t('reasonRequired'), 'err');
            try {
              if (mode === 'reject') await post(`/api/admin/volunteers/${detail.id}/reject`, { reason: reason.trim() });
              if (mode === 'info') await post(`/api/admin/volunteers/${detail.id}/request-info`, { message: reason.trim() });
              if (mode === 'suspend') await post(`/api/admin/volunteers/${detail.id}/suspend`, { reason: reason.trim() });
              if (mode === 'activate') await post(`/api/admin/volunteers/${detail.id}/activate`, { reason: reason.trim() });
              toast(n('تم حفظ الإجراء.', 'Action saved.'));
              setMode(null);
              reload();
            } catch (err) { toast(err.message, 'err'); }
          }}>{t('save')}</button>
        </Modal>
      )}
    </>
  );
}

export function VolunteerWorkPanel({ tab, onChanged }) {
  const { n, t, locale } = useI18n();
  const toast = useToast();
  const interests = useLoad(() => get('/api/admin/volunteer-interests'), []);
  const submissions = useLoad(() => get('/api/admin/volunteer-submissions'), []);
  const recognitions = useLoad(() => get('/api/admin/volunteer-recognitions'), []);
  const [reason, setReason] = useState('');
  const [current, setCurrent] = useState(null);
  const [mode, setMode] = useState(null);

  return (
    <>
      {tab === 'interests' && (
        <div className="card table-wrap">
          {interests.loading ? <Skeleton /> : !(interests.data || []).length ? <Empty text={n('لا توجد طلبات اهتمام.', 'No interest requests.')} /> : (
            <table>
              <thead><tr><th>{n('المتطوع', 'Volunteer')}</th><th>{n('العمل', 'Work')}</th><th>{n('الرسالة', 'Message')}</th><th>{t('status')}</th><th>{t('actions')}</th></tr></thead>
              <tbody>
                {(interests.data || []).map((row) => (
                  <tr key={row.id}>
                    <td>{row.name}<div className="muted small">{row.email}</div></td>
                    <td>{n(row.title_ar, row.title_en)}<div className="muted small">{n(row.org_name_ar, row.org_name_en)}</div></td>
                    <td>{row.message || '—'}</td>
                    <td><Status value={row.status} /></td>
                    <td>
                      {row.status === 'pending' && (
                        <div className="admin-actions">
                          <button className="btn" onClick={async () => { await post(`/api/admin/volunteer-interests/${row.id}/grant`, {}); toast(n('تم منح العمل.', 'Work granted.')); interests.reload(); onChanged?.(); }}>{n('منح العمل', 'Grant work')}</button>
                          <button className="btn danger" onClick={() => { setCurrent(row); setReason(''); setMode('decline'); }}>{n('رفض', 'Decline')}</button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
      {tab === 'submissions' && (
        <div className="card table-wrap">
          {submissions.loading ? <Skeleton /> : !(submissions.data || []).length ? <Empty text={n('لا توجد تسليمات.', 'No submissions.')} /> : (
            <table>
              <thead><tr><th>{n('المتطوع', 'Volunteer')}</th><th>{n('العمل', 'Work')}</th><th>{n('الساعات', 'Hours')}</th><th>{n('وقت التسليم', 'Submitted at')}</th><th>{t('status')}</th><th>{t('actions')}</th></tr></thead>
              <tbody>
                {(submissions.data || []).map((row) => (
                  <tr key={row.id}>
                    <td>{row.name}<div className="muted small">{row.activity}</div></td>
                    <td>{n(row.title_ar, row.title_en)}</td>
                    <td dir="ltr">{row.hours}</td>
                    <td>{formatWhen(row.submitted_at, locale)}</td>
                    <td><Status value={row.status} /></td>
                    <td>
                      {row.status === 'submitted' && (
                        <div className="admin-actions">
                          <button className="btn" onClick={async () => { await post(`/api/admin/volunteer-submissions/${row.id}/recognize`, {}); toast(n('تم إصدار الاعتراف.', 'Recognition issued.')); submissions.reload(); recognitions.reload(); onChanged?.(); }}>{n('اعتراف', 'Recognise')}</button>
                          <button className="btn danger" onClick={() => { setCurrent(row); setReason(''); setMode('return'); }}>{n('إعادة', 'Return')}</button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
      {tab === 'recognitions' && (
        <div className="grid">
          {recognitions.loading ? <Skeleton /> : !(recognitions.data || []).length ? <Empty text={n('لا توجد شهادات اعتراف بعد.', 'No recognition records yet.')} /> : (recognitions.data || []).map((row) => (
            <article className="volunteer-recognition-card" key={row.id}>
              <h3>{n(row.title_ar, row.title_en)}</h3>
              <p>{row.name} · {row.volunteer_code}</p>
              <p className="muted">{row.hours} {n('ساعة', 'hours')} · {formatWhen(row.issued_at, locale)}</p>
              {row.note && <p>{row.note}</p>}
            </article>
          ))}
        </div>
      )}
      {mode && current && (
        <Modal title={mode === 'decline' ? n('رفض الاهتمام', 'Decline interest') : n('إعادة العمل', 'Return work')} onClose={() => setMode(null)}>
          <Field label={t('rejectionReason')}><textarea value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
          <button className="btn danger" onClick={async () => {
            if (!reason.trim()) return toast(t('reasonRequired'), 'err');
            if (mode === 'decline') await post(`/api/admin/volunteer-interests/${current.id}/decline`, { reason: reason.trim() });
            if (mode === 'return') await post(`/api/admin/volunteer-submissions/${current.id}/return`, { reason: reason.trim() });
            toast(n('تم حفظ السبب.', 'Reason saved.'));
            setMode(null);
            interests.reload();
            submissions.reload();
            onChanged?.();
          }}>{t('save')}</button>
        </Modal>
      )}
    </>
  );
}
