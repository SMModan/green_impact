import { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  LayoutDashboard, FolderKanban, Gavel, FileText, Trees, Gauge, LineChart, FileBarChart,
  Wallet, Users, HeartHandshake, Handshake, Shield, BookOpen, Bell, CheckSquare, Settings,
  Building2, Inbox, ScrollText, LogOut, Menu, Leaf, Sparkles, BarChart3, FileCheck,
  Calculator, Scale, Landmark, Award, Briefcase
} from 'lucide-react';
import { api, del, get, patch, post, put } from '../api';
import { BidPackFields, BidPackSummary, bidPackFormData, emptyBidPack } from '../BidPack.jsx';
import { BidKpiReview, ProjectKpiList, emptyKpiAnswers, kpiSelectionError } from '../BidKpiFields.jsx';
import { KpiEvaluationList } from '../KpiEvaluations.jsx';
import { NationalValue, kpiLevelLabel } from '../KpiTable.jsx';
import { TenderKpiList } from '../ProgramKpiPanel.jsx';
import { useAuth } from '../auth.jsx';
import { useI18n } from '../i18n.jsx';
import { DirectoryView, Empty, Field, Head, LangThemeControls, Modal, PageFrame, Pagination, PasswordInput, Skeleton, Status, Tip, money, useLoad, useToast } from '../ui.jsx';
import { NotificationBell, NotificationsPage } from '../notifications.jsx';
import { AdminOrganizations, AdminProviderDetailPage, AdminProviders, AdminUsers, AdminWalkthroughs } from './AdminPages.jsx';
import ProjectWizardPage from './ProjectWizard.jsx';
import { ProjectTypeDetailPage, ProjectTypesAdminPage } from './ProjectTypesAdmin.jsx';
import BlogAdminPage from './BlogAdmin.jsx';
import BlogBuilderPage from './BlogBuilder.jsx';
import GalleryAdminPage from './GalleryAdmin.jsx';
import { AssessmentFormsPage, BeneficiaryDetailPage, BeneficiaryDirectory, ConsentFormsPage, NewBeneficiaryPage } from './Beneficiaries.jsx';
import { NewVolunteerPage, VolunteerDetailPage, VolunteerHoursPage, VolunteerHubPage, VolunteerNationalPage, VolunteerOpportunitiesPage, VolunteerPortalOpportunities, VolunteerRecognitionPage, VolunteerWorkPage } from './Volunteers.jsx';
import { NewPartnerPage, PartnerDetailPage, PartnerDirectoryPage } from './Partners.jsx';
import { ContractDetailPage, ContractsPage } from './Contracts.jsx';
import {
  AdminShell, CommandCenter, ProgramsPage, ProgramDetailPage, NewProgramPage, AdminProjectsPage, AdminMyWork,
  FinanceCenter, TendersBoard, SroiPage, ProxiesPage, GovernancePage,
  ServicesPortal, ReferencesPage, EsgPage
} from './AdminPortal.jsx';
import { CmsAdminPage } from './CmsAdmin.jsx';
import { CmsPlansPage, CmsServicesPage } from './CmsCatalogAdmin.jsx';
import TeamPage from './Team.jsx';
import LogsPage from './LogsPage.jsx';
import { canAccess, canAdmin, isPlatformUser, permissionForAdminPath, permissionForAppPath } from '../rbac.js';
import CompleteProjectDialog from '../CompleteProjectDialog.jsx';
import InvoicesPage from '../InvoicesPage.jsx';

const NAV = {
  admin: [
    ['/admin', 'dashboard', LayoutDashboard, 'tipUsers'],
    ['/admin/programs', 'programs', FolderKanban, 'tipProjects'],
    ['/admin/projects', 'projects', FolderKanban, 'tipProjects'],
    ['/admin/my-work', 'myWork', CheckSquare, 'myWork'],
    ['/admin/organizations', 'organizations', Building2, 'tipOrgs'],
    ['/admin/providers', 'verification', Shield, 'tipPending'],
    ['/admin/volunteers', 'volunteers', HeartHandshake, 'volunteerMeaning'],
    ['/admin/finance', 'finance', Wallet, 'finance'],
    ['/admin/objections', 'objections', Shield, 'objections'],
    ['/admin/users', 'users', Users, 'tipUsers'],
    ['/admin/audit', 'logs', ScrollText, 'logs'],
    ['/admin/settings', 'settings', Settings, 'settings'],
    ['/admin/notifications', 'notifications', Bell, 'notifications'],
    ['/admin/account', 'account', Settings, 'account']
  ],
  org: [
    { key: 'operate', ar: 'التشغيل', en: 'Operate', items: [
      ['/app', 'dashboard', LayoutDashboard, 'dashboard'],
      ['/app/programs', 'programs', FolderKanban, 'tipProjects'],
      ['/app/projects', 'projects', FolderKanban, 'tipProjects'],
      ['/app/my-work', 'myWork', CheckSquare, 'myWork'],
      ['/app/volunteer-opportunities', 'volunteerOpportunities', HeartHandshake, 'volunteerMeaning'],
      ['/app/volunteer-work', 'volunteerWork', Award, 'volunteerWork'],
      ['/app/tenders', 'tenders', Gavel, 'tipTenders'],
      ['/app/contracts', 'contracts', FileText, 'tipContracts']
    ] },
    { key: 'delivery', ar: 'التنفيذ والتسليم', en: 'Delivery', items: [
      ['/app/evidence', 'evidence', FileCheck, 'evidence']
    ] },
    { key: 'measure', ar: 'الأثر والقياس', en: 'Impact & measurement', items: [
      ['/app/indicators', 'indicators', Gauge, 'indicators']
    ] },
    { key: 'govern', ar: 'المالية', en: 'Finance', items: [
      ['/app/finance', 'finance', Landmark, 'finance']
    ] },
    { key: 'admin', ar: 'المنظمة', en: 'Organisation', items: [
      ['/app/team', 'team', Users, 'team'],
      ['/app/logs', 'logs', ScrollText, 'logs'],
      ['/app/org', 'orgProfile', Building2, 'orgProfile'],
      ['/app/notifications', 'notifications', Bell, 'notifications'],
      ['/app/account', 'account', Settings, 'account']
    ] }
  ],
  provider: [
    { key: 'operate', ar: 'التشغيل', en: 'Operate', items: [
      ['/provider', 'dashboard', LayoutDashboard, 'dashboard'],
      ['/provider/opportunities', 'opportunities', Gavel, 'tipTenders'],
      ['/provider/bids', 'myBids', FileText, 'bids'],
      ['/provider/contracts', 'contracts', FileText, 'tipContracts'],
      ['/provider/projects', 'awardedProjects', FolderKanban, 'tipProjects'],
      ['/provider/my-work', 'myWork', CheckSquare, 'myWork']
    ] },
    { key: 'delivery', ar: 'التنفيذ والتسليم', en: 'Delivery', items: [
      ['/provider/evidence', 'evidence', FileCheck, 'evidence']
    ] },
    { key: 'govern', ar: 'المالية', en: 'Finance', items: [
      ['/provider/invoices', 'invoices', Wallet, 'invoices']
    ] },
    { key: 'account', ar: 'الحساب', en: 'Account', items: [
      ['/provider/profile', 'profile', Settings, 'profile'],
      ['/provider/notifications', 'notifications', Bell, 'notifications'],
      ['/provider/objections', 'objections', Shield, 'objections'],
      ['/provider/account', 'account', Settings, 'account']
    ] }
  ],
  partner: [
    ['/partner', 'dashboard', LayoutDashboard, 'dashboard'],
    ['/partner/projects', 'sharedProjects', FolderKanban, 'tipProjects'],
    ['/partner/partners', 'partners', Handshake, 'partners'],
    ['/partner/notifications', 'notifications', Bell, 'notifications'],
    ['/partner/account', 'account', Settings, 'account']
  ],
  volunteer: [
    ['/volunteer', 'dashboard', LayoutDashboard, 'dashboard'],
    ['/volunteer/opportunities', 'volunteerOpportunities', Briefcase, 'volunteerOpportunities'],
    ['/volunteer/work', 'volunteerWork', CheckSquare, 'volunteerWork'],
    ['/volunteer/hours', 'hoursLog', Users, 'hours'],
    ['/volunteer/recognition', 'recognition', Award, 'recognition'],
    ['/volunteer/notifications', 'notifications', Bell, 'notifications'],
    ['/volunteer/account', 'account', Settings, 'account']
  ],
  beneficiary: [
    ['/beneficiary', 'dashboard', LayoutDashboard, 'dashboard'],
    ['/beneficiary/records', 'myRecords', HeartHandshake, 'records'],
    ['/beneficiary/notifications', 'notifications', Bell, 'notifications'],
    ['/beneficiary/account', 'account', Settings, 'account']
  ],
  government: [
    ['/government', 'dashboard', LayoutDashboard, 'dashboard'],
    ['/government/projects', 'projects', FolderKanban, 'tipProjects'],
    ['/government/reports', 'reports', FileBarChart, 'reports'],
    ['/government/organizations', 'organizations', Building2, 'tipOrgs'],
    ['/government/notifications', 'notifications', Bell, 'notifications'],
    ['/government/account', 'account', Settings, 'account']
  ]
};

function Shell({ portal, children }) {
  const { t, n, locale } = useI18n();
  const { user, org, provider, logout } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const menuTipSide = locale === 'ar' ? 'left' : 'right';
  const home = portal === 'org' ? '/app' : `/${portal}`;
  const navItems = (NAV[portal] || []).map((entry) => {
    if (portal !== 'org') return entry;
    if (entry.items) {
      const items = entry.items.filter(([to]) => canAccess(user, to === '/app' ? 'dashboard' : permissionForAppPath(to)));
      return items.length ? { ...entry, items } : null;
    }
    return canAccess(user, entry[0] === '/app' ? 'dashboard' : permissionForAppPath(entry[0])) ? entry : null;
  }).filter(Boolean);
  return (
    <div className="shell">
      {open && <button className="sidebar-backdrop" aria-label={t('close')} onClick={() => setOpen(false)} />}
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="row" style={{ marginBottom: 18 }}><Leaf /><b>{t('brand')}</b></div>
        <div className="small" style={{ opacity: .75, marginBottom: 12 }}>{portal === 'provider' && provider ? n(provider.name_ar, provider.name_en) : org ? n(org.name_ar, org.name_en) : user?.role}</div>
        {navItems.map((entry) => {
          const renderItem = ([to, key, Icon, tip]) => (
            <Tip key={to} text={t(tip)} side={menuTipSide}>
              <NavLink to={to} end={to === home} onClick={() => setOpen(false)} className="sidebar-link">
                <Icon size={16} />{t(key)}
              </NavLink>
            </Tip>
          );
          if (entry.items) {
            return (
              <div className="sidebar-group" key={entry.key}>
                <p className="group">{n(entry.ar, entry.en)}</p>
                {entry.items.map(renderItem)}
              </div>
            );
          }
          return renderItem(entry);
        })}
      </aside>
      <div className="workspace">
        <div className="flag" />
        <div className="topbar between">
          <div className="row">
            <Tip text={t('menu')} side="bottom">
              <button className="icon-btn mobile-toggle" onClick={() => setOpen(!open)}><Menu size={16} /></button>
            </Tip>
            <div>
              <b>{user?.first_name} {user?.last_name}</b>
              <div className="small muted">{portal === 'org' ? t('clientPortal') : portal === 'provider' ? t('providerPortal') : portal === 'admin' ? t('platformAdmin') : t('dashboard')}</div>
            </div>
          </div>
          <div className="row">
            <NotificationBell home={home} />
            <LangThemeControls />
            <button className="btn secondary" type="button" onClick={() => { logout(); nav('/'); }}>
              <LogOut size={16} />{t('logout')}
            </button>
          </div>
        </div>
        <div className="content"><PageFrame>{children}</PageFrame></div>
      </div>
    </div>
  );
}

const KPI_META = {
  projects: ['projects', FolderKanban, 'tipProjects'],
  tenders: ['tenders', Gavel, 'tipTenders'],
  contracts: ['contracts', FileText, 'tipContracts'],
  volunteers: ['volunteers', Users, 'tipVolunteers'],
  beneficiaries: ['beneficiaries', HeartHandshake, 'tipBeneficiaries'],
  trees: ['trees', Trees, 'tipTrees'],
  organizations: ['organizations', Building2, 'tipOrgs'],
  users: ['users', Users, 'tipUsers'],
  providers_pending: ['pendingVerify', Shield, 'tipPending'],
  tenders_open: ['openTenders', Gavel, 'tipTenders'],
  inbox_new: ['newInbox', Inbox, 'newInbox'],
  opportunities: ['tenders', Gavel, 'tipTenders'],
  bids: ['bids', FileText, 'bids'],
  open_tenders: ['openTenders', Gavel, 'tipTenders'],
  invoices: ['invoices', Wallet, 'invoices'],
  tasks: ['tasks', CheckSquare, 'myWork'],
  hours: ['hours', Users, 'hours'],
  logs: ['logs', CheckSquare, 'hoursHistory'],
  pending: ['pendingHours', Bell, 'pendingHours'],
  records: ['records', HeartHandshake, 'records'],
  consented: ['consented', Shield, 'consent'],
  approved_reports: ['approved_reports', FileBarChart, 'reports'],
  partners: ['partners', Handshake, 'partners'],
  interests: ['volunteerInterests', Briefcase, 'volunteerOpportunities'],
  granted: ['grantedWork', CheckSquare, 'volunteerWork'],
  recognitions: ['recognition', Award, 'recognition']
};

function Dashboard({ portal }) {
  const { n, t } = useI18n();
  const { user, org, provider } = useAuth();
  const { data, loading } = useLoad(() => get(portal === 'government' ? '/api/government/overview' : '/api/dashboard'), [portal]);
  if (loading || !data) return <Skeleton rows={4} />;
  const entries = Object.entries(data).filter(([, v]) => typeof v !== 'object');
  const firm = portal === 'provider' ? (provider || data.provider) : org;
  return (
    <>
      <div className="card welcome">
        <div className="row"><Sparkles size={18} /><span>{portal === 'org' ? t('clientPortal') : portal === 'provider' ? t('providerPortal') : t(portal === 'government' ? 'nationalOverview' : 'dashboard')}</span></div>
        <h1>{t('welcome')} {user?.first_name}</h1>
        <p>{firm ? n(firm.name_ar, firm.name_en) : ''} · {n('تابع العمل والأثر من مكان واحد.', 'Track delivery and impact in one place.')}</p>
      </div>
      {(portal === 'org' || portal === 'admin') && (
        <div className="workflow stagger">
          {[t('planProject'), t('runTender'), t('deliver'), t('measure')].map((label, i) => (
            <div className="step" key={label}><b>0{i + 1}</b><span className="muted">{label}</span></div>
          ))}
        </div>
      )}
      <Head title={portal === 'government' ? t('nationalOverview') : t('dashboard')} />
      <div className="grid grid-4 kpi-keep-2 stagger">
        {entries.map(([k, v]) => {
          const meta = KPI_META[k] || [k, LayoutDashboard, k];
          const Icon = meta[1];
          return (
            <Tip key={k} text={t(meta[2])} block>
              <div className="card kpi lift" style={{ width: '100%' }}>
                <div className="icon-wrap"><Icon size={18} /></div>
                <div className="stat"><b>{v}</b><span className="muted">{t(meta[0])}</span></div>
              </div>
            </Tip>
          );
        })}
      </div>
      {data.provider && (
        <div className="card" style={{ marginTop: 16 }}>
          <h3>{n(data.provider.name_ar, data.provider.name_en)}</h3>
          <Status value={data.provider.verification_status} />
        </div>
      )}
    </>
  );
}

function TablePage({ title, path, columns, create }) {
  const { t } = useI18n();
  const { data, reload, error, loading } = useLoad(() => get(path), [path]);
  const [form, setForm] = useState({});
  async function submit(e) {
    e.preventDefault();
    await post(create.path, form);
    setForm({});
    reload();
  }
  return (
    <>
      <Head title={title} />
      {error && <div className="alert">{error}</div>}
      {create && (
        <form className="card" onSubmit={submit} style={{ marginBottom: 16 }}>
          <div className="grid grid-3">
            {create.fields.map((f) => (
              <Field key={f.key} label={t(f.label)}>
                <input value={form[f.key] || ''} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
              </Field>
            ))}
          </div>
          <button className="btn">{t('create')}</button>
        </form>
      )}
      <DirectoryView
        storageKey={`gi_table_${path}`}
        loading={loading}
        rows={data || []}
        emptyText={t('empty')}
        columns={columns}
      />
    </>
  );
}

function PlantingBoard() {
  const { n, t } = useI18n();
  const { data, loading } = useLoad(() => get('/api/planting'), []);
  if (loading || !data) return <Skeleton rows={4} />;
  const survival = data.totals.planted ? Math.round((data.totals.surviving / data.totals.planted) * 100) : 0;
  return (
    <>
      <Head title={t('planting')} hint={t('tipTrees')} />
      <div className="grid grid-4 kpi-keep-2 stagger">
        <div className="card kpi"><div className="stat"><b>{data.totals.planned}</b><span className="muted">{t('planned')}</span></div></div>
        <div className="card kpi"><div className="stat"><b>{data.totals.planted}</b><span className="muted">{t('planted')}</span></div></div>
        <div className="card kpi"><div className="stat"><b>{survival}%</b><span className="muted">{t('survival')}</span></div></div>
        <div className="card kpi"><div className="stat"><b>{data.totals.carbon.toFixed(1)}</b><span className="muted">{t('carbon')} tCO₂e</span></div></div>
      </div>
      <div style={{ marginTop: 16 }}>
        <DirectoryView
          storageKey="gi_planting_view"
          rows={data.rows || []}
          emptyText={t('empty')}
          columns={[
            { key: 'project', label: t('projects'), render: (l) => n(l.project_ar, l.project_en) },
            { key: 'species', label: t('species'), render: (l) => n(l.name_ar, l.name_en) },
            { key: 'planned_qty', label: t('planned') },
            { key: 'planted_qty', label: t('planted') },
            { key: 'surviving_qty', label: t('surviving') }
          ]}
        />
      </div>
    </>
  );
}

function taskDay(value) {
  if (!value) return '—';
  const raw = String(value);
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return raw.slice(0, 10);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function todayDay() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function taskDueState(task) {
  if (!task || ['done', 'cancelled'].includes(task.status)) return '';
  const due = taskDay(task.end_date || task.due_date);
  if (due === '—') return '';
  if (due < todayDay()) return 'overdue';
  if (due === todayDay()) return 'dueToday';
  return '';
}

function canCompleteProject(project) {
  return Boolean(project)
    && ['active', 'on_hold'].includes(project.status)
    && (!project.approval_status || project.approval_status === 'approved');
}

function Projects({ plantingOnly = false, basePath = '/app', canCreate = true, canComplete = canCreate }) {
  const { n, t } = useI18n();
  const nav = useNavigate();
  const toast = useToast();
  const { data, reload, loading } = useLoad(() => get('/api/projects'), []);
  const [completeTarget, setCompleteTarget] = useState(null);
  const [completeDetail, setCompleteDetail] = useState(null);
  const [completeBusy, setCompleteBusy] = useState(false);
  async function openComplete(project) {
    const detail = await get(`/api/projects/${project.id}`);
    setCompleteTarget(project);
    setCompleteDetail(detail);
  }
  async function confirmComplete() {
    if (!completeTarget) return;
    setCompleteBusy(true);
    try {
      await post(`/api/projects/${completeTarget.id}/complete`, {});
      toast(t('toastProjectCompleted'));
      setCompleteTarget(null);
      setCompleteDetail(null);
      reload();
    } catch (err) {
      toast(err.message, 'err');
    } finally {
      setCompleteBusy(false);
    }
  }
  async function askProvider() {
    if (!completeTarget) return;
    setCompleteBusy(true);
    try {
      await post(`/api/projects/${completeTarget.id}/ask-provider-complete`, {});
      toast(t('toastProviderAsked'));
      setCompleteTarget(null);
      setCompleteDetail(null);
    } catch (err) {
      toast(err.message, 'err');
    } finally {
      setCompleteBusy(false);
    }
  }
  const [q, setQ] = useState('');
  const [view, setView] = useState(() => localStorage.getItem('gi_org_project_view') || 'grid');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(() => ((localStorage.getItem('gi_org_project_view') || 'grid') === 'grid' ? 9 : 10));
  const rows = (data || []).filter((p) => `${p.code || ''} ${p.name_ar || ''} ${p.name_en || ''} ${p.city || ''}`.toLowerCase().includes(q.toLowerCase()));
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageRows = rows.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  function changeView(next) {
    setView(next);
    localStorage.setItem('gi_org_project_view', next);
    setPageSize(next === 'grid' ? 9 : 10);
    setPage(1);
  }
  return (
    <>
      <Head title={plantingOnly ? t('planting') : (basePath === '/partner' ? t('sharedProjects') : t('projects'))} hint={plantingOnly ? t('tipTrees') : t('tipProjects')} />
      {!plantingOnly && canCreate && (
        <div className="row" style={{ marginBottom: 16 }}>
          <button className="btn" type="button" onClick={() => nav(`${basePath}/projects/new`)}>+ {t('newProject')}</button>
        </div>
      )}
      <div className="admin-toolbar org-toolbar">
        <Field label={t('search')}>
          <input className="search" placeholder={t('search')} value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        </Field>
        <div className="view-toggle" role="group" aria-label={t('viewMode')}>
          <button type="button" className={view === 'list' ? 'is-active' : ''} aria-pressed={view === 'list'} onClick={() => changeView('list')}>{t('listView')}</button>
          <button type="button" className={view === 'grid' ? 'is-active' : ''} aria-pressed={view === 'grid'} onClick={() => changeView('grid')}>{t('gridView')}</button>
        </div>
      </div>
      {loading ? <Skeleton /> : !rows.length ? <Empty text={t('empty')} /> : view === 'grid' ? (
        <div className="org-grid">
          {pageRows.map((p) => (
            <article className="card org-card compact is-clickable" key={p.id} onClick={() => nav(`${basePath}/projects/${p.id}`)}>
              <div className="between org-card-head">
                <div>
                  <h3>{n(p.name_ar, p.name_en)}</h3>
                  <p className="muted small">{p.program_code ? `${p.program_code} · ` : ''}{p.city || '—'} · {money(p.budget_sar)}</p>
                </div>
                <Status value={p.approval_status === 'pending' ? 'pending' : p.status} />
              </div>
              {p.approval_status && p.approval_status !== 'approved' && <Status value={p.approval_status} />}
              <div className="admin-actions" onClick={(e) => e.stopPropagation()}>
                <button className="btn secondary" onClick={() => nav(`${basePath}/projects/${p.id}`)}>{t('viewDetail')}</button>
                {canComplete && canCompleteProject(p) && <button className="btn" type="button" onClick={() => openComplete(p).catch((err) => toast(err.message, 'err'))}>{t('completeProject')}</button>}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="card table-wrap approval-table">
          <table>
            <thead><tr><th>{t('code')}</th><th>{t('name')}</th><th>{t('program')}</th><th>{t('status')}</th><th>{t('approval')}</th><th>{t('budget')}</th><th>{t('actions')}</th></tr></thead>
            <tbody>{pageRows.map((p) => (
              <tr key={p.id} onClick={() => nav(`${basePath}/projects/${p.id}`)} style={{ cursor: 'pointer' }}>
                <td>{p.code || '—'}</td>
                <td>{n(p.name_ar, p.name_en)}</td>
                <td>{p.program_code || '—'}</td>
                <td><Status value={p.status} /></td>
                <td><Status value={p.approval_status || 'approved'} /></td>
                <td>{money(p.budget_sar)}</td>
                <td onClick={(e) => e.stopPropagation()}>
                  <div className="admin-actions">
                    <button className="btn secondary" onClick={() => nav(`${basePath}/projects/${p.id}`)}>{t('viewDetail')}</button>
                    {canComplete && canCompleteProject(p) && <button className="btn" type="button" onClick={() => openComplete(p).catch((err) => toast(err.message, 'err'))}>{t('completeProject')}</button>}
                  </div>
                </td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      {!loading && rows.length > 0 && (
        <Pagination
          page={currentPage}
          pageSize={pageSize}
          total={rows.length}
          onPageChange={setPage}
          pageSizeOptions={view === 'grid' ? [6, 9, 12] : [10, 20, 50]}
          onPageSizeChange={(next) => { setPageSize(next); setPage(1); }}
        />
      )}
      {completeTarget && (
        <CompleteProjectDialog
          project={completeTarget}
          detail={completeDetail}
          busy={completeBusy}
          onClose={() => { setCompleteTarget(null); setCompleteDetail(null); }}
          onConfirm={confirmComplete}
          onAskProvider={askProvider}
        />
      )}
    </>
  );
}

function taskDetailPath(pathname, taskId) {
  if (pathname.startsWith('/admin')) return `/admin/my-work/${taskId}`;
  if (pathname.startsWith('/app')) return `/app/my-work/${taskId}`;
  if (pathname.startsWith('/provider')) return `/provider/my-work/${taskId}`;
  return null;
}

function ProjectVolunteerCard({ project, opportunities, onChanged }) {
  const { n, t } = useI18n();
  const { user } = useAuth();
  const toast = useToast();
  const mine = useLoad(() => (['org_admin', 'org_member', 'volunteer'].includes(user?.role) ? get('/api/volunteer/opportunities') : Promise.resolve([])), [user?.role, project?.id]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const open = (opportunities || []).find((row) => row.status === 'open') || (opportunities || [])[0] || null;
  const myInterest = (mine.data || []).find((row) => row.id === open?.id)?.interest || null;
  const canParticipate = ['org_admin', 'org_member', 'volunteer'].includes(user?.role);
  const canOpen = ['org_admin', 'org_member', 'super_admin'].includes(user?.role) && project?.status !== 'completed';
  async function participate(e) {
    e.preventDefault();
    if (!open) return;
    setBusy(true);
    try {
      await post(`/api/volunteer/opportunities/${open.id}/interest`, { message });
      toast(t('volunteerInterestSent'));
      setMessage('');
      mine.reload();
      onChanged?.();
    } catch (err) {
      toast(err.message, 'err');
    } finally {
      setBusy(false);
    }
  }
  async function openWork() {
    setBusy(true);
    try {
      await post('/api/volunteers/opportunities', {
        project_id: project.id,
        title_ar: `تطوع في ${project.name_ar || 'المشروع'}`,
        title_en: `Volunteer on ${project.name_en || project.name_ar || 'this project'}`,
        description: t('volunteerMeaning'),
        region: project.city || '',
        required_volunteers: 12,
        required_skills: ''
      });
      toast(t('toastOpportunityCreated'));
      onChanged?.();
    } catch (err) {
      toast(err.message, 'err');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <h3>{t('publicVolunteers')}</h3>
      <p className="muted">{t('volunteerMeaning')}</p>
      {!open && <p className="muted">{project?.status === 'completed' ? t('volunteerClosed') : t('empty')}</p>}
      {open && (
        <>
          <div className="detail-grid">
            <div><span className="muted small">{t('volunteerOpportunities')}</span><b>{n(open.title_ar, open.title_en)}</b></div>
            <div><span className="muted small">{t('volunteersNeeded')}</span><b>{open.required_volunteers || 0}</b></div>
            <div><span className="muted small">{t('volunteerInterestCount')}</span><b>{open.interest_count || 0}</b></div>
            <div><span className="muted small">{t('status')}</span><b><Status value={open.status} /></b></div>
          </div>
          {myInterest && <p style={{ marginTop: 12 }}>{t('volunteerInterestCount')}: <Status value={myInterest.status} /></p>}
          {canParticipate && open.status === 'open' && !myInterest && (
            <form className="grid" style={{ marginTop: 16 }} onSubmit={participate}>
              <Field label={n('رسالة المشاركة', 'Participation message')}><textarea value={message} onChange={(e) => setMessage(e.target.value)} /></Field>
              <button className="btn" disabled={busy}>{t('participateVolunteer')}</button>
            </form>
          )}
          {canParticipate && <p style={{ marginTop: 12 }}><Link to="/app/volunteer-work">{t('volunteerWork')}</Link></p>}
        </>
      )}
      {!open && canOpen && (
        <button className="btn" type="button" disabled={busy} onClick={openWork} style={{ marginTop: 12 }}>{t('openVolunteerWork')}</button>
      )}
    </div>
  );
}

function ProjectDetail({ readOnly = false, delivery = false }) {
  const { id } = useParams();
  const { n, t, statusLabel } = useI18n();
  const nav = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const { user } = useAuth();
  const { data, reload, loading } = useLoad(() => get(`/api/projects/${id}`), [id]);
  const plants = useLoad(() => get('/api/plants'), []);
  const library = useLoad(() => get('/api/indicators'), []);
  const [tab, setTab] = useState('overview');
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [taskForm, setTaskForm] = useState({ title: '', district: '', start_date: '', end_date: '', description: '', owner_role: 'provider' });
  const [taskOpen, setTaskOpen] = useState(false);
  const [taskFilter, setTaskFilter] = useState('all');
  const [milestoneFilter, setMilestoneFilter] = useState('all');
  const [deliverTarget, setDeliverTarget] = useState(null);
  const [deliverForm, setDeliverForm] = useState({ note: '', file: null });
  const [returnTarget, setReturnTarget] = useState(null);
  const [returnReason, setReturnReason] = useState('');
  const [milestoneOpen, setMilestoneOpen] = useState(false);
  const [milestoneForm, setMilestoneForm] = useState({ title_ar: '', title_en: '', description: '', start_date: '', end_date: '', amount_sar: '' });
  const [completeOpen, setCompleteOpen] = useState(false);
  const [completeBusy, setCompleteBusy] = useState(false);
  const [evidenceForm, setEvidenceForm] = useState({ title: '', notes: '', milestone_id: '', file: null });
  const [tender, setTender] = useState({ title_ar: '', title_en: '', budget_sar: '', deadline: '2027-02-01', visibility: 'public' });
  const [plantingDialog, setPlantingDialog] = useState(null);
  const [indicatorId, setIndicatorId] = useState('ind_01');
  const [indicatorOpen, setIndicatorOpen] = useState(false);
  const [indicatorForm, setIndicatorForm] = useState({ indicator_id: '', baseline: '0', target: '', current_value: '0', notes: '' });
  const [readingTarget, setReadingTarget] = useState(null);
  const [readingForm, setReadingForm] = useState({ value: '', notes: '' });
  if (loading || !data) return <Skeleton rows={4} />;
  const p = data.project;
  const planted = data.planting.reduce((s, l) => s + Number(l.planted_qty || 0), 0);
  const planned = data.planting.reduce((s, l) => s + Number(l.planned_qty || 0), 0) || 1;
  const plantRows = plants.data || [];
  const habitatLabel = (code) => (code ? (t(`habitat_${code}`) === `habitat_${code}` ? code : t(`habitat_${code}`)) : '—');
  function habitatsFor(plantId) {
    const plant = plantRows.find((item) => item.id === plantId);
    const habitats = Array.isArray(plant?.habitats_json) ? plant.habitats_json : [];
    return habitats.length ? habitats : ['urban', 'greenbelt', 'rangeland', 'sand', 'wadi', 'coastal', 'mountain', 'sabkha'];
  }
  function openPlantingDialog(line) {
    const plantId = line?.plant_id || plantRows[0]?.id || '';
    const habitats = habitatsFor(plantId);
    setPlantingDialog({
      id: line?.id || '',
      plant_id: plantId,
      planned_qty: line ? String(line.planned_qty ?? '') : '100',
      planted_qty: line ? String(line.planted_qty ?? 0) : '0',
      surviving_qty: line ? String(line.surviving_qty ?? 0) : '0',
      habitat: line?.habitat || habitats[0] || '',
      notes: line?.notes || ''
    });
  }
  async function savePlanting(e) {
    e.preventDefault();
    if (!plantingDialog?.plant_id || !Number(plantingDialog.planned_qty)) return toast(t('wizardRequired'), 'err');
    if (Number(plantingDialog.surviving_qty || 0) > Number(plantingDialog.planted_qty || 0)) return toast(t('plantingQtyInvalid'), 'err');
    const payload = {
      plant_id: plantingDialog.plant_id,
      planned_qty: Number(plantingDialog.planned_qty),
      planted_qty: Number(plantingDialog.planted_qty || 0),
      surviving_qty: Number(plantingDialog.surviving_qty || 0),
      habitat: plantingDialog.habitat,
      notes: plantingDialog.notes
    };
    if (plantingDialog.id) await patch(`/api/planting/${plantingDialog.id}`, payload);
    else await post(`/api/projects/${id}/planting`, payload);
    toast(t('toastPlantingSaved'));
    setPlantingDialog(null);
    reload();
  }
  async function postTender(e) {
    e.preventDefault();
    await post(`/api/projects/${id}/tenders`, tender);
    toast(t('toastTenderPosted'));
    reload();
  }
  const portalRoot = location.pathname.startsWith('/admin') ? '/admin' : location.pathname.startsWith('/provider') ? '/provider' : '/app';
  const tenderRoot = portalRoot === '/provider' ? '/provider/opportunities' : `${portalRoot}/tenders`;
  const visibleTenders = (data.tenders || []).filter((td) => td.status !== 'cancelled');
  const awardedTender = visibleTenders.some((td) => td.status === 'awarded' || td.awarded_bid_id);
  const tabs = [
    ['overview', t('overview')],
    ['tasks', t('tasks')],
    ['milestones', t('milestones')],
    ['planting', t('planting')],
    ['indicators', t('indicators')],
    ['evidence', t('evidence')]
  ];
  const canManageWork = !readOnly;
  const canAddEvidence = user?.role === 'provider' || user?.role === 'super_admin';
  async function confirmComplete() {
    setCompleteBusy(true);
    try {
      await post(`/api/projects/${p.id}/complete`, {});
      toast(t('toastProjectCompleted'));
      setCompleteOpen(false);
      reload();
    } catch (err) {
      toast(err.message, 'err');
    } finally {
      setCompleteBusy(false);
    }
  }
  async function askProvider() {
    setCompleteBusy(true);
    try {
      await post(`/api/projects/${p.id}/ask-provider-complete`, {});
      toast(t('toastProviderAsked'));
      setCompleteOpen(false);
    } catch (err) {
      toast(err.message, 'err');
    } finally {
      setCompleteBusy(false);
    }
  }
  async function saveTask(e) {
    e.preventDefault();
    try {
      await post(`/api/projects/${id}/tasks`, taskForm);
      toast(t('toastTaskCreated'));
      setTaskForm({ title: '', district: p.city || '', start_date: '', end_date: '', description: '', owner_role: 'provider' });
      setTaskOpen(false);
      reload();
    } catch (err) { toast(err.message, 'err'); }
  }
  async function saveIndicator(e) {
    e.preventDefault();
    if (!indicatorForm.indicator_id || !Number(indicatorForm.target)) return toast(t('wizardRequired'), 'err');
    try {
      await post(`/api/projects/${id}/indicators`, {
        indicator_id: indicatorForm.indicator_id,
        baseline: Number(indicatorForm.baseline || 0),
        target: Number(indicatorForm.target),
        current_value: Number(indicatorForm.current_value || 0),
        notes: indicatorForm.notes
      });
      toast(t('toastIndicatorAdded'));
      setIndicatorOpen(false);
      reload();
    } catch (err) { toast(err.message, 'err'); }
  }
  async function saveReading(e) {
    e.preventDefault();
    if (!readingTarget || readingForm.value === '') return toast(t('wizardRequired'), 'err');
    try {
      await post(`/api/project-indicators/${readingTarget.id}/readings`, { value: Number(readingForm.value), notes: readingForm.notes });
      toast(t('toastReadingSaved'));
      setReadingTarget(null);
      reload();
    } catch (err) { toast(err.message, 'err'); }
  }
  async function saveMilestone(e) {
    e.preventDefault();
    try {
      await post(`/api/projects/${id}/milestones`, { ...milestoneForm, due_date: milestoneForm.end_date });
      toast(t('toastMilestoneCreated'));
      setMilestoneForm({ title_ar: '', title_en: '', description: '', start_date: '', end_date: '', amount_sar: '' });
      setMilestoneOpen(false);
      reload();
    } catch (err) { toast(err.message, 'err'); }
  }
  async function updateTaskStatus(task, status) {
    try {
      await patch(`/api/tasks/${task.id}`, { status });
      toast(status === 'done' ? t('toastTaskCompleted') : t('toastTaskUpdated'));
      reload();
    } catch (err) { toast(err.message, 'err'); }
  }
  const visibleMilestones = (data.milestones || []).filter((item) => {
    if (milestoneFilter === 'all') return true;
    if (milestoneFilter === 'overdue') {
      const due = taskDay(item.due_date);
      return due !== '—' && due < todayDay() && !['accepted', 'invoiced', 'paid'].includes(item.status);
    }
    if (milestoneFilter === 'open') return ['pending', 'returned'].includes(item.status);
    return item.status === milestoneFilter;
  });
  const canDeliverMilestone = user?.role === 'provider' || user?.role === 'super_admin';
  const canReviewMilestone = ['org_admin', 'org_member', 'super_admin'].includes(user?.role);
  async function submitMilestoneDelivery(e) {
    e.preventDefault();
    if (!deliverTarget) return;
    if (!String(deliverForm.note || '').trim()) return toast(t('deliveryNote'), 'err');
    if (!deliverForm.file) return toast(t('photoRequired'), 'err');
    const contract = (data.contracts || []).find((row) => row.id === deliverTarget.contract_id);
    if (contract && contract.status !== 'active') return toast(t('acceptContractFirst'), 'err');
    try {
      if (deliverForm.file) {
        const body = new FormData();
        body.append('project_id', p.id);
        body.append('milestone_id', deliverTarget.id);
        body.append('title', deliverTarget.title_en || deliverTarget.title_ar || t('deliverMilestone'));
        body.append('notes', deliverForm.note);
        body.append('kind', 'photo');
        body.append('file', deliverForm.file);
        await post('/api/evidence', body);
      }
      if (deliverTarget.contract_id) {
        await post(`/api/contracts/${deliverTarget.contract_id}/milestones/${deliverTarget.id}/submit`, { note: deliverForm.note });
      } else {
        await post(`/api/milestones/${deliverTarget.id}/submit`, { note: deliverForm.note });
      }
      toast(t('toastMilestoneDelivered'));
      setDeliverTarget(null);
      setDeliverForm({ note: '', file: null });
      reload();
    } catch (err) { toast(err.message, 'err'); }
  }
  async function acceptMilestone(item) {
    try {
      if (item.contract_id) await post(`/api/contracts/${item.contract_id}/milestones/${item.id}/accept`, {});
      else await post(`/api/milestones/${item.id}/accept`, {});
      toast(t('toastMilestoneAccepted'));
      reload();
    } catch (err) { toast(err.message, 'err'); }
  }
  async function returnMilestone(e) {
    e.preventDefault();
    if (!returnTarget || !returnReason.trim()) return;
    try {
      if (returnTarget.contract_id) await post(`/api/contracts/${returnTarget.contract_id}/milestones/${returnTarget.id}/reject`, { reason: returnReason.trim() });
      else await post(`/api/milestones/${returnTarget.id}/return`, { reason: returnReason.trim() });
      toast(t('toastMilestoneReturned'));
      setReturnTarget(null);
      setReturnReason('');
      reload();
    } catch (err) { toast(err.message, 'err'); }
  }
  const visibleTasks = (data.tasks || []).filter((task) => task.status !== 'cancelled').filter((task) => {
    if (taskFilter === 'all') return true;
    if (taskFilter === 'overdue') return taskDueState(task) === 'overdue';
    if (taskFilter === 'todo') return task.status === 'open';
    return task.status === taskFilter;
  });
  async function saveEvidence(e) {
    e.preventDefault();
    if (!evidenceForm.file) return toast(t('photoRequired'), 'err');
    const body = new FormData();
    body.append('project_id', p.id);
    body.append('title', evidenceForm.title);
    body.append('notes', evidenceForm.notes);
    body.append('kind', 'photo');
    if (evidenceForm.milestone_id) body.append('milestone_id', evidenceForm.milestone_id);
    body.append('file', evidenceForm.file);
    try {
      await post('/api/evidence', body);
      toast(t('toastEvidenceSent'));
      setEvidenceForm({ title: '', notes: '', milestone_id: '', file: null });
      reload();
    } catch (err) { toast(err.message, 'err'); }
  }
  return (
    <>
      <Head
        title={n(p.name_ar, p.name_en)}
        hint={n(p.summary_ar, p.summary_en)}
        action={!readOnly && canCompleteProject(p) ? (
          <button className="btn" type="button" onClick={() => setCompleteOpen(true)}>{t('completeProject')}</button>
        ) : null}
      />
      {p.approval_status && p.approval_status !== 'approved' && (
        <div className="card" style={{ marginBottom: 16 }}>
          <Status value={p.approval_status} />
          <p style={{ marginTop: 8 }}>{t('awaitingProjectApproval')}</p>
          {p.review_note && <p className="muted">{p.review_note}</p>}
          {isPlatformUser(user) && p.approval_status === 'pending' && (
            <div className="row" style={{ marginTop: 12 }}>
              <button className="btn" onClick={async () => {
                try {
                  await post(`/api/admin/projects/${p.id}/approve`, {});
                  toast(t('toastProjectApproved'));
                  reload();
                } catch (err) { toast(err.message, 'err'); }
              }}>{t('approve')}</button>
              <button className="btn danger" onClick={() => { setRejectReason(''); setRejectOpen(true); }}>{t('reject')}</button>
              <button className="btn secondary" onClick={() => { setRejectReason(''); setRejectOpen('cancel'); }}>{t('cancelProject')}</button>
              <button className="btn secondary" onClick={() => { setRejectReason(''); setRejectOpen('disapprove'); }}>{t('disapproveProject')}</button>
            </div>
          )}
          {data.kpi_coverage?.missing && (
            <p className="muted" style={{ marginTop: 8 }}>{t('kpiMissing')}</p>
          )}
        </div>
      )}
      <div className="tabs">
        {tabs.map(([key, label]) => <button key={key} className={tab === key ? 'active' : ''} onClick={() => setTab(key)}>{label}</button>)}
      </div>
      {tab === 'overview' && (
        <>
        <div className="card" style={{ marginBottom: 16 }}>
          <h3>{t('wizard_basic')}</h3>
          <div className="detail-grid">
            <div><span className="muted small">{t('projectCode')}</span><b>{p.code || '—'}</b></div>
            <div><span className="muted small">{t('organisation')}</span><b>{n(p.org_name_ar, p.org_name_en) || '—'}</b></div>
            <div><span className="muted small">{t('program')}</span><b>{p.program_code ? `${p.program_code} — ${n(p.program_ar, p.program_en)}` : '—'}</b></div>
            {data.program_kpis?.items?.length ? <div><span className="muted small">{t('programKpiSet')}</span><b>v{data.program_kpis.version} · {data.program_kpis.items.length}</b></div> : null}
            <div><span className="muted small">{t('projectType')}</span><b>{n(p.project_type_ar, p.project_type_en) || '—'}</b></div>
            <div><span className="muted small">{t('nameArabic')}</span><b>{p.name_ar || '—'}</b></div>
            <div><span className="muted small">{t('nameEnglish')}</span><b>{p.name_en || '—'}</b></div>
            <div><span className="muted small">{t('status')}</span><b><Status value={p.status} /></b></div>
            <div><span className="muted small">{t('approval')}</span><b><Status value={p.approval_status || 'approved'} /></b></div>
          </div>
          {!readOnly && (!p.approval_status || p.approval_status === 'approved') && (
            <div className="row" style={{ marginTop: 16 }}>
              <select className="plain-input" value={p.status} onChange={async (e) => {
                const next = e.target.value;
                if (next === 'completed') {
                  setCompleteOpen(true);
                  return;
                }
                await patch(`/api/projects/${p.id}`, { status: next });
                reload();
              }}>
                <option value="active">{statusLabel('active')}</option>
                <option value="on_hold">{statusLabel('on_hold')}</option>
                <option value="completed">{statusLabel('completed')}</option>
              </select>
              {canCompleteProject(p) && <button className="btn" type="button" onClick={() => setCompleteOpen(true)}>{t('completeProject')}</button>}
            </div>
          )}
          <p style={{ marginTop: 16 }}>{n(p.summary_ar, p.summary_en) || p.description || '—'}</p>
        </div>
        {(data.project_kpis || []).length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <ProjectKpiList kpis={data.project_kpis} />
          </div>
        )}
        <ProjectVolunteerCard project={p} opportunities={data.volunteer_opportunities || []} onChanged={reload} />
        <div className="grid grid-2 stagger" style={{ marginBottom: 16 }}>
          <div className="card">
            <h3>{t('wizard_strategic')}</h3>
            <div className="detail-grid">
              <div><span className="muted small">{t('strategicObjective')}</span><b>{p.strategic_objective || '—'}</b></div>
              <div><span className="muted small">{t('impactDimensions')}</span><b>{(p.impact_dimension_items || []).map((item) => n(item.name_ar, item.name_en)).join('، ') || '—'}</b></div>
              <div><span className="muted small">{t('region')}</span><b>{n(p.region_ar, p.region_en) || '—'}</b></div>
              <div><span className="muted small">{t('city')}</span><b>{p.city || '—'}</b></div>
            </div>
          </div>
          <div className="card">
            <h3>{t('wizard_timeline')}</h3>
            <div className="detail-grid">
              <div><span className="muted small">{t('startDate')}</span><b>{p.start_date || '—'}</b></div>
              <div><span className="muted small">{t('endDate')}</span><b>{p.end_date || '—'}</b></div>
              <div><span className="muted small">{t('progressMode')}</span><b>{p.progress_mode === 'TASK_BASED' ? t('progressTaskBased') : t('progressManual')}</b></div>
            </div>
          </div>
          <div className="card">
            <h3>{t('wizard_management')}</h3>
            <div className="detail-grid">
              <div><span className="muted small">{t('manager')}</span><b>{[p.manager_first_name, p.manager_last_name].filter(Boolean).join(' ') || '—'}</b></div>
              <div><span className="muted small">{t('projectTeam')}</span><b>{(data.team || []).length}</b></div>
            </div>
            {(data.team || []).length > 0 && (
              <div className="detail-list">
                {(data.team || []).map((member) => (
                  <div className="between" key={member.id}>
                    <span>{member.first_name} {member.last_name}{member.project_role ? ` · ${member.project_role}` : ''}</span>
                    <span className="muted small">{member.allocation_percentage == null ? '—' : `${member.allocation_percentage}%`}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="card">
            <h3>{t('wizard_budget')}</h3>
            <p><b>{money(p.budget_sar)}</b></p>
            <div className="muted small">{t('trees')}</div>
            <div className="progress" style={{ marginTop: 8 }}><span style={{ width: `${Math.min(100, (planted / planned) * 100)}%` }} /></div>
          </div>
        </div>
        <div className="grid grid-2 stagger">
          <div className="card">
            <h3>{t('milestones')}</h3>
            {!(data.milestones || []).length && <p className="muted">{t('empty')}</p>}
            {data.milestones.map((m) => <div className="between" key={m.id} style={{ marginBottom: 8 }}><span>{n(m.title_ar, m.title_en)}<div className="muted small">{taskDay(m.start_date)} → {taskDay(m.due_date)}</div></span><Status value={m.status} /></div>)}
            {canManageWork && <button className="btn secondary" type="button" style={{ marginTop: 12 }} onClick={() => setMilestoneOpen(true)}>{t('addMilestone')}</button>}
          </div>
          <div className="card">
            <h3>{t('activities')}</h3>
            {(data.activities || []).map((a) => <div className="between" key={a.id}><span>{n(a.name_ar, a.name_en)}</span><Status value={a.status} /></div>)}
            {!readOnly && <form className="row" style={{ marginTop: 12 }} onSubmit={async (e) => { e.preventDefault(); const title = e.target.title.value; await post(`/api/projects/${id}/activities`, { name_ar: title, name_en: title }); reload(); }}>
              <input className="plain-input" name="title" placeholder={t('addActivity')} required />
              <button className="btn">{t('create')}</button>
            </form>}
          </div>
          <div className="card">
            <h3>{t('tasks')}</h3>
            {!(data.tasks || []).filter((task) => task.status !== 'cancelled').length && <p className="muted">{t('empty')}</p>}
            {(data.tasks || []).filter((task) => task.status !== 'cancelled').slice(0, 4).map((task) => {
              const href = taskDetailPath(location.pathname, task.id);
              return (
                <div className="between" key={task.id} style={href ? { cursor: 'pointer' } : undefined} onClick={() => href && nav(href)}>
                  {href ? <Link to={href} style={{ color: 'inherit', textDecoration: 'none' }} onClick={(e) => e.stopPropagation()}>{task.title}<div className="muted small">{task.district || '—'} · {taskDay(task.start_date)} → {taskDay(task.end_date || task.due_date)}</div></Link> : <span>{task.title}</span>}
                  <Status value={task.status} />
                </div>
              );
            })}
            <div className="row" style={{ marginTop: 12 }}>
              {(data.tasks || []).length > 0 && <button className="btn secondary" type="button" onClick={() => setTab('tasks')}>{t('tasks')}</button>}
              {canManageWork && <button className="btn" type="button" onClick={() => setTaskOpen(true)}>{t('addTask')}</button>}
            </div>
          </div>
        </div>
        </>
      )}
      {tab === 'tasks' && (
        <div className="card task-board">
          <div className="between" style={{ marginBottom: 12 }}>
            <div>
              <h3>{t('tasks')}</h3>
              <p className="muted small">{t('taskBoardHint')}</p>
            </div>
            {(canManageWork || delivery) && <button className="btn" type="button" onClick={() => setTaskOpen(true)}>{t('addTask')}</button>}
          </div>
          <div className="task-board-filters" role="tablist">
            {[['all', t('all')], ['todo', t('todo')], ['in_progress', statusLabel('in_progress')], ['done', statusLabel('done')], ['overdue', t('overdue')]].map(([key, label]) => (
              <button key={key} type="button" className={taskFilter === key ? 'active' : ''} onClick={() => setTaskFilter(key)}>{label}</button>
            ))}
          </div>
          {!visibleTasks.length ? <p className="muted">{t('empty')}</p> : (
            <div className="table-wrap">
              <table className="task-board-table">
                <thead>
                  <tr>
                    <th>{t('tasks')}</th>
                    <th>{t('assignee')}</th>
                    <th>{t('startDate')}</th>
                    <th>{t('due')}</th>
                    <th>{t('status')}</th>
                    <th>{t('actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleTasks.map((task) => {
                    const href = taskDetailPath(location.pathname, task.id);
                    const dueState = taskDueState(task);
                    const assignee = [task.first_name, task.last_name].filter(Boolean).join(' ') || (task.owner_role === 'provider' ? t('providerTask') : task.owner_role === 'org' ? t('organisationTask') : '—');
                    return (
                      <tr key={task.id} className={dueState ? `is-${dueState}` : ''} onClick={() => href && nav(href)}>
                        <td>
                          {href ? <Link to={href} onClick={(e) => e.stopPropagation()}>{task.title}</Link> : task.title}
                          <div className="muted small">{task.owner_role === 'provider' ? t('providerTask') : task.owner_role === 'org' ? t('organisationTask') : ''}{task.description ? ` · ${task.description}` : ''}</div>
                        </td>
                        <td>{assignee}</td>
                        <td dir="ltr">{taskDay(task.start_date)}</td>
                        <td dir="ltr">{taskDay(task.end_date || task.due_date)}{dueState ? ` · ${t(dueState)}` : ''}</td>
                        <td><Status value={dueState === 'overdue' ? 'overdue' : task.status} /></td>
                        <td onClick={(e) => e.stopPropagation()}>
                          <div className="admin-actions">
                            {task.status === 'open' && task.kind !== 'bid_review' && <button className="btn secondary" type="button" onClick={() => updateTaskStatus(task, 'in_progress')}>{t('markInProgress')}</button>}
                            {task.status !== 'done' && task.kind !== 'bid_review' && <button className="btn" type="button" onClick={() => updateTaskStatus(task, 'done')}>{t('completeTask')}</button>}
                            {task.status === 'done' && <button className="btn secondary" type="button" onClick={() => updateTaskStatus(task, 'open')}>{t('reopenTask')}</button>}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      {tab === 'milestones' && (
        <div className="card task-board">
          <div className="between" style={{ marginBottom: 12 }}>
            <div>
              <h3>{t('milestones')}</h3>
              <p className="muted small">{t('milestoneBoardHint')}</p>
            </div>
            {canManageWork && <button className="btn" type="button" onClick={() => setMilestoneOpen(true)}>{t('addMilestone')}</button>}
          </div>
          <div className="task-board-filters" role="tablist">
            {[['all', t('all')], ['open', t('todo')], ['submitted', statusLabel('submitted')], ['accepted', statusLabel('accepted')], ['overdue', t('overdue')]].map(([key, label]) => (
              <button key={key} type="button" className={milestoneFilter === key ? 'active' : ''} onClick={() => setMilestoneFilter(key)}>{label}</button>
            ))}
          </div>
          {!visibleMilestones.length ? <p className="muted">{t('empty')}</p> : (
            <div className="table-wrap">
              <table className="task-board-table">
                <thead>
                  <tr>
                    <th>{t('milestones')}</th>
                    <th>{t('startDate')}</th>
                    <th>{t('due')}</th>
                    <th>{t('amount')}</th>
                    <th>{t('evidence')}</th>
                    <th>{t('status')}</th>
                    <th>{t('actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleMilestones.map((item) => {
                    const due = taskDay(item.due_date);
                    const overdue = due !== '—' && due < todayDay() && !['accepted', 'invoiced', 'paid'].includes(item.status);
                    const photos = (data.evidence || []).filter((row) => row.milestone_id === item.id).length;
                    return (
                      <tr key={item.id} className={overdue ? 'is-overdue' : ''}>
                        <td>
                          <b>{n(item.title_ar, item.title_en)}</b>
                          <div className="muted small">{item.description || '—'}</div>
                          {item.submission_note && <div className="muted small">{item.submission_note}</div>}
                          {item.status === 'returned' && item.rejection_reason && <div className="small" style={{ color: 'var(--danger)' }}>{item.rejection_reason}</div>}
                        </td>
                        <td dir="ltr">{taskDay(item.start_date)}</td>
                        <td dir="ltr">{due}{overdue ? ` · ${t('overdue')}` : ''}</td>
                        <td dir="ltr">{money(item.amount_sar)}</td>
                        <td>{photos}</td>
                        <td><Status value={overdue ? 'overdue' : item.status} /></td>
                        <td>
                          <div className="admin-actions">
                            {canDeliverMilestone && ['pending', 'returned'].includes(item.status) && (
                              <button className="btn" type="button" onClick={() => { setDeliverTarget(item); setDeliverForm({ note: '', file: null }); }}>{t('deliverMilestone')}</button>
                            )}
                            {canReviewMilestone && item.status === 'submitted' && (
                              <>
                                <button className="btn" type="button" onClick={() => acceptMilestone(item)}>{t('acceptMilestone')}</button>
                                <button className="btn secondary" type="button" onClick={() => { setReturnTarget(item); setReturnReason(''); }}>{t('returnMilestone')}</button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      {tab === 'planting' && (
        <>
          {!readOnly && (
            <div className="row" style={{ marginBottom: 16, justifyContent: 'flex-end' }}>
              <button className="btn" type="button" onClick={() => openPlantingDialog()}>{t('addPlanting')}</button>
            </div>
          )}
          <DirectoryView
            storageKey="gi_project_planting_view"
            rows={data.planting || []}
            emptyText={t('empty')}
            columns={[
              { key: 'species', label: t('species'), render: (l) => n(l.name_ar, l.name_en) },
              { key: 'scientific', label: t('scientificName'), render: (l) => l.scientific || '—' },
              { key: 'planned_qty', label: t('planned') },
              { key: 'planted_qty', label: t('planted') },
              { key: 'surviving_qty', label: t('surviving') },
              { key: 'habitat', label: t('habitat'), render: (l) => habitatLabel(l.habitat) },
              { key: 'notes', label: t('notes'), render: (l) => l.notes || '—' },
              ...(!readOnly ? [{ key: 'actions', label: t('actions'), render: (l) => <button className="btn secondary" type="button" onClick={() => openPlantingDialog(l)}>{t('updateQty')}</button> }] : [])
            ]}
            renderCard={(l) => (
              <article className="card org-card compact" key={l.id}>
                <div className="between org-card-head">
                  <div>
                    <h3>{n(l.name_ar, l.name_en)}</h3>
                    <p className="muted small">{l.scientific || '—'}</p>
                  </div>
                </div>
                <div className="org-card-meta planting-card-meta">
                  <span>{t('planned')}: {l.planned_qty ?? 0}</span>
                  <span>{t('planted')}: {l.planted_qty ?? 0}</span>
                  <span>{t('surviving')}: {l.surviving_qty ?? 0}</span>
                  <span>{t('habitat')}: {habitatLabel(l.habitat)}</span>
                </div>
                {l.notes && <p className="muted small">{l.notes}</p>}
                {!readOnly && <div className="admin-actions"><button className="btn secondary" type="button" onClick={() => openPlantingDialog(l)}>{t('updateQty')}</button></div>}
              </article>
            )}
          />
          {plantingDialog && (
            <Modal title={plantingDialog.id ? t('editPlanting') : t('addPlanting')} onClose={() => setPlantingDialog(null)} wide>
              <form onSubmit={savePlanting}>
                <div className="grid grid-2">
                  <Field label={`${t('species')} *`}>
                    <select value={plantingDialog.plant_id} onChange={(e) => {
                      const plantId = e.target.value;
                      const habitats = habitatsFor(plantId);
                      setPlantingDialog({ ...plantingDialog, plant_id: plantId, habitat: habitats.includes(plantingDialog.habitat) ? plantingDialog.habitat : (habitats[0] || '') });
                    }} required>
                      <option value="">{t('noneOption')}</option>
                      {plantRows.map((pl) => <option key={pl.id} value={pl.id}>{n(pl.name_ar, pl.name_en)}</option>)}
                    </select>
                  </Field>
                  <Field label={t('scientificName')}>
                    <input value={plantRows.find((pl) => pl.id === plantingDialog.plant_id)?.scientific || ''} readOnly />
                  </Field>
                  <Field label={`${t('planned')} *`}><input type="number" min="1" dir="ltr" value={plantingDialog.planned_qty} onChange={(e) => setPlantingDialog({ ...plantingDialog, planned_qty: e.target.value })} required /></Field>
                  <Field label={t('planted')}><input type="number" min="0" dir="ltr" value={plantingDialog.planted_qty} onChange={(e) => setPlantingDialog({ ...plantingDialog, planted_qty: e.target.value })} /></Field>
                  <Field label={t('surviving')}><input type="number" min="0" dir="ltr" value={plantingDialog.surviving_qty} onChange={(e) => setPlantingDialog({ ...plantingDialog, surviving_qty: e.target.value })} /></Field>
                  <Field label={t('habitat')}>
                    <select value={plantingDialog.habitat} onChange={(e) => setPlantingDialog({ ...plantingDialog, habitat: e.target.value })}>
                      <option value="">{t('noneOption')}</option>
                      {habitatsFor(plantingDialog.plant_id).map((code) => <option key={code} value={code}>{habitatLabel(code)}</option>)}
                    </select>
                  </Field>
                </div>
                <Field label={t('notes')}><textarea value={plantingDialog.notes} onChange={(e) => setPlantingDialog({ ...plantingDialog, notes: e.target.value })} /></Field>
                <div className="row" style={{ marginTop: 12 }}>
                  <button className="btn">{t('save')}</button>
                  <button className="btn secondary" type="button" onClick={() => setPlantingDialog(null)}>{t('cancel')}</button>
                </div>
              </form>
            </Modal>
          )}
        </>
      )}
      {tab === 'indicators' && (
        <div className="card task-board">
          <div className="between" style={{ marginBottom: 12 }}>
            <div>
              <h3>{t('indicators')}</h3>
              <p className="muted small">{t('indicatorBoardHint')}</p>
            </div>
            <div className="row">
              {isPlatformUser(user) && (data.indicators || []).some((row) => (row.approval_status || 'approved') !== 'approved') && (
                <button className="btn" type="button" onClick={async () => {
                  try {
                    await post(`/api/admin/projects/${p.id}/kpis/approve-all`, {});
                    toast(t('toastKpisApproved'));
                    reload();
                  } catch (err) { toast(err.message, 'err'); }
                }}>{t('approveAllKpis')}</button>
              )}
              {!readOnly && <button className="btn" type="button" onClick={() => {
                const first = (library.data || []).find((ind) => !(data.indicators || []).some((row) => row.indicator_id === ind.id));
                setIndicatorForm({ indicator_id: first?.id || '', baseline: '0', target: '', current_value: '0', notes: '' });
                setIndicatorOpen(true);
              }}>{t('addIndicator')}</button>}
            </div>
          </div>
          {!(data.indicators || []).length ? <p className="muted">{t('empty')}</p> : (
            <div className="table-wrap">
              <table className="task-board-table">
                <thead>
                  <tr>
                    <th>{t('indicators')}</th>
                    <th>{t('kpiLevel')}</th>
                    <th>{t('unit')}</th>
                    <th>{t('kpiNational')}</th>
                    <th>{t('baseline')}</th>
                    <th>{t('target')}</th>
                    <th>{t('currentValue')}</th>
                    <th>{t('status')}</th>
                    {!readOnly && <th>{t('actions')}</th>}
                  </tr>
                </thead>
                <tbody>
                  {(data.indicators || []).map((item) => {
                    const pct = Math.min(100, Math.round((Number(item.current_value || 0) / Number(item.target || 1)) * 100));
                    return (
                      <tr key={item.id}>
                        <td>
                          <b>{item.code} · {n(item.name_ar, item.name_en)}</b>
                          {n(item.description_ar, item.description_en) && <div className="muted small">{n(item.description_ar, item.description_en)}</div>}
                          <div className="progress" style={{ marginTop: 8 }}><span style={{ width: `${pct}%` }} /></div>
                          {(item.evaluations || []).length > 1 && <KpiEvaluationList items={item.evaluations.slice(1)} />}
                        </td>
                        <td>{kpiLevelLabel(t, item.level)}</td>
                        <td>{item.unit || '—'}</td>
                        <td><NationalValue item={item} /></td>
                        <td dir="ltr">{item.baseline ?? 0}</td>
                        <td dir="ltr">{item.target ?? 0}</td>
                        <td dir="ltr">{item.current_value ?? 0}</td>
                        <td><Status value={item.approval_status || 'approved'} /> · {pct}%</td>
                        {!readOnly && (
                          <td>
                            <div className="admin-actions">
                              {isPlatformUser(user) && (item.approval_status || 'approved') !== 'approved' && (
                                <button className="btn" type="button" onClick={async () => {
                                  try {
                                    await post(`/api/admin/project-indicators/${item.id}/approve`, {});
                                    toast(t('toastKpiApproved'));
                                    reload();
                                  } catch (err) { toast(err.message, 'err'); }
                                }}>{t('approveKpi')}</button>
                              )}
                              <button className="btn secondary" type="button" onClick={() => { setReadingTarget(item); setReadingForm({ value: String(item.current_value ?? ''), notes: '' }); }}>{t('recordReading')}</button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      {tab === 'evidence' && (
        <>
          {canAddEvidence && (
            <form className="card grid grid-2" style={{ marginBottom: 16 }} onSubmit={saveEvidence}>
              <input className="plain-input" placeholder={t('title')} value={evidenceForm.title} onChange={(e) => setEvidenceForm({ ...evidenceForm, title: e.target.value })} required />
              <select className="plain-input" value={evidenceForm.milestone_id} onChange={(e) => setEvidenceForm({ ...evidenceForm, milestone_id: e.target.value })}>
                <option value="">{t('wholeProject')}</option>
                {(data.milestones || []).map((m) => <option key={m.id} value={m.id}>{n(m.title_ar, m.title_en)}</option>)}
              </select>
              <input className="plain-input" placeholder={t('notes')} value={evidenceForm.notes} onChange={(e) => setEvidenceForm({ ...evidenceForm, notes: e.target.value })} />
              <label className="plain-input">
                <span className="muted small">{t('photo')} *</span>
                <input type="file" accept="image/*" required onChange={(e) => setEvidenceForm({ ...evidenceForm, file: e.target.files?.[0] || null })} />
              </label>
              <button className="btn">{t('addEvidence')}</button>
            </form>
          )}
          {!(data.evidence || []).length && <p className="muted">{t('empty')}</p>}
          {(data.evidence || []).map((e) => (
            <div className="card" key={e.id}>
              {e.file_path && <img className="evidence-photo" src={e.file_path} alt="" />}
              <b>{e.title}</b>
              <p className="muted">{e.milestone_id ? `${t('milestoneEvidence')}: ${n(e.milestone_ar, e.milestone_en) || e.milestone_id}` : t('projectEvidence')}</p>
              <p className="muted">{e.notes}</p>
            </div>
          ))}
          <button className="btn secondary" type="button" style={{ marginTop: 12 }} onClick={() => nav(`${portalRoot}/evidence`)}>{t('evidence')}</button>
        </>
      )}
      {completeOpen && (
        <CompleteProjectDialog
          project={p}
          detail={data}
          busy={completeBusy}
          onClose={() => setCompleteOpen(false)}
          onConfirm={confirmComplete}
          onAskProvider={askProvider}
        />
      )}
      {taskOpen && (
        <Modal title={t('addTask')} onClose={() => setTaskOpen(false)} wide>
          <form onSubmit={saveTask}>
            <div className="grid grid-2">
              <Field label={`${t('title')} *`}><input required value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} /></Field>
              <Field label={t('district')}><input value={taskForm.district} onChange={(e) => setTaskForm({ ...taskForm, district: e.target.value })} /></Field>
              <Field label={t('startDate')}><input type="date" value={taskForm.start_date} onChange={(e) => setTaskForm({ ...taskForm, start_date: e.target.value })} /></Field>
              <Field label={t('endDate')}><input type="date" value={taskForm.end_date} onChange={(e) => setTaskForm({ ...taskForm, end_date: e.target.value })} /></Field>
              <Field label={t('assignee')}>
                <select value={taskForm.owner_role} onChange={(e) => setTaskForm({ ...taskForm, owner_role: e.target.value })}>
                  <option value="provider">{t('providerTask')}</option>
                  <option value="org">{t('organisationTask')}</option>
                </select>
              </Field>
            </div>
            <Field label={t('description')}><textarea value={taskForm.description} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} /></Field>
            <button className="btn">{t('create')}</button>
          </form>
        </Modal>
      )}
      {deliverTarget && (
        <Modal title={t('deliverMilestone')} onClose={() => setDeliverTarget(null)} wide>
          <form onSubmit={submitMilestoneDelivery}>
            <p className="muted">{n(deliverTarget.title_ar, deliverTarget.title_en)}</p>
            <Field label={`${t('deliveryNote')} *`}><textarea required value={deliverForm.note} onChange={(e) => setDeliverForm({ ...deliverForm, note: e.target.value })} /></Field>
            <Field label={`${t('photo')} *`}>
              <input type="file" accept="image/*" required onChange={(e) => setDeliverForm({ ...deliverForm, file: e.target.files?.[0] || null })} />
            </Field>
            <div className="row" style={{ marginTop: 12 }}>
              <button className="btn">{t('deliverMilestone')}</button>
              <button className="btn secondary" type="button" onClick={() => setDeliverTarget(null)}>{t('cancel')}</button>
            </div>
          </form>
        </Modal>
      )}
      {returnTarget && (
        <Modal title={t('returnMilestone')} onClose={() => setReturnTarget(null)}>
          <form onSubmit={returnMilestone}>
            <Field label={`${t('rejectionReason')} *`}><textarea required value={returnReason} onChange={(e) => setReturnReason(e.target.value)} /></Field>
            <div className="row" style={{ marginTop: 12 }}>
              <button className="btn">{t('returnMilestone')}</button>
              <button className="btn secondary" type="button" onClick={() => setReturnTarget(null)}>{t('cancel')}</button>
            </div>
          </form>
        </Modal>
      )}
      {indicatorOpen && (
        <Modal title={t('addIndicator')} onClose={() => setIndicatorOpen(false)} wide>
          <form onSubmit={saveIndicator}>
            <div className="grid grid-2">
              <Field label={`${t('indicators')} *`}>
                <select required value={indicatorForm.indicator_id} onChange={(e) => setIndicatorForm({ ...indicatorForm, indicator_id: e.target.value })}>
                  <option value="">{t('noneOption')}</option>
                  {(library.data || []).filter((ind) => !(data.indicators || []).some((row) => row.indicator_id === ind.id)).map((ind) => (
                    <option key={ind.id} value={ind.id}>{ind.code} · {n(ind.name_ar, ind.name_en)}{ind.unit ? ` (${ind.unit})` : ''}</option>
                  ))}
                </select>
              </Field>
              <Field label={t('unit')}>
                <input readOnly value={(library.data || []).find((ind) => ind.id === indicatorForm.indicator_id)?.unit || ''} />
              </Field>
              <Field label={t('baseline')}><input type="number" min="0" dir="ltr" value={indicatorForm.baseline} onChange={(e) => setIndicatorForm({ ...indicatorForm, baseline: e.target.value })} /></Field>
              <Field label={`${t('target')} *`}><input type="number" min="0" dir="ltr" required value={indicatorForm.target} onChange={(e) => setIndicatorForm({ ...indicatorForm, target: e.target.value })} /></Field>
              <Field label={t('currentValue')}><input type="number" min="0" dir="ltr" value={indicatorForm.current_value} onChange={(e) => setIndicatorForm({ ...indicatorForm, current_value: e.target.value })} /></Field>
            </div>
            <Field label={t('notes')}><textarea value={indicatorForm.notes} onChange={(e) => setIndicatorForm({ ...indicatorForm, notes: e.target.value })} /></Field>
            <div className="row" style={{ marginTop: 12 }}>
              <button className="btn">{t('create')}</button>
              <button className="btn secondary" type="button" onClick={() => setIndicatorOpen(false)}>{t('cancel')}</button>
            </div>
          </form>
        </Modal>
      )}
      {readingTarget && (
        <Modal title={t('recordReading')} onClose={() => setReadingTarget(null)}>
          <form onSubmit={saveReading}>
            <p className="muted">{readingTarget.code} · {n(readingTarget.name_ar, readingTarget.name_en)}</p>
            <Field label={`${t('currentValue')} *`}><input type="number" min="0" dir="ltr" required value={readingForm.value} onChange={(e) => setReadingForm({ ...readingForm, value: e.target.value })} /></Field>
            <Field label={t('readingNotes')}><textarea value={readingForm.notes} onChange={(e) => setReadingForm({ ...readingForm, notes: e.target.value })} /></Field>
            <div className="row" style={{ marginTop: 12 }}>
              <button className="btn">{t('save')}</button>
              <button className="btn secondary" type="button" onClick={() => setReadingTarget(null)}>{t('cancel')}</button>
            </div>
          </form>
        </Modal>
      )}
      {milestoneOpen && (
        <Modal title={t('addMilestone')} onClose={() => setMilestoneOpen(false)} wide>
          <form onSubmit={saveMilestone}>
            <div className="grid grid-2">
              <Field label={`${t('nameArabic')} *`}><input required value={milestoneForm.title_ar} onChange={(e) => setMilestoneForm({ ...milestoneForm, title_ar: e.target.value })} /></Field>
              <Field label={t('nameEnglish')}><input value={milestoneForm.title_en} onChange={(e) => setMilestoneForm({ ...milestoneForm, title_en: e.target.value })} /></Field>
              <Field label={t('startDate')}><input type="date" value={milestoneForm.start_date} onChange={(e) => setMilestoneForm({ ...milestoneForm, start_date: e.target.value })} /></Field>
              <Field label={t('endDate')}><input type="date" value={milestoneForm.end_date} onChange={(e) => setMilestoneForm({ ...milestoneForm, end_date: e.target.value })} /></Field>
              <Field label={t('budget')}><input type="number" min="0" value={milestoneForm.amount_sar} onChange={(e) => setMilestoneForm({ ...milestoneForm, amount_sar: e.target.value })} /></Field>
            </div>
            <Field label={t('milestoneDetails')}><textarea value={milestoneForm.description} onChange={(e) => setMilestoneForm({ ...milestoneForm, description: e.target.value })} /></Field>
            <button className="btn">{t('create')}</button>
          </form>
        </Modal>
      )}
      {rejectOpen && (
        <Modal title={rejectOpen === 'cancel' ? t('cancelProject') : rejectOpen === 'disapprove' ? t('disapproveProject') : t('reject')} onClose={() => setRejectOpen(false)}>
          <Field label={t('rejectionReason')}><textarea value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} required /></Field>
          <button className="btn danger" onClick={async () => {
            if (!rejectReason.trim()) return toast(t('reasonRequired'), 'err');
            try {
              const path = rejectOpen === 'cancel' ? 'cancel' : rejectOpen === 'disapprove' ? 'disapprove' : 'reject';
              await post(`/api/admin/projects/${p.id}/${path}`, { reason: rejectReason.trim() });
              toast(rejectOpen === 'cancel' ? t('toastProjectCancelled') : rejectOpen === 'disapprove' ? t('toastProjectDisapproved') : t('toastProjectRejected'));
              setRejectOpen(false);
              reload();
            } catch (err) { toast(err.message, 'err'); }
          }}>{rejectOpen === 'cancel' ? t('cancelProject') : rejectOpen === 'disapprove' ? t('disapproveProject') : t('reject')}</button>
        </Modal>
      )}
    </>
  );
}

function Tenders({ provider = false, basePath }) {
  const { n, t } = useI18n();
  const nav = useNavigate();
  const { data, loading } = useLoad(() => get('/api/tenders'), []);
  const me = useLoad(() => (provider ? get('/api/provider/me') : Promise.resolve(null)), [provider]);
  const root = basePath || (provider ? '/provider/opportunities' : '/app/tenders');
  const locked = provider && me.data?.provider && me.data.provider.verification_status !== 'verified';
  return (
    <>
      <Head title={t('tenders')} hint={t('tipTenders')} />
      {locked && (
        <div className="card" style={{ marginBottom: 16 }}>
          <Status value={me.data.provider.verification_status} />
          <p style={{ marginTop: 8 }}>{n('تظهر المنافسات المطابقة بعد تحقق فريق المنصة من السجل والتراخيص.', 'Matching tenders appear after the platform team verifies your registration and licences.')}</p>
          {me.data.provider.rejection_reason && <div className="alert">{me.data.provider.rejection_reason}</div>}
          <button className="btn secondary" style={{ marginTop: 12 }} onClick={() => nav('/provider/profile')}>{t('profile')}</button>
        </div>
      )}
      {locked ? null : (
        <DirectoryView
          storageKey={provider ? 'gi_provider_tender_view' : 'gi_org_tender_view'}
          loading={loading || (provider && me.loading)}
          rows={data || []}
          emptyText={t('empty')}
          onRowClick={(td) => nav(`${root}/${td.id}`)}
          renderCard={(td) => (
            <article className="card org-card compact is-clickable" key={td.id} onClick={() => nav(`${root}/${td.id}`)}>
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
              </div>
              <div className="admin-actions" onClick={(e) => e.stopPropagation()}>
                <button className="btn secondary" onClick={() => nav(`${root}/${td.id}`)}>{t('viewDetail')}</button>
              </div>
            </article>
          )}
          columns={[
            { key: 'title', label: t('tenders'), render: (td) => n(td.title_ar, td.title_en) },
            { key: 'organisation', label: t('organisation'), render: (td) => n(td.org_ar, td.org_en || td.org_name) || '—' },
            { key: 'project', label: t('project'), render: (td) => n(td.project_ar, td.project_en) || td.project_code || '—' },
            { key: 'budget', label: t('budget'), render: (td) => money(td.budget_sar) },
            { key: 'due', label: t('due'), render: (td) => td.deadline ? String(td.deadline).slice(0, 10) : '—' },
            { key: 'sector', label: t('category'), render: (td) => n(td.sector_ar, td.sector_en) || '—' },
            { key: 'city', label: t('city'), render: (td) => td.city || n(td.region_ar, td.region_en) || '—' },
            { key: 'bids', label: t('bids'), render: (td) => td.bid_count || 0 },
            { key: 'status', label: t('status'), render: (td) => <Status value={td.status} /> },
            { key: 'actions', label: t('actions'), render: (td) => <button className="btn secondary" onClick={() => nav(`${root}/${td.id}`)}>{t('viewDetail')}</button> }
          ]}
        />
      )}
    </>
  );
}

function BidThread({ bidId }) {
  const { t } = useI18n();
  const toast = useToast();
  const { data, reload } = useLoad(() => get(`/api/bids/${bidId}/messages`), [bidId]);
  const [body, setBody] = useState('');
  return (
    <div className="card" style={{ marginTop: 16 }}>
      <h3>{t('bidMessages')}</h3>
      {(data || []).map((msg) => (
        <div key={msg.id} style={{ marginBottom: 8 }}>
          <b>{msg.first_name || msg.sender_role}</b>
          <p className="muted">{msg.body}</p>
        </div>
      ))}
      <form className="row" onSubmit={async (e) => {
        e.preventDefault();
        try { await post(`/api/bids/${bidId}/messages`, { body }); setBody(''); toast(t('toastBidMessageSent')); reload(); }
        catch (err) { toast(err.message, 'err'); }
      }}>
        <input className="plain-input" value={body} onChange={(e) => setBody(e.target.value)} required />
        <button className="btn">{t('sendMessage')}</button>
      </form>
    </div>
  );
}

function TenderDetail({ provider = false }) {
  const { id } = useParams();
  const { n, t } = useI18n();
  const toast = useToast();
  const { user } = useAuth();
  const { data, reload, loading } = useLoad(() => get(`/api/tenders/${id}`), [id]);
  const me = useLoad(() => (provider ? get('/api/provider/me') : Promise.resolve(null)), [provider]);
  const [bid, setBid] = useState(emptyBidPack());
  const [declineBid, setDeclineBid] = useState(null);
  const [declineReason, setDeclineReason] = useState('');
  const [remindBid, setRemindBid] = useState(null);
  const [remindNote, setRemindNote] = useState('');
  const isAdmin = user?.role === 'super_admin';
  const myBid = provider ? (data?.bids || [])[0] : null;
  useEffect(() => {
    if (myBid) setBid({ ...emptyBidPack(myBid), kpi_answers: emptyKpiAnswers(data?.tender?.kpis || [], myBid.kpi_answers || []) });
    else if (data?.tender?.kpis) setBid((prev) => ({ ...prev, kpi_answers: emptyKpiAnswers(data.tender.kpis, prev.kpi_answers || []) }));
  }, [myBid?.id, myBid?.updated_at, data?.tender?.id]);
  if (loading || !data) return <Skeleton rows={4} />;
  const snap = data.tender.snapshot || {};
  async function submitBid(e) { e.preventDefault(); await post(`/api/tenders/${id}/bids`, bidPackFormData(bid)); toast(t('toastBidSubmitted')); reload(); }
  async function award(bidId) { await post(`/api/tenders/${id}/award`, { bid_id: bidId }); toast(t('toastBidAwarded')); reload(); }
  async function invite() {
    const r = await post(`/api/tenders/${id}/invite`, { provider_id: 'prv_nursery', email: 'provider@greenimpact.sa' });
    await navigator.clipboard?.writeText(`${location.origin}${r.link}`);
    toast(`${t('copied')}: ${r.link}`);
  }
  return (
    <>
      <Head
        title={n(data.tender.title_ar, data.tender.title_en)}
        hint={t('compareBids')}
        action={(
          <div className="row">
            <Status value={data.tender.status} />
            {!provider && data.tender.status === 'open' && <Tip text={t('invite')}><button className="btn secondary" onClick={invite}>{t('invite')}</button></Tip>}
          </div>
        )}
      />
      <div className="card">
        <div className="muted small">{t('frozenScope')}</div>
        <div className="snap-grid" style={{ marginTop: 12 }}>
          <div><span className="muted small">{t('projects')}</span><b>{snap.name_ar || snap.project || '—'}</b></div>
          <div><span className="muted small">{t('budget')}</span><b>{money(snap.budget_sar || snap.budget)}</b></div>
          <div><span className="muted small">{t('city')}</span><b>{snap.city || '—'}</b></div>
          <div><span className="muted small">{t('when')}</span><b>{snap.frozen_at ? new Date(snap.frozen_at).toLocaleString() : '—'}</b></div>
        </div>
        {(snap.summary_ar || snap.scope) && <p style={{ marginTop: 12 }}>{snap.summary_ar || snap.scope}</p>}
      </div>
      <TenderKpiList kpis={data.tender.kpis || []} />
      {!provider && (data.interests || []).length > 0 && (
        <div className="card" style={{ marginTop: 16 }}>
          <h3>{t('interests')}</h3>
          {data.interests.map((item) => (
            <div className="between" key={item.id} style={{ marginBottom: 8 }}>
              <span>{item.org_name} · {item.contact_name} · {item.email}</span>
              <button className="btn secondary" onClick={async () => {
                const r = await post(`/api/tenders/${id}/interests/${item.id}/invite`, {});
                toast(`${t('toastInviteSent')} ${r.link}`);
                reload();
              }}>{t('inviteInterest')}</button>
            </div>
          ))}
        </div>
      )}
      {provider && data.tender.status === 'open' && (
        <form className="card" onSubmit={async (e) => {
          e.preventDefault();
          if (kpiSelectionError(data.tender.kpis, bid)) return toast(t('bidKpiRequired'), 'err');
          try {
            if (myBid?.status === 'submitted' || myBid?.status === 'returned') await api(`/api/bids/${myBid.id}`, { method: 'PATCH', body: bidPackFormData(bid) });
            else await post(`/api/tenders/${id}/bids`, bidPackFormData(bid));
            toast(myBid?.status === 'submitted' ? t('toastBidUpdated') : t('toastBidSubmitted'));
            reload();
          } catch (err) { toast(err.message, 'err'); }
        }} style={{ marginTop: 16 }}>
          {myBid?.status === 'returned' && <div className="alert">{myBid.technical_review_note || t('bidReturnedHint')}</div>}
          <BidPackFields pack={bid} setPack={setBid} profile={me.data} existing={myBid} kpis={data.tender.kpis || []} />
          <button className="btn">{myBid?.status === 'submitted' || myBid?.status === 'returned' ? t('editBid') : t('submit')}</button>
        </form>
      )}
      {provider && myBid && <BidThread bidId={myBid.id} />}
      <div className="card" style={{ marginTop: 16 }}>
        <h3>{t('bids')}</h3>
        {!(data.bids || []).length && <p className="muted">{t('noBids')}</p>}
        {(data.bids || []).length > 0 && (
          <div className="table-wrap">
            <table className="compare">
              <thead><tr><th>{t('providers')}</th><th>{t('amount')}</th><th>{t('duration')}</th><th>{t('methodology')}</th>{(data.tender.kpis || []).length > 0 && <th>{t('predefinedKpis')}</th>}<th>{t('status')}</th><th>{t('actions')}</th></tr></thead>
              <tbody>
                {data.bids.map((b) => (
                  <tr key={b.id}>
                    <td>{n(b.name_ar, b.name_en) || b.provider_id}</td>
                    <td>{money(b.amount_sar)}</td>
                    <td>{b.duration_days}</td>
                    <td>{b.technical_proposal || b.methodology || '—'}</td>
                    {(data.tender.kpis || []).length > 0 && (
                      <td>
                        {(b.kpi_answers || []).length ? (
                          <>
                            <b>{b.kpi_answers.length}/{data.tender.kpis.length}</b>
                            <div className="muted small">{b.kpi_answers.map((item) => n(item.name_ar, item.name_en)).join(' · ')}</div>
                          </>
                        ) : '—'}
                      </td>
                    )}
                    <td>
                      <Status value={b.status} />
                      {b.status === 'declined' && b.org_response ? <div className="muted small">{b.org_response}</div> : null}
                      {isAdmin && b.status === 'submitted' && !b.org_responded_at && b.followup_at ? <div className="muted small">{t('remindOrganisation')}</div> : null}
                    </td>
                    <td className="row">
                      {!provider && data.tender.status === 'open' && b.status === 'submitted' && (!(b.kpi_answers || []).length || b.technical_status === 'complied') && <button className="btn" onClick={() => award(b.id)}>{t('award')}</button>}
                      {!provider && data.tender.status === 'open' && b.status === 'submitted' && <button className="btn secondary" onClick={() => { setDeclineBid(b); setDeclineReason(''); }}>{t('declineBid')}</button>}
                      {isAdmin && b.status === 'submitted' && !b.org_responded_at && <button className="btn secondary" onClick={() => { setRemindBid(b); setRemindNote(''); }}>{t('remindOrganisation')}</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {!provider && (data.bids || []).map((b) => (
        <div className="card bid-review-card" key={b.id} style={{ marginTop: 16 }}>
          <div className="between">
            <div>
              <h3>{n(b.name_ar, b.name_en) || b.provider_id}</h3>
              <p className="muted small">{n('راجع ملف المزوّد والمستندات والسعر قبل الترسية.', 'Review the provider profile, documents, and quoted price before award.')}</p>
            </div>
            <Status value={b.status} />
          </div>
          <BidKpiReview bid={b} canReview={!provider && data.tender.status === 'open'} onChanged={reload} />
          {!provider && data.tender.status === 'open' && (b.status === 'submitted' || b.status === 'returned') && (b.kpi_answers || []).length > 0 && (
            <div className="row" style={{ marginTop: 12 }}>
              <button className="btn" type="button" onClick={async () => {
                try { await post(`/api/bids/${b.id}/technical-comply`, {}); toast(t('toastTechnicalComplied')); reload(); }
                catch (err) { toast(err.message, 'err'); }
              }}>{t('markTechnicalComplied')}</button>
              <button className="btn secondary" type="button" onClick={async () => {
                const note = window.prompt(t('returnBidGaps'));
                if (!note) return;
                try { await post(`/api/bids/${b.id}/return`, { note }); toast(t('toastBidReturned')); reload(); }
                catch (err) { toast(err.message, 'err'); }
              }}>{t('returnBidForRevision')}</button>
            </div>
          )}
          <BidPackSummary bid={b} hideFinancial={!provider && (b.kpi_answers || []).length > 0 && b.technical_status !== 'complied'} />
          {b.status === 'declined' && b.org_response && <p className="muted">{t('rejectionReason')}: {b.org_response}</p>}
          {isAdmin && b.status === 'submitted' && !b.org_responded_at && (
            <div className="row" style={{ marginTop: 12 }}>
              <button className="btn" onClick={() => { setRemindBid(b); setRemindNote(''); }}>{t('remindOrganisation')}</button>
              {b.followup_note && <p className="muted small">{b.followup_note}</p>}
            </div>
          )}
          <BidThread bidId={b.id} />
        </div>
      ))}
      {remindBid && (
        <Modal title={t('remindOrganisation')} onClose={() => setRemindBid(null)}>
          <p>{n(remindBid.name_ar, remindBid.name_en) || remindBid.provider_id}</p>
          <Field label={t('bidFollowupsHint')}><textarea value={remindNote} onChange={(e) => setRemindNote(e.target.value)} /></Field>
          <div className="row" style={{ marginTop: 12 }}>
            <button className="btn" onClick={async () => {
              try {
                await post(`/api/admin/bid-followups/${remindBid.id}/remind`, { note: remindNote });
                toast(t('toastReminderSent'));
                setRemindBid(null);
                reload();
              } catch (err) { toast(err.message, 'err'); }
            }}>{t('remindOrganisation')}</button>
            <button className="btn secondary" onClick={() => setRemindBid(null)}>{t('cancel')}</button>
          </div>
        </Modal>
      )}
      {declineBid && (
        <Modal title={t('declineBid')} onClose={() => setDeclineBid(null)}>
          <Field label={t('rejectionReason')}><textarea value={declineReason} onChange={(e) => setDeclineReason(e.target.value)} required /></Field>
          <button className="btn danger" onClick={async () => {
            if (!declineReason.trim()) return toast(t('reasonRequired'), 'err');
            try {
              await post(`/api/bids/${declineBid.id}/decline`, { reason: declineReason.trim() });
              toast(t('toastBidDeclined'));
              setDeclineBid(null);
              reload();
            } catch (err) { toast(err.message, 'err'); }
          }}>{t('declineBid')}</button>
        </Modal>
      )}
    </>
  );
}

function ProviderBidsPage() {
  const { n, t } = useI18n();
  const nav = useNavigate();
  const { data, loading } = useLoad(() => get('/api/provider/bids'), []);
  return (
    <>
      <Head title={t('myBids')} />
      <DirectoryView
        storageKey="gi_provider_bid_view"
        loading={loading}
        rows={data || []}
        emptyText={t('empty')}
        onRowClick={(bid) => nav(`/provider/opportunities/${bid.tender_id}`)}
        columns={[
          { key: 'tender', label: t('tenders'), render: (bid) => n(bid.title_ar, bid.title_en) },
          { key: 'organisation', label: t('organisation'), render: (bid) => n(bid.org_ar, bid.org_en) },
          { key: 'amount', label: t('amount'), render: (bid) => money(bid.amount_sar) },
          { key: 'status', label: t('status'), render: (bid) => <><Status value={bid.status} />{bid.org_response && bid.status === 'declined' ? <div className="muted small">{bid.org_response}</div> : null}</> },
          { key: 'actions', label: t('actions'), render: (bid) => <button className="btn secondary" onClick={() => nav(`/provider/opportunities/${bid.tender_id}`)}>{bid.status === 'submitted' && bid.tender_status === 'open' ? t('editBid') : t('viewDetail')}</button> }
        ]}
      />
    </>
  );
}

function Libraries() {
  const { n, t } = useI18n();
  const refs = useLoad(() => get('/api/references'), []);
  const inds = useLoad(() => get('/api/indicators'), []);
  const cmp = useLoad(() => get('/api/compliance'), []);
  return (
    <>
      <Head title={t('libraries')} />
      <div className="grid grid-3 stagger">
        <div className="card"><h3>15 {t('references')}</h3>{(refs.data || []).map((r) => <div key={r.id}>{n(r.name_ar, r.name_en)}</div>)}</div>
        <div className="card"><h3>{(inds.data || []).length} {t('indicators')}</h3>{(inds.data || []).map((r) => <div key={r.id}>{r.code} · {n(r.name_ar, r.name_en)}</div>)}</div>
        <div className="card"><h3>51 {t('governance')}</h3>{(cmp.data || []).slice(0, 12).map((r) => <div key={r.id}>{r.code}</div>)}</div>
      </div>
    </>
  );
}

function Impact() {
  const { t } = useI18n();
  const sroi = useLoad(() => get('/api/sroi'), []);
  const esg = useLoad(() => get('/api/esg'), []);
  const [form, setForm] = useState({ investment_sar: 100000, social_value_sar: 230000, assumptions: '' });
  return (
    <>
      <Head title={t('impact')} />
      <form className="card grid grid-3" onSubmit={async (e) => { e.preventDefault(); await post('/api/sroi', form); sroi.reload(); }}>
        <Field label={t('investment')}><input type="number" value={form.investment_sar} onChange={(e) => setForm({ ...form, investment_sar: e.target.value })} /></Field>
        <Field label={t('socialValue')}><input type="number" value={form.social_value_sar} onChange={(e) => setForm({ ...form, social_value_sar: e.target.value })} /></Field>
        <button className="btn" style={{ alignSelf: 'end' }}>{t('calculate')} SROI</button>
      </form>
      <div className="grid grid-2" style={{ marginTop: 16 }}>
        <div className="card"><h3>{t('sroi')}</h3>{(sroi.data || []).map((s) => <div key={s.id}>{s.ratio}x · {money(s.social_value_sar)}</div>)}</div>
        <div className="card">
          <h3>{t('esg')}</h3>
          {(esg.data || []).map((s) => <div key={s.id}>E {s.environment_score} · S {s.social_score} · G {s.governance_score}</div>)}
          <form className="grid grid-3" style={{ marginTop: 12 }} onSubmit={async (e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            await post('/api/esg', { environment_score: fd.get('e'), social_score: fd.get('s'), governance_score: fd.get('g'), notes: fd.get('notes') });
            esg.reload();
          }}>
            <input className="plain-input" name="e" type="number" placeholder={t('environment')} />
            <input className="plain-input" name="s" type="number" placeholder={t('social')} />
            <input className="plain-input" name="g" type="number" placeholder={t('governanceScore')} />
            <button className="btn">{t('saveEsg')}</button>
          </form>
        </div>
      </div>
    </>
  );
}

function Notifications() {
  return <NotificationsPage />;
}

function ReportsPage({ canEdit }) {
  const { t } = useI18n();
  const toast = useToast();
  const { data, reload, loading } = useLoad(() => get('/api/reports'), []);
  const [form, setForm] = useState({ title: '', kind: 'impact' });
  const [open, setOpen] = useState(null);
  return (
    <>
      <Head title={canEdit ? t('reports') : t('approvedReports')} />
      {canEdit && (
        <form className="card grid grid-3" style={{ marginBottom: 16 }} onSubmit={async (e) => { e.preventDefault(); await post('/api/reports', form); setForm({ title: '', kind: 'impact' }); reload(); }}>
          <input className="plain-input" placeholder={t('title')} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          <select className="plain-input" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
            <option value="impact">impact</option><option value="sroi">sroi</option><option value="esg">esg</option>
          </select>
          <button className="btn">{t('create')}</button>
        </form>
      )}
      {loading ? <Skeleton /> : (data || []).map((r) => (
        <div className="card" key={r.id} style={{ marginBottom: 12 }}>
          <div className="between">
            <span>{r.title}<div className="muted small">{r.kind}</div></span>
            <div className="row">
              <Status value={r.status} />
              <button className="btn secondary" onClick={async () => setOpen(await get(`/api/reports/${r.id}`))}>{t('readReport')}</button>
              {canEdit && r.status === 'draft' && <button className="btn secondary" onClick={async () => { await post(`/api/reports/${r.id}/submit`); toast(t('toastReportSubmitted')); reload(); }}>{t('sendReview')}</button>}
              {canEdit && r.status !== 'approved' && <button className="btn" onClick={async () => { await post(`/api/reports/${r.id}/approve`); toast(t('toastReportApproved')); reload(); }}>{t('approve')}</button>}
            </div>
          </div>
          {open?.id === r.id && (
            <div className="snap-grid" style={{ marginTop: 12 }}>
              {Object.entries(open.body || {}).map(([k, v]) => <div key={k}><span className="muted small">{k}</span><b>{String(v)}</b></div>)}
            </div>
          )}
        </div>
      ))}
    </>
  );
}

function EvidencePage() {
  const { t, n } = useI18n();
  const toast = useToast();
  const { user } = useAuth();
  const { data, reload, loading } = useLoad(() => get('/api/evidence'), []);
  const projects = useLoad(() => get('/api/projects'), []);
  const [form, setForm] = useState({ title: '', kind: 'photo', notes: '', project_id: '', milestone_id: '', file: null });
  const [milestones, setMilestones] = useState([]);
  const [projectFilter, setProjectFilter] = useState('all');
  const [query, setQuery] = useState('');
  const canSubmit = user?.role === 'provider' || user?.role === 'super_admin';
  const evidenceGroups = (() => {
    const needle = query.trim().toLowerCase();
    const rows = (data || []).filter((row) => {
      if (projectFilter !== 'all' && row.project_id !== projectFilter) return false;
      if (!needle) return true;
      return [row.title, row.notes, row.project_ar, row.project_en, row.org_ar, row.org_en].some((value) => String(value || '').toLowerCase().includes(needle));
    });
    const groups = [];
    for (const row of rows) {
      const key = row.project_id || 'none';
      let group = groups.find((item) => item.key === key);
      if (!group) {
        group = { key, name: [row.project_code, n(row.project_ar, row.project_en)].filter(Boolean).join(' · ') || t('projects'), org: n(row.org_ar, row.org_en), rows: [] };
        groups.push(group);
      }
      group.rows.push(row);
    }
    return groups;
  })();
  useEffect(() => {
    if (!form.project_id && projects.data?.[0]?.id) setForm((prev) => ({ ...prev, project_id: projects.data[0].id }));
  }, [projects.data, form.project_id]);
  useEffect(() => {
    if (!form.project_id) {
      setMilestones([]);
      return;
    }
    get(`/api/projects/${form.project_id}`).then((detail) => setMilestones(detail.milestones || [])).catch(() => setMilestones([]));
  }, [form.project_id]);
  async function submitEvidence(e) {
    e.preventDefault();
    if (!form.file) return toast(t('photoRequired'), 'err');
    const body = new FormData();
    body.append('project_id', form.project_id);
    body.append('title', form.title);
    body.append('notes', form.notes);
    body.append('kind', 'photo');
    if (form.milestone_id) body.append('milestone_id', form.milestone_id);
    body.append('file', form.file);
    try {
      await post('/api/evidence', body);
      toast(t('toastEvidenceSent'));
      setForm({ title: '', kind: 'photo', notes: '', project_id: form.project_id, milestone_id: '', file: null });
      reload();
    } catch (err) {
      toast(err.message, 'err');
    }
  }
  return (
    <>
      <Head title={t('evidence')} />
      {canSubmit && (
        <form className="card grid grid-3" style={{ marginBottom: 16 }} onSubmit={submitEvidence}>
          <select className="plain-input" value={form.project_id} onChange={(e) => setForm({ ...form, project_id: e.target.value, milestone_id: '' })}>
            {(projects.data || []).map((project) => <option key={project.id} value={project.id}>{n(project.name_ar, project.name_en)}</option>)}
          </select>
          <select className="plain-input" value={form.milestone_id} onChange={(e) => setForm({ ...form, milestone_id: e.target.value })}>
            <option value="">{t('wholeProject')}</option>
            {milestones.map((item) => <option key={item.id} value={item.id}>{n(item.title_ar, item.title_en)}</option>)}
          </select>
          <input className="plain-input" placeholder={t('title')} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          <input className="plain-input" placeholder={t('notes')} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          <label className="plain-input">
            <span className="muted small">{t('photo')} *</span>
            <input type="file" accept="image/*" required onChange={(e) => setForm({ ...form, file: e.target.files?.[0] || null })} />
          </label>
          <button className="btn">{t('addEvidence')}</button>
        </form>
      )}
      <div className="card evidence-filters">
        <select className="plain-input" value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)}>
          <option value="all">{t('allProjects')}</option>
          {[...new Map((data || []).map((row) => [row.project_id || 'none', [row.project_code, n(row.project_ar, row.project_en)].filter(Boolean).join(' · ') || t('projects')])).entries()].map(([id, label]) => (
            <option key={id} value={id}>{label}</option>
          ))}
        </select>
        <input className="plain-input" placeholder={t('search')} value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      {loading ? <Skeleton /> : !evidenceGroups.length ? <Empty text={t('empty')} /> : evidenceGroups.map((group) => (
        <section className="evidence-project" key={group.key}>
          <div className="between">
            <h2>{group.name}</h2>
            <span className="muted">{group.org || '—'} · {group.rows.length}</span>
          </div>
          <div className="org-grid">
            {group.rows.map((row) => (
              <article className="card" key={row.id}>
                {row.file_path && <a href={row.file_path} target="_blank" rel="noreferrer"><img className="evidence-photo" src={row.file_path} alt="" /></a>}
                <h3>{row.title}</h3>
                <p className="muted small">{row.milestone_id ? `${t('milestoneEvidence')}: ${n(row.milestone_ar, row.milestone_en) || row.milestone_id}` : t('projectEvidence')}</p>
                <p className="muted">{row.notes || '—'}</p>
                <p className="muted small">{row.created_at ? String(row.created_at).slice(0, 10) : '—'}</p>
              </article>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}

function MyWorkPage() {
  const { t, n } = useI18n();
  const nav = useNavigate();
  const location = useLocation();
  const root = location.pathname.startsWith('/provider') ? '/provider' : '/app';
  const { data, reload, loading } = useLoad(() => get('/api/my-work'), []);
  return (
    <>
      <Head title={t('myWork')} hint={t('myWorkHint')} />
      {loading ? <Skeleton /> : !(data || []).length ? <Empty text={t('empty')} /> : (data || []).map((task) => (
        <div className="item-row" key={task.id} style={{ cursor: 'pointer' }} onClick={() => nav(task.link || `${root}/my-work/${task.id}`)}>
          <Link to={task.link || `${root}/my-work/${task.id}`} style={{ color: 'inherit', textDecoration: 'none' }} onClick={(e) => e.stopPropagation()}>
            {task.title}<div className="muted small">{n(task.project_ar, task.project_en) || '—'} · {task.kind === 'bid_review' ? t('reviewBid') : task.owner_role === 'provider' ? t('providerTask') : task.owner_role === 'org' ? t('organisationTask') : (task.district || '—')} · {task.start_date || '—'} → {task.end_date || task.due_date || '—'}</div>
          </Link>
          <div className="row">
            <Status value={task.status} />
            {task.link && <button className="btn secondary" onClick={(e) => { e.stopPropagation(); nav(task.link); }}>{t('viewDetail')}</button>}
            {task.status !== 'done' && task.status !== 'cancelled' && task.kind !== 'bid_review' && <button className="btn" onClick={async (e) => { e.stopPropagation(); await patch(`/api/tasks/${task.id}`, { status: 'done' }); reload(); }}>{t('completeTask')}</button>}
          </div>
        </div>
      ))}
    </>
  );
}

function TaskDetailPage() {
  const { id } = useParams();
  const { t, n } = useI18n();
  const nav = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const { data, reload, loading, error } = useLoad(() => get(`/api/tasks/${id}`), [id]);
  const root = location.pathname.startsWith('/admin') ? '/admin' : location.pathname.startsWith('/provider') ? '/provider' : '/app';
  if (loading) return <Skeleton rows={4} />;
  if (error || !data) return <Empty text={error || t('empty')} />;
  const overdue = Boolean(data.due_date && data.due_date < new Date().toISOString().slice(0, 10) && data.status !== 'done');
  const assignee = [data.first_name, data.last_name].filter(Boolean).join(' ') || data.assignee_email || '—';
  async function setStatus(status) {
    await patch(`/api/tasks/${id}`, { status });
    toast(status === 'done' ? t('toastTaskCompleted') : t('toastTaskUpdated'));
    reload();
  }
  return (
    <>
      <Head
        title={data.title}
        hint={`${n(data.project_ar, data.project_en) || t('project')} · ${data.district || data.project_city || '—'} · ${data.start_date || '—'} → ${data.end_date || data.due_date || '—'}`}
        action={(
          <div className="row">
            {data.link && <button className="btn secondary" type="button" onClick={() => nav(data.link)}>{t('viewDetail')}</button>}
            {data.project_id && <button className="btn secondary" type="button" onClick={() => nav(`${root}/projects/${data.project_id}`)}>{t('openProject')}</button>}
            {data.status !== 'done' && data.kind !== 'bid_review' && <button className="btn" type="button" onClick={() => setStatus('done')}>{t('completeTask')}</button>}
          </div>
        )}
      />
      <div className="card detail-grid">
        <div><span className="muted small">{t('status')}</span><Status value={data.status} /></div>
        <div><span className="muted small">{t('due')}</span><b dir="ltr">{data.due_date || data.end_date || '—'}{overdue ? ` · ${t('overdue')}` : ''}</b></div>
        <div><span className="muted small">{t('district')}</span><b>{data.district || data.project_city || '—'}</b></div>
        <div><span className="muted small">{t('startDate')}</span><b dir="ltr">{data.start_date || '—'}</b></div>
        <div><span className="muted small">{t('endDate')}</span><b dir="ltr">{data.end_date || data.due_date || '—'}</b></div>
        <div><span className="muted small">{t('assignee')}</span><b>{assignee}</b></div>
        <div><span className="muted small">{t('project')}</span><b>{n(data.project_ar, data.project_en) || '—'}</b></div>
        <div><span className="muted small">{t('activity')}</span><b>{n(data.activity_ar, data.activity_en) || '—'}</b></div>
        <div><span className="muted small">{t('createdAt')}</span><b dir="ltr">{data.created_at ? String(data.created_at).slice(0, 10) : '—'}</b></div>
      </div>
      {data.description && <p className="card" style={{ marginTop: 16 }}>{data.description}</p>}
      {(data.status === 'open' || data.status === 'done') && (
        <div className="card" style={{ marginTop: 16 }}>
          <div className="row">
            {data.status === 'open' && <button className="btn secondary" type="button" onClick={() => setStatus('in_progress')}>{t('markInProgress')}</button>}
            {data.status === 'done' && <button className="btn secondary" type="button" onClick={() => setStatus('open')}>{t('reopenTask')}</button>}
          </div>
        </div>
      )}
    </>
  );
}

function AccountPage() {
  const { t } = useI18n();
  const { user, refresh } = useAuth();
  const toast = useToast();
  const [profile, setProfile] = useState({ first_name: user?.first_name || '', last_name: user?.last_name || '', phone: user?.phone || '' });
  const [pwd, setPwd] = useState({ current: '', next: '' });
  return (
    <>
      <Head title={t('account')} />
      <form className="card" onSubmit={async (e) => { e.preventDefault(); await patch('/api/auth/profile', profile); await refresh(); toast(t('toastProfileSaved')); }}>
        <div className="grid grid-3">
          <Field label={t('firstName')} required><input name="first_name" required minLength={2} value={profile.first_name} onChange={(e) => setProfile({ ...profile, first_name: e.target.value })} /></Field>
          <Field label={t('lastName')} required><input name="last_name" required minLength={2} value={profile.last_name} onChange={(e) => setProfile({ ...profile, last_name: e.target.value })} /></Field>
          <Field label={t('phone')}><input name="phone" data-validate="phone" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} /></Field>
        </div>
        <button className="btn">{t('save')}</button>
      </form>
      <form className="card" style={{ marginTop: 16 }} onSubmit={async (e) => { e.preventDefault(); await post('/api/auth/password', pwd); toast(t('toastPasswordChanged')); setPwd({ current: '', next: '' }); }}>
        <Field label={t('currentPassword')} required><PasswordInput name="current" required value={pwd.current} onChange={(e) => setPwd({ ...pwd, current: e.target.value })} /></Field>
        <Field label={t('newPassword')} required><PasswordInput name="next" required minLength={10} autoComplete="new-password" value={pwd.next} onChange={(e) => setPwd({ ...pwd, next: e.target.value })} /></Field>
        <button className="btn">{t('changePassword')}</button>
      </form>
    </>
  );
}

function OrgProfilePage() {
  const { t, n } = useI18n();
  const toast = useToast();
  const { data, reload } = useLoad(() => get('/api/org'), []);
  const [form, setForm] = useState(null);
  useEffectForm(data, setForm);
  if (!data || !form) return <Skeleton />;
  return (
    <>
      <Head title={t('orgProfile')} action={<button className="btn secondary" onClick={async () => {
        const dump = await get('/api/export');
        const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'greenimpact-export.json';
        a.click();
        toast(t('toastExportReady'));
      }}>{t('exportData')}</button>} />
      <form className="card" onSubmit={async (e) => { e.preventDefault(); await patch('/api/org', form); toast(t('toastOrgProfileSaved')); reload(); }}>
        <div className="grid grid-2">
          <Field label={t('arabicName')} required><input name="name_ar" required value={form.name_ar || ''} onChange={(e) => setForm({ ...form, name_ar: e.target.value })} /></Field>
          <Field label={t('englishName')}><input name="name_en" value={form.name_en || ''} onChange={(e) => setForm({ ...form, name_en: e.target.value })} /></Field>
          <Field label={t('city')}><input name="city" value={form.city || ''} onChange={(e) => setForm({ ...form, city: e.target.value })} /></Field>
          <Field label={t('email')}><input name="email" type="email" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
        </div>
        <p className="muted">{n(data.name_ar, data.name_en)} · {data.type}</p>
        <button className="btn">{t('save')}</button>
      </form>
    </>
  );
}

function useEffectForm(data, setForm) {
  useEffect(() => {
    if (data) setForm({ name_ar: data.name_ar, name_en: data.name_en, city: data.city, email: data.email, phone: data.phone });
  }, [data, setForm]);
}

function AdminSettings() {
  const { t } = useI18n();
  const toast = useToast();
  const { data, reload } = useLoad(() => get('/api/admin/settings'), []);
  const [form, setForm] = useState({});
  useEffect(() => {
    if (data) setForm(Object.fromEntries(data.map((row) => [row.key, row.value])));
  }, [data]);
  return (
    <>
      <Head title={t('settings')} />
      <form className="card" onSubmit={async (e) => { e.preventDefault(); await put('/api/admin/settings', form); toast(t('toastSettingsSaved')); reload(); }}>
        {Object.keys(form).map((key) => (
          <Field key={key} label={key}><input value={form[key] || ''} onChange={(e) => setForm({ ...form, [key]: e.target.value })} /></Field>
        ))}
        <button className="btn">{t('saveSettings')}</button>
      </form>
    </>
  );
}

function ObjectionsPage({ admin = false }) {
  const { t } = useI18n();
  const toast = useToast();
  const { data, reload, loading } = useLoad(() => get('/api/objections'), []);
  const [ruling, setRuling] = useState({});
  return (
    <>
      <Head title={t('objections')} hint={t('mediationNote')} />
      {loading ? <Skeleton /> : !(data || []).length ? <Empty text={t('empty')} /> : (data || []).map((item) => (
        <div className="card" key={item.id} style={{ marginBottom: 12 }}>
          <div className="between">
            <div>
              <b>{item.contract_title}</b>
              <p>{item.reason}</p>
              {item.ruling && <p className="muted">{t('ruling')}: {item.ruling}</p>}
            </div>
            <Status value={item.status} />
          </div>
          {admin && item.status === 'open' && (
            <form className="row" onSubmit={async (e) => { e.preventDefault(); await post(`/api/objections/${item.id}/mediate`, { ruling: ruling[item.id] || '' }); toast(t('toastObjectionMediated')); reload(); }}>
              <input className="plain-input" placeholder={t('ruling')} value={ruling[item.id] || ''} onChange={(e) => setRuling({ ...ruling, [item.id]: e.target.value })} required />
              <button className="btn">{t('mediate')}</button>
            </form>
          )}
        </div>
      ))}
    </>
  );
}

function OrgIndicators() {
  const { n, t } = useI18n();
  const { data, reload, loading } = useLoad(() => get('/api/org/indicators'), []);
  return (
    <>
      <Head title={t('indicators')} />
      {loading ? <Skeleton /> : (
        <div className="card list-card">
          {!(data || []).length && <p className="muted">{t('empty')}</p>}
          {(data || []).map((i) => (
            <div key={i.id}>
              <div className="between">
                <span>{i.code} · {n(i.name_ar, i.name_en)}<div className="muted small">{n(i.project_ar, i.project_en)}</div></span>
                <div className="row">
                  <b dir="ltr">{i.current_value} / {i.target}</b>
                  <button className="btn secondary" onClick={async () => { await post(`/api/project-indicators/${i.id}/readings`, { value: Number(i.current_value) + 1 }); reload(); }}>{t('recordReading')}</button>
                </div>
              </div>
              <div className="progress"><span style={{ width: `${Math.min(100, (Number(i.current_value) / Number(i.target || 1)) * 100)}%` }} /></div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function VolunteersPage() {
  return <VolunteerHubPage />;
}

function BeneficiaryRecords() {
  const { t } = useI18n();
  const { data, loading } = useLoad(() => get('/api/beneficiaries'), []);
  return (
    <>
      <Head title={t('myRecords')} />
      {loading ? <Skeleton /> : (data || []).map((b) => (
        <div className="card" key={b.id} style={{ marginBottom: 12 }}>
          <h3>{b.name}</h3>
          <p className="muted">{b.beneficiary_code || b.category} · {b.city}</p>
          <p>{b.notes}</p>
          <span className="badge">{t('consent')}: {b.consent ? t('yes') : t('no')}</span>
        </div>
      ))}
    </>
  );
}

function OrgApprovalsRedirect() {
  const [params] = useSearchParams();
  const query = params.toString();
  return <Navigate to={`/admin/organizations${query ? `?${query}` : '?tab=pending'}`} replace />;
}

function VolunteerApprovalsRedirect() {
  const [params] = useSearchParams();
  const volunteerId = params.get('volunteer');
  if (volunteerId) return <Navigate to={`/admin/volunteers/${volunteerId}`} replace />;
  const tab = params.get('tab') || 'pending';
  return <Navigate to={`/admin/volunteers?tab=${tab}`} replace />;
}

function VolunteerWorkRedirect() {
  const [params] = useSearchParams();
  const tab = params.get('tab') || 'interests';
  return <Navigate to={`/admin/volunteers?tab=${tab}`} replace />;
}

function AdminPartnersRedirect() {
  return <Navigate to="/admin/organizations" replace />;
}

function AdminPartnerPortalRedirect() {
  return <Navigate to="/admin/projects" replace />;
}

function AdminOpportunitiesRedirect() {
  return <Navigate to="/admin/tenders" replace />;
}

function AdminOpportunityDetailRedirect() {
  const { id } = useParams();
  return <Navigate to={`/admin/tenders/${id}`} replace />;
}

function AdminBidFollowupsRedirect() {
  return <Navigate to="/admin/tenders?needs=response" replace />;
}

function AdminBeneficiariesRedirect() {
  return <Navigate to="/admin" replace />;
}

function AdminContractsRedirect() {
  return <Navigate to="/admin" replace />;
}

function ProgramTypesRedirect() {
  const { id } = useParams();
  return <Navigate to={id ? `/admin/program-types/${id}` : '/admin/program-types'} replace />;
}

function AdminHomeRedirect() {
  return <Navigate to="/admin" replace />;
}

function AdminLibrariesRedirect() {
  return <Navigate to="/admin" replace />;
}

function AdminUsersRedirect() {
  return <Navigate to="/admin/users" replace />;
}

function AdminFinanceRedirect() {
  return <Navigate to="/admin/finance" replace />;
}

function BlogCmsRedirect() {
  const { id } = useParams();
  return <Navigate to={`/admin/cms/blog/${id}`} replace />;
}

export default function Workspace({ portal }) {
  const { t, n } = useI18n();
  if (portal === 'admin') {
    return (
      <AdminShell>
        <Routes>
          <Route index element={<CommandCenter />} />
          <Route path="projects" element={<AdminProjectsPage />} />
          <Route path="projects/new" element={<ProjectWizardPage basePath="/admin" />} />
          <Route path="projects/:id" element={<ProjectDetail />} />
          <Route path="program-types" element={<ProjectTypesAdminPage />} />
          <Route path="program-types/:id" element={<ProjectTypeDetailPage />} />
          <Route path="project-types" element={<ProgramTypesRedirect />} />
          <Route path="project-types/:id" element={<ProgramTypesRedirect />} />
          <Route path="programs" element={<ProgramsPage />} />
          <Route path="programs/new" element={<NewProgramPage />} />
          <Route path="programs/:id" element={<ProgramDetailPage />} />
          <Route path="bid-followups" element={<AdminBidFollowupsRedirect />} />
          <Route path="my-work" element={<AdminMyWork />} />
          <Route path="my-work/:id" element={<TaskDetailPage />} />
          <Route path="providers" element={<AdminProviders />} />
          <Route path="providers/:id" element={<AdminProviderDetailPage />} />
          <Route path="organization-approvals" element={<OrgApprovalsRedirect />} />
          <Route path="opportunities" element={<AdminOpportunitiesRedirect />} />
          <Route path="opportunities/:id" element={<AdminOpportunityDetailRedirect />} />
          <Route path="contracts" element={<AdminContractsRedirect />} />
          <Route path="contracts/:id" element={<ContractDetailPage mode="admin" />} />
          <Route path="partner-portal" element={<AdminPartnerPortalRedirect />} />
          <Route path="beneficiaries" element={<AdminBeneficiariesRedirect />} />
          <Route path="beneficiaries/new" element={<AdminBeneficiariesRedirect />} />
          <Route path="beneficiaries/consents" element={<AdminBeneficiariesRedirect />} />
          <Route path="beneficiaries/assessments" element={<AdminBeneficiariesRedirect />} />
          <Route path="beneficiaries/:id" element={<AdminBeneficiariesRedirect />} />
          <Route path="volunteers" element={<VolunteerHubPage />} />
          <Route path="volunteers/new" element={<NewVolunteerPage />} />
          <Route path="volunteers/hours" element={<VolunteerHoursPage />} />
          <Route path="volunteers/opportunities" element={<VolunteerOpportunitiesPage />} />
          <Route path="volunteers/national" element={<VolunteerNationalPage />} />
          <Route path="volunteers/:id" element={<VolunteerDetailPage />} />
          <Route path="volunteer-approvals" element={<VolunteerApprovalsRedirect />} />
          <Route path="volunteer-work" element={<VolunteerWorkRedirect />} />
          <Route path="partners" element={<AdminPartnersRedirect />} />
          <Route path="partners/new" element={<AdminPartnersRedirect />} />
          <Route path="partners/:id" element={<AdminPartnersRedirect />} />
          <Route path="impact" element={<AdminHomeRedirect />} />
          <Route path="indicators" element={<AdminLibrariesRedirect />} />
          <Route path="references" element={<AdminLibrariesRedirect />} />
          <Route path="evidence" element={<AdminHomeRedirect />} />
          <Route path="planting" element={<AdminHomeRedirect />} />
          <Route path="finance" element={<FinanceCenter />} />
          <Route path="invoices" element={<Navigate to="/admin/finance?tab=invoices" replace />} />
          <Route path="services" element={<AdminFinanceRedirect />} />
          <Route path="tenders" element={<TendersBoard />} />
          <Route path="tenders/:id" element={<TenderDetail />} />
          <Route path="reports" element={<AdminHomeRedirect />} />
          <Route path="intelligence" element={<AdminHomeRedirect />} />
          <Route path="ask" element={<AdminHomeRedirect />} />
          <Route path="administration" element={<AdminUsersRedirect />} />
          <Route path="privacy" element={<AdminHomeRedirect />} />
          <Route path="platform" element={<Navigate to="/admin/cms/plans" replace />} />
          <Route path="cms" element={<CmsAdminPage />} />
          <Route path="cms/plans" element={<CmsPlansPage />} />
          <Route path="cms/services" element={<CmsServicesPage />} />
          <Route path="cms/blog" element={<BlogAdminPage />} />
          <Route path="cms/blog/new" element={<BlogBuilderPage />} />
          <Route path="cms/blog/:id" element={<BlogBuilderPage />} />
          <Route path="cms/gallery" element={<GalleryAdminPage />} />
          <Route path="blog" element={<Navigate to="/admin/cms/blog" replace />} />
          <Route path="blog/new" element={<Navigate to="/admin/cms/blog/new" replace />} />
          <Route path="blog/:id" element={<BlogCmsRedirect />} />
          <Route path="gallery" element={<Navigate to="/admin/cms/gallery" replace />} />
          <Route path="operations" element={<Navigate to="/admin" replace />} />
          <Route path="sroi" element={<AdminHomeRedirect />} />
          <Route path="sroi/proxies" element={<AdminHomeRedirect />} />
          <Route path="esg" element={<AdminHomeRedirect />} />
          <Route path="governance" element={<AdminHomeRedirect />} />
          <Route path="imports" element={<AdminHomeRedirect />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="organizations" element={<AdminOrganizations />} />
          <Route path="walkthroughs" element={<AdminWalkthroughs />} />
          <Route path="inbox" element={<AdminHomeRedirect />} />
          <Route path="libraries" element={<AdminLibrariesRedirect />} />
          <Route path="audit" element={<LogsPage scope="admin" />} />
          <Route path="settings" element={<AdminSettings />} />
          <Route path="objections" element={<ObjectionsPage admin />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="account" element={<AccountPage />} />
        </Routes>
      </AdminShell>
    );
  }
  return (
    <Shell portal={portal}>
      <OrgAccess enabled={portal === 'org'}>
      <Routes>
        <Route index element={<Dashboard portal={portal} />} />
        {portal === 'org' && <>
          <Route path="projects" element={<Projects />} />
          <Route path="projects/new" element={<ProjectWizardPage basePath="/app" />} />
          <Route path="projects/:id" element={<ProjectDetail />} />
          <Route path="programs" element={<ProgramsPage basePath="/app" />} />
          <Route path="programs/new" element={<NewProgramPage basePath="/app" />} />
          <Route path="programs/:id" element={<ProgramDetailPage basePath="/app" />} />
          <Route path="tenders" element={<Tenders />} />
          <Route path="tenders/:id" element={<TenderDetail />} />
          <Route path="contracts" element={<ContractsPage />} />
          <Route path="contracts/:id" element={<ContractDetailPage />} />
          <Route path="planting" element={<PlantingBoard />} />
          <Route path="indicators" element={<OrgIndicators />} />
          <Route path="impact" element={<Impact />} />
          <Route path="sroi" element={<SroiPage />} />
          <Route path="sroi/proxies" element={<ProxiesPage />} />
          <Route path="esg" element={<EsgPage />} />
          <Route path="reports" element={<Navigate to="/app/indicators" replace />} />
          <Route path="finance" element={<FinanceCenter />} />
          <Route path="invoices" element={<Navigate to="/app/finance?tab=invoices" replace />} />
          <Route path="services" element={<ServicesPortal />} />
          <Route path="governance" element={<GovernancePage />} />
          <Route path="volunteers" element={<VolunteerHubPage />} />
          <Route path="volunteers/new" element={<NewVolunteerPage />} />
          <Route path="volunteers/hours" element={<VolunteerHoursPage />} />
          <Route path="volunteers/opportunities" element={<VolunteerOpportunitiesPage />} />
          <Route path="volunteers/:id" element={<VolunteerDetailPage />} />
          <Route path="beneficiaries" element={<BeneficiaryDirectory />} />
          <Route path="beneficiaries/new" element={<NewBeneficiaryPage />} />
          <Route path="beneficiaries/consents" element={<ConsentFormsPage />} />
          <Route path="beneficiaries/assessments" element={<AssessmentFormsPage />} />
          <Route path="beneficiaries/:id" element={<BeneficiaryDetailPage />} />
          <Route path="partners" element={<PartnerDirectoryPage />} />
          <Route path="partners/new" element={<NewPartnerPage />} />
          <Route path="partners/:id" element={<PartnerDetailPage />} />
          <Route path="references" element={<ReferencesPage />} />
          <Route path="evidence" element={<EvidencePage />} />
          <Route path="team" element={<TeamPage />} />
          <Route path="logs" element={<LogsPage />} />
          <Route path="my-work" element={<MyWorkPage />} />
          <Route path="my-work/:id" element={<TaskDetailPage />} />
          <Route path="volunteer-opportunities" element={<VolunteerPortalOpportunities />} />
          <Route path="volunteer-work" element={<VolunteerWorkPage />} />
          <Route path="volunteer-recognition" element={<VolunteerRecognitionPage />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="org" element={<OrgProfilePage />} />
          <Route path="objections" element={<ObjectionsPage />} />
          <Route path="account" element={<AccountPage />} />
        </>}
        {portal === 'provider' && <>
          <Route path="opportunities" element={<Tenders provider />} />
          <Route path="opportunities/:id" element={<TenderDetail provider />} />
          <Route path="bids" element={<ProviderBidsPage />} />
          <Route path="contracts" element={<ContractsPage mode="provider" />} />
          <Route path="contracts/:id" element={<ContractDetailPage mode="provider" />} />
          <Route path="projects" element={<Projects basePath="/provider" canCreate={false} />} />
          <Route path="projects/:id" element={<ProjectDetail readOnly delivery />} />
          <Route path="my-work" element={<MyWorkPage />} />
          <Route path="my-work/:id" element={<TaskDetailPage />} />
          <Route path="evidence" element={<EvidencePage />} />
          <Route path="profile" element={<ProviderProfile />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="invoices" element={<InvoicesPage mode="provider" />} />
          <Route path="objections" element={<ObjectionsPage />} />
          <Route path="account" element={<AccountPage />} />
        </>}
        {portal === 'partner' && <>
          <Route path="projects" element={<Projects basePath="/partner" canCreate={false} />} />
          <Route path="projects/:id" element={<ProjectDetail readOnly />} />
          <Route path="partners" element={<TablePage title={t('partners')} path="/api/partners" columns={[{ key: 'name', label: t('name') }, { key: 'status', label: t('status'), render: (r) => <Status value={r.status} /> }]} />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="account" element={<AccountPage />} />
        </>}
        {portal === 'volunteer' && <>
          <Route path="opportunities" element={<VolunteerPortalOpportunities />} />
          <Route path="work" element={<VolunteerWorkPage />} />
          <Route path="hours" element={<VolunteerHours />} />
          <Route path="recognition" element={<VolunteerRecognitionPage />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="account" element={<AccountPage />} />
        </>}
        {portal === 'beneficiary' && <>
          <Route path="records" element={<BeneficiaryRecords />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="account" element={<AccountPage />} />
        </>}
        {portal === 'government' && <>
          <Route path="projects" element={<Projects basePath="/government" canCreate={false} />} />
          <Route path="projects/:id" element={<ProjectDetail readOnly />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="organizations" element={<TablePage title={t('organizations')} path="/api/admin/organizations" columns={[{ key: 'name_en', label: t('name'), render: (r) => n(r.name_ar, r.name_en) }, { key: 'type', label: t('type') }, { key: 'city', label: t('city') }]} />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="account" element={<AccountPage />} />
        </>}
      </Routes>
      </OrgAccess>
    </Shell>
  );
}

function OrgAccess({ enabled, children }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!enabled) return children;
  const needed = permissionForAppPath(location.pathname);
  if (!canAccess(user, needed)) return <Navigate to="/app" replace />;
  return children;
}

function Finance({ readOnly = false }) {
  return <InvoicesPage mode={readOnly ? 'provider' : 'org'} />;
}

function ProviderProfile() {
  const { n, t } = useI18n();
  const toast = useToast();
  const { data, reload } = useLoad(() => get('/api/provider/me'), []);
  const [license, setLicense] = useState({ title: '', license_no: '', expires_at: '', file: null });
  if (!data?.provider) return <Skeleton />;
  const pending = data.provider.verification_status !== 'verified';
  async function addLicense(e) {
    e.preventDefault();
    try {
      const body = new FormData();
      body.append('title', license.title);
      body.append('license_no', license.license_no);
      if (license.expires_at) body.append('expires_at', license.expires_at);
      if (license.file) body.append('file', license.file);
      await post('/api/provider/licenses', body);
      setLicense({ title: '', license_no: '', expires_at: '', file: null });
      toast(t('toastLicenseAdded'));
      reload();
    } catch (err) { toast(err.message, 'err'); }
  }
  return (
    <>
      <Head title={t('profile')} />
      <div className="card">
        <div className="invoice-brand" style={{ marginBottom: 12 }}>
          {data.provider.logo_path ? <img src={data.provider.logo_path} alt="" /> : <div className="invoice-logo-fallback">{(data.provider.name_en || data.provider.name_ar || 'GI').slice(0, 2)}</div>}
          <div>
            <h2>{n(data.provider.name_ar, data.provider.name_en)}</h2>
            <Status value={data.provider.verification_status} />
            <p className="muted">{data.provider.cr_number} · {data.provider.city}</p>
            {data.provider.vat_number && <p className="muted">{t('vat')}: {data.provider.vat_number}</p>}
          </div>
        </div>
        <Field label={t('providerLogo')}>
          <input type="file" accept="image/*" onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            try {
              const body = new FormData();
              body.append('file', file);
              await post('/api/provider/logo', body);
              toast(t('toastLogoSaved'));
              reload();
            } catch (err) { toast(err.message, 'err'); }
          }} />
        </Field>
        <p className="muted">{t('category')}: {(data.sectors || []).map((sector) => n(sector.name_ar, sector.name_en)).join(' · ') || '—'}</p>
        {data.provider.rejection_reason && <div className="alert">{data.provider.rejection_reason}</div>}
        {pending && <p className="muted">{n('يظهر ملفك للجهات وتُفتح المنافسات بعد اعتماد فريق المنصة.', 'Your profile is shown to organizations and tenders unlock after the platform team approves the registration.')}</p>}
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <h3>{t('licenses')}</h3>
        {(data.licenses || []).map((lic) => (
          <div className="item-row" key={lic.id}>
            <span>{lic.title} · {lic.license_no || '—'}{lic.file_path ? <> · <a href={lic.file_path} target="_blank" rel="noreferrer">{n('المرفق', 'Attachment')}</a></> : null}</span>
            <span className="row">
              <Status value={lic.status} />
              {pending && lic.status !== 'verified' && <button className="btn secondary" onClick={async () => { await del(`/api/provider/licenses/${lic.id}`); reload(); }}>{t('delete')}</button>}
            </span>
          </div>
        ))}
        {pending && (
          <form className="grid grid-2" onSubmit={addLicense} style={{ marginTop: 16 }}>
            <Field label={n('اسم الترخيص أو الشهادة', 'Licence or certificate name')}><input required value={license.title} onChange={(e) => setLicense({ ...license, title: e.target.value })} /></Field>
            <Field label={n('رقم الترخيص', 'Licence number')}><input value={license.license_no} onChange={(e) => setLicense({ ...license, license_no: e.target.value })} /></Field>
            <Field label={n('تاريخ الانتهاء', 'Expiry date')}><input type="date" value={license.expires_at} onChange={(e) => setLicense({ ...license, expires_at: e.target.value })} /></Field>
            <Field label={n('مرفق الترخيص', 'Licence file')}><input type="file" accept=".pdf,image/*" onChange={(e) => setLicense({ ...license, file: e.target.files?.[0] || null })} /></Field>
            <div className="row" style={{ gridColumn: '1 / -1' }}>
              <button className="btn secondary">{n('إضافة الترخيص', 'Add licence')}</button>
              <button type="button" className="btn" onClick={async () => {
                try { await post('/api/provider/submit-review', {}); toast(t('toastProviderSubmitted')); reload(); }
                catch (err) { toast(err.message, 'err'); }
              }}>{n('إرسال للمراجعة', 'Submit for review')}</button>
            </div>
          </form>
        )}
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <h3>{t('performance')}</h3>
        <p>{data.performance.visible ? `${data.performance.accepted_milestones}` : t('faq6a')}</p>
      </div>
    </>
  );
}

function VolunteerHours() {
  const { t } = useI18n();
  const toast = useToast();
  const people = useLoad(() => get('/api/volunteers'), []);
  const logs = useLoad(() => get('/api/volunteer/logs'), []);
  const me = people.data?.[0];
  const [form, setForm] = useState({ hours: 2, activity: '', project_id: 'prj_roads' });
  return (
    <>
      <Head title={t('hoursLog')} />
      {me && (
        <div className="card welcome">
          <h3>{me.name}</h3>
          <p>{me.hours_total} {t('hours')} · {me.skills}</p>
        </div>
      )}
      {me && (
        <form className="card grid grid-3" onSubmit={async (e) => {
          e.preventDefault();
          await post(`/api/volunteers/${me.id}/hours`, form);
          toast(t('toastHoursLogged'));
          people.reload();
          logs.reload();
        }}>
          <Field label={t('hours')}><input type="number" min="1" value={form.hours} onChange={(e) => setForm({ ...form, hours: e.target.value })} /></Field>
          <Field label={t('activity')}><input value={form.activity} onChange={(e) => setForm({ ...form, activity: e.target.value })} required /></Field>
          <button className="btn gold" style={{ alignSelf: 'end' }}>{t('logHours')}</button>
        </form>
      )}
      <div className="card" style={{ marginTop: 16 }}>
        <h3>{t('hoursHistory')}</h3>
        {(logs.data || []).map((log) => (
          <div className="item-row" key={log.id}>
            <span>{log.activity}<div className="muted small">{log.logged_at}</div></span>
            <div className="row"><b>{log.hours}</b>{log.verified ? <span className="badge">{t('verifiedHours')}</span> : <span className="badge warn">{t('pending')}</span>}</div>
          </div>
        ))}
      </div>
    </>
  );
}
