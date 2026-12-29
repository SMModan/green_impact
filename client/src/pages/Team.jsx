import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { del, get, patch, post } from '../api';
import { useAuth } from '../auth.jsx';
import { useI18n } from '../i18n.jsx';
import { ORG_PERMISSIONS, permissionLabel } from '../rbac.js';
import { DirectoryView, Empty, Field, Head, Modal, Pagination, PasswordInput, Status, useDirectoryView, useLoad, useToast } from '../ui.jsx';

if (typeof localStorage !== 'undefined' && !localStorage.getItem('gi_org_team')) {
  localStorage.setItem('gi_org_team', 'list');
}

const emptyForm = {
  email: '',
  first_name: '',
  last_name: '',
  phone: '',
  password: '',
  permissions: ['projects', 'my_work']
};

function formatWhen(value, locale) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString(locale === 'en' ? 'en-GB' : 'ar-SA', { dateStyle: 'medium', timeStyle: 'short' });
}

function PermissionPicker({ value, onChange }) {
  const { t } = useI18n();
  const selected = new Set(value || []);
  function toggle(code) {
    const next = new Set(selected);
    if (next.has(code)) next.delete(code);
    else next.add(code);
    onChange([...next]);
  }
  return (
    <div className="team-perm-block">
      <div className="between">
        <b>{t('teamPermissions')}</b>
        <div className="row">
          <button type="button" className="btn secondary" onClick={() => onChange(ORG_PERMISSIONS.map((item) => item.code))}>{t('selectAll')}</button>
          <button type="button" className="btn secondary" onClick={() => onChange([])}>{t('clearAll')}</button>
        </div>
      </div>
      <p className="muted small">{t('teamPermissionsHint')}</p>
      <div className="team-perm-grid">
        {ORG_PERMISSIONS.map((item) => (
          <label key={item.code} className="team-perm">
            <input type="checkbox" checked={selected.has(item.code)} onChange={() => toggle(item.code)} />
            <span>{t(item.label)}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

export default function TeamPage() {
  const { t, locale, statusLabel } = useI18n();
  const { user } = useAuth();
  const toast = useToast();
  const canManage = user?.role === 'org_admin' || user?.role === 'super_admin';
  const { data, reload, loading, error } = useLoad(() => get('/api/org/team'), []);
  const audit = useLoad(() => (canManage ? get('/api/org/audit') : Promise.resolve([])), [canManage]);
  const directory = useDirectoryView('gi_org_team');
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [activityPage, setActivityPage] = useState(1);
  const [activityPageSize, setActivityPageSize] = useState(10);
  const [activityMember, setActivityMember] = useState('all');

  const rows = data || [];
  const activityRows = audit.data || [];
  const filteredActivity = activityMember === 'all'
    ? activityRows
    : activityRows.filter((item) => item.actor_id === activityMember);
  const activityPages = Math.max(1, Math.ceil(filteredActivity.length / activityPageSize));
  const activityCurrent = Math.min(activityPage, activityPages);
  const activitySlice = filteredActivity.slice((activityCurrent - 1) * activityPageSize, activityCurrent * activityPageSize);
  const permissionSummary = useMemo(() => (row) => {
    if (row.role === 'org_admin' || (row.permissions || []).includes('*')) return t('allPermissions');
    const labels = (row.permissions || []).map((code) => permissionLabel(code, t));
    return labels.length ? labels.join(' · ') : t('noPermissions');
  }, [t]);

  async function createMember(e) {
    e.preventDefault();
    if (!canManage) return;
    if (!form.permissions.length) {
      toast(t('validationPermissions'), 'err');
      return;
    }
    setSaving(true);
    try {
      await post('/api/org/team', form);
      setForm(emptyForm);
      toast(t('toastTeamCreated'));
      reload();
      audit.reload();
    } catch (err) {
      toast(err.message, 'err');
    } finally {
      setSaving(false);
    }
  }

  async function saveMember(e) {
    e.preventDefault();
    if (!editing) return;
    if (editing.role !== 'org_admin' && !(editing.permissions || []).length) {
      toast(t('validationPermissions'), 'err');
      return;
    }
    setSaving(true);
    try {
      await patch(`/api/org/team/${editing.id}`, {
        first_name: editing.first_name,
        last_name: editing.last_name,
        phone: editing.phone,
        permissions: editing.role === 'org_admin' ? undefined : editing.permissions,
        password: editing.password || undefined,
        status: editing.status
      });
      toast(t('toastTeamUpdated'));
      setEditing(null);
      reload();
      audit.reload();
    } catch (err) {
      toast(err.message, 'err');
    } finally {
      setSaving(false);
    }
  }

  async function removeMember(row) {
    if (!window.confirm(t('confirmDelete'))) return;
    try {
      await del(`/api/org/team/${row.id}`);
      toast(t('toastTeamDeleted'));
      reload();
      audit.reload();
    } catch (err) {
      toast(err.message, 'err');
    }
  }

  return (
    <>
      <Head title={t('team')} hint={t('teamHint')} />
      {error && <div className="alert">{error}</div>}
      {canManage && (
        <form className="card team-create" onSubmit={createMember}>
          <h3>{t('createTeamMember')}</h3>
          <p className="muted small">{t('teamCreateHint')}</p>
          <div className="grid grid-3">
            <Field label={t('email')} required>
              <input name="email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </Field>
            <Field label={t('firstName')} required>
              <input name="first_name" required minLength={2} value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
            </Field>
            <Field label={t('lastName')} required>
              <input name="last_name" required minLength={2} value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
            </Field>
            <Field label={t('phone')}>
              <input name="phone" data-validate="phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </Field>
            <Field label={t('password')} required>
              <PasswordInput name="password" required minLength={10} autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </Field>
          </div>
          <PermissionPicker value={form.permissions} onChange={(permissions) => setForm({ ...form, permissions })} />
          <button className="btn" disabled={saving}>{t('create')}</button>
        </form>
      )}
      <DirectoryView
        storageKey="gi_org_team"
        directory={directory}
        loading={loading}
        rows={rows}
        emptyText={t('empty')}
        columns={[
          { key: 'name', label: t('name'), render: (row) => `${row.first_name || ''} ${row.last_name || ''}`.trim() || '—' },
          { key: 'email', label: t('email') },
          { key: 'role', label: t('role'), render: (row) => t(row.role === 'org_admin' ? 'orgAdminRole' : 'teamMemberRole') },
          { key: 'permissions', label: t('teamPermissions'), render: permissionSummary },
          { key: 'status', label: t('status'), render: (row) => <Status value={row.membership_status === 'suspended' ? 'suspended' : row.status} /> },
          { key: 'last_login_at', label: t('lastLogin'), render: (row) => formatWhen(row.last_login_at, locale) },
          ...(canManage ? [{
            key: 'actions',
            label: t('actions'),
            render: (row) => (
              <div className="row">
                <button type="button" className="btn secondary" onClick={() => setEditing({ ...row, password: '', permissions: row.role === 'org_admin' ? ORG_PERMISSIONS.map((item) => item.code) : (row.permissions || []).filter((code) => code !== '*') })}>{t('edit')}</button>
                {row.role !== 'org_admin' && <button type="button" className="btn danger-outline" onClick={() => removeMember(row)}>{t('delete')}</button>}
              </div>
            )
          }] : [])
        ]}
      />
      {canManage && (
        <div className="card" style={{ marginTop: 16 }}>
          <div className="between">
            <h3>{t('teamActivity')}</h3>
            <Link to="/app/logs">{t('viewAllLogs')}</Link>
          </div>
          <div className="member-filter">
          <Field label={t('filterByMember')}>
            <select
              value={activityMember}
              onChange={(e) => { setActivityMember(e.target.value); setActivityPage(1); }}
            >
              <option value="all">{t('allMembers')}</option>
              {rows.map((member) => (
                <option key={member.id} value={member.id}>
                  {[member.first_name, member.last_name].filter(Boolean).join(' ') || member.email}
                </option>
              ))}
            </select>
          </Field>
          </div>
          {filteredActivity.length === 0 ? <Empty text={t('empty')} /> : activitySlice.map((item) => (
            <div className="item-row" key={item.id}>
              <span>{[item.first_name, item.last_name].filter(Boolean).join(' ') || item.email || t('team')} · {item.action}</span>
              <span className="muted small">{formatWhen(item.created_at, locale)}</span>
            </div>
          ))}
          {filteredActivity.length > 0 && (
            <Pagination
              page={activityCurrent}
              pageSize={activityPageSize}
              total={filteredActivity.length}
              onPageChange={setActivityPage}
              pageSizeOptions={[10, 20, 50]}
              onPageSizeChange={(next) => { setActivityPageSize(next); setActivityPage(1); }}
            />
          )}
        </div>
      )}
      {editing && (
        <Modal title={t('editTeamMember')} onClose={() => setEditing(null)} wide>
          <form onSubmit={saveMember}>
            <div className="grid grid-2">
              <Field label={t('firstName')} required><input name="first_name" required minLength={2} value={editing.first_name || ''} onChange={(e) => setEditing({ ...editing, first_name: e.target.value })} /></Field>
              <Field label={t('lastName')} required><input name="last_name" required minLength={2} value={editing.last_name || ''} onChange={(e) => setEditing({ ...editing, last_name: e.target.value })} /></Field>
              <Field label={t('phone')}><input name="phone" data-validate="phone" value={editing.phone || ''} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} /></Field>
              <Field label={t('optionalPassword')}><PasswordInput name="password" autoComplete="new-password" minLength={10} value={editing.password || ''} onChange={(e) => setEditing({ ...editing, password: e.target.value })} /></Field>
            </div>
            {editing.role !== 'org_admin' && (
              <>
                <Field label={t('status')}>
                  <select value={editing.status === 'inactive' ? 'inactive' : 'active'} onChange={(e) => setEditing({ ...editing, status: e.target.value })}>
                    <option value="active">{statusLabel('active')}</option>
                    <option value="inactive">{statusLabel('inactive')}</option>
                  </select>
                </Field>
                <PermissionPicker value={editing.permissions} onChange={(permissions) => setEditing({ ...editing, permissions })} />
              </>
            )}
            <p className="muted small">{t('teamLoginHint')}</p>
            <button className="btn" disabled={saving}>{t('save')}</button>
          </form>
        </Modal>
      )}
    </>
  );
}
