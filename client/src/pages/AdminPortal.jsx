import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  FolderKanban, CheckCircle2, BarChart3, AlertTriangle, ClipboardList, Flag, ShieldAlert, Gauge,
  HeartHandshake, Landmark, Leaf, Bell, LayoutDashboard, ClipboardCheck, BadgeCheck,
  Sparkles, Settings, ShieldCheck, Scale, PanelLeftClose, Search, Menu, LogOut, Newspaper, Presentation, Building2,
  ScrollText
} from 'lucide-react';
import { get, patch, post } from '../api';
import { useI18n } from '../i18n.jsx';
import { DirectoryView, Empty, Field, Head, Logo, Modal, PageFrame, Pagination, Skeleton, Status, ViewToggle, money, useDirectoryView, useLoad, useToast, LangThemeControls } from '../ui.jsx';
import { NotificationBell } from '../notifications.jsx';
import { useAuth } from '../auth.jsx';
import { canAdmin } from '../rbac.js';
import { AdminOrganizations, AdminUsers } from './AdminPages.jsx';
import { PageGuideButton } from '../PageGuide.jsx';
import CompleteProjectDialog from '../CompleteProjectDialog.jsx';
import InvoicesPage from '../InvoicesPage.jsx';
import InvoiceDocument from '../InvoiceDocument.jsx';
import ProgramKpiPanel from '../ProgramKpiPanel.jsx';
import { KpiTable } from '../KpiTable.jsx';

function Kpi({ label, value, hint, icon: Icon, large, muted, to }) {
  const nav = useNavigate();
  const body = (
    <>
      <div>
        <p className="muted">{label}</p>
        <b dir="ltr">{value}</b>
        {hint && <small className="muted">{hint}</small>}
      </div>
      {Icon && <span className="cc-icon"><Icon size={large ? 22 : 18} /></span>}
    </>
  );
  if (!to) return <div className={`cc-card ${large ? 'lg' : ''} ${muted ? 'muted-card' : ''}`}>{body}</div>;
  return (
    <button type="button" className={`cc-card cc-card-link ${large ? 'lg' : ''} ${muted ? 'muted-card' : ''}`} onClick={() => nav(to)}>
      {body}
    </button>
  );
}

function SimpleBars({ title, rows, locale }) {
  const max = Math.max(1, ...rows.map((row) => Number(row.value || 0)));
  return (
    <div className="card cc-chart">
      <h3>{title}</h3>
      <ul>
        {rows.map((row) => (
          <li key={row.key}>
            <button type="button" onClick={row.onClick} disabled={!row.onClick}>
              <span>{row.label}</span>
              <i><b style={{ width: `${Math.round((Number(row.value || 0) / max) * 100)}%` }} /></i>
              <em dir="ltr">{formatCount(row.value, locale)}</em>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function HealthBadge({ value }) {
  const { t } = useI18n();
  const tone = value === 'healthy' ? 'ok' : value === 'watch' ? 'warn' : 'danger';
  const label = value === 'at_risk' ? t('atRisk') : value === 'critical' ? t('critical') : t(value);
  return <span className={`badge health-badge ${tone}`}><i />{label}</span>;
}

function StatusBadge({ value }) {
  const { statusLabel } = useI18n();
  const tone = ['verified', 'active', 'accepted', 'paid', 'approved', 'awarded', 'open', 'completed'].includes(value)
    ? 'ok'
    : ['pending', 'draft', 'submitted', 'in_review', 'trial', 'issued'].includes(value)
      ? 'warn'
      : ['rejected', 'terminated', 'returned', 'cancelled', 'declined', 'suspended', 'overdue'].includes(value)
        ? 'danger'
        : '';
  return <span className={`badge health-badge ${tone}`}><i />{statusLabel(value)}</span>;
}

function formatCount(value, locale) {
  if (value === undefined || value === null || value === '') return '—';
  return Number(value).toLocaleString(locale === 'ar' ? 'ar-SA' : 'en-US');
}

function Section({ title, children }) {
  return (
    <section className="cc-section">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function Tabs({ items, value, onChange }) {
  return (
    <div className="live-tabs">
      {items.map(([key, label]) => (
        <button key={key} type="button" className={value === key ? 'active' : ''} onClick={() => onChange(key)}>{label}</button>
      ))}
    </div>
  );
}

function pageSlice(rows, page, pageSize) {
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  return { currentPage, pageRows: rows.slice((currentPage - 1) * pageSize, currentPage * pageSize) };
}

export function CommandCenter() {
  const { t, n, locale, statusLabel } = useI18n();
  const nav = useNavigate();
  const toast = useToast();
  const { data, loading, reload } = useLoad(() => get('/api/dashboard'), []);
  const [answer, setAnswer] = useState('');
  if (loading || !data?.key) return <Skeleton rows={6} />;
  const num = (value) => formatCount(value, locale);
  async function ask(prompt) {
    const result = await post('/api/admin/ask', { prompt });
    setAnswer(result.answer);
  }
  const hiddenQuality = new Set(['BENEFICIARY_WITHOUT_CONSENT', 'DUPLICATE_BENEFICIARY_CANDIDATES', 'INCOMPLETE_BENEFICIARY_CONTACT', 'INCOMPLETE_PARTNER_CONTACT', 'BASELINE_WITHOUT_ENDLINE', 'AGREEMENT_EXPIRING']);
  const warnings = (data.data_quality || []).filter((warning) => !hiddenQuality.has(warning.code));
  return (
    <div className="cc-page">
      <div className="between cc-head">
        <div>
          <div className="page-title-with-info">
            <h1>{t('dashboard')}</h1>
            <PageGuideButton />
          </div>
          <p className="muted">{t('welcome')}{locale === 'ar' ? '،' : ','} {n('مدير المنصة', 'Platform admin')}</p>
        </div>
        <button className="btn secondary" onClick={async () => { const r = await post('/api/admin/alerts/run'); toast(`${t('alertsRun')}: ${r.created}`); reload(); }}>{t('runAlerts')}</button>
      </div>
      <div className="copilot-bar">
        <span className="copilot-label"><Sparkles size={16} /> {t('dashboardCopilot')}</span>
        <button type="button" onClick={() => ask('explain')}>{t('explainNumbers')}</button>
        <button type="button" onClick={() => ask('changed')}>{t('whatChanged')}</button>
        <button type="button" onClick={() => ask('intervention')}>{t('needsIntervention')}</button>
        <button type="button" onClick={() => ask('brief')}>{t('meetingBrief')}</button>
      </div>
      {answer && <div className="card" style={{ marginBottom: 16, whiteSpace: 'pre-wrap' }}>{answer}</div>}
      <Section title={t('keyFigures')}>
        <div className="cc-grid">
          <Kpi large label={t('activeProjects')} value={num(data.key.active_projects)} hint={`${t('totalProjects')}: ${num(data.key.total_projects)}`} icon={FolderKanban} to="/admin/projects?tab=active" />
          <Kpi large label={t('providers')} value={num(data.providers_pending)} hint={t('verification')} icon={BadgeCheck} to="/admin/providers?tab=pending" />
          <Kpi large label={t('verifiedOutcomes')} value={num(data.key.verified_outcomes)} hint={`${t('evidenceCoverage')}: ${num(data.key.evidence_coverage)}%`} icon={CheckCircle2} to="/admin/projects?tab=outcomes" />
          <Kpi large label={t('approvedSroiProjects')} value={num(data.key.sroi_approved)} hint={t('sroiApprovedOnly')} icon={BarChart3} to="/admin/projects?tab=sroi" />
        </div>
      </Section>
      <Section title={t('projects')}>
        <div className="cc-grid">
          <Kpi label={t('totalProjects')} value={num(data.projects.total)} icon={FolderKanban} to="/admin/projects" />
          <Kpi label={t('activeProjects')} value={num(data.projects.active)} icon={FolderKanban} to="/admin/projects?tab=active" />
          <Kpi label={t('projectsAtRisk')} value={num(data.projects.at_risk)} hint={t('riskHint')} icon={AlertTriangle} to="/admin/projects?tab=risk" />
          <Kpi label={t('awaitingReview')} value={num(data.projects.awaiting_review)} icon={ClipboardList} to="/admin/my-work?view=review" />
        </div>
      </Section>
      <Section title={t('dashboardCharts')}>
        <div className="cc-chart-grid">
          <SimpleBars
            title={t('projectStatusChart')}
            rows={[
              { key: 'active', label: t('active'), value: data.projects.status?.active || 0, onClick: () => nav('/admin/projects?tab=active') },
              { key: 'completed', label: statusLabel('completed'), value: data.projects.status?.completed || 0, onClick: () => nav('/admin/projects?tab=completed') },
              { key: 'draft', label: t('draft'), value: data.projects.status?.draft || 0, onClick: () => nav('/admin/projects?tab=draft') },
              { key: 'pending', label: t('pending'), value: data.projects.pending || 0, onClick: () => nav('/admin/projects?tab=pending') }
            ]}
            locale={locale}
          />
          <SimpleBars
            title={t('healthDistribution')}
            rows={['healthy', 'watch', 'at_risk', 'critical'].map((key) => ({
              key,
              label: key === 'at_risk' ? t('atRisk') : t(key),
              value: data.health?.[key] || 0,
              onClick: () => nav(`/admin/projects?tab=${key}`)
            }))}
            locale={locale}
          />
          <SimpleBars
            title={t('taskChart')}
            rows={[
              { key: 'open', label: t('openTasks'), value: data.tasks.open || 0, onClick: () => nav('/admin/my-work?filter=all') },
              { key: 'completed', label: t('completedTasks'), value: data.tasks.completed || 0, onClick: () => nav('/admin/my-work?filter=completed') },
              { key: 'overdue', label: t('overdueTasks'), value: data.tasks.overdue || 0, onClick: () => nav('/admin/my-work?filter=overdue') }
            ]}
            locale={locale}
          />
        </div>
      </Section>
      <Section title={`${t('tasks')} · ${t('milestones')} · ${t('risks')}`}>
        <div className="cc-grid">
          <Kpi label={t('openTasks')} value={num(data.tasks.open)} hint={`${t('completedTasks')}: ${num(data.tasks.completed)}`} icon={CheckCircle2} to="/admin/my-work?filter=all" />
          <Kpi label={t('overdueTasks')} value={num(data.tasks.overdue)} icon={AlertTriangle} to="/admin/my-work?filter=overdue" />
          <Kpi label={t('upcomingMilestones')} value={num(data.tasks.upcoming_milestones)} hint={`${t('missedMilestones')}: ${num(data.tasks.missed_milestones)}`} icon={Flag} to="/admin/projects?tab=milestones" />
          <Kpi label={t('criticalRisks')} value={num(data.tasks.critical_risks)} hint={`${t('highRisks')}: ${num(data.tasks.high_risks)}`} icon={ShieldAlert} to="/admin/projects?tab=risks" />
        </div>
      </Section>
      <div className="cc-grid cc-grid-follow">
        <Kpi label={t('verifiedHours')} value={num(data.stakeholders?.verified_hours || 0)} hint={`${t('volunteers')}: ${num(data.stakeholders?.volunteers || 0)} · ${t('pendingHours')}: ${num(data.stakeholders?.pending_hours || 0)}`} icon={HeartHandshake} to="/admin/volunteers/hours" />
        <Kpi label={t('approvedSroiProjects')} value={num(data.sroi?.approved || 0)} hint={`${t('underReview')}: ${num(data.sroi?.under_review || 0)} · ${t('recalculationRequired')}: ${num(data.sroi?.recalculation_required || 0)}`} icon={BarChart3} to="/admin/projects?tab=sroi" />
        <Kpi label={t('medianSroi')} value={data.sroi?.median == null ? '—' : `${data.sroi.median}:1`} hint={t('sroiApprovedOnly')} icon={BarChart3} muted={data.sroi?.median == null} to="/admin/projects?tab=sroi" />
        <Kpi label={t('indicatorsTracked')} value={num(data.impact?.indicators_tracked || 0)} hint={`${t('verifiedIndicators')}: ${num(data.impact?.verified_indicators || 0)} · ${t('projectsMeasured')}: ${num(data.impact?.projects_measured || 0)}`} icon={BarChart3} to="/admin/projects" />
        <Kpi label={t('outcomes')} value={num(data.impact?.outcomes || 0)} hint={`${t('reported')}: ${num(data.impact?.outcomes_reported || 0)} · ${t('approved')}: ${num(data.impact?.outcomes_approved || 0)} · ${t('evidenceCoverage')}: ${num(data.key.evidence_coverage)}%`} icon={BarChart3} to="/admin/projects?tab=outcomes" />
        <Kpi label={t('statements')} value={`${num(data.impact?.statements_verified || 0)} / ${num(data.impact?.statements_reported || 0)}`} hint={`${t('reportedVsVerified')} · ${t('approved')}: ${num(data.impact?.statements_approved || 0)}`} icon={BarChart3} to="/admin/my-work?view=review" />
      </div>
      <Section title={`${t('finance')} · ${t('governance')} · ${t('esg')}`}>
        <div className="cc-grid">
          <Kpi label={t('approvedBudget')} value={num(data.finance?.approved_budget)} hint={`${t('utilization')}: ${data.finance?.utilization ?? 0}%`} icon={Landmark} to="/admin/finance" />
          <Kpi label={t('confirmedRevenue')} value={num(data.finance?.confirmed_revenue)} hint={`${t('pendingAmount')}: ${num(data.finance?.pending_amount || data.finance?.outstanding_amount || 0)}`} icon={Landmark} to="/admin/finance?tab=cash" />
          <Kpi label={t('criticalRisks')} value={num(data.governance?.critical_risks || 0)} hint={`${t('complianceGaps')}: ${num(data.governance?.compliance_gaps || 0)} · ${t('pendingDecisions')}: ${num(data.governance?.pending_decisions || 0)}`} icon={Scale} to="/admin/projects?tab=risks" />
          <Kpi label={t('esgMetrics')} value={num(data.esg?.metrics || 0)} hint={`${t('targetsOnTrack')}: ${num(data.esg?.targets_on_track || 0)} · ${t('targetsOffTrack')}: ${num(data.esg?.targets_off_track || 0)}`} icon={Leaf} to="/admin/projects" />
        </div>
      </Section>
      <div className="cc-split">
        <div className="card cc-recent">
          <div className="cc-card-head"><h3>{t('recentProjects')}</h3></div>
          {(data.recent_projects || []).length === 0 ? <Empty text={t('noProjects')} /> : (
            <ul className="cc-recent-list">
              {(data.recent_projects || []).map((p) => (
                <li key={p.id}>
                  <button type="button" onClick={() => nav(`/admin/projects/${p.id}`)}>
                    <span className="cc-recent-name">
                      <b>{n(p.name_ar, p.name_en)}</b>
                      <small dir="ltr">{p.code}</small>
                    </span>
                    <span className="cc-recent-meta">
                      <em dir="ltr">{p.progress || 0}%</em>
                      <StatusBadge value={p.status} />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="cc-side">
          <div className="card">
            <div className="cc-card-head">
              <h3>{t('healthDistribution')}</h3>
              <p className="muted small">{t('riskHint')}</p>
            </div>
            {(data.projects?.total || 0) === 0 ? <Empty text={t('noProjects')} /> : (
              <ul className="cc-health-list">
                {['healthy', 'watch', 'at_risk', 'critical'].map((key) => (
                  <li key={key}>
                    <button type="button" className="cc-health-link" onClick={() => nav(`/admin/projects?tab=${key}`)}>
                      <HealthBadge value={key} /><b dir="ltr">{num(data.health?.[key] || 0)}</b>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <Kpi label={t('alerts')} value={num(data.unread_alerts || 0)} hint={t('unread')} icon={Bell} to="/admin/notifications" />
          <div className="card cc-quality">
            <div className="cc-card-head">
              <h3>{t('dataQuality')}</h3>
              <p className="muted small">{t('dqHint')}</p>
            </div>
            {warnings.length === 0 ? (
              <p className="cc-quality-clean"><ShieldCheck size={16} /> {t('noQualityWarnings')}</p>
            ) : (
              <ul className="cc-recent-list">
                {warnings.map((warning) => (
                  <li key={warning.code}>
                    <button type="button" onClick={() => nav(warning.href)}>
                      <span>{t(`dq_${warning.code}`)}</span>
                      <span className="badge warn">{num(warning.count)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProgramsPage({ basePath = '/admin' }) {
  const { t, n, statusLabel } = useI18n();
  const nav = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const { data, reload, loading, error } = useLoad(() => get('/api/programs'), []);
  const [q, setQ] = useState('');
  const [orgFilter, setOrgFilter] = useState('all');
  const [params, setParams] = useSearchParams();
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const openedProgram = useRef('');
  const isAdmin = user?.role === 'super_admin';
  const tab = params.get('tab') || 'all';
  const directory = useDirectoryView('gi_program_view');
  const orgOptions = useMemo(() => {
    const map = new Map();
    (data || []).forEach((row) => {
      if (!row.organization_id) return;
      map.set(row.organization_id, n(row.org_name_ar, row.org_name_en) || row.organization_id);
    });
    return [...map.entries()].sort((a, b) => String(a[1]).localeCompare(String(b[1])));
  }, [data, n]);
  const rows = useMemo(() => (data || []).filter((row) => {
    const approval = row.approval_status || 'approved';
    const tabOk = tab === 'all' || approval === tab;
    const orgOk = !isAdmin || orgFilter === 'all' || row.organization_id === orgFilter;
    return tabOk && orgOk && `${row.code} ${row.name_ar} ${row.name_en} ${row.org_name_ar || ''} ${row.org_name_en || ''}`.toLowerCase().includes(q.toLowerCase());
  }), [data, tab, q, orgFilter, isAdmin]);
  const { currentPage, pageRows } = pageSlice(rows, directory.page, directory.pageSize);
  useEffect(() => { directory.setPage(1); }, [q, tab, orgFilter]);
  useEffect(() => {
    const programId = params.get('program');
    if (!programId) {
      openedProgram.current = '';
      return;
    }
    if (openedProgram.current === programId) return;
    openedProgram.current = programId;
    nav(`${basePath}/programs/${programId}`, { replace: true });
  }, [params, basePath, nav]);
  function openDetail(row) {
    nav(`${basePath}/programs/${row.id}`);
  }
  function renderActions(row) {
    return (
      <div className="admin-actions">
        <button className="btn secondary" onClick={() => openDetail(row)}>{t('viewDetail')}</button>
        {isAdmin && row.approval_status === 'pending' && <button className="btn" onClick={async () => { await post(`/api/admin/programs/${row.id}/approve`, {}); toast(t('toastProgramApproved')); reload(); }}>{t('approve')}</button>}
        {isAdmin && row.approval_status === 'pending' && <button className="btn danger" onClick={() => { setRejectTarget(row); setRejectReason(''); }}>{t('reject')}</button>}
      </div>
    );
  }
  return (
    <>
      <div className="muted small"><Link to={`${basePath}/programs`}>{t('programs')}</Link></div>
      <Head title={t('programs')} action={<button className="btn" onClick={() => nav(`${basePath}/programs/new`)}>+ {t('newProgram')}</button>} />
      {!isAdmin && <p className="muted" style={{ marginBottom: 12 }}>{t('programSubmitHint')}</p>}
      <Tabs
        items={[['all', t('all')], ['pending', t('pending')], ['approved', t('approved')], ['rejected', statusLabel('rejected')]]}
        value={tab}
        onChange={(key) => setParams(key === 'all' ? {} : { tab: key })}
      />
      <div className="admin-toolbar org-toolbar">
        <Field label={t('search')}>
          <input className="search" placeholder={t('search')} value={q} onChange={(e) => setQ(e.target.value)} />
        </Field>
        {isAdmin && (
          <Field label={t('organisation')}>
            <select value={orgFilter} onChange={(e) => setOrgFilter(e.target.value)}>
              <option value="all">{t('allOrganisations')}</option>
              {orgOptions.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
          </Field>
        )}
        <ViewToggle view={directory.view} onChange={directory.changeView} />
      </div>
      {error && <div className="alert">{error}</div>}
      {loading ? <Skeleton /> : !rows.length ? <Empty text={t('empty')} /> : directory.view === 'grid' ? (
        <div className="org-grid">
          {pageRows.map((row) => (
            <article className="card org-card compact is-clickable" key={row.id} onClick={() => openDetail(row)}>
              <div className="between org-card-head">
                <div>
                  <h3>{n(row.name_ar, row.name_en)}</h3>
                  <p className="muted small">{row.code}{isAdmin && (row.org_name_en || row.org_name_ar) ? ` · ${n(row.org_name_ar, row.org_name_en)}` : ''}</p>
                </div>
                <Status value={row.approval_status || 'approved'} />
              </div>
              <div className="org-card-meta">
                {row.program_type && <span>{n(row.program_type_ar, row.program_type_en) || row.program_type}</span>}
                <span>{t('projects')}: {row.project_count || 0}</span>
                <span>{row.start_date || '—'} → {row.end_date || '—'}</span>
                <Status value={row.status} />
              </div>
              <p className="muted small">{n(row.description_ar, row.description_en) || '—'}</p>
              <div onClick={(e) => e.stopPropagation()}>{renderActions(row)}</div>
            </article>
          ))}
        </div>
      ) : (
        <div className="card table-wrap approval-table">
          <table>
            <thead><tr><th>{t('code')}</th><th>{t('name')}</th><th>{t('projectType')}</th>{isAdmin && <th>{t('organisation')}</th>}<th>{t('status')}</th><th>{t('approval')}</th><th>{t('projects')}</th><th>{t('actions')}</th></tr></thead>
            <tbody>{pageRows.map((row) => (
              <tr key={row.id} onClick={() => openDetail(row)} style={{ cursor: 'pointer' }}>
                <td>{row.code}</td>
                <td>{n(row.name_ar, row.name_en)}</td>
                <td>{n(row.program_type_ar, row.program_type_en) || row.program_type || '—'}</td>
                {isAdmin && <td>{n(row.org_name_ar, row.org_name_en) || '—'}</td>}
                <td><Status value={row.status} /></td>
                <td><Status value={row.approval_status || 'approved'} /></td>
                <td>{row.project_count || 0}</td>
                <td onClick={(e) => e.stopPropagation()}>{renderActions(row)}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      {!loading && rows.length > 0 && (
        <Pagination
          page={currentPage}
          pageSize={directory.pageSize}
          total={rows.length}
          onPageChange={directory.changePage}
          pageSizeOptions={directory.view === 'grid' ? [6, 9, 12] : [10, 20, 50]}
          onPageSizeChange={directory.changePageSize}
        />
      )}
      {rejectTarget && (
        <Modal title={t('reject')} onClose={() => setRejectTarget(null)}>
          <Field label={t('rejectionReason')}><textarea value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} required /></Field>
          <button className="btn danger" onClick={async () => {
            if (!rejectReason.trim()) return toast(t('reasonRequired'), 'err');
            await post(`/api/admin/programs/${rejectTarget.id}/reject`, { reason: rejectReason.trim() });
            toast(t('toastProgramRejected'));
            setRejectTarget(null);
            reload();
          }}>{t('reject')}</button>
        </Modal>
      )}
    </>
  );
}

export function ProgramDetailPage({ basePath = '/admin' }) {
  const { id } = useParams();
  const { t, n } = useI18n();
  const nav = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const isAdmin = user?.role === 'super_admin';
  const { data, reload, loading, error } = useLoad(() => get(`/api/programs/${id}`), [id]);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  if (loading) return <Skeleton rows={5} />;
  if (error || !data) return <Empty text={error || t('empty')} />;
  return (
    <>
      <div className="muted small"><Link to={`${basePath}/programs`}>{t('programs')}</Link> / {data.code}</div>
      <Head title={n(data.name_ar, data.name_en)} hint={n(data.description_ar, data.description_en)} />
      <div className="card">
        <div className="detail-grid">
          <div><span className="muted small">{t('code')}</span><b>{data.code}</b></div>
          <div><span className="muted small">{t('projectType')}</span><b>{n(data.program_type_ar, data.program_type_en) || data.program_type || '—'}</b></div>
          <div><span className="muted small">{t('organisation')}</span><b>{n(data.org_name_ar, data.org_name_en) || '—'}</b></div>
          <div><span className="muted small">{t('arabicName')}</span><b>{data.name_ar || '—'}</b></div>
          <div><span className="muted small">{t('englishName')}</span><b>{data.name_en || '—'}</b></div>
          <div><span className="muted small">{t('status')}</span><b><Status value={data.status} /></b></div>
          <div><span className="muted small">{t('approval')}</span><b><Status value={data.approval_status || 'approved'} /></b></div>
          <div><span className="muted small">{t('startDate')}</span><b>{data.start_date || '—'}</b></div>
          <div><span className="muted small">{t('endDate')}</span><b>{data.end_date || '—'}</b></div>
          <div><span className="muted small">{t('strategicObjective')}</span><b>{data.strategic_objective || '—'}</b></div>
          <div><span className="muted small">{t('impactDimension')}</span><b>{data.impact_dimension || '—'}</b></div>
          <div><span className="muted small">{t('manager')}</span><b>{[data.first_name, data.last_name].filter(Boolean).join(' ') || '—'}</b></div>
          <div><span className="muted small">{t('email')}</span><b>{data.manager_email || '—'}</b></div>
          <div><span className="muted small">{t('projects')}</span><b>{data.project_count || 0}</b></div>
          <div><span className="muted small">{t('createdAt')}</span><b>{data.created_at || '—'}</b></div>
          {data.review_note && <div><span className="muted small">{t('rejectionReason')}</span><b>{data.review_note}</b></div>}
        </div>
        <p style={{ marginTop: 16 }}><b>{t('descriptionAr')}:</b> {data.description_ar || '—'}</p>
        <p><b>{t('descriptionEn')}:</b> {data.description_en || '—'}</p>
        {isAdmin && data.approval_status === 'pending' && (
          <div className="row" style={{ marginTop: 16 }}>
            <button className="btn" onClick={async () => { await post(`/api/admin/programs/${data.id}/approve`, {}); toast(t('toastProgramApproved')); reload(); }}>{t('approve')}</button>
            <button className="btn danger" onClick={() => { setRejectReason(''); setRejectOpen(true); }}>{t('reject')}</button>
          </div>
        )}
      </div>
      {rejectOpen && (
        <Modal title={t('reject')} onClose={() => setRejectOpen(false)}>
          <Field label={t('rejectionReason')}><textarea value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} required /></Field>
          <button className="btn danger" onClick={async () => {
            if (!rejectReason.trim()) return toast(t('reasonRequired'), 'err');
            await post(`/api/admin/programs/${data.id}/reject`, { reason: rejectReason.trim() });
            toast(t('toastProgramRejected'));
            setRejectOpen(false);
            reload();
          }}>{t('reject')}</button>
        </Modal>
      )}
      <ProgramKpiPanel programId={data.id} canEdit={isAdmin || user?.role === 'org_admin' || user?.role === 'org_member' || user?.role === 'platform_staff'} />
      <div className="card" style={{ marginTop: 16 }}>
        <h3>{t('projects')}</h3>
        {!(data.projects || []).length ? <p className="muted">{t('empty')}</p> : (data.projects || []).map((project) => (
          <button type="button" className="item-row" key={project.id} style={{ width: '100%', background: 'none', border: 0, cursor: 'pointer', textAlign: 'start' }} onClick={() => nav(`${basePath}/projects/${project.id}`)}>
            <span>{project.code} · {n(project.name_ar, project.name_en)}<div className="muted small">{project.city || '—'} · {money(project.budget_sar)}</div></span>
            <Status value={project.approval_status === 'pending' ? 'pending' : project.status} />
          </button>
        ))}
      </div>
    </>
  );
}

export function NewProgramPage({ basePath = '/admin' }) {
  const { t, n } = useI18n();
  const nav = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const isAdmin = user?.role === 'super_admin';
  const lookups = useLoad(() => (isAdmin ? get('/api/admin/lookups') : Promise.resolve({ organizations: [] })), [isAdmin]);
  const lookupsAll = useLoad(() => get(isAdmin ? '/api/admin/lookups' : '/api/lookups'), [isAdmin]);
  const [form, setForm] = useState({ code: '', status: 'draft', name_ar: '', name_en: '', description_ar: '', description_en: '', strategic_objective: '', impact_dimension: '', manager_id: '', start_date: '', end_date: '', organization_id: 'org_client', region_ids: [], program_type: '' });
  const programTypes = useLoad(() => get('/api/project-types'), []);
  const selectedType = (programTypes.data || []).find((row) => row.code === form.program_type);
  return (
    <>
      <div className="muted small">{t('programs')} / {t('create')}</div>
      <Head title={t('newProgram')} action={<button type="button" className="btn secondary" onClick={() => {
        const stamp = String(Date.now()).slice(-4);
        setForm((prev) => ({
          ...prev,
          code: `PRG-${stamp}`,
          name_ar: 'برنامج التشجير الحضري',
          name_en: 'Urban planting program',
          description_ar: 'برنامج يجمع مشاريع التشجير والري والمتابعة في أحياء المدينة.',
          description_en: 'A program grouping planting, irrigation, and monitoring projects across city neighbourhoods.',
          strategic_objective: 'Increase vegetation cover and verified environmental outcomes.',
          impact_dimension: 'Environmental',
          program_type: (programTypes.data || []).find((row) => row.code === 'AFFORESTATION')?.code || programTypes.data?.[0]?.code || '',
          start_date: '2027-01-01',
          end_date: '2028-12-31'
        }));
      }}>{t('fillSample')}</button>} />
      {!isAdmin && <p className="muted">{t('programSubmitHint')}</p>}
      <form className="card program-form" onSubmit={async (e) => {
        e.preventDefault();
        try {
          await post('/api/programs', form);
          toast(isAdmin ? t('toastProgramCreated') : t('submittedForApproval'));
          nav(`${basePath}/programs`);
        } catch (err) {
          toast(err.message, 'err');
        }
      }}>
        <div className="grid grid-2">
          <Field label={`${t('code')} *`}><input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} required /></Field>
          {isAdmin && <Field label={t('status')}><select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option value="draft">Draft</option><option value="active">Active</option></select></Field>}
        </div>
        <div className="grid grid-2">
          <Field label={`${t('arabicName')} *`}><input dir="rtl" lang="ar" value={form.name_ar} onChange={(e) => setForm({ ...form, name_ar: e.target.value })} required /></Field>
          <Field label={t('englishName')}><input dir="ltr" lang="en" value={form.name_en} onChange={(e) => setForm({ ...form, name_en: e.target.value })} /></Field>
        </div>
        <Field label={`${t('projectType')} *`} hint={selectedType ? n(selectedType.description_ar, selectedType.description_en) : t('programTypeHint')}>
          <select value={form.program_type} onChange={(e) => setForm({ ...form, program_type: e.target.value })} required>
            <option value="">{t('selectProgramType')}</option>
            {(programTypes.data || []).map((row) => <option key={row.id} value={row.code}>{n(row.name_ar, row.name_en)}</option>)}
          </select>
        </Field>
        {(selectedType?.kpis || []).length > 0 && (
          <div className="type-kpi-preview" style={{ marginBottom: 12 }}>
            <b>{t('predefinedKpis')} · {selectedType.kpis.length}</b>
            <KpiTable kpis={selectedType.kpis} showDescription={false} />
          </div>
        )}
        <div className="grid grid-2">
          <Field label={t('descriptionAr')}><textarea dir="rtl" lang="ar" value={form.description_ar} onChange={(e) => setForm({ ...form, description_ar: e.target.value })} /></Field>
          <Field label={t('descriptionEn')}><textarea dir="ltr" lang="en" value={form.description_en} onChange={(e) => setForm({ ...form, description_en: e.target.value })} /></Field>
        </div>
        <div className="grid grid-2">
          <Field label={t('strategicObjective')}><input value={form.strategic_objective} onChange={(e) => setForm({ ...form, strategic_objective: e.target.value })} /></Field>
          <Field label={t('impactDimension')}><input value={form.impact_dimension} onChange={(e) => setForm({ ...form, impact_dimension: e.target.value })} /></Field>
        </div>
        {isAdmin && (
          <div className="grid grid-2">
            <Field label={t('organisation')}><select value={form.organization_id} onChange={(e) => setForm({ ...form, organization_id: e.target.value })}>{(lookups.data?.organizations || []).map((o) => <option key={o.id} value={o.id}>{o.name_en}</option>)}</select></Field>
          </div>
        )}
        <div className="grid grid-2">
          <Field label={t('regions')}>
            <select multiple value={form.region_ids} onChange={(e) => setForm({ ...form, region_ids: [...e.target.selectedOptions].map((option) => option.value) })}>
              {(lookupsAll.data?.regions || []).map((region) => <option key={region.id} value={region.id}>{region.name_en || region.name_ar}</option>)}
            </select>
          </Field>
        </div>
        <div className="grid grid-2">
          <Field label={t('startDate')}><input type="date" dir="ltr" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} /></Field>
          <Field label={t('endDate')}><input type="date" dir="ltr" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} /></Field>
        </div>
        <div className="row"><button className="btn">{isAdmin ? t('save') : t('submitForApproval')}</button><button className="btn secondary" type="button" onClick={() => nav(`${basePath}/programs`)}>{t('cancel')}</button></div>
      </form>
    </>
  );
}

export function AdminProjectsPage() {
  const { t, n, statusLabel } = useI18n();
  const nav = useNavigate();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState('');
  const [orgFilter, setOrgFilter] = useState('all');
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [completeTarget, setCompleteTarget] = useState(null);
  const [completeDetail, setCompleteDetail] = useState(null);
  const [completeBusy, setCompleteBusy] = useState(false);
  const { data, reload, loading, error } = useLoad(() => get('/api/projects'), []);
  const tab = params.get('tab') || 'all';
  const recordTabs = ['outcomes', 'sroi', 'milestones', 'missed', 'risks'];
  const recordKind = recordTabs.includes(tab) ? tab : '';
  const records = useLoad(() => (recordKind ? get(`/api/admin/dashboard/records?kind=${recordKind}`) : Promise.resolve([])), [recordKind]);
  const pending = (data || []).filter((p) => p.approval_status === 'pending');
  const activeCount = (data || []).filter((p) => p.status === 'active').length;
  const completedCount = (data || []).filter((p) => p.status === 'completed').length;
  const riskCount = (data || []).filter((p) => ['at_risk', 'critical'].includes(p.health)).length;
  const orgOptions = useMemo(() => {
    const map = new Map();
    (data || []).forEach((project) => {
      if (!project.organization_id) return;
      map.set(project.organization_id, project.org_name || project.organization_id);
    });
    return [...map.entries()].sort((a, b) => String(a[1]).localeCompare(String(b[1])));
  }, [data]);
  const projectRows = useMemo(() => (data || []).filter((p) => {
    const tabOk = tab === 'all'
      || (tab === 'active' && p.status === 'active')
      || (tab === 'completed' && p.status === 'completed')
      || (tab === 'draft' && p.status === 'draft')
      || (tab === 'risk' && ['at_risk', 'critical'].includes(p.health))
      || (['healthy', 'watch', 'at_risk', 'critical'].includes(tab) && p.health === tab)
      || ((tab === 'pending' || tab === 'approved' || tab === 'rejected') && (p.approval_status || 'approved') === tab);
    const orgOk = orgFilter === 'all' || p.organization_id === orgFilter;
    return tabOk && orgOk && `${p.code} ${p.name_ar} ${p.name_en} ${p.org_name || ''} ${p.program_code || ''}`.toLowerCase().includes(q.toLowerCase());
  }), [data, tab, q, orgFilter]);
  function projectActions(p) {
    const canComplete = ['active', 'on_hold'].includes(p.status) && (!p.approval_status || p.approval_status === 'approved');
    return (
      <div className="admin-actions">
        <button className="btn secondary" onClick={() => nav(`/admin/projects/${p.id}`)}>{t('viewDetail')}</button>
        {canComplete && <button className="btn" onClick={async () => {
          try {
            const detail = await get(`/api/projects/${p.id}`);
            setCompleteTarget(p);
            setCompleteDetail(detail);
          } catch (err) { toast(err.message, 'err'); }
        }}>{t('completeProject')}</button>}
        {p.approval_status === 'pending' && <button className="btn" onClick={async () => { try { await post(`/api/admin/projects/${p.id}/approve`, {}); toast(t('toastProjectApproved')); reload(); } catch (err) { toast(err.message, 'err'); } }}>{t('approve')}</button>}
        {p.approval_status === 'pending' && <button className="btn danger" onClick={() => { setRejectTarget(p); setRejectReason(''); }}>{t('reject')}</button>}
      </div>
    );
  }
  return (
    <>
      <Head title={t('projects')} action={<button className="btn" onClick={() => nav('/admin/projects/new')}>+ {t('newProject')}</button>} />
      <Tabs
        items={[
          ['all', t('all')],
          ['pending', `${t('pending')}${pending.length ? ` (${pending.length})` : ''}`],
          ['approved', t('approved')],
          ['active', `${statusLabel('active')}${activeCount ? ` (${activeCount})` : ''}`],
          ['completed', `${statusLabel('completed')}${completedCount ? ` (${completedCount})` : ''}`],
          ['rejected', statusLabel('rejected')],
          ...([
            ['draft', t('draft')],
            ['risk', `${t('projectsAtRisk')}${riskCount ? ` (${riskCount})` : ''}`],
            ['healthy', t('healthy')],
            ['watch', t('watch')],
            ['at_risk', t('atRisk')],
            ['critical', t('critical')],
            ['outcomes', t('verifiedOutcomes')],
            ['sroi', t('approvedSroiProjects')],
            ['milestones', t('upcomingMilestones')],
            ['missed', t('missedMilestones')],
            ['risks', t('criticalRisks')]
          ].filter(([key]) => key === tab || ['risk', 'outcomes', 'sroi', 'milestones', 'risks'].includes(key)))
        ]}
        value={tab}
        onChange={(key) => setParams(key === 'all' ? {} : { tab: key })}
      />
      {error && <div className="alert">{error}</div>}
      {recordKind ? (
        records.loading ? <Skeleton /> : !(records.data || []).length ? <Empty text={t('empty')} /> : (
          <div className="card table-wrap approval-table">
            <table>
              <thead>
                <tr>
                  <th>{recordKind === 'sroi' || recordKind === 'risks' ? t('name') : t('milestones')}</th>
                  <th>{t('project')}</th>
                  <th>{t('organisation')}</th>
                  <th>{recordKind === 'risks' ? t('severity') : t('status')}</th>
                  <th>{recordKind === 'sroi' ? t('approved') : t('due')}</th>
                </tr>
              </thead>
              <tbody>
                {(records.data || []).map((row) => (
                  <tr key={row.id} style={{ cursor: 'pointer' }} onClick={() => row.project_id && nav(`/admin/projects/${row.project_id}`)}>
                    <td>{recordKind === 'sroi' || recordKind === 'risks' ? row.title : n(row.title_ar, row.title_en)}</td>
                    <td>{n(row.project_ar, row.project_en) || row.project_code || '—'}</td>
                    <td>{row.org_name || '—'}</td>
                    <td><Status value={recordKind === 'risks' ? row.severity : row.status} /></td>
                    <td dir="ltr">{recordKind === 'sroi' ? formatDay(row.approved_at || row.created_at, 'en') : formatDay(row.due_date, 'en')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : (
      <DirectoryView
        storageKey="gi_admin_project_view"
        loading={loading}
        rows={projectRows}
        search={q}
        onSearch={setQ}
        toolbar={(
          <Field label={t('organisation')}>
            <select value={orgFilter} onChange={(e) => setOrgFilter(e.target.value)}>
              <option value="all">{t('allOrganisations')}</option>
              {orgOptions.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
          </Field>
        )}
        emptyText={tab === 'pending' ? t('noPendingProjects') : t('empty')}
        onRowClick={(p) => nav(`/admin/projects/${p.id}`)}
        columns={[
          { key: 'name', label: t('name'), render: (p) => n(p.name_ar, p.name_en) },
          { key: 'code', label: t('code') },
          { key: 'program', label: t('program'), render: (p) => `${p.program_code || '—'} ${n(p.program_ar, p.program_en) || ''}`.trim() },
          { key: 'organisation', label: t('organisation'), render: (p) => p.org_name || '—' },
          { key: 'status', label: t('status'), render: (p) => <Status value={p.status} /> },
          { key: 'health', label: t('health'), render: (p) => p.health ? <HealthBadge value={p.health} /> : '—' },
          { key: 'approval', label: t('approval'), render: (p) => <Status value={p.approval_status || 'approved'} /> },
          { key: 'budget', label: t('budget'), render: (p) => money(p.budget_sar) },
          { key: 'actions', label: t('actions'), render: projectActions }
        ]}
      />
      )}
      {completeTarget && (
        <CompleteProjectDialog
          project={completeTarget}
          detail={completeDetail}
          busy={completeBusy}
          onClose={() => { setCompleteTarget(null); setCompleteDetail(null); }}
          onConfirm={async () => {
            setCompleteBusy(true);
            try {
              await post(`/api/projects/${completeTarget.id}/complete`, {});
              toast(t('toastProjectCompleted'));
              setCompleteTarget(null);
              setCompleteDetail(null);
              reload();
            } catch (err) { toast(err.message, 'err'); }
            finally { setCompleteBusy(false); }
          }}
          onAskProvider={async () => {
            setCompleteBusy(true);
            try {
              await post(`/api/projects/${completeTarget.id}/ask-provider-complete`, {});
              toast(t('toastProviderAsked'));
              setCompleteTarget(null);
              setCompleteDetail(null);
            } catch (err) { toast(err.message, 'err'); }
            finally { setCompleteBusy(false); }
          }}
        />
      )}
      {rejectTarget && (
        <Modal title={t('reject')} onClose={() => setRejectTarget(null)}>
          <Field label={t('rejectionReason')}><textarea value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} required /></Field>
          <button className="btn danger" onClick={async () => {
            if (!rejectReason.trim()) return toast(t('reasonRequired'), 'err');
            await post(`/api/admin/projects/${rejectTarget.id}/reject`, { reason: rejectReason.trim() });
            toast(t('toastProjectRejected'));
            setRejectTarget(null);
            reload();
          }}>{t('reject')}</button>
        </Modal>
      )}
    </>
  );
}

function isoDate(value = new Date()) {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDays(iso, days) {
  const date = new Date(`${iso}T00:00:00`);
  date.setDate(date.getDate() + days);
  return isoDate(date);
}

function taskDue(task) {
  return task.due_date || task.end_date || '';
}

function formatDay(value, locale) {
  if (!value) return '—';
  const raw = String(value);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(raw)
    ? new Date(`${raw}T00:00:00`)
    : new Date(raw);
  if (Number.isNaN(date.getTime())) return raw.slice(0, 10);
  return date.toLocaleDateString(locale === 'en' ? 'en-GB' : 'ar-SA', { day: '2-digit', month: 'short', year: 'numeric' });
}

function orgTypeLabel(t, type) {
  if (!type) return '—';
  const key = `orgType_${type}`;
  const label = t(key);
  return label === key ? type : label;
}

export function AdminMyWork() {
  const { t, n, locale } = useI18n();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const { data, reload, loading } = useLoad(() => get('/api/my-work'), []);
  const reviewView = params.get('view') === 'review';
  const review = useLoad(() => (reviewView ? get('/api/admin/dashboard/records?kind=review') : Promise.resolve(null)), [reviewView]);
  const projects = useLoad(() => get('/api/projects'), []);
  const programs = useLoad(() => get('/api/programs'), []);
  const organizations = useLoad(() => get('/api/admin/organizations'), []);
  const providers = useLoad(() => get('/api/admin/providers'), []);
  const volunteerApprovals = useLoad(() => get('/api/admin/volunteers'), []);
  const volunteerInterests = useLoad(() => get('/api/admin/volunteer-interests'), []);
  const volunteerSubmissions = useLoad(() => get('/api/admin/volunteer-submissions'), []);
  const requestedFilter = params.get('filter') || 'all';
  const filter = ['today', 'week', 'overdue', 'all', 'completed'].includes(requestedFilter) ? requestedFilter : 'all';
  const [queue, setQueue] = useState('orgs');
  function setFilter(next) {
    const nextParams = {};
    if (reviewView) nextParams.view = 'review';
    if (next && next !== 'all') nextParams.filter = next;
    setParams(nextParams);
  }
  const [view, setView] = useState(() => localStorage.getItem('gi_my_work_view') || 'list');
  function changeView(next) {
    setView(next);
    localStorage.setItem('gi_my_work_view', next);
  }
  const today = isoDate();
  const weekEnd = addDays(today, 6);
  const openTasks = (data || []).filter((task) => task.status !== 'done' && task.status !== 'cancelled');
  const completedTasks = (data || []).filter((task) => task.status === 'done');
  const overdueTasks = openTasks.filter((task) => {
    const due = taskDue(task);
    return due && due < today;
  });
  const rows = (filter === 'completed' ? completedTasks : openTasks).filter((task) => {
    const due = taskDue(task);
    if (filter === 'today') return due === today;
    if (filter === 'week') return due && due >= today && due <= weekEnd;
    if (filter === 'overdue') return due && due < today;
    return true;
  });
  const pendingOrgs = (organizations.data || []).filter((org) => ['pending', 'info_requested'].includes(org.status)).sort((a, b) => Number(Boolean(b.admin_new)) - Number(Boolean(a.admin_new)));
  const pendingProviders = (providers.data || []).filter((provider) => ['pending', 'info_requested'].includes(provider.verification_status)).sort((a, b) => Number(Boolean(b.admin_new)) - Number(Boolean(a.admin_new)));
  const pendingVolunteers = (volunteerApprovals.data || []).filter((row) => ['pending', 'info_requested'].includes(row.status)).sort((a, b) => Number(Boolean(b.admin_new)) - Number(Boolean(a.admin_new)));
  const pendingVolunteerInterests = (volunteerInterests.data || []).filter((row) => row.status === 'pending');
  const pendingVolunteerSubmissions = (volunteerSubmissions.data || []).filter((row) => row.status === 'submitted');
  const pendingPrograms = (programs.data || []).filter((program) => program.approval_status === 'pending');
  const pendingProjects = (projects.data || []).filter((project) => project.approval_status === 'pending');
  const viewButton = (onClick) => (
    <button className="btn secondary" type="button" onClick={(e) => { e.stopPropagation(); onClick(); }}>{t('viewDetail')}</button>
  );
  const queues = [
    {
      key: 'orgs',
      label: t('organizations'),
      href: '/admin/organizations?tab=pending',
      loading: organizations.loading,
      columns: [t('name'), t('type'), t('status'), t('createdAt'), t('email'), t('city'), t('plan'), t('actions')],
      items: pendingOrgs.map((org) => {
        const open = () => nav(`/admin/organizations?tab=${org.status}&org=${org.id}`);
        return {
          id: org.id,
          onClick: open,
          card: {
            title: n(org.name_ar, org.name_en),
            kicker: orgTypeLabel(t, org.type),
            status: org.status,
            date: formatDay(org.created_at, locale),
            lines: [org.admin_email || org.email, org.city, n(org.plan_name_ar, org.plan_name_en || org.plan_name)],
            isNew: org.admin_new,
            action: viewButton(open)
          },
          cells: [
            <>{n(org.name_ar, org.name_en)} {org.admin_new ? <span className="badge warn">{t('newItem')}</span> : null}</>,
            orgTypeLabel(t, org.type),
            <Status value={org.status} />,
            <span dir="ltr">{formatDay(org.created_at, locale)}</span>,
            org.admin_email || org.email || '—',
            org.city || '—',
            n(org.plan_name_ar, org.plan_name_en || org.plan_name) || '—',
            viewButton(open)
          ]
        };
      })
    },
    {
      key: 'providers',
      label: t('providers'),
      href: '/admin/providers?tab=pending',
      loading: providers.loading,
      columns: [t('name'), t('type'), t('status'), t('createdAt'), t('email'), t('city'), t('licenses'), t('actions')],
      items: pendingProviders.map((provider) => {
        const open = () => nav(`/admin/providers/${provider.id}`);
        return {
          id: provider.id,
          onClick: open,
          card: {
            title: n(provider.name_ar, provider.name_en),
            kicker: n(provider.sectors_ar, provider.sectors_en) || t('providers'),
            status: provider.verification_status,
            date: formatDay(provider.created_at, locale),
            lines: [provider.email, provider.city || n(provider.regions_ar, provider.regions_en), `${t('licenses')}: ${provider.license_count ?? 0}`],
            isNew: provider.admin_new,
            action: viewButton(open)
          },
          cells: [
            <>{n(provider.name_ar, provider.name_en)} {provider.admin_new ? <span className="badge warn">{t('newItem')}</span> : null}</>,
            n(provider.sectors_ar, provider.sectors_en) || '—',
            <Status value={provider.verification_status} />,
            <span dir="ltr">{formatDay(provider.created_at, locale)}</span>,
            provider.email || '—',
            provider.city || n(provider.regions_ar, provider.regions_en) || '—',
            provider.license_count ?? 0,
            viewButton(open)
          ]
        };
      })
    },
    {
      key: 'volunteers',
      label: t('volunteers'),
      href: '/admin/volunteers?tab=pending',
      loading: volunteerApprovals.loading,
      columns: [t('code'), t('name'), t('status'), t('createdAt'), t('email'), t('skills'), t('city'), t('actions')],
      items: pendingVolunteers.map((row) => {
        const open = () => nav(`/admin/volunteers/${row.id}`);
        return {
          id: row.id,
          onClick: open,
          card: {
            title: row.display_name || row.name,
            kicker: row.volunteer_code || t('volunteers'),
            status: row.status,
            date: formatDay(row.created_at, locale),
            lines: [row.email, row.skills, row.region_label || row.city],
            isNew: row.admin_new,
            action: viewButton(open)
          },
          cells: [
            row.volunteer_code || '—',
            <>{row.display_name || row.name} {row.admin_new ? <span className="badge warn">{t('newItem')}</span> : null}</>,
            <Status value={row.status} />,
            <span dir="ltr">{formatDay(row.created_at, locale)}</span>,
            row.email || '—',
            row.skills || '—',
            row.region_label || row.city || '—',
            viewButton(open)
          ]
        };
      })
    },
    {
      key: 'volunteer-work',
      label: t('volunteerWorkAdmin'),
      href: '/admin/volunteers?tab=interests',
      loading: volunteerInterests.loading || volunteerSubmissions.loading,
      columns: [t('type'), t('name'), t('status'), t('createdAt'), n('العمل', 'Work'), t('organisation'), t('actions')],
      items: [
        ...pendingVolunteerInterests.map((row) => {
          const open = () => nav('/admin/volunteers?tab=interests');
          return {
            id: `interest-${row.id}`,
            onClick: open,
            card: {
              title: row.name,
              kicker: n('طلب اهتمام', 'Interest request'),
              status: row.status,
              date: formatDay(row.created_at, locale),
              lines: [n(row.title_ar, row.title_en), n(row.org_name_ar, row.org_name_en)],
              action: viewButton(open)
            },
            cells: [
              n('طلب اهتمام', 'Interest request'),
              row.name,
              <Status value={row.status} />,
              <span dir="ltr">{formatDay(row.created_at, locale)}</span>,
              n(row.title_ar, row.title_en) || '—',
              n(row.org_name_ar, row.org_name_en) || '—',
              viewButton(open)
            ]
          };
        }),
        ...pendingVolunteerSubmissions.map((row) => {
          const open = () => nav('/admin/volunteers?tab=submissions');
          return {
            id: `submission-${row.id}`,
            onClick: open,
            card: {
              title: row.name,
              kicker: n('تسليم عمل', 'Work submission'),
              status: row.status,
              date: formatDay(row.submitted_at, locale),
              lines: [row.activity, n(row.title_ar, row.title_en)],
              action: viewButton(open)
            },
            cells: [
              n('تسليم عمل', 'Work submission'),
              row.name,
              <Status value={row.status} />,
              <span dir="ltr">{formatDay(row.submitted_at, locale)}</span>,
              row.activity || n(row.title_ar, row.title_en) || '—',
              n(row.title_ar, row.title_en) || '—',
              viewButton(open)
            ]
          };
        })
      ]
    },
    {
      key: 'programs',
      label: t('programs'),
      href: '/admin/programs?tab=pending',
      loading: programs.loading,
      columns: [t('code'), t('name'), t('status'), t('createdAt'), t('organisation'), t('startDate'), t('endDate'), t('actions')],
      items: pendingPrograms.map((program) => {
        const open = () => nav(`/admin/programs/${program.id}`);
        return {
          id: program.id,
          onClick: open,
          card: {
            title: n(program.name_ar, program.name_en),
            kicker: program.code || t('programs'),
            status: program.approval_status,
            date: formatDay(program.created_at, locale),
            lines: [n(program.org_name_ar, program.org_name_en), `${t('startDate')}: ${formatDay(program.start_date, locale)}`, `${t('endDate')}: ${formatDay(program.end_date, locale)}`],
            action: viewButton(open)
          },
          cells: [
            program.code || '—',
            n(program.name_ar, program.name_en),
            <Status value={program.approval_status} />,
            <span dir="ltr">{formatDay(program.created_at, locale)}</span>,
            n(program.org_name_ar, program.org_name_en) || '—',
            <span dir="ltr">{formatDay(program.start_date, locale)}</span>,
            <span dir="ltr">{formatDay(program.end_date, locale)}</span>,
            viewButton(open)
          ]
        };
      })
    },
    {
      key: 'projects',
      label: t('projects'),
      href: '/admin/projects?tab=pending',
      loading: projects.loading,
      columns: [t('code'), t('name'), t('status'), t('createdAt'), t('organisation'), t('programs'), t('city'), t('actions')],
      items: pendingProjects.map((project) => {
        const open = () => nav(`/admin/projects/${project.id}`);
        return {
          id: project.id,
          onClick: open,
          card: {
            title: n(project.name_ar, project.name_en),
            kicker: project.code || t('projects'),
            status: project.approval_status,
            date: formatDay(project.created_at, locale),
            lines: [project.org_name, n(project.program_ar, project.program_en) || project.program_code, project.city],
            action: viewButton(open)
          },
          cells: [
            project.code || '—',
            n(project.name_ar, project.name_en),
            <Status value={project.approval_status} />,
            <span dir="ltr">{formatDay(project.created_at, locale)}</span>,
            project.org_name || '—',
            n(project.program_ar, project.program_en) || project.program_code || '—',
            project.city || '—',
            viewButton(open)
          ]
        };
      })
    }
  ];
  const activeQueue = queues.find((item) => item.key === queue) || queues[0];
  const pendingTotal = queues.reduce((sum, item) => sum + item.items.length, 0);

  return (
    <div className="my-work-page">
      <Head title={reviewView ? t('awaitingReview') : t('myWork')} hint={reviewView ? t('dashboardReviewHint') : t('myWorkHint')} />
      <div className="my-work-kpis">
        <Kpi label={t('openTasks')} value={openTasks.length} icon={ClipboardCheck} to="/admin/my-work?filter=all" />
        <Kpi label={t('overdueTasks')} value={overdueTasks.length} icon={AlertTriangle} to="/admin/my-work?filter=overdue" />
        <Kpi label={t('pendingApprovals')} value={pendingTotal} icon={ClipboardList} to="/admin/my-work?view=review" />
      </div>
      {reviewView && (
        <section className="card my-work-panel">
          <div className="my-work-panel-head"><h3>{t('awaitingReview')}</h3></div>
          {review.loading ? <Skeleton /> : (
            <div className="table-wrap approval-table">
              <table>
                <thead><tr><th>{t('type')}</th><th>{t('name')}</th><th>{t('project')}</th><th>{t('status')}</th></tr></thead>
                <tbody>
                  {[
                    ...(review.data?.projects || []).map((row) => ({ ...row, type: t('projects'), href: `/admin/projects/${row.id}`, name: n(row.name_ar, row.name_en) })),
                    ...(review.data?.programs || []).map((row) => ({ ...row, type: t('programs'), href: `/admin/programs/${row.id}`, name: n(row.name_ar, row.name_en) })),
                    ...(review.data?.milestones || []).map((row) => ({ ...row, type: t('milestones'), href: row.project_id ? `/admin/projects/${row.project_id}` : '', name: n(row.title_ar, row.title_en), project: n(row.project_ar, row.project_en) })),
                    ...(review.data?.reports || []).map((row) => ({ ...row, type: t('statements'), href: row.project_id ? `/admin/projects/${row.project_id}` : '', name: row.title, project: n(row.project_ar, row.project_en) }))
                  ].map((row) => (
                    <tr key={`${row.type}-${row.id}`} style={{ cursor: row.href ? 'pointer' : 'default' }} onClick={() => row.href && nav(row.href)}>
                      <td>{row.type}</td>
                      <td>{row.name}</td>
                      <td>{row.project || row.org_name || row.code || '—'}</td>
                      <td><Status value={row.status} /></td>
                    </tr>
                  ))}
                  {!((review.data?.projects || []).length + (review.data?.programs || []).length + (review.data?.milestones || []).length + (review.data?.reports || []).length) && (
                    <tr><td colSpan={4} className="muted">{t('empty')}</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
      <section className="card my-work-panel">
        <div className="my-work-panel-head">
          <h3>{t('pendingActions')}</h3>
          <div className="my-work-head-actions">
            <ViewToggle view={view} onChange={changeView} />
            <Link className="btn secondary" to={activeQueue.href}>{t('viewAll')}</Link>
          </div>
        </div>
        <div className="my-work-queue-cards" role="tablist">
          {queues.map((item) => (
            <button key={item.key} type="button" className={queue === item.key ? 'active' : ''} onClick={() => setQueue(item.key)}>
              <span>{item.label}</span>
              <b dir="ltr">{item.items.length}</b>
            </button>
          ))}
        </div>
        {activeQueue.loading ? <Skeleton /> : !activeQueue.items.length ? <p className="muted">{t('noPendingActions')}</p> : view === 'grid' ? (
          <div className="my-work-grid">
            {activeQueue.items.map((item) => (
              <article className="card my-work-card is-clickable" key={item.id} onClick={item.onClick}>
                <div className="my-work-card-head">
                  <div>
                    <p className="muted small">{item.card.kicker}</p>
                    <h3>{item.card.title} {item.card.isNew ? <span className="badge warn">{t('newItem')}</span> : null}</h3>
                  </div>
                  <Status value={item.card.status} />
                </div>
                <p className="muted small" dir="ltr">{item.card.date}</p>
                <div className="my-work-card-lines">
                  {item.card.lines.filter(Boolean).map((line) => <span key={line}>{line}</span>)}
                </div>
                <div className="my-work-card-actions" onClick={(e) => e.stopPropagation()}>{item.card.action}</div>
              </article>
            ))}
          </div>
        ) : (
          <div className="table-wrap approval-table my-work-table">
            <table>
              <thead>
                <tr>{activeQueue.columns.map((column) => <th key={column}>{column}</th>)}</tr>
              </thead>
              <tbody>
                {activeQueue.items.map((item) => (
                  <tr key={item.id} onClick={item.onClick}>
                    {item.cells.map((cell, index) => (
                      <td key={`${item.id}-${index}`} onClick={index === item.cells.length - 1 ? (e) => e.stopPropagation() : undefined}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <section className="card my-work-panel">
        <div className="my-work-panel-head">
          <h3>{t('assignedTasks')}</h3>
          <div className="my-work-head-actions">
            <div className="my-work-filters" role="tablist">
              {['today', 'week', 'overdue', 'all', 'completed'].map((key) => (
                <button key={key} type="button" className={filter === key ? 'active' : ''} onClick={() => setFilter(key)}>
                  {t(key === 'all' ? 'all' : key === 'completed' ? 'completedTasks' : key)}
                </button>
              ))}
            </div>
            <ViewToggle view={view} onChange={changeView} />
          </div>
        </div>
        {loading ? <Skeleton /> : !rows.length ? <p className="muted">{t('empty')}</p> : view === 'grid' ? (
          <div className="my-work-grid">
            {rows.map((task) => {
              const due = taskDue(task);
              const overdue = Boolean(due && due < today);
              return (
                <article className={`card my-work-card is-clickable${overdue ? ' is-overdue' : ''}`} key={task.id} onClick={() => nav(`/admin/my-work/${task.id}`)}>
                  <div className="my-work-card-head">
                    <div>
                      <p className="muted small">{n(task.project_ar, task.project_en) || t('project')}</p>
                      <h3>{task.title}</h3>
                    </div>
                    <Status value={overdue ? 'overdue' : task.status} />
                  </div>
                  <div className="my-work-card-lines">
                    <span>{t('assignee')}: {[task.first_name, task.last_name].filter(Boolean).join(' ') || '—'}</span>
                    <span>{t('district')}: {task.district || '—'}</span>
                    <span dir="ltr">{t('startDate')}: {formatDay(task.start_date, locale)}</span>
                    <span dir="ltr" className={overdue ? 'my-work-due-cell' : ''}>{t('due')}: {formatDay(due, locale)}</span>
                  </div>
                  <div className="my-work-card-actions" onClick={(e) => e.stopPropagation()}>
                    <button className="btn secondary" type="button" onClick={async () => { await patch(`/api/tasks/${task.id}`, { status: 'done' }); reload(); }}>{t('completeTask')}</button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="table-wrap approval-table my-work-table my-work-tasks-table">
            <table>
              <thead>
                <tr>
                  <th>{n('المهمة', 'Task')}</th>
                  <th>{t('project')}</th>
                  <th>{t('district')}</th>
                  <th>{t('assignee')}</th>
                  <th>{t('startDate')}</th>
                  <th>{t('due')}</th>
                  <th>{t('status')}</th>
                  <th>{t('actions')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((task) => {
                  const due = taskDue(task);
                  const overdue = Boolean(due && due < today);
                  return (
                    <tr key={task.id} onClick={() => nav(`/admin/my-work/${task.id}`)}>
                      <td><b>{task.title}</b></td>
                      <td>{n(task.project_ar, task.project_en) || '—'}</td>
                      <td>{task.district || '—'}</td>
                      <td>{[task.first_name, task.last_name].filter(Boolean).join(' ') || '—'}</td>
                      <td dir="ltr">{formatDay(task.start_date, locale)}</td>
                      <td dir="ltr" className={overdue ? 'my-work-due-cell' : ''}>{formatDay(due, locale)}</td>
                      <td><Status value={overdue ? 'overdue' : task.status} /></td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <button className="btn secondary" type="button" onClick={async () => { await patch(`/api/tasks/${task.id}`, { status: 'done' }); reload(); }}>{t('completeTask')}</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function financeDay(value) {
  return value ? String(value).slice(0, 10) : '—';
}

function projectLabel(row, n) {
  return n(row?.project_name_ar, row?.project_name_en) || row?.project_code || '—';
}

function financeAmount(row) {
  return Number(row?.total_sar ?? (Number(row?.amount_sar || 0) + Number(row?.vat_sar || row?.tax_amount || 0)));
}

function matchesFinanceFilter(row, filters) {
  const projectId = row?.project_id || row?.project?.id || '';
  const providerId = row?.provider_id || row?.provider?.id || '';
  if (filters.organization !== 'all' && row?.organization_id !== filters.organization) return false;
  if (filters.project !== 'all' && projectId !== filters.project) return false;
  if (filters.provider !== 'all' && providerId !== filters.provider) return false;
  return true;
}

function filteredFinanceOverview(data, filters, projects) {
  const invoices = (data.invoices || []).filter((row) => matchesFinanceFilter(row, filters));
  const budgets = (data.budgets || []).filter((row) => matchesFinanceFilter(row, filters));
  const expenses = (data.expenses || []).filter((row) => matchesFinanceFilter(row, filters));
  const revenues = (data.revenues || []).filter((row) => matchesFinanceFilter(row, filters));
  const payments = (data.payments || []).filter((row) => matchesFinanceFilter(row, filters));
  const purchases = (data.purchases || []).filter((row) => matchesFinanceFilter(row, filters));
  const pending = invoices.filter((row) => ['issued', 'overdue', 'returned'].includes(row.status));
  const overdue = invoices.filter((row) => row.status === 'overdue');
  const paid = invoices.filter((row) => row.status === 'paid');
  const expenseNumbers = new Set(expenses.map((row) => row.number).filter(Boolean));
  const paidWithoutExpense = paid.filter((row) => !expenseNumbers.has(row.number));
  const projectBudget = (data.project_budgets || projects || [])
    .filter((row) => matchesFinanceFilter({ ...row, project_id: row.project_id || row.id }, filters))
    .reduce((sum, row) => sum + Number(row.budget_sar || 0), 0);
  const approved = budgets.reduce((sum, row) => sum + Number(row.total_approved || 0), 0) || projectBudget;
  const spent = expenses.reduce((sum, row) => sum + financeAmount(row), 0) + paidWithoutExpense.reduce((sum, row) => sum + financeAmount(row), 0);
  const confirmed = revenues.filter((row) => row.status === 'confirmed').reduce((sum, row) => sum + Number(row.amount_sar || 0), 0);
  return {
    ...data,
    approved_budget: approved,
    actual_expenses: spent,
    utilization: approved ? Math.round((spent / approved) * 1000) / 10 : 0,
    confirmed_revenue: confirmed,
    outstanding_invoices: pending.length,
    outstanding_amount: pending.reduce((sum, row) => sum + financeAmount(row), 0),
    pending_amount: pending.reduce((sum, row) => sum + financeAmount(row), 0),
    overdue_amount: overdue.reduce((sum, row) => sum + financeAmount(row), 0),
    expenses_awaiting: expenses.filter((row) => row.status === 'pending').length,
    purchases_awaiting: purchases.filter((row) => row.status === 'pending').length,
    remaining_budget: approved - spent,
    net_position: confirmed - spent,
    invoices,
    budgets,
    expenses,
    revenues,
    payments,
    purchases
  };
}

export function FinanceCenter() {
  const { t, n } = useI18n();
  const toast = useToast();
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const { data, reload, loading } = useLoad(() => get('/api/finance/overview'), []);
  const { data: projects } = useLoad(() => get('/api/projects'), []);
  const adminFinance = user?.role === 'super_admin';
  const requestedTab = params.get('tab') || 'overview';
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({});
  const [detail, setDetail] = useState(null);
  const [invoiceDetail, setInvoiceDetail] = useState(null);
  const [orgFilter, setOrgFilter] = useState('all');
  const [projectFilter, setProjectFilter] = useState('all');
  const [providerFilter, setProviderFilter] = useState('all');
  if (loading || !data) return <Skeleton rows={5} />;
  const orgTabs = [
    ['overview', t('overview')], ['budgets', t('budgets')], ['expenses', t('expenses')], ['revenue', t('revenue')],
    ['invoices', t('invoices')], ['payments', t('payments')], ['procurement', t('procurement')], ['assets', t('assets')],
    ['inventory', t('inventory')], ['cash', t('cashFlow')]
  ];
  const tabs = adminFinance
    ? orgTabs.filter(([key]) => ['overview', 'invoices', 'payments', 'cash'].includes(key))
    : orgTabs;
  const tab = tabs.some(([key]) => key === requestedTab) ? requestedTab : 'overview';
  const projectOptions = projects || [];
  const filters = { organization: orgFilter, project: projectFilter, provider: providerFilter };
  const filterActive = orgFilter !== 'all' || projectFilter !== 'all' || providerFilter !== 'all';
  const view = filterActive ? filteredFinanceOverview(data, filters, projectOptions) : data;
  const orgChoices = data.filter_options?.organizations || [];
  const projectChoices = (data.filter_options?.projects || projectOptions).filter((row) => orgFilter === 'all' || row.organization_id === orgFilter);
  const providerChoices = data.filter_options?.providers || [];
  const cashMovements = (data.cash_movements || []).filter((row) => matchesFinanceFilter(row, filters));
  const cashIn = cashMovements.filter((row) => row.direction === 'inflow').reduce((sum, row) => sum + Number(row.amount_sar || 0), 0);
  const cashOut = cashMovements.filter((row) => row.direction === 'outflow').reduce((sum, row) => sum + Number(row.amount_sar || 0), 0);
  function setTab(next) {
    setParams(next === 'overview' ? {} : { tab: next });
  }
  function openCreate() {
    const today = new Date().toISOString().slice(0, 10);
    if (tab === 'assets') setForm({ acquired_at: today, cost_sar: '' });
    else if (tab === 'inventory') setForm({ quantity: '', reorder_level: '' });
    else if (tab === 'procurement') setForm({ amount_sar: '' });
    else setForm({});
    setModal(tab);
  }
  async function save(e) {
    e.preventDefault();
    const path = {
      budgets: '/api/finance/budgets', expenses: '/api/finance/expenses', revenue: '/api/finance/revenues',
      invoices: '/api/admin/invoices', payments: '/api/finance/payments', procurement: '/api/finance/purchases',
      assets: '/api/finance/assets', inventory: '/api/finance/inventory'
    }[modal];
    try {
      await post(path, form);
      toast(t('toastFinanceSaved'));
      setModal(null);
      setForm({});
      reload();
    } catch (err) {
      toast(err.message, 'err');
    }
  }
  const detailTitle = detail?.name || detail?.invoice_number || detail?.reference || detail?.number || detail?.code || detail?.description || t('viewDetail');
  return (
    <>
      <Head title={t('finance')} hint={adminFinance ? t('financeAdminHint') : t('financeHint')} action={tab !== 'overview' && tab !== 'cash' && tab !== 'invoices' && <button className="btn" onClick={openCreate}>+ {t('create')}</button>} />
      <Tabs items={tabs} value={tab} onChange={setTab} />
      <div className="finance-filters">
        {adminFinance && (
          <Field label={t('organisation')}>
            <select value={orgFilter} onChange={(e) => { setOrgFilter(e.target.value); setProjectFilter('all'); }}>
              <option value="all">{t('allOrganisations')}</option>
              {orgChoices.map((org) => <option key={org.id} value={org.id}>{n(org.name_ar, org.name_en)}</option>)}
            </select>
          </Field>
        )}
        <Field label={t('project')}>
          <select value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)}>
            <option value="all">{t('allProjects')}</option>
            {projectChoices.map((project) => <option key={project.id} value={project.id}>{n(project.name_ar, project.name_en) || project.code}</option>)}
          </select>
        </Field>
        <Field label={t('provider')}>
          <select value={providerFilter} onChange={(e) => setProviderFilter(e.target.value)}>
            <option value="all">{t('allServiceProviders')}</option>
            {providerChoices.map((provider) => <option key={provider.id} value={provider.id}>{n(provider.name_ar, provider.name_en)}</option>)}
          </select>
        </Field>
      </div>
      {tab === 'overview' && (
        <div className="cc-grid">
          <Kpi label={t('approvedBudget')} value={money(view.approved_budget)} icon={Landmark} />
          <Kpi label={t('actualExpenses')} value={money(view.actual_expenses)} icon={Landmark} />
          <Kpi label={t('utilization')} value={`${view.utilization}%`} icon={Landmark} />
          <Kpi label={t('confirmedRevenue')} value={money(view.confirmed_revenue)} icon={Landmark} />
          <Kpi label={t('outstandingInvoices')} value={money(view.pending_amount ?? view.outstanding_amount)} hint={`${view.outstanding_invoices || 0} ${t('invoices')} · ${t('overdue')}: ${money(view.overdue_amount || 0)}`} icon={Landmark} />
          <Kpi label={t('expensesAwaiting')} value={view.expenses_awaiting} icon={AlertTriangle} />
          <Kpi label={t('purchasesAwaiting')} value={view.purchases_awaiting} icon={AlertTriangle} />
          <Kpi label={t('remainingBudget')} value={money(view.remaining_budget ?? view.net_position)} hint={`${t('netPosition')}: ${money(view.net_position)}`} icon={Landmark} />
        </div>
      )}
      {tab === 'cash' && (
        <>
          <div className="card">
            <h3>{t('cashFlow')}</h3>
            <div className="cc-grid"><Kpi label={t('inflows')} value={money(cashIn)} /><Kpi label={t('outflows')} value={money(cashOut)} /><Kpi label={t('netCashFlow')} value={money(cashIn - cashOut)} /></div>
          </div>
          <Rows
            rows={cashMovements.map((row) => ({
              ...row,
              detail_kind: 'cash',
              direction_label: row.direction === 'inflow' ? t('inflow') : t('outflow'),
              party_label: n(row.party_ar, row.party_en) || row.party || '—',
              method_label: row.method === 'bank_transfer' ? t('bankTransfer') : (row.method || '—')
            }))}
            cols={['movement_date', 'direction_label', 'reference', 'party_label', 'amount_sar', 'status']}
            labels={{
              movement_date: t('date'),
              direction_label: t('kind'),
              reference: t('reference'),
              party_label: t('party'),
              amount_sar: t('amount'),
              status: t('status'),
              viewDetail: t('viewDetail')
            }}
            moneyCols={['amount_sar']}
            statusCols={['status']}
            onRowClick={setDetail}
          />
        </>
      )}
      {tab === 'budgets' && (
        <Rows
          rows={(view.budgets || []).map((row) => ({ ...row, detail_kind: 'budget' }))}
          cols={['name', 'fiscal_year', 'total_approved', 'status']}
          labels={{ name: t('name'), fiscal_year: t('fiscalYear'), total_approved: t('budget'), status: t('status'), viewDetail: t('viewDetail') }}
          moneyCols={['total_approved']}
          statusCols={['status']}
          onRowClick={(row) => setDetail(row)}
        />
      )}
      {tab === 'expenses' && (
        <Rows
          rows={(view.expenses || []).map((row) => ({ ...row, detail_kind: 'expense' }))}
          cols={['number', 'vendor_name', 'description', 'expense_date', 'total_sar', 'status']}
          labels={{ number: t('number'), vendor_name: t('provider'), description: t('description'), expense_date: t('paidOn'), total_sar: t('amount'), status: t('status'), viewDetail: t('viewDetail') }}
          moneyCols={['total_sar']}
          statusCols={['status']}
          onRowClick={setDetail}
        />
      )}
      {tab === 'revenue' && (
        <Rows
          rows={(view.revenues || []).map((row) => ({ ...row, detail_kind: 'revenue' }))}
          cols={['revenue_type', 'description', 'amount_sar', 'revenue_date', 'status']}
          labels={{ revenue_type: t('kind'), description: t('description'), amount_sar: t('amount'), revenue_date: t('paidOn'), status: t('status'), viewDetail: t('viewDetail') }}
          moneyCols={['amount_sar']}
          statusCols={['status']}
          onRowClick={setDetail}
        />
      )}
      {tab === 'invoices' && <InvoicesPage mode={user?.role === 'super_admin' ? 'admin' : 'org'} embedded financeFilters={filters} />}
      {tab === 'payments' && (
        <Rows
          rows={(view.payments || []).map((row) => ({
            ...row,
            detail_kind: 'payment',
            invoice_number: row.invoice_number || row.reference,
            method_label: row.method === 'bank_transfer' ? t('bankTransfer') : (row.method || '—'),
            party_label: n(row.provider_name_ar, row.provider_name_en) || n(row.org_name_ar, row.org_name_en) || '—'
          }))}
          cols={['invoice_number', 'reference', 'party_label', 'amount_sar', 'method_label', 'paid_at', 'invoice_status']}
          labels={{ invoice_number: t('invoice'), reference: t('paymentReference'), party_label: t('provider'), amount_sar: t('amount'), method_label: t('paymentMethod'), paid_at: t('paidOn'), invoice_status: t('status'), viewDetail: t('viewDetail') }}
          moneyCols={['amount_sar']}
          statusCols={['invoice_status']}
          onRowClick={setDetail}
        />
      )}
      {tab === 'procurement' && (
        <Rows
          rows={(view.purchases || []).map((row) => ({
            ...row,
            detail_kind: 'purchase',
            project_label: projectLabel(row, n),
            created_day: financeDay(row.created_at)
          }))}
          cols={['description', 'project_label', 'amount_sar', 'status', 'created_day']}
          labels={{ description: t('description'), project_label: t('project'), amount_sar: t('amount'), status: t('status'), created_day: t('createdAt'), viewDetail: t('viewDetail') }}
          moneyCols={['amount_sar']}
          statusCols={['status']}
          onRowClick={setDetail}
        />
      )}
      {tab === 'assets' && (
        <Rows
          rows={(data.assets || []).filter((row) => matchesFinanceFilter(row, filters)).map((row) => ({
            ...row,
            detail_kind: 'asset',
            project_label: projectLabel(row, n),
            acquired_day: financeDay(row.acquired_at)
          }))}
          cols={['code', 'name', 'category', 'location', 'project_label', 'acquired_day', 'cost_sar']}
          labels={{ code: t('code'), name: t('name'), category: t('category'), location: t('location'), project_label: t('project'), acquired_day: t('acquiredOn'), cost_sar: t('cost'), viewDetail: t('viewDetail') }}
          moneyCols={['cost_sar']}
          onRowClick={setDetail}
        />
      )}
      {tab === 'inventory' && (
        <Rows
          rows={(data.inventory || []).filter((row) => matchesFinanceFilter(row, filters)).map((row) => ({ ...row, detail_kind: 'inventory' }))}
          cols={['code', 'name', 'unit', 'quantity', 'reorder_level']}
          labels={{ code: t('code'), name: t('name'), unit: t('unit'), quantity: t('quantity'), reorder_level: t('reorderLevel'), viewDetail: t('viewDetail') }}
          onRowClick={setDetail}
        />
      )}
      {modal && (
        <Modal title={`${t('create')} · ${t(modal === 'cash' ? 'cashFlow' : modal)}`} onClose={() => setModal(null)} wide={['procurement', 'assets', 'inventory'].includes(modal)}>
          <form onSubmit={save} className="grid">
            {modal === 'budgets' && <><Field label={t('name')}><input value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></Field><Field label={t('budget')}><input type="number" value={form.total_approved || ''} onChange={(e) => setForm({ ...form, total_approved: e.target.value })} /></Field></>}
            {modal === 'expenses' && <><Field label={t('amount')}><input type="number" value={form.amount_sar || ''} onChange={(e) => setForm({ ...form, amount_sar: e.target.value })} required /></Field><Field label={t('name')}><input value={form.vendor_name || ''} onChange={(e) => setForm({ ...form, vendor_name: e.target.value })} /></Field></>}
            {modal === 'revenue' && <><Field label={t('amount')}><input type="number" value={form.amount_sar || ''} onChange={(e) => setForm({ ...form, amount_sar: e.target.value })} required /></Field><Field label={t('kind')}><input value={form.revenue_type || 'grant'} onChange={(e) => setForm({ ...form, revenue_type: e.target.value })} /></Field></>}
            {modal === 'invoices' && <><Field label={t('number')}><input value={form.number || ''} onChange={(e) => setForm({ ...form, number: e.target.value })} required /></Field><Field label={t('amount')}><input type="number" value={form.amount_sar || ''} onChange={(e) => setForm({ ...form, amount_sar: e.target.value })} /></Field></>}
            {modal === 'payments' && <><Field label={t('number')}><input value={form.reference || ''} onChange={(e) => setForm({ ...form, reference: e.target.value })} required /></Field><Field label={t('amount')}><input type="number" value={form.amount_sar || ''} onChange={(e) => setForm({ ...form, amount_sar: e.target.value })} /></Field></>}
            {modal === 'procurement' && (
              <>
                <Field label={t('project')}>
                  <select value={form.project_id || ''} onChange={(e) => setForm({ ...form, project_id: e.target.value })}>
                    <option value="">—</option>
                    {projectOptions.map((project) => <option key={project.id} value={project.id}>{n(project.name_ar, project.name_en) || project.code}</option>)}
                  </select>
                </Field>
                <Field label={t('description')} required>
                  <textarea value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
                </Field>
                <Field label={t('amount')} required>
                  <input type="number" min="0.01" step="0.01" value={form.amount_sar || ''} onChange={(e) => setForm({ ...form, amount_sar: e.target.value })} required />
                </Field>
              </>
            )}
            {modal === 'assets' && (
              <>
                <Field label={t('code')}><input value={form.code || ''} onChange={(e) => setForm({ ...form, code: e.target.value })} /></Field>
                <Field label={t('name')} required><input value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></Field>
                <Field label={t('category')}><input value={form.category || ''} onChange={(e) => setForm({ ...form, category: e.target.value })} /></Field>
                <Field label={t('project')}>
                  <select value={form.project_id || ''} onChange={(e) => setForm({ ...form, project_id: e.target.value })}>
                    <option value="">—</option>
                    {projectOptions.map((project) => <option key={project.id} value={project.id}>{n(project.name_ar, project.name_en) || project.code}</option>)}
                  </select>
                </Field>
                <Field label={t('acquiredOn')}><input type="date" value={form.acquired_at || ''} onChange={(e) => setForm({ ...form, acquired_at: e.target.value })} /></Field>
                <Field label={t('cost')}><input type="number" min="0" step="0.01" value={form.cost_sar || ''} onChange={(e) => setForm({ ...form, cost_sar: e.target.value })} /></Field>
                <Field label={t('location')}><input value={form.location || ''} onChange={(e) => setForm({ ...form, location: e.target.value })} /></Field>
              </>
            )}
            {modal === 'inventory' && (
              <>
                <Field label={t('code')}><input value={form.code || ''} onChange={(e) => setForm({ ...form, code: e.target.value })} /></Field>
                <Field label={t('name')} required><input value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></Field>
                <Field label={t('unit')}><input value={form.unit || ''} onChange={(e) => setForm({ ...form, unit: e.target.value })} /></Field>
                <Field label={t('quantity')}><input type="number" min="0" step="0.01" value={form.quantity || ''} onChange={(e) => setForm({ ...form, quantity: e.target.value })} /></Field>
                <Field label={t('reorderLevel')}><input type="number" min="0" step="0.01" value={form.reorder_level || ''} onChange={(e) => setForm({ ...form, reorder_level: e.target.value })} /></Field>
              </>
            )}
            <button className="btn">{t('save')}</button>
          </form>
        </Modal>
      )}
      {detail && !invoiceDetail && (
        <Modal title={detailTitle} onClose={() => setDetail(null)} wide>
          <FinanceDetail detail={detail} t={t} n={n} />
          {detail.invoice_id && (
            <button
              className="btn"
              type="button"
              onClick={async () => {
                try {
                  const invoice = await get(`/api/invoices/${detail.invoice_id}`);
                  setInvoiceDetail(invoice);
                } catch (err) {
                  toast(err.message, 'err');
                }
              }}
            >
              {t('viewInvoice')}
            </button>
          )}
        </Modal>
      )}
      {invoiceDetail && (
        <Modal title={invoiceDetail.number || t('viewInvoice')} onClose={() => setInvoiceDetail(null)} wide>
          <InvoiceDocument invoice={invoiceDetail} />
        </Modal>
      )}
    </>
  );
}

function DetailItem({ label, value }) {
  return (
    <div>
      <div className="muted small">{label}</div>
      <b>{value}</b>
    </div>
  );
}

function FinanceDetail({ detail, t, n }) {
  const kind = detail.detail_kind;
  const statusValue = detail.invoice_status || detail.status;
  if (kind === 'purchase') {
    return (
      <div className="detail-grid">
        <DetailItem label={t('description')} value={detail.description || '—'} />
        <DetailItem label={t('project')} value={projectLabel(detail, n)} />
        <DetailItem label={t('amount')} value={money(detail.amount_sar)} />
        <DetailItem label={t('status')} value={statusValue ? <Status value={statusValue} /> : '—'} />
        <DetailItem label={t('createdAt')} value={financeDay(detail.created_at)} />
      </div>
    );
  }
  if (kind === 'asset') {
    return (
      <div className="detail-grid">
        <DetailItem label={t('code')} value={detail.code || '—'} />
        <DetailItem label={t('name')} value={detail.name || '—'} />
        <DetailItem label={t('category')} value={detail.category || '—'} />
        <DetailItem label={t('location')} value={detail.location || '—'} />
        <DetailItem label={t('project')} value={projectLabel(detail, n)} />
        <DetailItem label={t('acquiredOn')} value={financeDay(detail.acquired_at)} />
        <DetailItem label={t('cost')} value={money(detail.cost_sar)} />
        <DetailItem label={t('createdAt')} value={financeDay(detail.created_at)} />
      </div>
    );
  }
  if (kind === 'inventory') {
    return (
      <div className="detail-grid">
        <DetailItem label={t('code')} value={detail.code || '—'} />
        <DetailItem label={t('name')} value={detail.name || '—'} />
        <DetailItem label={t('unit')} value={detail.unit || '—'} />
        <DetailItem label={t('quantity')} value={detail.quantity ?? '—'} />
        <DetailItem label={t('reorderLevel')} value={detail.reorder_level ?? '—'} />
        <DetailItem label={t('createdAt')} value={financeDay(detail.created_at)} />
      </div>
    );
  }
  if (kind === 'cash') {
    return (
      <div className="detail-grid">
        <DetailItem label={t('kind')} value={detail.direction_label || '—'} />
        <DetailItem label={t('date')} value={financeDay(detail.movement_date)} />
        <DetailItem label={t('reference')} value={detail.reference || '—'} />
        <DetailItem label={t('invoice')} value={detail.invoice_number || '—'} />
        <DetailItem label={t('party')} value={detail.party_label || detail.party || '—'} />
        <DetailItem label={t('amount')} value={money(detail.amount_sar)} />
        <DetailItem label={t('paymentMethod')} value={detail.method_label || '—'} />
        <DetailItem label={t('description')} value={detail.description || '—'} />
        <DetailItem label={t('status')} value={statusValue ? <Status value={statusValue} /> : '—'} />
      </div>
    );
  }
  if (kind === 'budget') {
    return (
      <div className="detail-grid">
        <DetailItem label={t('name')} value={detail.name || '—'} />
        <DetailItem label={t('fiscalYear')} value={detail.fiscal_year || '—'} />
        <DetailItem label={t('budget')} value={money(detail.total_approved)} />
        <DetailItem label={t('status')} value={statusValue ? <Status value={statusValue} /> : '—'} />
        <DetailItem label={t('createdAt')} value={financeDay(detail.created_at)} />
      </div>
    );
  }
  if (kind === 'expense') {
    return (
      <div className="detail-grid">
        <DetailItem label={t('number')} value={detail.number || '—'} />
        <DetailItem label={t('provider')} value={detail.vendor_name || '—'} />
        <DetailItem label={t('description')} value={detail.description || '—'} />
        <DetailItem label={t('paidOn')} value={financeDay(detail.expense_date)} />
        <DetailItem label={t('amount')} value={money(detail.amount_sar)} />
        <DetailItem label={t('vat')} value={money(detail.tax_amount)} />
        <DetailItem label={t('total')} value={money(detail.total_sar)} />
        <DetailItem label={t('status')} value={statusValue ? <Status value={statusValue} /> : '—'} />
      </div>
    );
  }
  if (kind === 'revenue') {
    return (
      <div className="detail-grid">
        <DetailItem label={t('kind')} value={detail.revenue_type || '—'} />
        <DetailItem label={t('description')} value={detail.description || '—'} />
        <DetailItem label={t('amount')} value={money(detail.amount_sar)} />
        <DetailItem label={t('paidOn')} value={financeDay(detail.revenue_date)} />
        <DetailItem label={t('status')} value={statusValue ? <Status value={statusValue} /> : '—'} />
      </div>
    );
  }
  return (
    <div className="detail-grid">
      <DetailItem label={t('paymentReference')} value={detail.reference || '—'} />
      <DetailItem label={t('invoice')} value={detail.invoice_number || detail.number || '—'} />
      <DetailItem label={t('amount')} value={money(detail.amount_sar ?? detail.total_sar)} />
      <DetailItem label={t('paymentMethod')} value={detail.method_label || detail.method || '—'} />
      <DetailItem label={t('paidOn')} value={financeDay(detail.paid_at || detail.expense_date)} />
      <DetailItem label={t('provider')} value={detail.party_label || detail.provider_name_en || detail.provider_name_ar || detail.vendor_name || '—'} />
      <DetailItem label={t('status')} value={statusValue ? <Status value={statusValue} /> : '—'} />
    </div>
  );
}

function Rows({ rows, cols, moneyCols = [], statusCols = [], labels = {}, onRowClick }) {
  const moneyKeys = new Set(moneyCols);
  const statusKeys = new Set(statusCols);
  return (
    <DirectoryView
      storageKey={`gi_rows_${cols.join('_')}`}
      defaultView="list"
      rows={rows || []}
      onRowClick={onRowClick}
      columns={[
        ...cols.map((col) => ({
          key: col,
          label: labels[col] || col,
          render: moneyKeys.has(col)
            ? (row) => money(row[col])
            : statusKeys.has(col)
              ? (row) => (row[col] ? <Status value={row[col]} /> : '—')
              : undefined
        })),
        ...(onRowClick ? [{
          key: 'actions',
          label: '',
          render: (row) => <button type="button" className="btn secondary" onClick={() => onRowClick(row)}>{labels.viewDetail}</button>
        }] : [])
      ]}
    />
  );
}

export function TendersBoard() {
  const { t, n, statusLabel } = useI18n();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const { data, loading } = useLoad(() => get('/api/tenders'), []);
  const [statusFilter, setStatusFilter] = useState(params.get('needs') === 'response' ? 'needs' : 'all');
  const [orgFilter, setOrgFilter] = useState('all');
  const open = (data || []).filter((r) => r.status === 'open').length;
  const needsCount = (data || []).filter((r) => Number(r.unanswered_bids) > 0).length;
  const orgOptions = useMemo(() => {
    const map = new Map();
    (data || []).forEach((row) => {
      if (!row.organization_id) return;
      map.set(row.organization_id, n(row.org_ar, row.org_en || row.org_name) || row.organization_id);
    });
    return [...map.entries()].sort((a, b) => String(a[1]).localeCompare(String(b[1])));
  }, [data, n]);
  const rows = (data || []).filter((row) => {
    const statusOk = statusFilter === 'all' || (statusFilter === 'needs' ? Number(row.unanswered_bids) > 0 : row.status === statusFilter);
    const orgOk = orgFilter === 'all' || row.organization_id === orgFilter;
    return statusOk && orgOk;
  });
  const statusTabs = ['all', 'needs', 'open', 'awarded', 'closed', 'cancelled'];
  function changeStatus(key) {
    setStatusFilter(key);
    setParams(key === 'needs' ? { needs: 'response' } : {});
  }
  return (
    <>
      <Head title={t('allTenders')} hint={statusFilter === 'needs' ? t('bidFollowupsHint') : t('tendersHint')} action={<a className="btn secondary" href="/marketplace">{t('viewMarketplace')}</a>} />
      <div className="cc-grid" style={{ marginBottom: 16 }}>
        <Kpi label={t('open')} value={open} />
        <Kpi label={t('publishedMarketplace')} value={(data || []).filter((r) => r.visibility !== 'private').length} />
        <Kpi label={t('interestedProviders')} value={(data || []).length} />
      </div>
      <div className="live-tabs status-tabs" role="tablist">
        {statusTabs.map((key) => (
          <button key={key} type="button" className={statusFilter === key ? 'active' : ''} onClick={() => changeStatus(key)}>
            {key === 'all' ? t('all') : key === 'needs' ? t('needsResponse') : statusLabel(key)}
            <span className="tab-count">{key === 'all' ? (data || []).length : key === 'needs' ? needsCount : (data || []).filter((row) => row.status === key).length}</span>
          </button>
        ))}
      </div>
      <DirectoryView
        storageKey="gi_admin_tender_view"
        loading={loading}
        rows={rows}
        toolbar={(
          <Field label={t('organisation')}>
            <select value={orgFilter} onChange={(e) => setOrgFilter(e.target.value)}>
              <option value="all">{t('allOrganisations')}</option>
              {orgOptions.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
          </Field>
        )}
        onRowClick={(td) => nav(`/admin/tenders/${td.id}`)}
        renderCard={(td) => (
          <article className="card org-card compact is-clickable" key={td.id} onClick={() => nav(`/admin/tenders/${td.id}`)}>
            <div className="between org-card-head">
              <div>
                <h3>{n(td.title_ar, td.title_en)}</h3>
                <p className="muted small">{n(td.org_ar, td.org_en || td.org_name) || '—'} · {n(td.project_ar, td.project_en) || td.project_code || '—'}</p>
              </div>
              <Status value={td.status} />
            </div>
            <div className="org-card-meta">
              <span>{t('budget')}: {money(td.budget_sar)}</span>
              <span>{t('due')}: {td.deadline ? String(td.deadline).slice(0, 10) : '—'}</span>
              <span>{n(td.sector_ar, td.sector_en) || '—'}</span>
              <span>{td.city || n(td.region_ar, td.region_en) || '—'}</span>
              <span>{t('bids')}: {td.bid_count || 0}</span>
              {Number(td.unanswered_bids) > 0 && <span>{t('needsResponse')}: {td.unanswered_bids}</span>}
            </div>
            <div className="admin-actions" onClick={(e) => e.stopPropagation()}>
              <button className="btn secondary" onClick={() => nav(`/admin/tenders/${td.id}`)}>{t('viewDetail')}</button>
            </div>
          </article>
        )}
        columns={[
          { key: 'title', label: t('title'), render: (td) => n(td.title_ar, td.title_en) },
          { key: 'organisation', label: t('organisation'), render: (td) => n(td.org_ar, td.org_en || td.org_name) || '—' },
          { key: 'project', label: t('project'), render: (td) => n(td.project_ar, td.project_en) || td.project_code || '—' },
          { key: 'budget', label: t('budget'), render: (td) => money(td.budget_sar) },
          { key: 'due', label: t('due'), render: (td) => td.deadline ? String(td.deadline).slice(0, 10) : '—' },
          { key: 'sector', label: t('category'), render: (td) => n(td.sector_ar, td.sector_en) || '—' },
          { key: 'city', label: t('city'), render: (td) => td.city || n(td.region_ar, td.region_en) || '—' },
          { key: 'bids', label: t('bids'), render: (td) => td.bid_count || 0 },
          { key: 'unanswered', label: t('needsResponse'), render: (td) => td.unanswered_bids || 0 },
          { key: 'status', label: t('status'), render: (td) => <Status value={td.status} /> },
          { key: 'actions', label: t('actions'), render: (td) => <button className="btn secondary" onClick={() => nav(`/admin/tenders/${td.id}`)}>{t('viewDetail')}</button> }
        ]}
      />
    </>
  );
}

export function ReportsHub() {
  const { t } = useI18n();
  const beneficiaries = useLoad(() => get('/api/beneficiaries'), []);
  const volunteers = useLoad(() => get('/api/volunteers'), []);
  const partners = useLoad(() => get('/api/partners'), []);
  const projects = useLoad(() => get('/api/projects'), []);
  const tenders = useLoad(() => get('/api/tenders'), []);
  const contracts = useLoad(() => get('/api/contracts'), []);
  const invoices = useLoad(() => get('/api/invoices'), []);
  function download(name, rows) {
    const blob = new Blob([JSON.stringify(rows || [], null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${name}.json`;
    a.click();
  }
  const cards = [
    ['projects', t('projects'), projects.data, t('projects')],
    ['tenders', t('tenders'), tenders.data, t('tenders')],
    ['contracts', t('contracts'), contracts.data, t('contracts')],
    ['invoices', t('invoices'), invoices.data, t('invoices')],
    ['beneficiaries', t('beneficiaries'), beneficiaries.data, t('participationReport')],
    ['volunteers', t('volunteers'), volunteers.data, t('hoursReport')],
    ['partners', t('partners'), partners.data, t('partnerReport')]
  ];
  return (
    <>
      <Head title={t('operationalReports')} hint={t('reportsHint')} />
      <div className="grid grid-3">
        {cards.map(([key, title, rows, action]) => (
          <div className="card" key={key}>
            <h3>{title}</h3>
            <p className="muted">{(rows || []).length}</p>
            <button className="btn secondary" onClick={() => download(key, rows)}>{action}</button>
          </div>
        ))}
      </div>
    </>
  );
}

export function SroiPage() {
  const { t } = useI18n();
  const location = useLocation();
  const { data, reload } = useLoad(() => get('/api/sroi'), []);
  const [form, setForm] = useState({ investment_sar: 100000, social_value_sar: 230000, assumptions: '' });
  const approved = (data || []).filter((r) => r.status === 'approved');
  return (
    <>
      <Head title={t('sroiTitle')} hint={`${t('sroiHint')} ${t('purposeSroi')}`} action={<Link className="btn secondary" to={location.pathname.startsWith('/app') ? '/app/sroi/proxies' : '/admin/sroi/proxies'}>{t('financialProxies')}</Link>} />
      <div className="cc-grid" style={{ marginBottom: 16 }}>
        <Kpi label={t('sroiAssessments')} value={(data || []).length} />
        <Kpi label={t('officialApproved')} value={approved.length} />
        <Kpi label={t('recalculation')} value={0} />
        <Kpi label={t('medianSroi')} value={approved[0]?.ratio ? `${approved[0].ratio}:1` : '—'} />
      </div>
      <form className="card grid grid-3" onSubmit={async (e) => { e.preventDefault(); await post('/api/sroi', form); reload(); }}>
        <Field label={t('investment')}><input type="number" value={form.investment_sar} onChange={(e) => setForm({ ...form, investment_sar: e.target.value })} /></Field>
        <Field label={t('socialValue')}><input type="number" value={form.social_value_sar} onChange={(e) => setForm({ ...form, social_value_sar: e.target.value })} /></Field>
        <button className="btn" style={{ alignSelf: 'end' }}>{t('newSroi')}</button>
      </form>
      <Rows rows={data} cols={['investment_sar', 'social_value_sar', 'ratio', 'status']} />
    </>
  );
}

export function ProxiesPage() {
  const { t, n } = useI18n();
  const { data, reload, loading } = useLoad(() => get('/api/sroi/proxies'), []);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ code: 'SOC-TRAINING-WAGE-01', name_ar: '', name_en: '', proxy_value: '', currency: 'SAR', price_year: 2026, country: 'SA', source_type: 'Government statistics' });
  return (
    <>
      <Head title={t('financialProxyLibrary')} hint={`${t('proxyHint')} ${t('purposeProxies')}`} action={<button className="btn" onClick={() => setOpen(true)}>+ {t('newProxy')}</button>} />
      {loading ? <Skeleton /> : !(data || []).length ? <Empty text={t('noProxies')} /> : <Rows rows={data} cols={['code', 'name_ar', 'proxy_value', 'currency', 'status']} />}
      {open && (
        <Modal title={t('newProxy')} onClose={() => setOpen(false)} wide>
          <form className="grid grid-2" onSubmit={async (e) => { e.preventDefault(); await post('/api/sroi/proxies', form); setOpen(false); reload(); }}>
            <Field label={t('code')}><input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} required /></Field>
            <Field label={t('arabicName')}><input value={form.name_ar} onChange={(e) => setForm({ ...form, name_ar: e.target.value })} required /></Field>
            <Field label={t('englishName')}><input value={form.name_en} onChange={(e) => setForm({ ...form, name_en: e.target.value })} /></Field>
            <Field label={t('amount')}><input type="number" value={form.proxy_value} onChange={(e) => setForm({ ...form, proxy_value: e.target.value })} required /></Field>
            <button className="btn">{t('save')}</button>
          </form>
        </Modal>
      )}
    </>
  );
}

export function GovernancePage() {
  const { t } = useI18n();
  const { data, reload, loading } = useLoad(() => get('/api/governance/overview'), []);
  const [tab, setTab] = useState('overview');
  if (loading || !data) return <Skeleton />;
  return (
    <>
      <Head title={t('governance')} hint={`${t('governanceHint')} ${t('purposeGovernance')}`} />
      <Tabs items={[['overview', t('overview')], ['committees', t('committees')], ['meetings', t('meetings')], ['decisions', t('decisions')], ['policies', t('policies')], ['compliance', t('compliance')], ['risks', t('enterpriseRisks')], ['actions', t('correctiveActions')]]} value={tab} onChange={setTab} />
      {tab === 'overview' && (
        <>
          <div className="cc-grid">
            <Kpi label={t('pendingDecisions')} value={data.pending_decisions} />
            <Kpi label={t('overdueDecisions')} value={data.overdue_decisions} />
            <Kpi label={t('criticalRisks')} value={data.critical_risks} />
            <Kpi label={t('complianceGaps')} value={data.compliance_gaps} />
            <Kpi label={t('overdueActions')} value={data.overdue_actions} />
          </div>
          <div className="grid grid-2" style={{ marginTop: 16 }}>
            <div className="card"><h3>{t('criticalRisks')}</h3>{(data.risks || []).length ? data.risks.map((r) => <div key={r.id}>{r.title}</div>) : <Empty text={t('empty')} />}</div>
            <div className="card"><h3>{t('complianceGaps')}</h3><Empty text={t('empty')} /></div>
          </div>
        </>
      )}
      {tab !== 'overview' && <Rows rows={data[tab] || data.compliance} cols={['title', 'name', 'status', 'code'].filter((c) => (data[tab] || data.compliance || [])[0]?.[c] != null || c === 'status')} />}
      <form className="card row" style={{ marginTop: 16 }} onSubmit={async (e) => { e.preventDefault(); const title = e.target.title.value; await post(`/api/governance/${tab === 'overview' ? 'decisions' : tab === 'risks' ? 'actions' : tab}`, { title, name: title }); e.target.reset(); reload(); }}>
        <input className="plain-input" name="title" placeholder={t('title')} required />
        <button className="btn">{t('create')}</button>
      </form>
    </>
  );
}

export function PrivacyPage() {
  const { t } = useI18n();
  const { data, reload, loading } = useLoad(() => get('/api/admin/privacy'), []);
  const [tab, setTab] = useState('classification');
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({});
  if (loading || !data) return <Skeleton />;
  return (
    <>
      <Head title={t('privacyTitle')} hint={t('privacyHint')} />
      <Tabs items={[['breaches', t('breaches')], ['requests', t('subjectRequests')], ['retention', t('retentionPolicies')], ['transfers', t('transfersOutside')], ['classification', t('dataClassification')]]} value={tab} onChange={setTab} />
      {tab === 'classification' && (
        <div className="grid grid-4">
          {[['1', t('classPublic')], ['2', t('classRestricted')], ['3', t('classSecret')], ['4', t('classTopSecret')]].map(([n, label]) => <div className="card" key={n}><b>{n} {label}</b></div>)}
        </div>
      )}
      {tab === 'breaches' && <><button className="btn" onClick={() => setModal('breaches')}>{t('recordIncident')}</button><Rows rows={data.breaches} cols={['title', 'severity', 'status']} /></>}
      {tab === 'requests' && <><button className="btn" onClick={() => setModal('requests')}>{t('recordRequest')}</button><Rows rows={data.requests} cols={['request_type', 'data_subject', 'status']} /></>}
      {tab === 'retention' && <><button className="btn" onClick={() => setModal('retention')}>{t('newPolicy')}</button><Rows rows={data.retention} cols={['data_category', 'retention_days', 'action_at_expiry']} /></>}
      {tab === 'transfers' && <><button className="btn" onClick={() => setModal('transfers')}>{t('newTransfer')}</button><Rows rows={data.transfers} cols={['endpoint', 'processing_location', 'status']} /><div style={{ marginTop: 16 }}><DirectoryView storageKey="gi_privacy_transfer_location_view" rows={data.locations || []} columns={[{ key: 'component', label: t('component') }, { key: 'data_summary', label: t('data') }, { key: 'stored_at', label: t('storedAt') }, { key: 'status', label: t('status'), render: (l) => <Status value={l.status} /> }]} /></div></>}
      {modal && (
        <Modal title={t('save')} onClose={() => setModal(null)} wide>
          <form className="grid" onSubmit={async (e) => {
            e.preventDefault();
            await post(`/api/admin/privacy/${modal}`, form);
            setModal(null); setForm({}); reload();
          }}>
            <Field label={t('title')}><input value={form.title || form.data_category || form.endpoint || ''} onChange={(e) => setForm({ ...form, title: e.target.value, data_category: e.target.value, endpoint: e.target.value, request_type: form.request_type || 'access' })} required /></Field>
            <Field label={t('notes')}><textarea value={form.details || form.legal_basis || form.purpose || ''} onChange={(e) => setForm({ ...form, details: e.target.value, legal_basis: e.target.value, purpose: e.target.value, retention_days: form.retention_days || 365 })} /></Field>
            <button className="btn">{t('save')}</button>
          </form>
        </Modal>
      )}
    </>
  );
}

export function PlatformAdminPage() {
  const { t } = useI18n();
  const toast = useToast();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const requestedTab = params.get('tab') || 'plans';
  const { data, reload, loading } = useLoad(() => get('/api/admin/platform'), []);
  const support = useLoad(() => get('/api/admin/support'), []);
  const [plan, setPlan] = useState({ code: '', name_ar: '', price_sar: 0, billing: 'annual' });
  useEffect(() => {
    const destinations = {
      customers: '/admin/organizations',
      providers: '/admin/providers',
      support: '/admin/walkthroughs',
      billing: '/admin/finance?tab=invoices',
      disputes: '/admin/objections'
    };
    if (destinations[requestedTab]) nav(destinations[requestedTab], { replace: true });
  }, [requestedTab, nav]);
  if (loading || !data) return <Skeleton rows={5} />;
  const tabs = [
    ['plans', t('plans')], ['services', t('services')], ['requests', t('serviceRequests')],
    ['integrations', t('integrations')], ['locations', t('dataLocations')]
  ];
  const tab = tabs.some(([key]) => key === requestedTab) ? requestedTab : 'plans';
  return (
    <>
      <Head title={t('platformAdminTitle')} hint={t('platformAdminHint')} action={<button className="btn secondary" onClick={() => nav('/admin/operations')}>{t('operations')}</button>} />
      <Tabs items={tabs} value={tab} onChange={(key) => setParams({ tab: key })} />
      {tab === 'plans' && (
        <>
          <form className="card grid grid-4" onSubmit={async (e) => { e.preventDefault(); await post('/api/admin/plans', plan); toast(t('toastPlanCreated')); reload(); }}>
            <input className="plain-input" placeholder={t('code')} value={plan.code} onChange={(e) => setPlan({ ...plan, code: e.target.value })} required />
            <input className="plain-input" placeholder={t('arabicName')} value={plan.name_ar} onChange={(e) => setPlan({ ...plan, name_ar: e.target.value })} required />
            <input className="plain-input" type="number" placeholder={t('amount')} value={plan.price_sar} onChange={(e) => setPlan({ ...plan, price_sar: e.target.value })} />
            <button className="btn">+ {t('newPlan')}</button>
          </form>
          <Rows rows={data.plans} cols={['code', 'name_ar', 'price_sar', 'billing']} />
        </>
      )}
      {tab === 'services' && <Rows rows={data.services} cols={['name_ar', 'name_en', 'price_sar', 'category']} />}
      {tab === 'requests' && <Rows rows={support.data?.requests} cols={['requirements', 'status', 'created_at']} />}
      {tab === 'integrations' && <Rows rows={support.data?.integrations} cols={['code', 'name_ar', 'status']} />}
      {tab === 'locations' && <LocationsMini />}
    </>
  );
}

function LocationsMini() {
  const { data, reload } = useLoad(() => get('/api/admin/privacy'), []);
  const { t } = useI18n();
  if (!data) return <Skeleton />;
  return (
    <DirectoryView
      storageKey="gi_privacy_location_view"
      rows={data.locations || []}
      columns={[
        { key: 'component', label: t('component') },
        { key: 'data_summary', label: t('data') },
        { key: 'stored_at', label: t('storedAt') },
        { key: 'status', label: t('status'), render: (l) => <Status value={l.status} /> },
        { key: 'actions', label: t('actions'), render: (l) => <button className="btn secondary" onClick={async () => { await patch(`/api/admin/privacy/locations/${l.id}`, { status: 'approved' }); reload(); }}>{t('approve')}</button> }
      ]}
    />
  );
}

export function OperationsPage() {
  const { t, n } = useI18n();
  const { data, reload, loading } = useLoad(() => get('/api/admin/operations'), []);
  const [tab, setTab] = useState('backups');
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({});
  if (loading || !data) return <Skeleton />;
  return (
    <>
      <div className="muted small">{t('platformAdminTitle')} / {t('operations')}</div>
      <Head title={t('operations')} hint={t('operationsHint')} />
      <Tabs items={[['backups', t('backups')], ['jobs', t('backgroundJobs')], ['flags', t('featureFlags')], ['break', t('breakGlass')], ['pilots', t('pilots')], ['releases', t('releases')]]} value={tab} onChange={setTab} />
      {tab === 'backups' && (
        <>
          <div className="grid grid-2"><div className="alert">{(data.backups || []).length ? `${data.backups.length}` : t('noBackup')}</div><div className="alert">{(data.restore_tests || []).length ? `${data.restore_tests.length}` : t('noRestore')}</div></div>
          <div className="card"><div className="between"><h3>{t('backups')}</h3><button className="btn" onClick={async () => { await post('/api/admin/operations/backups'); reload(); }}>{t('create')}</button></div>{!(data.backups || []).length && <Empty text={t('empty')} />}</div>
          <div className="card" style={{ marginTop: 16 }}><div className="between"><h3>{t('restoreTests')}</h3><button className="btn" onClick={() => setModal('restore')}>+ {t('recordRestore')}</button></div></div>
        </>
      )}
      {tab === 'jobs' && (
        <>
          <div className="cc-grid">{Object.entries(data.job_counts).map(([k, v]) => <Kpi key={k} label={k} value={v} />)}</div>
          <Rows rows={data.jobs} cols={['type', 'status', 'attempts', 'scheduled_at', 'last_error']} />
        </>
      )}
      {tab === 'flags' && (
        <>
          <div className="card">
            <h3>{t('killSwitches')}</h3>
            {data.flags.filter((f) => f.kill_switch).map((f) => (
              <div className="between" key={f.id} style={{ marginBottom: 10 }}>
                <span><b>{f.code}</b><div className="muted small">{f.description}</div></span>
                <button className={`btn ${f.enabled ? 'danger' : ''}`} onClick={async () => { await patch(`/api/admin/operations/flags/${f.id}`, { enabled: !f.enabled }); reload(); }}>{f.enabled ? t('turnOff') : t('turnOn')}</button>
              </div>
            ))}
          </div>
          <div className="between" style={{ margin: '16px 0' }}><h3>{t('featureFlags')}</h3><button className="btn" onClick={() => setModal('flag')}>+ {t('newFlag')}</button></div>
          <Rows rows={data.flags.filter((f) => !f.kill_switch)} cols={['code', 'scope', 'enabled']} />
        </>
      )}
      {tab === 'break' && <><button className="btn danger" onClick={() => setModal('break')}>{t('activateBreakGlass')}</button><Rows rows={data.break_glass} cols={['reason', 'duration_minutes', 'status']} /></>}
      {tab === 'pilots' && <><button className="btn" onClick={() => setModal('pilot')}>{t('addPilot')}</button><Rows rows={data.pilots} cols={['name_en', 'status']} /></>}
      {tab === 'releases' && <><button className="btn" onClick={() => setModal('release')}>{t('recordRelease')}</button><Rows rows={data.releases} cols={['version', 'environment', 'commit_ref']} /></>}
      {modal && (
        <Modal title={t('save')} onClose={() => setModal(null)}>
          <form className="grid" onSubmit={async (e) => {
            e.preventDefault();
            const path = { restore: '/api/admin/operations/restore-tests', flag: '/api/admin/operations/flags', break: '/api/admin/operations/break-glass', pilot: '/api/admin/operations/pilots', release: '/api/admin/operations/releases' }[modal];
            await post(path, form);
            setModal(null); setForm({}); reload();
          }}>
            {modal === 'flag' && <Field label={t('code')}><input value={form.code || ''} onChange={(e) => setForm({ ...form, code: e.target.value })} required /></Field>}
            {modal === 'break' && <Field label={t('notes')}><textarea value={form.reason || ''} onChange={(e) => setForm({ ...form, reason: e.target.value, organization_id: data.organizations[0]?.id, duration_minutes: 60 })} required /></Field>}
            {modal === 'pilot' && <Field label={t('organisation')}><select value={form.organization_id || ''} onChange={(e) => setForm({ ...form, organization_id: e.target.value })} required><option value="">—</option>{data.organizations.map((o) => <option key={o.id} value={o.id}>{n(o.name_ar, o.name_en)}</option>)}</select></Field>}
            {modal === 'release' && <Field label={t('code')}><input value={form.version || ''} onChange={(e) => setForm({ ...form, version: e.target.value, environment: 'production' })} required /></Field>}
            {modal === 'restore' && <Field label={t('notes')}><input value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value, result: 'passed' })} /></Field>}
            <button className="btn">{t('save')}</button>
          </form>
        </Modal>
      )}
    </>
  );
}

export function ImportsPage() {
  const { t } = useI18n();
  const toast = useToast();
  const { data, reload } = useLoad(() => get('/api/admin/imports'), []);
  const [type, setType] = useState('beneficiaries');
  const [file, setFile] = useState(null);
  return (
    <>
      <Head title={t('dataImport')} hint={`${t('purposeImports')} ${t('trialTabHint')}`} />
      <form className="card" onSubmit={async (e) => {
        e.preventDefault();
        const body = new FormData();
        body.append('data_type', type);
        if (file) body.append('file', file);
        const result = await post('/api/admin/imports', body);
        toast(`${t('toastImportDone')} ${result.rows_imported}`);
        reload();
      }}>
        <div className="grid grid-3">
          <Field label={t('dataType')}><select value={type} onChange={(e) => setType(e.target.value)}><option value="beneficiaries">{t('beneficiaries')}</option><option value="volunteers">{t('volunteers')}</option></select></Field>
          <Field label="CSV"><input type="file" accept=".csv,text/csv" onChange={(e) => setFile(e.target.files[0])} /></Field>
          <a href={`/api/admin/imports/template?type=${type}`}>{t('downloadTemplate')}</a>
        </div>
        <button className="btn">{t('previewValidate')}</button>
      </form>
      <div className="card" style={{ marginTop: 16 }}><h3>{t('importHistory')}</h3>{!(data || []).length ? <Empty text={t('noImports')} /> : <Rows rows={data} cols={['data_type', 'filename', 'rows_imported', 'created_at']} />}</div>
    </>
  );
}

export function IntelligencePage() {
  const { t } = useI18n();
  const { data, loading } = useLoad(() => get('/api/admin/intelligence'), []);
  if (loading || !data) return <Skeleton rows={5} />;
  const s = data.summary;
  return (
    <>
      <Head title={t('executiveIntelligence')} hint={`${t('intelligenceHint')} ${t('purposeIntelligence')}`} />
      <div className="cc-grid">
        <Kpi label={t('projects')} value={s.projects.total} hint={`${t('active')}: ${s.projects.active}`} />
        <Kpi label={t('healthy')} value={s.health.healthy} />
        <Kpi label={t('atRisk')} value={s.projects.at_risk} />
        <Kpi label={t('pendingVerify')} value={s.providers_pending} />
        <Kpi label={t('open')} value={s.tenders_open} />
        <Kpi label={t('inbox')} value={s.inbox_new} />
      </div>
      <div className="grid grid-2" style={{ marginTop: 16 }}>
        <div className="card"><h3>{t('needsIntervention')}</h3>{(data.attention || []).map((a) => <div key={a.key}>{a.key}: {a.count}</div>)}</div>
        <div className="card"><h3>{t('audit')}</h3>{(data.recent_audit || []).map((a) => <div key={a.id} className="muted small">{a.created_at} · {a.action}</div>)}</div>
      </div>
    </>
  );
}

export function AskPage() {
  const { t } = useI18n();
  const [prompt, setPrompt] = useState('');
  const [answer, setAnswer] = useState('');
  const prompts = [t('explainNumbers'), t('whatChanged'), t('needsIntervention'), t('meetingBrief')];
  return (
    <>
      <Head title={t('askGreenImpact')} hint={`${t('askHint')} ${t('purposeAsk')}`} />
      <div className="cc-split">
        <div className="card">
          {prompts.map((p) => <button key={p} className="btn secondary" style={{ width: '100%', marginBottom: 8 }} onClick={async () => { const r = await post('/api/admin/ask', { prompt: p }); setAnswer(r.answer); }}>{p}</button>)}
        </div>
        <div className="card">
          <pre style={{ whiteSpace: 'pre-wrap' }}>{answer || t('askHint')}</pre>
          <form className="row" onSubmit={async (e) => { e.preventDefault(); const r = await post('/api/admin/ask', { prompt }); setAnswer(r.answer); }}>
            <input className="plain-input" value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder={t('askPlaceholder')} />
            <button className="btn">{t('send')}</button>
          </form>
        </div>
      </div>
    </>
  );
}

export function AdministrationPage() {
  const { t, n } = useI18n();
  const toast = useToast();
  const org = useLoad(() => get('/api/org'), []);
  const users = useLoad(() => get('/api/admin/users'), []);
  const roles = useLoad(() => get('/api/admin/roles'), []);
  const audit = useLoad(() => get('/api/admin/audit'), []);
  const [form, setForm] = useState(null);
  if (!org.data) return <Skeleton />;
  const current = form || org.data;
  return (
    <>
      <Head title={t('administration')} hint={t('adminHint')} />
      <form className="card" onSubmit={async (e) => { e.preventDefault(); await patch('/api/org', current); toast(t('toastOrgProfileSaved')); org.reload(); }}>
        <h3>{t('orgSettings')}</h3>
        <div className="grid grid-2">
          <Field label={t('arabicName')}><input value={current.name_ar || ''} onChange={(e) => setForm({ ...current, name_ar: e.target.value })} /></Field>
          <Field label={t('englishName')}><input value={current.name_en || ''} onChange={(e) => setForm({ ...current, name_en: e.target.value })} /></Field>
          <Field label={t('email')}><input value={current.email || ''} onChange={(e) => setForm({ ...current, email: e.target.value })} /></Field>
          <Field label={t('phone')}><input value={current.phone || ''} onChange={(e) => setForm({ ...current, phone: e.target.value })} /></Field>
        </div>
        <button className="btn">{t('save')}</button>
      </form>
      <div style={{ marginTop: 16 }}><AdminUsers /></div>
      <div className="card" style={{ marginTop: 16 }}>
        <h3>{t('roles')}</h3>
        {(roles.data || []).map((r) => <div className="item-row" key={r.code}><span>{n(r.name_ar, r.name_en)}</span><code>{r.code}</code></div>)}
      </div>
      <div style={{ marginTop: 16 }}>
        <h3>{t('audit')}</h3>
        <DirectoryView
          storageKey="gi_audit_view"
          rows={(audit.data || []).slice(0, 25)}
          columns={[
            { key: 'created_at', label: t('when') },
            { key: 'action', label: t('action') },
            { key: 'entity', label: t('entity') }
          ]}
        />
      </div>
      <div style={{ marginTop: 16 }}><AdminOrganizations /></div>
    </>
  );
}

export function ServicesPortal() {
  const { t, n } = useI18n();
  const { user } = useAuth();
  const isAdmin = user?.role === 'super_admin';
  const { data } = useLoad(() => get('/api/services'), []);
  const platform = useLoad(() => (isAdmin ? get('/api/admin/platform') : Promise.resolve(null)), [isAdmin]);
  const subscription = useLoad(() => (isAdmin ? Promise.resolve(null) : get('/api/org/subscription')), [isAdmin]);
  const contracts = useLoad(() => get('/api/contracts'), []);
  const invoices = useLoad(() => get('/api/invoices'), []);
  const [tab, setTab] = useState('overview');
  return (
    <>
      <Head title={t('digitalServices')} hint={t('servicesHint')} />
      <Tabs items={[['overview', t('overview')], ['subscription', t('subscription')], ['services', t('services')], ['contracts', t('contracts')], ['invoices', t('invoices')]]} value={tab} onChange={setTab} />
      {tab === 'overview' && (
        <div className="cc-grid">
          <Kpi label={t('services')} value={(data || []).length} />
          <Kpi label={t('contracts')} value={(contracts.data || []).length} />
          <Kpi label={t('invoices')} value={(invoices.data || []).length} />
          <Kpi label={t('subscription')} value={isAdmin ? (platform.data?.subscriptions || []).length : (subscription.data?.subscription?.status || subscription.data?.organization?.plan_code || '—')} />
        </div>
      )}
      {tab === 'services' && <Rows rows={(data || []).map((row) => ({ ...row, name: n(row.name_ar, row.name_en) }))} cols={['name', 'price_sar', 'category']} />}
      {tab === 'subscription' && (isAdmin
        ? <Rows rows={platform.data?.subscriptions} cols={['name_en', 'plan_name', 'status']} />
        : <div className="card"><p>{n(subscription.data?.organization?.plan_name_ar, subscription.data?.organization?.plan_name_en) || '—'}</p><Status value={subscription.data?.subscription?.status || subscription.data?.organization?.status} /></div>)}
      {tab === 'contracts' && <Rows rows={(contracts.data || []).map((row) => ({ ...row, party: n(row.provider_name_ar, row.provider_name_en) || n(row.organization_name_ar, row.organization_name_en) }))} cols={['contract_number', 'title', 'party', 'value_sar', 'status']} />}
      {tab === 'invoices' && <InvoicesPage mode={isAdmin ? 'admin' : 'org'} embedded />}
    </>
  );
}

export function KpiDictionary() {
  const { t, n } = useI18n();
  const { data, loading } = useLoad(() => get('/api/indicators'), []);
  return (
    <>
      <Head title={t('kpiDictionary')} hint={t('kpiDictionary')} />
      <DirectoryView
        storageKey="gi_kpi_view"
        loading={loading}
        rows={(data || []).map((r) => ({ ...r, name: n(r.name_ar, r.name_en) }))}
        columns={[
          { key: 'code', label: t('code') },
          { key: 'name', label: t('name') },
          { key: 'unit', label: t('unit') },
          { key: 'level', label: t('level') }
        ]}
      />
    </>
  );
}

export function ReferencesPage() {
  const { t, n } = useI18n();
  const { data, loading } = useLoad(() => get('/api/references'), []);
  return (
    <>
      <Head title={t('references')} />
      <DirectoryView
        storageKey="gi_references_view"
        loading={loading}
        rows={(data || []).map((r) => ({ ...r, name: n(r.name_ar, r.name_en) }))}
        columns={[
          { key: 'code', label: t('code') },
          { key: 'name', label: t('name') },
          { key: 'issuer', label: t('issuer') },
          { key: 'year', label: t('year') }
        ]}
      />
    </>
  );
}

export function LibrariesPage() {
  const { t, n } = useI18n();
  const refs = useLoad(() => get('/api/references'), []);
  const inds = useLoad(() => get('/api/indicators'), []);
  const cmp = useLoad(() => get('/api/compliance'), []);
  return (
    <>
      <Head title={t('libraries')} />
      <div className="grid grid-3">
        <div className="card"><h3>{(refs.data || []).length} {t('references')}</h3>{(refs.data || []).slice(0, 8).map((r) => <div key={r.id}>{n(r.name_ar, r.name_en)}</div>)}</div>
        <div className="card"><h3>{(inds.data || []).length} {t('indicators')}</h3>{(inds.data || []).slice(0, 8).map((r) => <div key={r.id}>{r.code} · {n(r.name_ar, r.name_en)}</div>)}</div>
        <div className="card"><h3>{(cmp.data || []).length} {t('governance')}</h3>{(cmp.data || []).slice(0, 8).map((r) => <div key={r.id}>{r.code}</div>)}</div>
      </div>
    </>
  );
}

export function EsgPage() {
  const { t } = useI18n();
  const { data, reload } = useLoad(() => get('/api/esg'), []);
  return (
    <>
      <Head title={t('esg')} hint={`${t('purposeEsg')} ${t('trialTabHint')}`} />
      <form className="card grid grid-3" onSubmit={async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        await post('/api/esg', { environment_score: fd.get('e'), social_score: fd.get('s'), governance_score: fd.get('g') });
        reload();
      }}>
        <input className="plain-input" name="e" type="number" placeholder={t('environment')} />
        <input className="plain-input" name="s" type="number" placeholder={t('social')} />
        <input className="plain-input" name="g" type="number" placeholder={t('governanceScore')} />
        <button className="btn">{t('saveEsg')}</button>
      </form>
      <Rows rows={data} cols={['environment_score', 'social_score', 'governance_score', 'status']} />
    </>
  );
}

export function PartnerPortalAdmin() {
  const { t, n } = useI18n();
  const nav = useNavigate();
  const partners = useLoad(() => get('/api/partners'), []);
  const projects = useLoad(() => get('/api/projects'), []);
  return (
    <>
      <Head title={t('partnerPortal')} hint={`${t('purposePartnerPortal')} ${t('trialTabHint')}`} />
      <div className="grid grid-2">
        <div>
          <h3>{t('partners')}</h3>
          <DirectoryView
            storageKey="gi_partner_portal_partners"
            loading={partners.loading}
            rows={partners.data || []}
            onRowClick={(p) => nav(`/admin/partners/${p.id}`)}
            columns={[
              { key: 'name', label: t('name') },
              { key: 'status', label: t('status'), render: (p) => <Status value={p.status} /> }
            ]}
          />
        </div>
        <div>
          <h3>{t('sharedProjects')}</h3>
          <DirectoryView
            storageKey="gi_partner_portal_projects"
            loading={projects.loading}
            rows={projects.data || []}
            onRowClick={(p) => nav(`/admin/projects/${p.id}`)}
            columns={[
              { key: 'name', label: t('name'), render: (p) => n(p.name_ar, p.name_en) },
              { key: 'status', label: t('status'), render: (p) => <Status value={p.status} /> }
            ]}
          />
        </div>
      </div>
    </>
  );
}

const SHOW_WEBSITE_CMS_NAV = true;

const ADMIN_NAV = [
  ['operate', [
    ['/admin', 'dashboard', LayoutDashboard]
  ]],
  ['projects', [
    ['/admin/programs', 'programs', FolderKanban],
    ['/admin/projects', 'projects', FolderKanban],
    ['/admin/program-types', 'projectTypes', Gauge],
    ['/admin/my-work', 'myWork', ClipboardCheck]
  ]],
  ['people', [
    ['/admin/organizations', 'organizations', Building2],
    ['/admin/providers', 'providers', BadgeCheck],
    ['/admin/volunteers', 'volunteers', HeartHandshake]
  ]],
  ['govern', [
    ['/admin/finance', 'finance', Landmark],
    ['/admin/objections', 'objections', ShieldAlert]
  ]],
  ['admin', [
    ['/admin/users', 'platformTeam', ShieldCheck],
    ['/admin/walkthroughs', 'walkthroughRequests', Presentation],
    ['/admin/audit', 'logs', ScrollText],
    ['/admin/settings', 'settings', Settings],
    ['/admin/notifications', 'notifications', Bell],
    ...(SHOW_WEBSITE_CMS_NAV ? [['/admin/cms', 'cms', Newspaper]] : [])
  ]]
];

export function AdminShell({ children }) {
  const { t, n, locale } = useI18n();
  const { user, org, logout } = useAuth();
  const nav = useNavigate();
  const location = useLocation();
  const cmsBuilder = location.pathname.startsWith('/admin/cms');
  const [open, setOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    if (!cmsBuilder) return undefined;
    setCompact(true);
    return () => setCompact(false);
  }, [cmsBuilder]);
  const [search, setSearch] = useState(false);
  const navRef = useRef(null);
  useEffect(() => {
    const active = navRef.current?.querySelector('a.active');
    active?.scrollIntoView({ block: 'nearest' });
  }, [location.pathname, compact]);
  return (
    <div className={`shell shell-admin ${compact ? 'compact' : ''}`}>
      {open && <button className="sidebar-backdrop" aria-label={t('close')} onClick={() => setOpen(false)} />}
      <aside className={`sidebar admin-sidebar ${open ? 'open' : ''}`}>
        <div className="admin-brand">
          <Logo compact={compact} />
        </div>
        <div className="flag" />
        <nav className="admin-nav" ref={navRef}>
          {ADMIN_NAV.map(([group, items]) => {
            const visible = items.filter(([to, key]) => {
              if (to === '/admin') return canAdmin(user, 'dashboard');
              if (to === '/admin/program-types') return canAdmin(user, 'project_types');
              if (to === '/admin/my-work') return canAdmin(user, 'my_work');
              if (to === '/admin/users') return canAdmin(user, 'users');
              if (to === '/admin/walkthroughs') return canAdmin(user, 'walkthroughs');
              if (to === '/admin/audit') return canAdmin(user, 'logs');
              if (to === '/admin/cms') return canAdmin(user, 'cms') || canAdmin(user, 'blog') || canAdmin(user, 'gallery');
              return canAdmin(user, key === 'walkthroughRequests' ? 'walkthroughs' : key === 'platformTeam' ? 'users' : key);
            });
            if (!visible.length) return null;
            return (
            <div key={group}>
              {!compact && <p className="group">{t(`group_${group}`)}</p>}
              {visible.map(([to, key, Icon]) => (
                <NavLink key={to} to={to} end={to === '/admin'} onClick={() => setOpen(false)}>
                  <Icon size={16} />{!compact && t(key)}
                </NavLink>
              ))}
            </div>
            );
          })}
        </nav>
        <div className="admin-side-foot">
          <NavLink to="/admin/account"><ShieldCheck size={16} />{!compact && t('accountSecurity')}</NavLink>
          <button className="btn secondary" type="button" onClick={() => setCompact(!compact)}><PanelLeftClose size={14} />{!compact && t('collapseSidebar')}</button>
        </div>
      </aside>
      <div className="workspace">
        <div className="topbar between admin-topbar">
          <div className="row">
            <button className="icon-btn mobile-toggle" onClick={() => setOpen(!open)}><Menu size={16} /></button>
            <span className="muted">{org ? n(org.name_ar, org.name_en) : t('platformAdmin')}</span>
          </div>
          <div className="row">
            <button className="search-pill" type="button" onClick={() => setSearch(true)}><Search size={14} /><span className="topbar-label">{t('search')}</span> <kbd>Ctrl K</kbd></button>
            <NotificationBell home="/admin" />
            <button className="user-pill" type="button" onClick={() => nav('/admin/account')}>{(user?.first_name || 'A').slice(0, 1)} <span className="topbar-label">{t('platformManager')}</span></button>
            <LangThemeControls />
            <button className="icon-btn" onClick={() => { logout(); nav('/'); }}><LogOut size={16} /></button>
          </div>
        </div>
        <div className="flag" />
        <div className="content"><PageFrame>{children}</PageFrame></div>
      </div>
      {search && <AdminSearch onClose={() => setSearch(false)} />}
    </div>
  );
}

export function AdminSearch({ onClose }) {
  const { t, n } = useI18n();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [data, setData] = useState(null);
  return (
    <div className="search-panel" onClick={onClose}>
      <div className="card search-box" onClick={(e) => e.stopPropagation()}>
        <input className="search" autoFocus placeholder={t('search')} value={q} onChange={async (e) => {
          setQ(e.target.value);
          if (e.target.value.trim().length >= 2) setData(await get(`/api/admin/search?q=${encodeURIComponent(e.target.value)}`));
        }} />
        {data && ['projects', 'organizations', 'providers', 'users', 'tenders'].map((key) => (
          <div key={key}><b>{key}</b>{(data[key] || []).map((row) => (
            <button key={row.id} className="item-row" onClick={() => { onClose(); nav(key === 'projects' ? `/admin/projects/${row.id}` : key === 'tenders' ? `/admin/tenders/${row.id}` : key === 'organizations' ? `/admin/organizations?org=${row.id}` : key === 'providers' ? `/admin/providers/${row.id}` : key === 'users' ? '/admin/users' : '/admin'); }}>
              {n(row.name_ar, row.name_en) || row.email || row.title_en || row.id}
            </button>
          ))}</div>
        ))}
      </div>
    </div>
  );
}
