import { useState } from 'react';
import { get } from '../api';
import { useI18n } from '../i18n.jsx';
import { permissionLabel } from '../rbac.js';
import { DirectoryView, Field, Head, Modal, useLoad } from '../ui.jsx';

const HEADER_DETAIL_KEYS = new Set([
  'email', 'role', 'ip', 'organisation', 'action', 'entity', 'entity_id',
  'method', 'path', 'user_agent'
]);

function formatWhen(value, locale) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString(locale === 'en' ? 'en-GB' : 'ar-SA', { dateStyle: 'medium', timeStyle: 'short' });
}

function actorName(row, fallback) {
  return [row.first_name, row.last_name].filter(Boolean).join(' ') || row.email || fallback;
}

function parseDetails(value) {
  if (!value) return {};
  if (typeof value === 'object') return value;
  try { return JSON.parse(value); } catch { return { value }; }
}

function formatIp(value) {
  if (!value) return '';
  let ip = String(value).trim();
  if (ip.includes(',')) ip = ip.split(',')[0].trim();
  if (ip.toLowerCase().startsWith('::ffff:')) ip = ip.slice(7);
  if (ip === '::1') return '127.0.0.1';
  return ip;
}

function humanize(key) {
  return String(key || '')
    .replace(/project_type/g, 'program_type')
    .replace(/[._]/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function roleLabel(role, t) {
  const labels = {
    super_admin: t('roleSuperAdmin'),
    org_admin: t('orgAdminRole'),
    org_member: t('teamMemberRole'),
    provider: t('roleProvider'),
    partner: t('rolePartner'),
    volunteer: t('roleVolunteer'),
    beneficiary: t('roleBeneficiary'),
    government: t('roleGovernment')
  };
  return labels[role] || humanize(role);
}

function actionLabel(action, t) {
  const key = `logAction.${action}`;
  const label = t(key);
  return label !== key ? label : humanize(action);
}

function describeBrowser(userAgent, t) {
  const ua = String(userAgent || '');
  if (!ua) return '';
  if (/^curl\//i.test(ua)) return 'curl';
  const browser = /Edg\//.test(ua) ? 'Edge'
    : /Chrome\//.test(ua) ? 'Chrome'
      : /Firefox\//.test(ua) ? 'Firefox'
        : /Safari\//.test(ua) ? 'Safari'
          : '';
  const system = /Windows/i.test(ua) ? 'Windows'
    : /Mac OS X|Macintosh/i.test(ua) ? 'macOS'
      : /Android/i.test(ua) ? 'Android'
        : /iPhone|iPad/i.test(ua) ? 'iOS'
          : /Linux/i.test(ua) ? 'Linux'
            : '';
  return system ? `${browser} · ${system}` : browser;
}

function flattenDetails(value, prefix = '') {
  if (value == null || value === '') return [];
  if (Array.isArray(value)) {
    if (!value.length) return [];
    if (value.every((item) => item == null || typeof item !== 'object')) {
      return [[prefix, value.filter((item) => item != null && item !== '').join(', ')]];
    }
    return value.flatMap((item, index) => flattenDetails(item, prefix ? `${prefix} ${index + 1}` : String(index + 1)));
  }
  if (typeof value === 'object') {
    return Object.entries(value).flatMap(([key, item]) => flattenDetails(item, prefix ? `${prefix}.${key}` : key));
  }
  return [[prefix, String(value)]];
}

function detailLabel(key, t) {
  const leaf = String(key || '').split('.').pop();
  const labels = {
    summary: t('whatHappened'),
    entity_id: t('number'),
    ip: t('ipAddress'),
    organisation: t('organisation'),
    result: t('result'),
    email: t('email'),
    role: t('role'),
    action: t('action'),
    entity: t('entity'),
    method: t('method'),
    path: t('path'),
    status: t('status'),
    reason: t('reason'),
    comment: t('comment'),
    message: t('message'),
    mfa: t('mfa'),
    sign_in_method: t('signInMethod'),
    browser: t('browser'),
    permissions: t('teamPermissions'),
    amount: t('amount'),
    tax: t('tax'),
    body: t('message'),
    note: t('comment')
  };
  return labels[leaf] || humanize(leaf);
}

function detailValue(key, value, t) {
  const leaf = String(key || '').split('.').pop();
  if (value === 'signed_in') return t('signedInSuccess');
  if (value === 'sign_in_failed') return t('signInFailed');
  if (value === 'password') return t('signInPassword');
  if (value === 'two_step') return t('signInTwoStep');
  if ((value === 'true' || value === true) && (leaf === 'mfa' || String(key).endsWith('mfa'))) return t('yes');
  if ((value === 'false' || value === false) && (leaf === 'mfa' || String(key).endsWith('mfa'))) return t('no');
  if (leaf === 'role') return roleLabel(value, t);
  if (leaf === 'permissions') {
    return String(value).split(',').map((item) => permissionLabel(item.trim(), t)).filter(Boolean).join(', ');
  }
  if (leaf === 'status' && (value === '200' || value === 200)) return t('completed');
  return value;
}

function eventSummary(row, t, n) {
  const actor = row.actor_label || t('actor');
  const action = actionLabel(row.action, t);
  if (row.action === 'auth.login') {
    return n(`تم تسجيل دخول ${actor} إلى المنصة بنجاح.`, `${actor} signed in to the platform successfully.`);
  }
  if (row.action === 'auth.login_failed') {
    return n('فشلت محاولة تسجيل الدخول.', 'A sign-in attempt failed.');
  }
  if (row.action === 'auth.register') {
    return n(`تم تسجيل جهة جديدة بواسطة ${actor}.`, `${actor} registered a new organisation on the platform.`);
  }
  const record = row.entity_id ? ` (${row.entity_id})` : '';
  return n(
    `العملية المنفَّذة بواسطة ${actor}: ${action}${record}.`,
    `${actor} performed: ${action}${record}.`
  );
}

function extraDetailSource(details) {
  if (!details || typeof details !== 'object' || Array.isArray(details)) return {};
  const next = { ...details };
  if (next.body && typeof next.body === 'object' && !Array.isArray(next.body)) {
    Object.assign(next, next.body);
    delete next.body;
  }
  return next;
}

function buildDetailRows(row, t, n) {
  const stored = extraDetailSource(parseDetails(row?.details_json));
  const rows = [['summary', eventSummary(row, t, n)]];

  if (row?.action === 'auth.login' || row?.action === 'auth.login_failed') {
    rows.push(['result', stored.result || (row.action === 'auth.login' ? 'signed_in' : 'sign_in_failed')]);
    if (row.action === 'auth.login') {
      rows.push(['sign_in_method', stored.sign_in_method || (stored.mfa ? 'two_step' : 'password')]);
      rows.push(['mfa', stored.mfa ? 'true' : 'false']);
    }
    const browser = describeBrowser(stored.user_agent, t);
    if (browser) rows.push(['browser', browser]);
    if (row.action === 'auth.login_failed' && (stored.email || stored.body?.email)) {
      rows.push(['email', stored.email || stored.body.email]);
    }
    return rows;
  }

  const extras = flattenDetails(stored).filter(([key, value]) => {
    const leaf = String(key || '').split('.').pop();
    if (HEADER_DETAIL_KEYS.has(leaf) || HEADER_DETAIL_KEYS.has(key)) return false;
    if (leaf === 'status' && (value === '200' || value === 200)) return false;
    return value != null && value !== '';
  });
  return rows.concat(extras);
}

function DetailItem({ label, value, wide = false }) {
  return (
    <div className={wide ? 'detail-span' : undefined}>
      <div className="muted small">{label}</div>
      <b>{value || '—'}</b>
    </div>
  );
}

export default function LogsPage({ scope = 'org' }) {
  const { t, n, locale } = useI18n();
  const path = scope === 'admin' ? '/api/admin/audit' : '/api/org/audit';
  const { data, loading, error } = useLoad(() => get(path), [path]);
  const team = useLoad(() => (scope === 'org' ? get('/api/org/team') : Promise.resolve([])), [scope]);
  const [detail, setDetail] = useState(null);
  const [member, setMember] = useState('all');
  const memberOptions = scope === 'org'
    ? (team.data || []).map((row) => ({
      id: row.id,
      label: [row.first_name, row.last_name].filter(Boolean).join(' ') || row.email
    }))
    : [...new Map((data || []).filter((row) => row.actor_id).map((row) => [row.actor_id, {
      id: row.actor_id,
      label: actorName(row, t('logs'))
    }])).values()];
  const rows = (data || [])
    .filter((row) => member === 'all' || row.actor_id === member)
    .map((row) => ({
      ...row,
      actor_label: actorName(row, t('logs')),
      when_label: formatWhen(row.created_at, locale),
      org_label: n(row.org_name_ar, row.org_name_en) || '—',
      action_label: actionLabel(row.action, t),
      role_label: roleLabel(row.actor_role, t),
      ip_label: formatIp(row.ip) || '—'
    }));
  const detailRows = detail ? buildDetailRows(detail, t, n) : [];

  return (
    <>
      <Head title={t('logs')} hint={t('logsHint')} />
      {error && <div className="alert">{error}</div>}
      <DirectoryView
        storageKey={scope === 'admin' ? 'gi_admin_logs' : 'gi_org_logs'}
        defaultView="list"
        loading={loading}
        rows={rows}
        emptyText={t('empty')}
        onRowClick={setDetail}
        toolbar={(
          <div className="member-filter">
            <Field label={t('filterByMember')}>
              <select value={member} onChange={(e) => setMember(e.target.value)}>
                <option value="all">{t('allMembers')}</option>
                {memberOptions.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
              </select>
            </Field>
          </div>
        )}
        columns={[
          { key: 'when_label', label: t('when') },
          { key: 'actor_label', label: t('actor') },
          { key: 'action_label', label: t('action') },
          { key: 'entity', label: t('entity'), render: (row) => String(row.entity || '').replace(/project_type/g, 'program_type') },
          { key: 'entity_id', label: t('number') },
          ...(scope === 'admin' ? [{ key: 'org_label', label: t('organisation') }] : []),
          {
            key: 'actions',
            label: '',
            render: (row) => <button type="button" className="btn secondary" onClick={() => setDetail(row)}>{t('viewDetail')}</button>
          }
        ]}
      />
      {detail && (
        <Modal title={detail.action_label || actionLabel(detail.action, t)} onClose={() => setDetail(null)} wide>
          <div className="detail-grid">
            <DetailItem label={t('when')} value={detail.when_label} />
            <DetailItem label={t('actor')} value={detail.actor_label} />
            <DetailItem label={t('email')} value={detail.email} />
            <DetailItem label={t('role')} value={detail.role_label || roleLabel(detail.actor_role, t)} />
            <DetailItem label={t('action')} value={detail.action_label || actionLabel(detail.action, t)} />
            <DetailItem label={t('entity')} value={detail.entity ? String(detail.entity).replace(/project_type/g, 'program_type') : detail.entity} />
            <DetailItem label={t('number')} value={detail.entity_id} />
            {scope === 'admin' && <DetailItem label={t('organisation')} value={detail.org_label} />}
            <DetailItem label={t('ipAddress')} value={detail.ip_label || formatIp(detail.ip)} />
          </div>
          <div className="card" style={{ marginTop: 16 }}>
            <h3>{t('details')}</h3>
            {detailRows.length ? (
              <div className="detail-grid" style={{ marginTop: 12 }}>
                {detailRows.map(([key, value]) => (
                  <DetailItem
                    key={key}
                    label={detailLabel(key, t)}
                    value={detailValue(key, value, t)}
                    wide={key === 'summary'}
                  />
                ))}
              </div>
            ) : <p className="muted">{t('empty')}</p>}
          </div>
        </Modal>
      )}
    </>
  );
}
