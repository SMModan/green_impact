import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { del, get, patch, post } from '../api';
import { useI18n } from '../i18n.jsx';
import { DirectoryView, Empty, Field, Head, Modal, Skeleton, Status, useLoad, useToast } from '../ui.jsx';
import { evaluationRows, kpiFormPayload, syncKpiName } from '../KpiEvaluations.jsx';
import { KpiDetailEditor, KpiTable } from '../KpiTable.jsx';

const EMPTY_TYPE = {
  code: '',
  name_ar: '',
  name_en: '',
  description_ar: '',
  description_en: '',
  sort_order: '',
  status: 'active'
};

const EMPTY_KPI = {
  name_ar: '',
  name_en: '',
  description_ar: '',
  description_en: '',
  unit: '',
  level: 'output',
  national_baseline: '',
  national_target: '',
  evaluations: []
};

function ConfirmDelete({ title, name, onCancel, onConfirm }) {
  const { t } = useI18n();
  return (
    <Modal title={title || t('delete')} onClose={onCancel}>
      <p>{t('confirmDelete')}</p>
      {name && <p><b>{name}</b></p>}
      <div className="row">
        <button className="btn danger" type="button" onClick={onConfirm}>{t('delete')}</button>
        <button className="btn secondary" type="button" onClick={onCancel}>{t('close')}</button>
      </div>
    </Modal>
  );
}

export function ProjectTypesAdminPage() {
  const { t, n } = useI18n();
  const toast = useToast();
  const nav = useNavigate();
  const { data, reload, loading, error } = useLoad(() => get('/api/admin/project-types'), []);
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState(null);
  const [current, setCurrent] = useState(null);
  const [form, setForm] = useState(EMPTY_TYPE);
  const rows = useMemo(() => (data || []).filter((row) => {
    const hay = `${row.code} ${row.name_ar} ${row.name_en}`.toLowerCase();
    return hay.includes(query.trim().toLowerCase());
  }), [data, query]);

  function openCreate() {
    setCurrent(null);
    setForm(EMPTY_TYPE);
    setMode('form');
  }

  function openEdit(row) {
    setCurrent(row);
    setForm({
      code: row.code || '',
      name_ar: row.name_ar || '',
      name_en: row.name_en || '',
      description_ar: row.description_ar || '',
      description_en: row.description_en || '',
      sort_order: row.sort_order ?? '',
      status: row.status || 'active'
    });
    setMode('form');
  }

  async function save(e) {
    e.preventDefault();
    try {
      const payload = { ...form, sort_order: form.sort_order === '' ? undefined : Number(form.sort_order) };
      if (current) {
        await patch(`/api/admin/project-types/${current.id}`, payload);
        toast(t('toastProjectTypeUpdated'));
      } else {
        const created = await post('/api/admin/project-types', payload);
        toast(t('toastProjectTypeCreated'));
        setMode(null);
        nav(`/admin/program-types/${created.id}`);
        return;
      }
      setMode(null);
      reload();
    } catch (err) {
      toast(err.message, 'err');
    }
  }

  async function remove() {
    try {
      await del(`/api/admin/project-types/${current.id}`);
      toast(t('toastProjectTypeDeleted'));
      setMode(null);
      reload();
    } catch (err) {
      toast(err.message, 'err');
    }
  }

  return (
    <>
      <Head
        title={t('projectTypes')}
        hint={t('projectTypesHint')}
        action={<button className="btn" type="button" onClick={openCreate}>{t('addProjectType')}</button>}
      />
      {error && <div className="alert">{error}</div>}
      <DirectoryView
        storageKey="gi_project_types_view"
        loading={loading}
        rows={rows}
        search={query}
        onSearch={setQuery}
        searchPlaceholder={t('searchRecords')}
        emptyText={t('empty')}
        onRowClick={(row) => nav(`/admin/program-types/${row.id}`)}
        columns={[
          { key: 'code', label: t('code') },
          { key: 'name', label: t('name'), render: (row) => n(row.name_ar, row.name_en) },
          { key: 'kpi_count', label: t('predefinedKpis') },
          { key: 'status', label: t('status'), render: (row) => <Status value={row.status} /> },
          { key: 'actions', label: t('actions'), render: (row) => (
            <div className="admin-actions">
              <button className="btn secondary" type="button" onClick={() => nav(`/admin/program-types/${row.id}`)}>{t('manageKpis')}</button>
              <button className="btn secondary" type="button" onClick={() => openEdit(row)}>{t('edit')}</button>
              <button className="btn secondary" type="button" onClick={() => { setCurrent(row); setMode('delete'); }}>{t('delete')}</button>
            </div>
          ) }
        ]}
      />
      {mode === 'form' && (
        <Modal title={current ? t('editProjectType') : t('addProjectType')} onClose={() => setMode(null)} wide>
          <form className="grid grid-2" onSubmit={save}>
            <Field label={`${t('nameArabic')} *`}><input value={form.name_ar} onChange={(e) => setForm({ ...form, name_ar: e.target.value })} required /></Field>
            <Field label={`${t('nameEnglish')} *`}><input dir="ltr" value={form.name_en} onChange={(e) => setForm({ ...form, name_en: e.target.value })} required /></Field>
            <Field label={t('code')}><input dir="ltr" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="AFFORESTATION" /></Field>
            <Field label={t('sortOrder')}><input dir="ltr" type="number" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: e.target.value })} /></Field>
            <Field label={t('status')}>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="active">{t('active')}</option>
                <option value="inactive">{t('inactive')}</option>
              </select>
            </Field>
            <div className="wizard-span">
              <Field label={t('descriptionArabic')}><textarea value={form.description_ar} onChange={(e) => setForm({ ...form, description_ar: e.target.value })} /></Field>
            </div>
            <div className="wizard-span">
              <Field label={t('descriptionEnglish')}><textarea dir="ltr" value={form.description_en} onChange={(e) => setForm({ ...form, description_en: e.target.value })} /></Field>
            </div>
            <div className="row wizard-span">
              <button className="btn">{t('save')}</button>
              <button className="btn secondary" type="button" onClick={() => setMode(null)}>{t('cancel')}</button>
            </div>
          </form>
        </Modal>
      )}
      {mode === 'delete' && (
        <ConfirmDelete
          name={n(current?.name_ar, current?.name_en)}
          onCancel={() => setMode(null)}
          onConfirm={remove}
        />
      )}
    </>
  );
}

export function ProjectTypeDetailPage() {
  const { id } = useParams();
  const { t, n } = useI18n();
  const toast = useToast();
  const nav = useNavigate();
  const { data, reload, loading, error } = useLoad(() => get(`/api/admin/project-types/${id}`), [id]);
  const [mode, setMode] = useState(null);
  const [current, setCurrent] = useState(null);
  const [form, setForm] = useState(EMPTY_KPI);

  function openCreate() {
    setCurrent(null);
    setForm({ ...EMPTY_KPI, evaluations: evaluationRows(EMPTY_KPI) });
    setMode('form');
  }

  function openEdit(row) {
    setCurrent(row);
    setForm({
      name_ar: row.name_ar || '',
      name_en: row.name_en || '',
      description_ar: row.description_ar || '',
      description_en: row.description_en || '',
      unit: row.unit || '',
      level: row.level || 'output',
      national_baseline: row.national_baseline || '',
      national_target: row.national_target || '',
      evaluations: evaluationRows(row)
    });
    setMode('form');
  }

  async function save(e) {
    e.preventDefault();
    try {
      const payload = kpiFormPayload(form);
      if (current) {
        await patch(`/api/admin/project-type-kpis/${current.id}`, payload);
        toast(t('toastKpiUpdated'));
      } else {
        await post(`/api/admin/project-types/${id}/kpis`, payload);
        toast(t('toastKpiCreated'));
      }
      setMode(null);
      reload();
    } catch (err) {
      toast(err.message, 'err');
    }
  }

  async function remove() {
    try {
      await del(`/api/admin/project-type-kpis/${current.id}`);
      toast(t('toastKpiDeleted'));
      setMode(null);
      reload();
    } catch (err) {
      toast(err.message, 'err');
    }
  }

  if (loading || !data) return <Skeleton rows={5} />;
  if (error) return <div className="alert">{error}</div>;

  return (
    <>
      <div className="muted small"><Link to="/admin/program-types">{t('projectTypes')}</Link> / {n(data.name_ar, data.name_en)}</div>
      <Head
        title={n(data.name_ar, data.name_en)}
        hint={n(data.description_ar, data.description_en) || t('projectTypeKpisHint')}
        action={<button className="btn" type="button" onClick={openCreate}>{t('addKpi')}</button>}
      />
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="detail-grid">
          <div><span className="muted small">{t('code')}</span><b dir="ltr">{data.code}</b></div>
          <div><span className="muted small">{t('status')}</span><b><Status value={data.status} /></b></div>
          <div><span className="muted small">{t('predefinedKpis')}</span><b>{(data.kpis || []).length}</b></div>
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <button className="btn secondary" type="button" onClick={() => nav('/admin/program-types')}>{t('back')}</button>
        </div>
      </div>
      {!(data.kpis || []).length ? <Empty text={t('noKpisYet')} /> : (
        <div className="card">
          <KpiTable
            kpis={data.kpis || []}
            actions={(row) => (
              <div className="admin-actions">
                <button className="btn secondary" type="button" onClick={() => openEdit(row)}>{t('edit')}</button>
                <button className="btn secondary" type="button" onClick={() => { setCurrent(row); setMode('delete'); }}>{t('delete')}</button>
              </div>
            )}
          />
        </div>
      )}
      {mode === 'form' && (
        <Modal title={current ? t('editKpi') : t('addKpi')} onClose={() => setMode(null)} wide>
          <form className="grid grid-2" onSubmit={save}>
            <Field label={`${t('nameArabic')} *`}><input value={form.name_ar} onChange={(e) => setForm(syncKpiName(form, 'name_ar', e.target.value))} required /></Field>
            <Field label={`${t('nameEnglish')} *`}><input dir="ltr" value={form.name_en} onChange={(e) => setForm(syncKpiName(form, 'name_en', e.target.value))} required /></Field>
            <div className="wizard-span">
              <Field label={t('descriptionArabic')}><textarea value={form.description_ar} onChange={(e) => setForm({ ...form, description_ar: e.target.value })} /></Field>
            </div>
            <div className="wizard-span">
              <Field label={t('descriptionEnglish')}><textarea dir="ltr" value={form.description_en} onChange={(e) => setForm({ ...form, description_en: e.target.value })} /></Field>
            </div>
            <KpiDetailEditor value={form.evaluations} onChange={(evaluations) => setForm((prev) => ({ ...prev, evaluations }))} />
            <div className="row wizard-span">
              <button className="btn">{t('save')}</button>
              <button className="btn secondary" type="button" onClick={() => setMode(null)}>{t('cancel')}</button>
            </div>
          </form>
        </Modal>
      )}
      {mode === 'delete' && (
        <ConfirmDelete
          name={n(current?.name_ar, current?.name_en)}
          onCancel={() => setMode(null)}
          onConfirm={remove}
        />
      )}
    </>
  );
}
