import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { BadgeCheck, Ban, Check, CircleCheck, LayoutGrid, List, MessageSquare, Pencil, Trash2, X } from 'lucide-react';
import { del, get, patch, post } from '../api';
import { useAuth } from '../auth.jsx';
import { useI18n } from '../i18n.jsx';
import { DirectoryView, Empty, Field, Head, Modal, Pagination, PasswordInput, Skeleton, Status, money, useLoad, useToast } from '../ui.jsx';
import InvoicesPage from '../InvoicesPage.jsx';

const ROLES = ['super_admin', 'org_admin', 'org_member', 'provider', 'partner', 'volunteer', 'beneficiary', 'government'];
const ORG_TYPES = ['nonprofit', 'company', 'public', 'partner', 'government', 'private', 'university', 'other'];

function orgTypeLabel(t, type) {
  return t(`orgType_${type}`) === `orgType_${type}` ? type : t(`orgType_${type}`);
}

function initialsFromName(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '•';
  if (parts.length === 1) return parts[0].slice(0, 2);
  return `${parts[0][0] || ''}${parts[1][0] || ''}`;
}

function present(value) {
  const text = String(value ?? '').trim();
  return text && text !== '—' ? text : '';
}

function ReviewChips({ items }) {
  const visible = items.filter((item) => present(item));
  if (!visible.length) return null;
  return (
    <div className="org-card-chips">
      {visible.map((item) => <span key={item}>{item}</span>)}
    </div>
  );
}

function ReviewMeta({ items }) {
  const visible = items.filter((item) => present(item.value));
  if (!visible.length) return null;
  return (
    <div className="org-card-meta-list">
      {visible.map((item) => (
        <span key={item.label} title={`${item.label}: ${item.value}`}>
          {item.label} <b>{item.value}</b>
        </span>
      ))}
    </div>
  );
}

function cardDate(value) {
  return value ? String(value).slice(0, 10) : '';
}

function CardIconButton({ label, tone = 'default', onClick, children }) {
  return (
    <button type="button" className={`org-icon-btn ${tone}`} title={label} aria-label={label} onClick={onClick}>
      {children}
      <span>{label}</span>
    </button>
  );
}

function orgCanDelete(org) {
  return ['active', 'suspended'].includes(org.status);
}

function formatWhen(value, locale) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString(locale === 'en' ? 'en-GB' : 'ar-SA', { dateStyle: 'medium', timeStyle: 'short' });
}

function historyLabel(t, kind) {
  const key = `history_${kind}`;
  return t(key) === key ? kind : t(key);
}

function OrgConversation({ messages, locale, t, n, composer, onSend, sending }) {
  const [draft, setDraft] = useState('');
  const threadRef = useRef(null);
  useEffect(() => {
    if (threadRef.current) threadRef.current.scrollTop = threadRef.current.scrollHeight;
  }, [messages]);
  return (
    <div className="org-chat">
      <div className="org-chat-thread" ref={threadRef}>
        {(messages || []).length ? (messages || []).map((msg) => (
          <article key={msg.id} className={`org-chat-msg ${msg.kind === 'info_response' || msg.actor_role === 'org' ? 'org' : 'admin'}`}>
            <header>
              <b>{msg.kind === 'info_response' || msg.actor_role === 'org' ? (msg.actor_name || t('organisation')) : (msg.actor_name || t('platformAdmin'))}</b>
              <span>{formatWhen(msg.created_at, locale)}</span>
            </header>
            <p>{msg.message || n('طُلبت معلومات إضافية.', 'More information was requested.')}</p>
          </article>
        )) : <p className="muted">{t('orgChatEmpty')}</p>}
      </div>
      {composer && (
        <form className="org-chat-composer" onSubmit={async (e) => {
          e.preventDefault();
          if (!draft.trim() || sending) return;
          const sent = await onSend(draft.trim());
          if (sent) setDraft('');
        }}>
          <textarea value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={t('orgChatPlaceholder')} required />
          <button className="btn" disabled={sending || !draft.trim()}>{t('sendMessage')}</button>
        </form>
      )}
    </div>
  );
}

function OrgHistory({ events, locale, t }) {
  if (!(events || []).length) return <p className="muted">{t('empty')}</p>;
  return (
    <ol className="org-history">
      {(events || []).map((event) => (
        <li key={event.id}>
          <time>{formatWhen(event.created_at, locale)}</time>
          <div>
            <b>{historyLabel(t, event.kind)}</b>
            {event.actor_name ? <span className="muted small"> · {event.actor_name}</span> : null}
            {event.message ? <p>{event.message}</p> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}

function matches(query, values) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return values.some((value) => String(value || '').toLowerCase().includes(q));
}

function DetailItem({ label, value }) {
  return <div><span className="muted small">{label}</span><b>{value || '—'}</b></div>;
}

function StatusTabs({ items, value, onChange }) {
  return (
    <div className="live-tabs status-tabs" role="tablist">
      {items.map(([key, label, count]) => (
        <button key={key} type="button" role="tab" aria-selected={value === key} className={value === key ? 'active' : ''} onClick={() => onChange(key)}>
          {label}
          <span className="tab-count">{count}</span>
        </button>
      ))}
    </div>
  );
}

function ConfirmDelete({ name, onCancel, onConfirm }) {
  const { t } = useI18n();
  return (
    <Modal title={t('delete')} onClose={onCancel}>
      <p>{t('confirmDelete')}</p>
      {name && <p><b>{name}</b></p>}
      <div className="row">
        <button className="btn danger" type="button" onClick={onConfirm}>{t('delete')}</button>
        <button className="btn secondary" type="button" onClick={onCancel}>{t('close')}</button>
      </div>
    </Modal>
  );
}

export function AdminUsers() {
  const { n, t, statusLabel } = useI18n();
  const toast = useToast();
  const { data, reload, loading, error } = useLoad(() => get('/api/admin/users'), []);
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState(null);
  const [current, setCurrent] = useState(null);
  const [detail, setDetail] = useState(null);
  const emptyForm = { email: '', password: '', first_name: '', last_name: '', phone: '', role: 'super_admin', organization_id: '', provider_id: '', status: 'active', permissions: ['dashboard', 'cms', 'blog', 'gallery'] };
  const [form, setForm] = useState(emptyForm);
  const permissionCatalog = useLoad(() => get('/api/admin/permissions'), []);
  const rows = useMemo(() => (data || []).filter((u) => ['super_admin', 'platform_staff'].includes(u.role) && matches(query, [u.email, u.first_name, u.last_name, u.role])), [data, query]);

  function openCreate() {
    setForm(emptyForm);
    setCurrent(null);
    setMode('form');
  }
  function openEdit(user) {
    setCurrent(user);
    setForm({
      email: user.email || '', password: '', first_name: user.first_name || '', last_name: user.last_name || '',
      phone: user.phone || '', role: user.role || 'super_admin', organization_id: user.organization_id || '',
      provider_id: user.provider_id || '', status: user.status || 'active',
      permissions: (user.permissions || []).filter((code) => code !== '*')
    });
    setMode('form');
  }
  async function openDetail(user) {
    setDetail(await get(`/api/admin/users/${user.id}`));
    setMode('detail');
  }
  async function save(e) {
    e.preventDefault();
    try {
      const payload = { ...form, organization_id: null, provider_id: null, permissions: form.role === 'platform_staff' ? form.permissions : ['*'] };
      if (current) {
        if (!payload.password) delete payload.password;
        await patch(`/api/admin/users/${current.id}`, payload);
        toast(t('toastUserUpdated'));
      } else {
        await post('/api/admin/users', payload);
        toast(t('toastUserCreated'));
      }
      setMode(null);
      reload();
    } catch (err) { toast(err.message, 'err'); }
  }
  async function remove() {
    try {
      await del(`/api/admin/users/${current.id}`);
      toast(t('toastUserDeleted'));
      setMode(null);
      reload();
    } catch (err) { toast(err.message, 'err'); }
  }

  return (
    <>
      <Head title={t('platformTeam')} hint={t('platformTeamHint')} action={<button className="btn" onClick={openCreate}>{t('addPlatformUser')}</button>} />
      {error && <div className="alert">{error}</div>}
      <DirectoryView
        storageKey="gi_users_view"
        loading={loading}
        rows={rows}
        search={query}
        onSearch={setQuery}
        searchPlaceholder={t('searchRecords')}
        emptyText={t('empty')}
        onRowClick={openDetail}
        columns={[
          { key: 'name', label: t('name'), render: (u) => `${u.first_name} ${u.last_name}` },
          { key: 'email', label: t('email') },
          { key: 'role', label: t('role'), render: (u) => u.role === 'platform_staff' ? t('internalUser') : t('platformAdminRole') },
          { key: 'status', label: t('status'), render: (u) => <Status value={u.status} /> },
          { key: 'actions', label: t('actions'), render: (u) => (
            <div className="admin-actions">
              <button className="btn secondary" onClick={() => openDetail(u)}>{t('viewDetail')}</button>
              <button className="btn secondary" onClick={() => openEdit(u)}>{t('edit')}</button>
              <button className="btn secondary" onClick={async () => { await patch(`/api/admin/users/${u.id}`, { status: u.status === 'active' ? 'suspended' : 'active' }); reload(); }}>
                {u.status === 'active' ? t('suspend') : t('activateUser')}
              </button>
              <button className="btn danger" onClick={() => { setCurrent(u); setMode('delete'); }}>{t('delete')}</button>
            </div>
          ) }
        ]}
      />
      {mode === 'form' && (
        <Modal title={current ? t('edit') : t('addPlatformUser')} onClose={() => setMode(null)} wide>
          <form onSubmit={save}>
            <div className="grid grid-2">
              <Field label={t('firstName')}><input value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} required /></Field>
              <Field label={t('lastName')}><input value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} required /></Field>
              <Field label={t('email')}><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></Field>
              <Field label={t('phone')}><input name="phone" data-validate="phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
              <Field label={current ? t('optionalPassword') : t('password')}><PasswordInput name="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required={!current} minLength={current ? undefined : 10} /></Field>
              <Field label={t('role')}>
                <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                  <option value="super_admin">{t('platformAdminRole')}</option>
                  <option value="platform_staff">{t('internalUser')}</option>
                </select>
              </Field>
              <Field label={t('status')}>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value="active">{statusLabel('active')}</option>
                  <option value="suspended">{statusLabel('suspended')}</option>
                </select>
              </Field>
            </div>
            {form.role === 'platform_staff' && (
              <div className="team-perm-block" style={{ marginTop: 12 }}>
                <b>{t('adminPermissions')}</b>
                <p className="muted small">{t('adminPermissionsHint')}</p>
                <div className="team-perm-grid">
                  {(permissionCatalog.data || []).map((item) => (
                    <label key={item.code} className="team-perm">
                      <input
                        type="checkbox"
                        checked={(form.permissions || []).includes(item.code)}
                        onChange={(e) => setForm({
                          ...form,
                          permissions: e.target.checked
                            ? [...(form.permissions || []), item.code]
                            : (form.permissions || []).filter((code) => code !== item.code)
                        })}
                      />
                      <span>{t(item.label)}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
            <div className="modal-actions"><button className="btn">{t('save')}</button></div>
          </form>
        </Modal>
      )}
      {mode === 'detail' && detail && (
        <Modal title={t('viewDetail')} onClose={() => setMode(null)} wide>
          <div className="detail-grid">
            <DetailItem label={t('name')} value={`${detail.first_name} ${detail.last_name}`} />
            <DetailItem label={t('email')} value={detail.email} />
            <DetailItem label={t('phone')} value={detail.phone} />
            <DetailItem label={t('role')} value={detail.role === 'platform_staff' ? t('internalUser') : t('platformAdminRole')} />
            <DetailItem label={t('status')} value={detail.status} />
            <DetailItem label={t('lastLogin')} value={detail.last_login_at} />
            <DetailItem label={t('createdAt')} value={detail.created_at} />
          </div>
          <div className="detail-list">
            <h3>{t('members')}</h3>
            {(detail.memberships || []).map((m) => <div className="item-row" key={m.id}><span>{n(m.name_ar, m.name_en)}</span><Status value={m.role} /></div>)}
            {!(detail.memberships || []).length && <p className="muted">{t('empty')}</p>}
          </div>
        </Modal>
      )}
      {mode === 'delete' && current && <ConfirmDelete name={current.email} onCancel={() => setMode(null)} onConfirm={remove} />}
    </>
  );
}

export function AdminOrganizationApprovals() {
  return <AdminOrganizations reviewOnly />;
}

export function AdminOrganizations({ reviewOnly = false }) {
  const { n, t, statusLabel, locale } = useI18n();
  const { user } = useAuth();
  const isAdmin = user?.role === 'super_admin';
  const toast = useToast();
  const { data, reload, loading, error } = useLoad(() => get('/api/admin/organizations'), []);
  const lookups = useLoad(() => get('/api/admin/lookups'), []);
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState(null);
  const [current, setCurrent] = useState(null);
  const [detail, setDetail] = useState(null);
  const emptyForm = { name_ar: '', name_en: '', type: 'nonprofit', cr_number: '', city: '', email: '', phone: '', sector: '', plan_id: 'plan_basic', status: 'active', admin_email: '', admin_password: '', admin_first_name: '', admin_last_name: '' };
  const [form, setForm] = useState(emptyForm);
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [reviewNote, setReviewNote] = useState('');
  const [mailPreview, setMailPreview] = useState(null);
  const [chatSending, setChatSending] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const openedOrg = useRef('');
  const orgTabs = ['all', 'pending', 'info_requested', 'active', 'suspended', 'rejected'];
  const orgTabHints = {
    all: 'orgTabAllHint',
    pending: 'orgTabPendingHint',
    info_requested: 'orgTabInfoHint',
    active: 'orgTabActiveHint',
    suspended: 'orgTabSuspendedHint',
    rejected: 'orgTabRejectedHint'
  };
  const [page, setPage] = useState(1);
  const [view, setView] = useState(() => localStorage.getItem('gi_org_view') || 'grid');
  const [pageSize, setPageSize] = useState(() => {
    const savedView = localStorage.getItem('gi_org_view') || 'grid';
    if (savedView === 'grid') return 9;
    return reviewOnly ? 6 : 10;
  });
  const rows = useMemo(() => (data || []).filter((org) => {
    const statusOk = statusFilter === 'all' || org.status === statusFilter;
    const typeOk = typeFilter === 'all' || org.type === typeFilter;
    return statusOk && typeOk && matches(query, [org.name_ar, org.name_en, org.city, org.email, org.admin_email, org.admin_first_name, org.admin_last_name, org.type, org.plan_name, org.status, org.sector]);
  }), [data, query, statusFilter, typeFilter]);
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageRows = rows.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  useEffect(() => { setPage(1); }, [query, statusFilter, typeFilter]);
  useEffect(() => { if (page > totalPages) setPage(totalPages); }, [page, totalPages]);
  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab && orgTabs.includes(tab) && tab !== statusFilter) setStatusFilter(tab);
    const orgId = searchParams.get('org');
    if (!orgId) {
      openedOrg.current = '';
      return;
    }
    if (!data || openedOrg.current === orgId) return;
    const org = data.find((row) => row.id === orgId);
    if (!org) return;
    openedOrg.current = orgId;
    const nextTab = orgTabs.includes(org.status) ? org.status : (tab && orgTabs.includes(tab) ? tab : 'all');
    setStatusFilter(nextTab);
    openDetail(org);
    setSearchParams({ tab: nextTab }, { replace: true });
  }, [data, searchParams]);

  function changeStatusTab(next) {
    setStatusFilter(next);
    setSearchParams(next === 'all' ? {} : { tab: next }, { replace: true });
  }

  function changePageSize(next) {
    setPageSize(next);
    setPage(1);
  }

  function changePage(next) {
    setPage(next);
    const scroller = document.querySelector('.content');
    if (scroller) scroller.scrollTo({ top: 0, behavior: 'smooth' });
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function changeView(next) {
    setView(next);
    localStorage.setItem('gi_org_view', next);
    setPageSize(next === 'grid' ? 9 : reviewOnly ? 6 : 10);
    setPage(1);
  }

  function renderOrgActions(org, { card = false } = {}) {
    const pending = ['pending', 'info_requested'].includes(org.status);
    if (!card) {
      return (
        <div className="admin-actions">
          <button className="btn secondary" onClick={() => openDetail(org)}>{t('viewDetail')}</button>
          {pending && <button className="btn" onClick={async () => { await post(`/api/admin/organizations/${org.id}/approve`, {}); toast(t('toastOrgApproved')); reload(); }}>{t('approve')}</button>}
          {pending && <button className="btn danger" onClick={() => { setCurrent(org); setReviewNote(''); setMode('reject'); }}>{t('reject')}</button>}
          {pending && <button className="btn secondary" onClick={() => openDetail(org)}>{t('requestInfo')}</button>}
          {org.status === 'active' && <button className="btn secondary" onClick={() => { setCurrent(org); setReviewNote(''); setMode('suspend'); }}>{t('suspendOrg')}</button>}
          {org.status === 'suspended' && <button className="btn secondary" onClick={() => { setCurrent(org); setReviewNote(''); setMode('activate'); }}>{t('activateOrg')}</button>}
          <button className="btn secondary" onClick={() => openEdit(org)}>{t('edit')}</button>
          {!reviewOnly && orgCanDelete(org) && <button className="btn danger" onClick={() => { setCurrent(org); setMode('delete'); }}>{t('delete')}</button>}
        </div>
      );
    }
    return (
      <div className="org-card-actions">
        {pending && <CardIconButton label={t('approve')} tone="approve" onClick={async () => { await post(`/api/admin/organizations/${org.id}/approve`, {}); toast(t('toastOrgApproved')); reload(); }}><Check size={15} /></CardIconButton>}
        {pending && <CardIconButton label={t('reject')} tone="reject" onClick={() => { setCurrent(org); setReviewNote(''); setMode('reject'); }}><X size={15} /></CardIconButton>}
        {pending && <CardIconButton label={t('requestInfo')} onClick={() => openDetail(org)}><MessageSquare size={15} /></CardIconButton>}
        {org.status === 'active' && <CardIconButton label={t('suspendOrg')} onClick={() => { setCurrent(org); setReviewNote(''); setMode('suspend'); }}><Ban size={15} /></CardIconButton>}
        {org.status === 'suspended' && <CardIconButton label={t('activateOrg')} tone="approve" onClick={() => { setCurrent(org); setReviewNote(''); setMode('activate'); }}><CircleCheck size={15} /></CardIconButton>}
        <CardIconButton label={t('edit')} onClick={() => openEdit(org)}><Pencil size={15} /></CardIconButton>
        {!reviewOnly && orgCanDelete(org) && <CardIconButton label={t('delete')} tone="reject" onClick={() => { setCurrent(org); setMode('delete'); }}><Trash2 size={15} /></CardIconButton>}
      </div>
    );
  }

  function renderOrgCard(org, compact = false) {
    const title = n(org.name_ar, org.name_en);
    const person = [org.admin_first_name, org.admin_last_name].filter(Boolean).join(' ');
    const email = org.admin_email || org.email;
    return (
      <article className={`card org-card review-card is-clickable${compact ? ' compact' : ''}`} key={org.id} onClick={() => openDetail(org)}>
        <div className="org-card-profile">
          <div className="org-avatar" aria-hidden="true">{initialsFromName(title)}</div>
          <h3 title={title}>{title}</h3>
          <div className="org-card-badges">
            {org.admin_new ? <span className="badge warn">{t('newItem')}</span> : null}
            <Status value={org.status} />
          </div>
        </div>
        <p className="muted org-card-person">{person || '—'}</p>
        {email ? <p className="muted small org-card-email" dir="ltr" title={email}>{email}</p> : null}
        <ReviewChips items={[
          orgTypeLabel(t, org.type),
          n(org.plan_name_ar, org.plan_name_en || org.plan_name),
          org.city,
          org.sector
        ]} />
        <ReviewMeta items={[
          { label: t('crNumber'), value: org.cr_number },
          { label: t('phone'), value: org.phone },
          { label: t('users'), value: String(org.user_count ?? 0) },
          { label: t('projects'), value: String(org.project_count ?? 0) },
          { label: t('createdAt'), value: cardDate(org.created_at) }
        ]} />
        <div className="org-card-footer" onClick={(e) => e.stopPropagation()}>{renderOrgActions(org, { card: true })}</div>
      </article>
    );
  }

  function openCreate() { setCurrent(null); setForm(emptyForm); setMode('form'); }
  function openEdit(org) {
    const admin = (org.users || []).find((user) => user.role === 'org_admin') || {};
    setCurrent(org);
    setForm({
      name_ar: org.name_ar || '', name_en: org.name_en || '', type: org.type || 'nonprofit', cr_number: org.cr_number || '',
      city: org.city || '', email: org.email || '', phone: org.phone || '', sector: org.sector || '', plan_id: org.plan_id || 'plan_basic', status: org.status || 'active',
      admin_email: org.admin_email || admin.email || '', admin_password: '', admin_first_name: org.admin_first_name || admin.first_name || '', admin_last_name: org.admin_last_name || admin.last_name || '',
      reason: ''
    });
    setMode('form');
  }
  async function openDetail(org) {
    setDetail(await get(`/api/admin/organizations/${org.id}`));
    setMode('detail');
    reload();
  }
  async function save(e) {
    e.preventDefault();
    try {
      if (current) {
        if (form.status === 'suspended' && current.status !== 'suspended') {
          if (!String(form.reason || '').trim()) throw new Error(t('suspensionCommentRequired'));
          await patch(`/api/admin/organizations/${current.id}`, { ...form, reason: String(form.reason).trim() });
          toast(t('toastOrgSuspended'));
        } else if (form.status === 'active' && current.status === 'suspended') {
          if (!String(form.reason || '').trim()) throw new Error(t('activationCommentRequired'));
          await patch(`/api/admin/organizations/${current.id}`, { ...form, reason: String(form.reason).trim() });
          toast(t('toastOrgActivated'));
        } else {
          await patch(`/api/admin/organizations/${current.id}`, form);
          toast(t('toastOrgUpdated'));
        }
      } else {
        await post('/api/admin/organizations', form);
        toast(t('toastOrgCreated'));
      }
      setMode(null);
      reload();
    } catch (err) { toast(err.message, 'err'); }
  }
  async function remove() {
    try {
      await del(`/api/admin/organizations/${current.id}`);
      toast(t('toastOrgDeleted'));
      setMode(null);
      reload();
    } catch (err) { toast(err.message, 'err'); }
  }

  return (
    <>
      <Head
        title={t('organizations')}
        hint={t(orgTabHints[statusFilter] || 'orgTabAllHint')}
        action={<button className="btn" onClick={openCreate}>{t('addOrganisation')}</button>}
      />
      {error && <div className="alert">{error}</div>}
      <StatusTabs
        value={statusFilter}
        onChange={changeStatusTab}
        items={orgTabs.map((key) => [
          key,
          key === 'all' ? t('all') : statusLabel(key),
          key === 'all' ? (data || []).length : (data || []).filter((org) => org.status === key).length
        ])}
      />
      <div className="admin-toolbar org-toolbar">
        <Field label={t('search')}>
          <input className="search" placeholder={t('searchOrganisations')} value={query} onChange={(e) => setQuery(e.target.value)} />
        </Field>
        <Field label={t('organisationType')}>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="all">{t('allTypes')}</option>
            {ORG_TYPES.map((type) => <option key={type} value={type}>{orgTypeLabel(t, type)}</option>)}
          </select>
        </Field>
        <div className="view-toggle" role="group" aria-label={t('viewMode')}>
          <button type="button" className={view === 'list' ? 'is-active' : ''} aria-pressed={view === 'list'} onClick={() => changeView('list')}>
            <List size={16} />
            <span>{t('listView')}</span>
          </button>
          <button type="button" className={view === 'grid' ? 'is-active' : ''} aria-pressed={view === 'grid'} onClick={() => changeView('grid')}>
            <LayoutGrid size={16} />
            <span>{t('gridView')}</span>
          </button>
        </div>
      </div>
      {loading ? <Skeleton /> : !rows.length ? <Empty text={t('empty')} /> : view === 'grid' ? (
        <div className="org-grid review-grid">
          {pageRows.map((org) => renderOrgCard(org, true))}
        </div>
      ) : reviewOnly ? (
        <div className="grid">
          {pageRows.map((org) => renderOrgCard(org))}
        </div>
      ) : (
        <div className="card table-wrap">
          <table>
            <thead><tr><th>{t('name')}</th><th>{t('type')}</th><th>{t('plan')}</th><th>{t('city')}</th><th>{t('status')}</th><th>{t('actions')}</th></tr></thead>
            <tbody>
              {pageRows.map((org) => (
                <tr key={org.id} onClick={() => openDetail(org)} style={{ cursor: 'pointer' }}>
                  <td>{n(org.name_ar, org.name_en)} {org.admin_new ? <span className="badge warn">{t('newItem')}</span> : null}<div className="muted small">{org.admin_email || org.email}</div></td>
                  <td>{orgTypeLabel(t, org.type)}</td>
                  <td>{n(org.plan_name_ar, org.plan_name_en || org.plan_name)}</td>
                  <td>{org.city || '—'}</td>
                  <td><Status value={org.status} /></td>
                  <td onClick={(e) => e.stopPropagation()}>{renderOrgActions(org)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!loading && rows.length > 0 && (
        <Pagination
          page={currentPage}
          pageSize={pageSize}
          total={rows.length}
          onPageChange={changePage}
          pageSizeOptions={view === 'grid' ? [6, 9, 12] : reviewOnly ? [6, 12, 18] : [10, 20, 50]}
          onPageSizeChange={changePageSize}
        />
      )}
      {mode === 'form' && (
        <Modal title={current ? t('edit') : t('addOrganisation')} onClose={() => setMode(null)} wide>
          <form onSubmit={save}>
            <div className="grid grid-2">
              <Field label={t('arabicName')}><input name="name_ar" value={form.name_ar} onChange={(e) => setForm({ ...form, name_ar: e.target.value })} required minLength={2} /></Field>
              <Field label={t('englishName')}><input name="name_en" value={form.name_en} onChange={(e) => setForm({ ...form, name_en: e.target.value })} /></Field>
              <Field label={t('type')}>
                <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  {ORG_TYPES.map((type) => <option key={type} value={type}>{orgTypeLabel(t, type)}</option>)}
                </select>
              </Field>
              <Field label={t('plan')}>
                <select value={form.plan_id} onChange={(e) => setForm({ ...form, plan_id: e.target.value })}>
                  {(lookups.data?.plans || []).map((plan) => <option key={plan.id} value={plan.id}>{n(plan.name_ar, plan.name_en)}</option>)}
                </select>
              </Field>
              <Field label={t('crNumber')}><input name="cr_number" data-validate="cr" inputMode="numeric" maxLength={10} value={form.cr_number} onChange={(e) => setForm({ ...form, cr_number: e.target.value })} /></Field>
              <Field label={t('city')}><input name="city" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></Field>
              <Field label={t('email')}><input name="email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
              <Field label={t('phone')}><input name="phone" data-validate="phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
              <Field label={n('القطاع', 'Sector')}><input value={form.sector} onChange={(e) => setForm({ ...form, sector: e.target.value })} /></Field>
              <Field label={t('status')}>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value="pending">{statusLabel('pending')}</option>
                  <option value="info_requested">{statusLabel('info_requested')}</option>
                  <option value="active">{statusLabel('active')}</option>
                  <option value="suspended">{statusLabel('suspended')}</option>
                  <option value="rejected">{statusLabel('rejected')}</option>
                </select>
              </Field>
            </div>
            {current && form.status === 'suspended' && current.status !== 'suspended' && (
              <Field label={t('suspensionComment')}><textarea value={form.reason || ''} onChange={(e) => setForm({ ...form, reason: e.target.value })} required /></Field>
            )}
            {current && form.status === 'active' && current.status === 'suspended' && (
              <Field label={t('activationComment')}><textarea value={form.reason || ''} onChange={(e) => setForm({ ...form, reason: e.target.value })} required /></Field>
            )}
            {!current && (
              <>
                <p className="muted">{t('provisionAccount')}</p>
                <div className="grid grid-2">
                  <Field label={t('firstName')}><input name="admin_first_name" required minLength={2} value={form.admin_first_name} onChange={(e) => setForm({ ...form, admin_first_name: e.target.value })} /></Field>
                  <Field label={t('lastName')}><input name="admin_last_name" required minLength={2} value={form.admin_last_name} onChange={(e) => setForm({ ...form, admin_last_name: e.target.value })} /></Field>
                  <Field label={t('email')}><input name="admin_email" type="email" required value={form.admin_email} onChange={(e) => setForm({ ...form, admin_email: e.target.value })} /></Field>
                  <Field label={t('password')}><PasswordInput name="admin_password" required minLength={10} autoComplete="new-password" value={form.admin_password} onChange={(e) => setForm({ ...form, admin_password: e.target.value })} /></Field>
                </div>
              </>
            )}
            {current && (
              <div className="grid grid-2">
                <Field label={t('firstName')}><input value={form.admin_first_name} onChange={(e) => setForm({ ...form, admin_first_name: e.target.value })} /></Field>
                <Field label={t('lastName')}><input value={form.admin_last_name} onChange={(e) => setForm({ ...form, admin_last_name: e.target.value })} /></Field>
                <Field label={t('email')}><input type="email" value={form.admin_email} onChange={(e) => setForm({ ...form, admin_email: e.target.value })} /></Field>
              </div>
            )}
            <button className="btn">{t('save')}</button>
          </form>
        </Modal>
      )}
      {mode === 'detail' && detail && (
        <Modal title={n(detail.name_ar, detail.name_en)} onClose={() => setMode(null)} wide>
          <div className="detail-grid">
            <DetailItem label={t('arabicName')} value={detail.name_ar} />
            <DetailItem label={t('englishName')} value={detail.name_en} />
            <DetailItem label={t('organisationType')} value={orgTypeLabel(t, detail.type)} />
            <DetailItem label={t('plan')} value={n(detail.plan_name_ar, detail.plan_name)} />
            <DetailItem label={t('crNumber')} value={detail.cr_number} />
            <DetailItem label={t('city')} value={detail.city} />
            <DetailItem label={t('email')} value={detail.email} />
            <DetailItem label={t('phone')} value={detail.phone} />
            <DetailItem label={n('القطاع', 'Sector')} value={detail.sector} />
            <DetailItem label={t('status')} value={detail.status} />
            <DetailItem label={t('createdAt')} value={formatWhen(detail.created_at, locale)} />
          </div>
          <div className="detail-list">
            {['pending', 'info_requested'].includes(detail.status) && (
              <div className="row" style={{ marginBottom: 12 }}>
                <button className="btn" onClick={async () => { await post(`/api/admin/organizations/${detail.id}/approve`, {}); toast(t('toastOrgApproved')); setMode(null); reload(); }}>{t('approve')}</button>
                <button className="btn danger" onClick={() => { setCurrent(detail); setReviewNote(''); setMode('reject'); }}>{t('reject')}</button>
                <button className="btn secondary" onClick={() => openEdit(detail)}>{t('edit')}</button>
              </div>
            )}
            <h3>{t('orgConversation')}</h3>
            <OrgConversation
              messages={(detail.history || []).filter((event) => (event.kind === 'request_info' || event.kind === 'info_response') && event.message)}
              locale={locale}
              t={t}
              n={n}
              composer={isAdmin && ['pending', 'info_requested'].includes(detail.status)}
              sending={chatSending}
              onSend={async (message) => {
                setChatSending(true);
                try {
                  const result = await post(`/api/admin/organizations/${detail.id}/request-info`, { message });
                  const undelivered = (result.mail || []).filter((mail) => mail.status !== 'sent');
                  if (undelivered.length) toast(n('تم حفظ الطلب، لكن البريد لم يُرسل إلى صندوق الوارد.', 'The request was saved, but the email was not delivered to the inbox.'), 'err');
                  else toast(n('تم إرسال طلب المعلومات إلى بريد الجهة.', 'The information request was emailed to the organisation.'));
                  setDetail(await get(`/api/admin/organizations/${detail.id}`));
                  reload();
                  return true;
                } catch (err) {
                  toast(err.message, 'err');
                  return false;
                } finally {
                  setChatSending(false);
                }
              }}
            />
            <h3>{t('orgHistory')}</h3>
            <OrgHistory events={detail.history} locale={locale} t={t} />
            {detail.status === 'active' && (
              <div className="row" style={{ marginBottom: 12 }}>
                <button className="btn secondary" onClick={() => { setCurrent(detail); setReviewNote(''); setMode('suspend'); }}>{t('suspendOrg')}</button>
              </div>
            )}
            {detail.status === 'suspended' && (
              <div className="row" style={{ marginBottom: 12 }}>
                <button className="btn" onClick={() => { setCurrent(detail); setReviewNote(''); setMode('activate'); }}>{t('activateOrg')}</button>
              </div>
            )}
            <h3>{t('users')}</h3>
            {(detail.users || []).map((u) => <div className="item-row" key={u.id}><span>{u.first_name} {u.last_name} · {u.email}</span><Status value={u.role} /></div>)}
            <h3>{t('projects')}</h3>
            {(detail.projects || []).map((p) => <div className="item-row" key={p.id}><span>{n(p.name_ar, p.name_en)}</span><Status value={p.status} /></div>)}
            <h3>{n('الرسائل المرسلة', 'Sent emails')}</h3>
            {(detail.emails || []).map((mail) => (
              <div className="item-row" key={mail.id}>
                <span>
                  {mail.subject}
                  <div className="muted small">{mail.to_email} · {mail.created_at}</div>
                  {mail.status === 'logged' && <div className="muted small">{n('حُفظت الرسالة ولم تُرسل، لأن إعداد البريد غير مكتمل.', 'The message was saved and not delivered because mail sending is not configured.')}</div>}
                  {mail.error && <div className="muted small">{mail.error}</div>}
                </span>
                <span className="row">
                  <Status value={mail.status} />
                  <button className="btn secondary" type="button" onClick={async () => setMailPreview(await get(`/api/admin/emails/${mail.id}`))}>{n('معاينة', 'Preview')}</button>
                </span>
              </div>
            ))}
            {!(detail.emails || []).length && <p className="muted">{t('empty')}</p>}
          </div>
        </Modal>
      )}
      {mode === 'reject' && current && (
        <Modal title={t('reject')} onClose={() => setMode(null)}>
          <Field label={t('rejectionReason')}><textarea value={reviewNote} onChange={(e) => setReviewNote(e.target.value)} /></Field>
          <button className="btn danger" onClick={async () => {
            try {
              if (!reviewNote.trim()) throw new Error(t('reasonRequired'));
              await post(`/api/admin/organizations/${current.id}/reject`, { reason: reviewNote.trim() });
              toast(t('toastOrgRejected'));
              setMode(null);
              reload();
            } catch (err) { toast(err.message, 'err'); }
          }}>{t('reject')}</button>
        </Modal>
      )}
      {mode === 'suspend' && current && (
        <Modal title={t('suspendOrg')} onClose={() => setMode(null)}>
          <Field label={t('suspensionComment')}><textarea value={reviewNote} onChange={(e) => setReviewNote(e.target.value)} required /></Field>
          <div className="row">
            <button className="btn danger" onClick={async () => {
              try {
                if (!reviewNote.trim()) throw new Error(t('suspensionCommentRequired'));
                const result = await post(`/api/admin/organizations/${current.id}/suspend`, { reason: reviewNote.trim() });
                const undelivered = (result.mail || []).filter((mail) => mail.status !== 'sent');
                if (undelivered.length) toast(n('تم إيقاف الجهة، لكن البريد لم يُرسل.', 'The organisation was suspended, but the email was not delivered.'), 'err');
                else toast(t('toastOrgSuspended'));
                setReviewNote('');
                setMode(null);
                reload();
              } catch (err) { toast(err.message, 'err'); }
            }}>{t('suspendOrg')}</button>
            <button className="btn secondary" type="button" onClick={() => setMode(null)}>{t('cancel')}</button>
          </div>
        </Modal>
      )}
      {mode === 'activate' && current && (
        <Modal title={t('activateOrg')} onClose={() => setMode(null)}>
          <Field label={t('activationComment')}><textarea value={reviewNote} onChange={(e) => setReviewNote(e.target.value)} required /></Field>
          <div className="row">
            <button className="btn" onClick={async () => {
              try {
                if (!reviewNote.trim()) throw new Error(t('activationCommentRequired'));
                const result = await post(`/api/admin/organizations/${current.id}/activate`, { reason: reviewNote.trim() });
                const undelivered = (result.mail || []).filter((mail) => mail.status !== 'sent');
                if (undelivered.length) toast(n('تم تفعيل الجهة، لكن البريد لم يُرسل.', 'The organisation was activated, but the email was not delivered.'), 'err');
                else toast(t('toastOrgActivated'));
                setReviewNote('');
                setMode(null);
                reload();
              } catch (err) { toast(err.message, 'err'); }
            }}>{t('activateOrg')}</button>
            <button className="btn secondary" type="button" onClick={() => setMode(null)}>{t('cancel')}</button>
          </div>
        </Modal>
      )}
      {mode === 'delete' && current && <ConfirmDelete name={n(current.name_ar, current.name_en)} onCancel={() => setMode(null)} onConfirm={remove} />}
      {mailPreview && (
        <Modal title={mailPreview.subject} onClose={() => setMailPreview(null)} wide>
          <p className="muted small">{mailPreview.to_email} · {mailPreview.status}</p>
          <iframe title={mailPreview.subject} className="mail-preview" srcDoc={mailPreview.html || `<pre>${mailPreview.body || ''}</pre>`} />
        </Modal>
      )}
    </>
  );
}

export function AdminProviders() {
  const { n, t, statusLabel } = useI18n();
  const nav = useNavigate();
  const toast = useToast();
  const { data, reload, loading, error } = useLoad(() => get('/api/admin/providers'), []);
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState(null);
  const [current, setCurrent] = useState(null);
  const lookups = useLoad(() => get('/api/admin/lookups'), []);
  const emptyForm = { name_ar: '', name_en: '', cr_number: '', city: '', email: '', phone: '', bio_ar: '', bio_en: '', verification_status: 'pending', nationwide: false, sectors: [], regions: [], user_id: '', user_email: '', user_password: '', first_name: '', last_name: '', license_title: '', license_no: '', license_expires: '' };
  const [form, setForm] = useState(emptyForm);
  const [rejectReason, setRejectReason] = useState('');
  const [reviewNote, setReviewNote] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const [statusFilter, setStatusFilter] = useState('all');
  const [cityFilter, setCityFilter] = useState('all');
  const [sectorFilter, setSectorFilter] = useState('all');
  const openedProvider = useRef('');
  const providerTabs = ['all', 'pending', 'info_requested', 'verified', 'suspended', 'rejected'];
  const [page, setPage] = useState(1);
  const [view, setView] = useState(() => localStorage.getItem('gi_provider_view') || 'grid');
  const [pageSize, setPageSize] = useState(() => ((localStorage.getItem('gi_provider_view') || 'grid') === 'grid' ? 9 : 10));
  const cities = useMemo(() => [...new Set((data || []).map((provider) => provider.city).filter(Boolean))].sort((a, b) => a.localeCompare(b)), [data]);
  const rows = useMemo(() => (data || []).filter((p) => {
    const statusOk = statusFilter === 'all' || p.verification_status === statusFilter;
    const cityOk = cityFilter === 'all' || p.city === cityFilter;
    const sectorOk = sectorFilter === 'all' || `${p.sectors_ar || ''} ${p.sectors_en || ''}`.includes(sectorFilter) || (p.sectors || []).some((sector) => sector.id === sectorFilter || sector.code === sectorFilter);
    return statusOk && cityOk && sectorOk && matches(query, [p.name_ar, p.name_en, p.cr_number, p.city, p.email, p.phone, p.sectors_ar, p.sectors_en, p.regions_ar, p.regions_en, p.verification_status]);
  }), [data, query, statusFilter, cityFilter, sectorFilter]);
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageRows = rows.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  useEffect(() => { setPage(1); }, [query, statusFilter, cityFilter, sectorFilter]);
  useEffect(() => { if (page > totalPages) setPage(totalPages); }, [page, totalPages]);

  function openCreate() { setCurrent(null); setForm(emptyForm); setMode('form'); }
  function toggleFormValue(key, value) {
    setForm((prev) => ({ ...prev, [key]: prev[key].includes(value) ? prev[key].filter((item) => item !== value) : [...prev[key], value] }));
  }
  function coverageText(provider) {
    const sectors = n(provider.sectors_ar, provider.sectors_en) || (provider.sectors || []).map((sector) => n(sector.name_ar, sector.name_en)).join(', ');
    const regions = provider.nationwide ? t('nationwide') : (n(provider.regions_ar, provider.regions_en) || (provider.regions || []).map((region) => n(region.name_ar, region.name_en)).join(', '));
    return {
      sectors: String(sectors || '').split(',').map((item) => item.trim()).filter(Boolean).join(', ') || '—',
      regions: String(regions || '').split(',').map((item) => item.trim()).filter(Boolean).join(', ') || '—'
    };
  }
  async function openEdit(provider) {
    const full = await get(`/api/admin/providers/${provider.id}`);
    const account = (full.users || [])[0] || {};
    setCurrent(full);
    setForm({
      name_ar: full.name_ar || '', name_en: full.name_en || '', cr_number: full.cr_number || '', city: full.city || '',
      email: full.email || '', phone: full.phone || '', bio_ar: full.bio_ar || '', bio_en: full.bio_en || '',
      verification_status: full.verification_status || 'pending', nationwide: Boolean(full.nationwide),
      sectors: (full.sectors || []).map((sector) => sector.id), regions: (full.regions || []).map((region) => region.id),
      user_id: account.id || '', user_email: account.email || '', user_password: '',
      first_name: account.first_name || '', last_name: account.last_name || '',
      license_title: '', license_no: '', license_expires: ''
    });
    setMode('form');
  }
  function openDetail(provider) {
    nav(`/admin/providers/${provider.id}`);
  }
  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab && providerTabs.includes(tab) && tab !== statusFilter) setStatusFilter(tab);
    const providerId = searchParams.get('provider');
    if (!providerId) {
      openedProvider.current = '';
      return;
    }
    if (!data || openedProvider.current === providerId) return;
    const provider = data.find((row) => row.id === providerId);
    if (!provider) return;
    openedProvider.current = providerId;
    nav(`/admin/providers/${providerId}`, { replace: true });
  }, [data, searchParams, nav]);

  function changeStatusTab(next) {
    setStatusFilter(next);
    setSearchParams(next === 'all' ? {} : { tab: next }, { replace: true });
  }
  function changePageSize(next) {
    setPageSize(next);
    setPage(1);
  }
  function changePage(next) {
    setPage(next);
    const scroller = document.querySelector('.content');
    if (scroller) scroller.scrollTo({ top: 0, behavior: 'smooth' });
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function changeView(next) {
    setView(next);
    localStorage.setItem('gi_provider_view', next);
    setPageSize(next === 'grid' ? 9 : 10);
    setPage(1);
  }
  function renderProviderActions(provider, { card = false } = {}) {
    if (!card) {
      return (
        <div className="admin-actions">
          <button className="btn secondary" onClick={() => openDetail(provider)}>{t('viewDetail')}</button>
          {['pending', 'info_requested'].includes(provider.verification_status) && <button className="btn" onClick={async () => {
            try { await post(`/api/admin/providers/${provider.id}/verify`, { status: 'verified' }); toast(t('toastProviderVerified')); reload(); }
            catch (err) { toast(err.message, 'err'); }
          }}>{t('approve')}</button>}
          {['pending', 'info_requested'].includes(provider.verification_status) && <button className="btn danger" onClick={() => { setCurrent(provider); setRejectReason(''); setMode('reject'); }}>{t('reject')}</button>}
          {['pending', 'info_requested'].includes(provider.verification_status) && <button className="btn secondary" onClick={() => { setCurrent(provider); setInfoMessage(''); setMode('info'); }}>{t('requestInfo')}</button>}
          {provider.verification_status === 'verified' && <button className="btn secondary" onClick={() => { setCurrent(provider); setReviewNote(''); setMode('suspend'); }}>{t('suspendProvider')}</button>}
          {provider.verification_status === 'suspended' && <button className="btn secondary" onClick={() => { setCurrent(provider); setReviewNote(''); setMode('activate'); }}>{t('activateProvider')}</button>}
          <button className="btn secondary" onClick={() => openEdit(provider)}>{t('edit')}</button>
          {(provider.verification_status === 'verified' || provider.verification_status === 'suspended') && <button className="btn danger" onClick={() => { setCurrent(provider); setMode('delete'); }}>{t('delete')}</button>}
        </div>
      );
    }
    return (
      <div className="org-card-actions">
        {['pending', 'info_requested'].includes(provider.verification_status) && <CardIconButton label={t('approve')} tone="approve" onClick={async () => {
          try { await post(`/api/admin/providers/${provider.id}/verify`, { status: 'verified' }); toast(t('toastProviderVerified')); reload(); }
          catch (err) { toast(err.message, 'err'); }
        }}><BadgeCheck size={15} /></CardIconButton>}
        {['pending', 'info_requested'].includes(provider.verification_status) && <CardIconButton label={t('reject')} tone="reject" onClick={() => { setCurrent(provider); setRejectReason(''); setMode('reject'); }}><X size={15} /></CardIconButton>}
        {['pending', 'info_requested'].includes(provider.verification_status) && <CardIconButton label={t('requestInfo')} onClick={() => { setCurrent(provider); setInfoMessage(''); setMode('info'); }}><MessageSquare size={15} /></CardIconButton>}
        {provider.verification_status === 'verified' && <CardIconButton label={t('suspendProvider')} onClick={() => { setCurrent(provider); setReviewNote(''); setMode('suspend'); }}><Ban size={15} /></CardIconButton>}
        {provider.verification_status === 'suspended' && <CardIconButton label={t('activateProvider')} tone="approve" onClick={() => { setCurrent(provider); setReviewNote(''); setMode('activate'); }}><CircleCheck size={15} /></CardIconButton>}
        <CardIconButton label={t('edit')} onClick={() => openEdit(provider)}><Pencil size={15} /></CardIconButton>
        {(provider.verification_status === 'verified' || provider.verification_status === 'suspended') && <CardIconButton label={t('delete')} tone="reject" onClick={() => { setCurrent(provider); setMode('delete'); }}><Trash2 size={15} /></CardIconButton>}
      </div>
    );
  }
  function renderProviderCard(provider, compact = false) {
    const title = n(provider.name_ar, provider.name_en);
    const person = [provider.contact_first_name, provider.contact_last_name].filter(Boolean).join(' ');
    return (
      <article className={`card org-card review-card is-clickable${compact ? ' compact' : ''}`} key={provider.id} onClick={() => openDetail(provider)}>
        <div className="org-card-profile">
          <div className="org-avatar" aria-hidden="true">{initialsFromName(title)}</div>
          <h3 title={title}>{title}</h3>
          <div className="org-card-badges">
            {provider.admin_new ? <span className="badge warn">{t('newItem')}</span> : null}
            <Status value={provider.verification_status} />
          </div>
        </div>
        <p className="muted org-card-person">{person || '—'}</p>
        <p className="muted small org-card-email" dir="ltr" title={provider.email}>{provider.email || '—'}</p>
        <ReviewChips items={[provider.city, coverageText(provider).sectors]} />
        <ReviewMeta items={[
          { label: t('crNumber'), value: provider.cr_number },
          { label: t('phone'), value: provider.phone },
          { label: t('licenses'), value: String(provider.license_count || 0) },
          { label: t('users'), value: String(provider.user_count ?? 0) },
          { label: n('العروض', 'Bids'), value: String(provider.bid_count ?? 0) },
          { label: t('createdAt'), value: cardDate(provider.created_at) }
        ]} />
        {coverageText(provider).regions && coverageText(provider).regions !== '—' ? <p className="muted small">{t('regionsServe')}: {coverageText(provider).regions}</p> : null}
        {provider.rejection_reason && <p className="org-card-note">{t('rejectionReason')}: {provider.rejection_reason}</p>}
        <div className="org-card-footer" onClick={(e) => e.stopPropagation()}>{renderProviderActions(provider, { card: true })}</div>
      </article>
    );
  }
  async function save(e) {
    e.preventDefault();
    try {
      if (!form.sectors.length) throw new Error(n('اختر قطاعاً واحداً على الأقل.', 'Choose at least one sector.'));
      if (!form.nationwide && !form.regions.length) throw new Error(n('اختر منطقة واحدة على الأقل، أو كل مناطق المملكة.', 'Choose at least one region, or every region of the Kingdom.'));
      if (current) {
        await patch(`/api/admin/providers/${current.id}`, form);
        toast(t('toastProviderUpdated'));
      } else {
        await post('/api/admin/providers', form);
        toast(t('toastProviderCreated'));
      }
      setMode(null);
      reload();
    } catch (err) { toast(err.message, 'err'); }
  }
  async function remove() {
    try {
      await del(`/api/admin/providers/${current.id}`);
      toast(t('toastProviderDeleted'));
      setMode(null);
      reload();
    } catch (err) { toast(err.message, 'err'); }
  }

  return (
    <>
      <Head title={t('providers')} hint={t('providerProfileHint')} action={<button className="btn" onClick={openCreate}>{t('addProvider')}</button>} />
      {error && <div className="alert">{error}</div>}
      <StatusTabs
        value={statusFilter}
        onChange={changeStatusTab}
        items={providerTabs.map((key) => [
          key,
          key === 'all' ? t('all') : statusLabel(key),
          key === 'all' ? (data || []).length : (data || []).filter((provider) => provider.verification_status === key).length
        ])}
      />
      <div className="admin-toolbar org-toolbar">
        <Field label={t('search')}>
          <input className="search" placeholder={t('searchProviders')} value={query} onChange={(e) => setQuery(e.target.value)} />
        </Field>
        <Field label={t('city')}>
          <select value={cityFilter} onChange={(e) => setCityFilter(e.target.value)}>
            <option value="all">{t('allCities')}</option>
            {cities.map((city) => <option key={city} value={city}>{city}</option>)}
          </select>
        </Field>
        <Field label={t('category')}>
          <select value={sectorFilter} onChange={(e) => setSectorFilter(e.target.value)}>
            <option value="all">{t('allSectors')}</option>
            {(lookups.data?.sectors || []).map((sector) => <option key={sector.id} value={sector.name_en}>{n(sector.name_ar, sector.name_en)}</option>)}
          </select>
        </Field>
        <div className="view-toggle" role="group" aria-label={t('viewMode')}>
          <button type="button" className={view === 'list' ? 'is-active' : ''} aria-pressed={view === 'list'} onClick={() => changeView('list')}>
            <List size={16} />
            <span>{t('listView')}</span>
          </button>
          <button type="button" className={view === 'grid' ? 'is-active' : ''} aria-pressed={view === 'grid'} onClick={() => changeView('grid')}>
            <LayoutGrid size={16} />
            <span>{t('gridView')}</span>
          </button>
        </div>
      </div>
      {loading ? <Skeleton /> : !rows.length ? <Empty text={t('empty')} /> : view === 'grid' ? (
        <div className="org-grid review-grid">
          {pageRows.map((provider) => renderProviderCard(provider, true))}
        </div>
      ) : (
        <div className="card table-wrap">
          <table>
            <thead><tr><th>{t('name')}</th><th>{t('crNumber')}</th><th>{t('city')}</th><th>{t('phone')}</th><th>{t('sectors')}</th><th>{t('regions')}</th><th>{t('licenses')}</th><th>{t('status')}</th><th>{t('actions')}</th></tr></thead>
            <tbody>
              {pageRows.map((p) => (
                <tr key={p.id} onClick={() => openDetail(p)} style={{ cursor: 'pointer' }}>
                  <td>{n(p.name_ar, p.name_en)} {p.admin_new ? <span className="badge warn">{t('newItem')}</span> : null}<div className="muted small">{p.email}</div></td>
                  <td>{p.cr_number}</td>
                  <td>{p.city || '—'}</td>
                  <td>{p.phone || '—'}</td>
                  <td>{coverageText(p).sectors}</td>
                  <td>{coverageText(p).regions}</td>
                  <td>{p.license_count || 0}</td>
                  <td><Status value={p.verification_status} /></td>
                  <td onClick={(e) => e.stopPropagation()}>{renderProviderActions(p)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!loading && rows.length > 0 && (
        <Pagination
          page={currentPage}
          pageSize={pageSize}
          total={rows.length}
          onPageChange={changePage}
          pageSizeOptions={view === 'grid' ? [6, 9, 12] : [10, 20, 50]}
          onPageSizeChange={changePageSize}
        />
      )}
      {mode === 'suspend' && current && (
        <Modal title={t('suspendProvider')} onClose={() => setMode(null)}>
          <Field label={t('suspensionComment')}><textarea value={reviewNote} onChange={(e) => setReviewNote(e.target.value)} required /></Field>
          <div className="row">
            <button className="btn danger" onClick={async () => {
              try {
                if (!reviewNote.trim()) throw new Error(t('suspensionCommentRequired'));
                await post(`/api/admin/providers/${current.id}/suspend`, { reason: reviewNote.trim() });
                toast(t('toastProviderSuspended'));
                setReviewNote('');
                setMode(null);
                reload();
              } catch (err) { toast(err.message, 'err'); }
            }}>{t('suspendProvider')}</button>
            <button className="btn secondary" type="button" onClick={() => setMode(null)}>{t('cancel')}</button>
          </div>
        </Modal>
      )}
      {mode === 'activate' && current && (
        <Modal title={t('activateProvider')} onClose={() => setMode(null)}>
          <Field label={t('activationComment')}><textarea value={reviewNote} onChange={(e) => setReviewNote(e.target.value)} /></Field>
          <div className="row">
            <button className="btn" onClick={async () => {
              try {
                await post(`/api/admin/providers/${current.id}/activate`, { note: reviewNote.trim() });
                toast(t('toastProviderActivated'));
                setReviewNote('');
                setMode(null);
                reload();
              } catch (err) { toast(err.message, 'err'); }
            }}>{t('activateProvider')}</button>
            <button className="btn secondary" type="button" onClick={() => setMode(null)}>{t('cancel')}</button>
          </div>
        </Modal>
      )}
      {mode === 'form' && (
        <Modal title={current ? t('edit') : t('addProvider')} onClose={() => setMode(null)} wide>
          <form onSubmit={save}>
            <div className="grid grid-2">
              <Field label={t('arabicName')}><input value={form.name_ar} onChange={(e) => setForm({ ...form, name_ar: e.target.value })} required /></Field>
              <Field label={t('englishName')}><input value={form.name_en} onChange={(e) => setForm({ ...form, name_en: e.target.value })} /></Field>
              <Field label={t('crNumber')}><input name="cr_number" data-validate="cr" required inputMode="numeric" maxLength={10} value={form.cr_number} onChange={(e) => setForm({ ...form, cr_number: e.target.value })} /></Field>
              <Field label={t('city')}><input name="city" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></Field>
              <Field label={t('contactEmail')}><input name="email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
              <Field label={t('phone')}><input name="phone" data-validate="phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
              <Field label={t('status')}>
                <select value={form.verification_status} onChange={(e) => setForm({ ...form, verification_status: e.target.value })}>
                  <option value="pending">{statusLabel('pending')}</option>
                  <option value="verified">{statusLabel('verified')}</option>
                  <option value="suspended">{statusLabel('suspended')}</option>
                  <option value="rejected">{statusLabel('rejected')}</option>
                </select>
              </Field>
            </div>
            <fieldset className="provider-admin-coverage">
              <legend>{t('category')} *</legend>
              <Field label={t('category')}>
                <select
                  value=""
                  onChange={(e) => {
                    const id = e.target.value;
                    if (id && !form.sectors.includes(id)) setForm({ ...form, sectors: [...form.sectors, id] });
                  }}
                >
                  <option value="">{n('اختر فئة', 'Choose a category')}</option>
                  {(lookups.data?.sectors || []).filter((sector) => !form.sectors.includes(sector.id)).map((sector) => (
                    <option key={sector.id} value={sector.id}>{n(sector.name_ar, sector.name_en)}</option>
                  ))}
                </select>
              </Field>
              <div className="provider-selected-cats">
                {form.sectors.map((id) => {
                  const sector = (lookups.data?.sectors || []).find((item) => item.id === id);
                  return (
                    <button type="button" className="provider-cat-chip" key={id} onClick={() => toggleFormValue('sectors', id)}>
                      {sector ? n(sector.name_ar, sector.name_en) : id} ×
                    </button>
                  );
                })}
              </div>
            </fieldset>
            <fieldset className="provider-admin-coverage">
              <legend>{t('regionsServe')} *</legend>
              <label className="provider-check" style={{ marginBottom: 12 }}>
                <input type="checkbox" checked={form.nationwide} onChange={(e) => setForm({ ...form, nationwide: e.target.checked })} />
                {t('nationwide')}
              </label>
              {!form.nationwide && (
                <div className="provider-check-grid regions">
                  {(lookups.data?.regions || []).map((region) => (
                    <label className="provider-check" key={region.id}>
                      <input type="checkbox" checked={form.regions.includes(region.id)} onChange={() => toggleFormValue('regions', region.id)} />
                      {n(region.name_ar, region.name_en)}
                    </label>
                  ))}
                </div>
              )}
            </fieldset>
            <Field label={t('bio')}><textarea value={form.bio_en || form.bio_ar} onChange={(e) => setForm({ ...form, bio_ar: e.target.value, bio_en: e.target.value })} /></Field>
            <p className="muted">{current ? t('linkedUsers') : t('provisionAccount')}</p>
            <div className="grid grid-2">
              <Field label={t('firstName')}><input name="first_name" required={!current} minLength={2} value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} /></Field>
              <Field label={t('lastName')}><input name="last_name" required={!current} minLength={2} value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} /></Field>
              <Field label={t('signInEmail')}><input name="user_email" type="email" required={!current} value={form.user_email} onChange={(e) => setForm({ ...form, user_email: e.target.value })} /></Field>
              {!current && <Field label={t('password')}><PasswordInput name="user_password" required minLength={10} autoComplete="new-password" value={form.user_password} onChange={(e) => setForm({ ...form, user_password: e.target.value })} /></Field>}
            </div>
            {!current && (
              <div className="grid grid-2">
                <Field label={n('اسم الترخيص أو الشهادة', 'Licence or certificate name')}><input value={form.license_title} onChange={(e) => setForm({ ...form, license_title: e.target.value })} /></Field>
                <Field label={n('رقم الترخيص', 'Licence number')}><input value={form.license_no} onChange={(e) => setForm({ ...form, license_no: e.target.value })} /></Field>
                <Field label={n('تاريخ الانتهاء', 'Expiry date')}><input type="date" value={form.license_expires} onChange={(e) => setForm({ ...form, license_expires: e.target.value })} /></Field>
              </div>
            )}
            <button className="btn">{t('save')}</button>
          </form>
        </Modal>
      )}
      {mode === 'reject' && current && (
        <Modal title={t('reject')} onClose={() => setMode(null)}>
          <Field label={t('rejectionReason')}><textarea value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} required /></Field>
          <button className="btn danger" onClick={async () => {
            if (!rejectReason.trim()) return toast(t('reasonRequired'), 'err');
            try {
              await post(`/api/admin/providers/${current.id}/verify`, { status: 'rejected', reason: rejectReason.trim() });
              toast(t('toastProviderRejected'));
              setMode(null);
              reload();
            } catch (err) { toast(err.message, 'err'); }
          }}>{t('reject')}</button>
        </Modal>
      )}
      {mode === 'info' && current && (
        <Modal title={t('requestInfo')} onClose={() => setMode(null)}>
          <p className="muted">{n(current.name_ar, current.name_en)}</p>
          <Field label={n('المعلومات المطلوبة', 'Required information')}><textarea value={infoMessage} onChange={(e) => setInfoMessage(e.target.value)} required /></Field>
          <button className="btn" onClick={async () => {
            if (!infoMessage.trim()) return toast(n('أدخل المعلومات المطلوبة.', 'Describe the information required.'), 'err');
            try {
              await post(`/api/admin/providers/${current.id}/request-info`, { message: infoMessage.trim() });
              toast(n('تم إرسال طلب المعلومات إلى بريد مزوّد الخدمة.', 'The information request was emailed to the provider.'));
              setMode(null);
              reload();
            } catch (err) { toast(err.message, 'err'); }
          }}>{t('save')}</button>
        </Modal>
      )}
      {mode === 'delete' && current && <ConfirmDelete name={n(current.name_ar, current.name_en)} onCancel={() => setMode(null)} onConfirm={remove} />}
    </>
  );
}

export function AdminProviderDetailPage() {
  const { id } = useParams();
  const { n, t, locale } = useI18n();
  const nav = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const { data, reload, loading, error } = useLoad(() => get(`/api/admin/providers/${id}`), [id]);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [suspendOpen, setSuspendOpen] = useState(false);
  const [licenseReject, setLicenseReject] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [suspendReason, setSuspendReason] = useState('');
  const [chatSending, setChatSending] = useState(false);
  const pendingReview = data && ['pending', 'info_requested'].includes(data.verification_status);
  if (loading) return <Skeleton rows={6} />;
  if (error || !data) return <Empty text={error || t('empty')} />;
  async function rejectProvider() {
    if (!rejectReason.trim()) return toast(t('reasonRequired'), 'err');
    try {
      await post(`/api/admin/providers/${data.id}/verify`, { status: 'rejected', reason: rejectReason.trim() });
      toast(t('toastProviderRejected'));
      setRejectOpen(false);
      setRejectReason('');
      reload();
    } catch (err) { toast(err.message, 'err'); }
  }
  async function rejectLicense() {
    if (!rejectReason.trim()) return toast(t('reasonRequired'), 'err');
    try {
      await post(`/api/admin/providers/${data.id}/licenses/${licenseReject.id}/review`, { status: 'rejected', note: rejectReason.trim() });
      toast(t('toastLicenseRejected'));
      setLicenseReject(null);
      setRejectReason('');
      reload();
    } catch (err) { toast(err.message, 'err'); }
  }
  return (
    <>
      <div className="muted small"><Link to="/admin/providers">{t('providers')}</Link> / {n(data.name_ar, data.name_en)}</div>
      <div className="detail-hero">
        <Head title={n(data.name_ar, data.name_en)} hint={data.email || data.city || ''} />
        <div className="detail-hero-actions">
          <Status value={data.verification_status} />
          {pendingReview && (
            <button className="btn" onClick={async () => {
              try { await post(`/api/admin/providers/${data.id}/verify`, { status: 'verified' }); toast(t('toastProviderVerified')); reload(); }
              catch (err) { toast(err.message, 'err'); }
            }}>{t('approve')}</button>
          )}
          {pendingReview && <button className="btn danger" onClick={() => { setRejectReason(''); setRejectOpen(true); }}>{t('reject')}</button>}
          {data.verification_status === 'verified' && <button className="btn secondary" onClick={() => { setSuspendReason(''); setSuspendOpen(true); }}>{t('suspendProvider')}</button>}
          {data.verification_status === 'suspended' && <button className="btn" onClick={async () => {
            try {
              await post(`/api/admin/providers/${data.id}/activate`, {});
              toast(t('toastProviderActivated'));
              reload();
            } catch (err) { toast(err.message, 'err'); }
          }}>{t('activateProvider')}</button>}
        </div>
      </div>
      <div className="card detail-section">
        <h3>{t('providerProfile')}</h3>
        {data.logo_path && <div className="invoice-brand" style={{ marginBottom: 12 }}><img src={data.logo_path} alt="" /><div><b>{n(data.name_ar, data.name_en)}</b><div className="muted small">{data.vat_number || data.cr_number}</div></div></div>}
        <div className="detail-grid">
          <DetailItem label={t('arabicName')} value={data.name_ar} />
          <DetailItem label={t('englishName')} value={data.name_en} />
          <DetailItem label={t('crNumber')} value={data.cr_number} />
          <DetailItem label={t('city')} value={data.city} />
          <DetailItem label={t('category')} value={(data.sectors || []).map((sector) => n(sector.name_ar, sector.name_en)).join(' · ') || '—'} />
          <DetailItem label={t('contactEmail')} value={data.email} />
          <DetailItem label={t('phone')} value={data.phone} />
          <DetailItem label={t('status')} value={data.verification_status} />
          <DetailItem label={t('rejectionReason')} value={data.rejection_reason} />
          <DetailItem label={n('طلب المعلومات', 'Information request')} value={data.info_request} />
          <DetailItem label={n('رد المزوّد', 'Provider reply')} value={data.info_response} />
          <DetailItem label={t('createdAt')} value={data.created_at} />
          <DetailItem label={n('تاريخ التوثيق', 'Verified at')} value={data.verified_at} />
          <DetailItem label={t('nationwide')} value={data.nationwide ? t('yes') : t('no')} />
        </div>
        <p style={{ marginTop: 16 }}>{n(data.bio_ar, data.bio_en) || '—'}</p>
      </div>
      <div className="grid grid-2" style={{ marginBottom: 16 }}>
        <div className="card">
          <h3>{t('sectorsServe')}</h3>
          {!(data.sectors || []).length ? <p className="muted">{t('empty')}</p> : (data.sectors || []).map((sector) => <div className="item-row" key={sector.id}><span>{n(sector.name_ar, sector.name_en)}</span></div>)}
        </div>
        <div className="card">
          <h3>{t('regionsServe')}</h3>
          {data.nationwide ? <p>{t('nationwide')}</p> : !(data.regions || []).length ? <p className="muted">{t('empty')}</p> : (data.regions || []).map((region) => <div className="item-row" key={region.id}><span>{n(region.name_ar, region.name_en)}</span></div>)}
        </div>
      </div>
      {pendingReview && (
        <div className="card detail-section">
          <h3>{t('orgConversation')}</h3>
          <OrgConversation
            messages={(data.history || []).filter((event) => (event.kind === 'request_info' || event.kind === 'info_response') && event.message)}
            locale={locale}
            t={t}
            n={n}
            composer={user?.role === 'super_admin'}
            sending={chatSending}
            onSend={async (message) => {
              setChatSending(true);
              try {
                const result = await post(`/api/admin/providers/${data.id}/request-info`, { message });
                const undelivered = (result.mail || []).filter((mail) => mail.status !== 'sent');
                if (undelivered.length) toast(n('تم حفظ الطلب، لكن البريد لم يُرسل إلى صندوق الوارد.', 'The request was saved, but the email was not delivered to the inbox.'), 'err');
                else toast(n('تم إرسال طلب المعلومات إلى بريد مزوّد الخدمة.', 'The information request was emailed to the provider.'));
                reload();
                return true;
              } catch (err) {
                toast(err.message, 'err');
                return false;
              } finally {
                setChatSending(false);
              }
            }}
          />
        </div>
      )}
      <div className="card" style={{ marginBottom: 16 }}>
        <h3>{t('orgHistory')}</h3>
        <OrgHistory events={data.history} locale={locale} t={t} />
      </div>
      <div className="card detail-section">
        <h3>{t('licenses')}</h3>
        {!(data.licenses || []).length && <p className="muted">{n('لم يُرسل المزوّد تراخيص بعد.', 'This provider has not submitted licences yet.')}</p>}
        {(data.licenses || []).map((lic) => (
          <div className="item-row" key={lic.id}>
            <span>
              {lic.title} · {lic.license_no || '—'}
              {lic.expires_at ? ` · ${lic.expires_at}` : ''}
              {lic.review_note ? <div className="muted small">{lic.review_note}</div> : null}
              {lic.file_path ? <> · <a href={lic.file_path} target="_blank" rel="noreferrer">{n('المرفق', 'Attachment')}</a></> : null}
            </span>
            <span className="row">
              <Status value={lic.status} />
              {lic.status !== 'verified' && <button className="btn" onClick={async () => { await post(`/api/admin/providers/${data.id}/licenses/${lic.id}/review`, { status: 'verified' }); toast(t('toastLicenseVerified')); reload(); }}>{t('verify')}</button>}
              {lic.status !== 'rejected' && <button className="btn danger" onClick={() => { setLicenseReject(lic); setRejectReason(''); }}>{t('reject')}</button>}
            </span>
          </div>
        ))}
      </div>
      <div className="grid grid-2">
        <div className="card">
          <h3>{t('linkedUsers')}</h3>
          {!(data.users || []).length ? <p className="muted">{t('empty')}</p> : (data.users || []).map((u) => <div className="item-row" key={u.id}><span>{u.first_name} {u.last_name} · {u.email}{u.phone ? ` · ${u.phone}` : ''}</span><Status value={u.status} /></div>)}
        </div>
        <div className="card">
          <h3>{t('bids')}</h3>
          {!(data.bids || []).length ? <p className="muted">{t('empty')}</p> : (data.bids || []).map((b) => <div className="item-row" key={b.id}><span>{money(b.amount_sar)} · {b.submitted_at || '—'}</span><Status value={b.status} /></div>)}
        </div>
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <h3>{t('contracts')}</h3>
        {!(data.contracts || []).length ? <p className="muted">{t('empty')}</p> : (data.contracts || []).map((contract) => (
          <button type="button" className="item-row" key={contract.id} style={{ width: '100%', background: 'none', border: 0, cursor: 'pointer', textAlign: 'start' }} onClick={() => nav(`/admin/contracts/${contract.id}`)}>
            <span>{contract.title || contract.id}<div className="muted small">{money(contract.value_sar)}</div></span>
            <Status value={contract.status} />
          </button>
        ))}
      </div>
      {rejectOpen && (
        <Modal title={t('reject')} onClose={() => setRejectOpen(false)}>
          <Field label={t('rejectionReason')}><textarea value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} required /></Field>
          <button className="btn danger" onClick={rejectProvider}>{t('reject')}</button>
        </Modal>
      )}
      {suspendOpen && (
        <Modal title={t('suspendProvider')} onClose={() => setSuspendOpen(false)}>
          <Field label={t('suspensionComment')}><textarea value={suspendReason} onChange={(e) => setSuspendReason(e.target.value)} required /></Field>
          <button className="btn danger" onClick={async () => {
            if (!suspendReason.trim()) return toast(t('suspensionCommentRequired'), 'err');
            try {
              await post(`/api/admin/providers/${data.id}/suspend`, { reason: suspendReason.trim() });
              toast(t('toastProviderSuspended'));
              setSuspendOpen(false);
              reload();
            } catch (err) { toast(err.message, 'err'); }
          }}>{t('suspendProvider')}</button>
        </Modal>
      )}
      {licenseReject && (
        <Modal title={t('reject')} onClose={() => setLicenseReject(null)}>
          <p className="muted">{licenseReject.title}</p>
          <Field label={t('rejectionReason')}><textarea value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} required /></Field>
          <button className="btn danger" onClick={rejectLicense}>{t('reject')}</button>
        </Modal>
      )}
    </>
  );
}

export function AdminWalkthroughs() {
  const { t } = useI18n();
  const toast = useToast();
  const { data, reload, loading } = useLoad(() => get('/api/admin/inbox?kind=demo'), []);
  const [detail, setDetail] = useState(null);
  const [current, setCurrent] = useState(null);
  const [query, setQuery] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const openedItem = useRef('');
  const rows = useMemo(() => (data || []).filter((item) => matches(query, [item.name, item.organization, item.email, item.phone, item.message, item.status])), [data, query]);
  useEffect(() => {
    const itemId = searchParams.get('item');
    if (!itemId) {
      openedItem.current = '';
      return;
    }
    if (!data || openedItem.current === itemId) return;
    const item = data.find((row) => row.id === itemId);
    if (!item) return;
    openedItem.current = itemId;
    get(`/api/admin/inbox/${item.id}`).then(setDetail);
    setSearchParams({}, { replace: true });
  }, [data, searchParams]);
  return (
    <>
      <Head title={t('walkthroughRequests')} hint={t('walkthroughHint')} />
      <DirectoryView
        storageKey="gi_walkthrough_view"
        loading={loading}
        rows={rows}
        search={query}
        onSearch={setQuery}
        searchPlaceholder={t('searchRecords')}
        emptyText={t('empty')}
        onRowClick={async (item) => setDetail(await get(`/api/admin/inbox/${item.id}`))}
        columns={[
          { key: 'name', label: t('name'), render: (item) => <>{item.name || '—'}<div className="muted small">{item.message}</div></> },
          { key: 'organisation', label: t('organisation'), render: (item) => item.organization || '—' },
          { key: 'email', label: t('email') },
          { key: 'phone', label: t('phone'), render: (item) => item.phone || '—' },
          { key: 'status', label: t('status'), render: (item) => <Status value={item.status} /> },
          { key: 'created_at', label: t('createdAt') },
          { key: 'actions', label: t('actions'), render: (item) => (
            <div className="admin-actions">
              <button className="btn secondary" onClick={async () => setDetail(await get(`/api/admin/inbox/${item.id}`))}>{t('viewDetail')}</button>
              {item.status !== 'closed' && <button className="btn secondary" onClick={async () => { await patch(`/api/admin/inbox/${item.id}`, { status: 'closed' }); reload(); }}>{t('closeItem')}</button>}
              <button className="btn danger" onClick={() => setCurrent(item)}>{t('delete')}</button>
            </div>
          ) }
        ]}
      />
      {detail && (
        <Modal title={t('walkthroughRequests')} onClose={() => setDetail(null)} wide>
          <div className="detail-grid">
            <DetailItem label={t('name')} value={detail.name} />
            <DetailItem label={t('organisation')} value={detail.organization} />
            <DetailItem label={t('email')} value={detail.email} />
            <DetailItem label={t('phone')} value={detail.phone} />
            <DetailItem label={t('status')} value={detail.status} />
            <DetailItem label={t('createdAt')} value={detail.created_at} />
          </div>
          <p style={{ marginTop: 12 }}>{detail.message}</p>
        </Modal>
      )}
      {current && (
        <ConfirmDelete name={current.email} onCancel={() => setCurrent(null)} onConfirm={async () => {
          await del(`/api/admin/inbox/${current.id}`);
          toast(t('toastInboxDeleted'));
          setCurrent(null);
          reload();
        }} />
      )}
    </>
  );
}

export function AdminInbox() {
  const { t } = useI18n();
  const toast = useToast();
  const { data, reload, loading } = useLoad(() => get('/api/admin/inbox'), []);
  const [detail, setDetail] = useState(null);
  const [current, setCurrent] = useState(null);
  return (
    <>
      <Head title={t('inbox')} />
      <DirectoryView
        storageKey="gi_inbox_view"
        loading={loading}
        rows={data || []}
        emptyText={t('empty')}
        onRowClick={async (item) => setDetail(await get(`/api/admin/inbox/${item.id}`))}
        columns={[
          { key: 'kind', label: t('kind') },
          { key: 'email', label: t('email') },
          { key: 'subject', label: t('name'), render: (item) => item.subject || item.message || '—' },
          { key: 'status', label: t('status'), render: (item) => <Status value={item.status} /> },
          { key: 'actions', label: t('actions'), render: (item) => (
            <div className="admin-actions">
              <button className="btn secondary" onClick={async () => setDetail(await get(`/api/admin/inbox/${item.id}`))}>{t('viewDetail')}</button>
              {item.status !== 'closed' && <button className="btn secondary" onClick={async () => { await patch(`/api/admin/inbox/${item.id}`, { status: 'closed' }); reload(); }}>{t('closeItem')}</button>}
              <button className="btn danger" onClick={() => setCurrent(item)}>{t('delete')}</button>
            </div>
          ) }
        ]}
      />
      {detail && (
        <Modal title={t('viewDetail')} onClose={() => setDetail(null)} wide>
          <div className="detail-grid">
            <DetailItem label={t('kind')} value={detail.kind} />
            <DetailItem label={t('name')} value={detail.name} />
            <DetailItem label={t('organisation')} value={detail.organization} />
            <DetailItem label={t('email')} value={detail.email} />
            <DetailItem label={t('phone')} value={detail.phone} />
            <DetailItem label={t('title')} value={detail.subject} />
            <DetailItem label={t('status')} value={detail.status} />
            <DetailItem label={t('createdAt')} value={detail.created_at} />
          </div>
          <p style={{ marginTop: 12 }}>{detail.message}</p>
        </Modal>
      )}
      {current && (
        <ConfirmDelete name={current.email} onCancel={() => setCurrent(null)} onConfirm={async () => {
          await del(`/api/admin/inbox/${current.id}`);
          toast(t('toastInboxDeleted'));
          setCurrent(null);
          reload();
        }} />
      )}
    </>
  );
}

export function AdminInvoices() {
  return <InvoicesPage mode="admin" />;
}

export function AdminBidFollowups() {
  const { n, t } = useI18n();
  const toast = useToast();
  const { data, reload, loading } = useLoad(() => get('/api/admin/bid-followups'), []);
  const [note, setNote] = useState('');
  const [current, setCurrent] = useState(null);
  return (
    <>
      <Head title={t('bidFollowups')} hint={t('bidFollowupsHint')} />
      <DirectoryView
        storageKey="gi_bid_followup_view"
        loading={loading}
        rows={data || []}
        emptyText={t('empty')}
        columns={[
          { key: 'tender', label: t('tenders'), render: (bid) => n(bid.title_ar, bid.title_en) },
          { key: 'organisation', label: t('organisation'), render: (bid) => <>{n(bid.org_ar, bid.org_en)}<div className="muted small">{bid.org_email}</div></> },
          { key: 'provider', label: t('providers'), render: (bid) => <>{n(bid.provider_ar, bid.provider_en)}<div className="muted small">{bid.provider_email}</div></> },
          { key: 'amount', label: t('amount'), render: (bid) => money(bid.amount_sar) },
          { key: 'when', label: t('when'), render: (bid) => <>{bid.submitted_at ? new Date(bid.submitted_at).toLocaleString() : '—'}{bid.followup_at ? <div className="muted small">{t('remindOrganisation')}</div> : null}</> },
          { key: 'actions', label: t('actions'), render: (bid) => <button className="btn" onClick={() => { setCurrent(bid); setNote(''); }}>{t('remindOrganisation')}</button> }
        ]}
      />
      {current && (
        <Modal title={t('remindOrganisation')} onClose={() => setCurrent(null)}>
          <p>{n(current.org_ar, current.org_en)} · {n(current.provider_ar, current.provider_en)}</p>
          <Field label={t('bidFollowupsHint')}><textarea value={note} onChange={(e) => setNote(e.target.value)} /></Field>
          <div className="row" style={{ marginTop: 12 }}>
            <button className="btn" onClick={async () => {
              await post(`/api/admin/bid-followups/${current.id}/remind`, { note });
              toast(t('toastReminderSent'));
              setCurrent(null);
              reload();
            }}>{t('remindOrganisation')}</button>
            <button className="btn secondary" onClick={() => setCurrent(null)}>{t('cancel')}</button>
          </div>
        </Modal>
      )}
    </>
  );
}
