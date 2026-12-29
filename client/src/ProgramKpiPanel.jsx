import { useState } from 'react';
import { api, del, get, patch, post } from './api';
import { useI18n } from './i18n.jsx';
import { Empty, Field, Modal, Status, useLoad, useToast } from './ui.jsx';
import { ProjectKpiList } from './BidKpiFields.jsx';
import { evaluationRows, kpiFormPayload, syncKpiName } from './KpiEvaluations.jsx';
import { KpiDetailEditor, KpiTable } from './KpiTable.jsx';

const EMPTY_ITEM = {
  name_ar: '',
  name_en: '',
  parameter: '',
  required_value: '',
  unit: '',
  level: 'output',
  national_baseline: '',
  national_target: '',
  mandatory: true,
  source_clause: '',
  source_page: '',
  description_ar: '',
  description_en: ''
};

export default function ProgramKpiPanel({ programId, canEdit }) {
  const { t } = useI18n();
  const toast = useToast();
  const { data, reload, loading, error } = useLoad(() => get(`/api/programs/${programId}/kpi-sets`), [programId]);
  const [itemForm, setItemForm] = useState(null);
  const [editing, setEditing] = useState(null);
  const draft = (data?.sets || []).find((set) => set.status === 'draft');
  const published = data?.published;
  const active = draft || published;

  async function ensureDraft() {
    if (draft) return draft;
    return post(`/api/programs/${programId}/kpi-sets`, {});
  }

  async function uploadDocument(file) {
    if (!file) return;
    try {
      const set = await ensureDraft();
      const body = new FormData();
      body.append('file', file);
      await api(`/api/kpi-sets/${set.id}/document`, { method: 'POST', body });
      toast(t('toastKpiDocumentSaved'));
      reload();
    } catch (err) {
      toast(err.message, 'err');
    }
  }

  async function saveItem(e) {
    e.preventDefault();
    try {
      const set = await ensureDraft();
      const payload = kpiFormPayload(itemForm);
      if (editing) await patch(`/api/kpi-set-items/${editing.id}`, payload);
      else await post(`/api/kpi-sets/${set.id}/items`, payload);
      toast(t('toastKpiSaved'));
      setItemForm(null);
      setEditing(null);
      reload();
    } catch (err) {
      toast(err.message, 'err');
    }
  }

  if (loading) return <p className="muted">{t('loading') || 'Loading…'}</p>;

  return (
    <div className="card" style={{ marginTop: 16 }}>
      <div className="between">
        <div>
          <h3>{t('programKpiSet')}</h3>
          <p className="muted small">{t('programKpiSetHint')}</p>
        </div>
        {published && <Status value={`v${published.version}`} />}
      </div>
      {error && <div className="alert">{error}</div>}
      {canEdit && (
        <div className="row" style={{ margin: '12px 0' }}>
          <label className="btn secondary">
            {t('uploadKpiDocument')}
            <input type="file" accept=".pdf,image/*,.txt" hidden onChange={(e) => uploadDocument(e.target.files?.[0])} />
          </label>
          {!draft && <button className="btn secondary" type="button" onClick={async () => {
            try { await ensureDraft(); reload(); } catch (err) { toast(err.message, 'err'); }
          }}>{t('newKpiVersion')}</button>}
          <button className="btn secondary" type="button" onClick={async () => { await ensureDraft(); setEditing(null); setItemForm({ ...EMPTY_ITEM, evaluations: evaluationRows(EMPTY_ITEM) }); reload(); }}>{t('addKpi')}</button>
          {draft && <button className="btn" type="button" onClick={async () => {
            try {
              await post(`/api/kpi-sets/${draft.id}/publish`, {});
              toast(t('toastKpiSetPublished'));
              reload();
            } catch (err) { toast(err.message, 'err'); }
          }}>{t('publishKpiSet')}</button>}
        </div>
      )}
      {active?.document_path && <p><a href={active.document_path} target="_blank" rel="noreferrer">{t('kpiDocument')}</a></p>}
      {draft && <p className="muted small">{t('kpiDraftVersion')}: v{draft.version}</p>}
      {published && !draft && <p className="muted small">{t('kpiPublishedVersion')}: v{published.version}</p>}
      {!(active?.items || []).length ? <Empty text={t('noProgramKpis')} /> : (
        <KpiTable
          kpis={active.items || []}
          actions={canEdit && draft ? (item) => (
            <div className="admin-actions">
              <button className="btn secondary" type="button" onClick={() => { setEditing(item); setItemForm({ ...EMPTY_ITEM, ...item, evaluations: evaluationRows(item) }); }}>{t('edit')}</button>
              <button className="btn secondary" type="button" onClick={async () => { await del(`/api/kpi-set-items/${item.id}`); reload(); }}>{t('delete')}</button>
            </div>
          ) : undefined}
        />
      )}
      {itemForm && (
        <Modal title={editing ? t('editKpi') : t('addKpi')} onClose={() => { setItemForm(null); setEditing(null); }} wide>
          <form className="grid grid-2" onSubmit={saveItem}>
            <Field label={`${t('nameArabic')} *`}><input value={itemForm.name_ar} onChange={(e) => setItemForm(syncKpiName(itemForm, 'name_ar', e.target.value))} required /></Field>
            <Field label={t('nameEnglish')}><input dir="ltr" value={itemForm.name_en} onChange={(e) => setItemForm(syncKpiName(itemForm, 'name_en', e.target.value))} /></Field>
            <div className="wizard-span"><Field label={t('descriptionArabic')}><textarea value={itemForm.description_ar} onChange={(e) => setItemForm({ ...itemForm, description_ar: e.target.value })} /></Field></div>
            <div className="wizard-span"><Field label={t('descriptionEnglish')}><textarea dir="ltr" value={itemForm.description_en} onChange={(e) => setItemForm({ ...itemForm, description_en: e.target.value })} /></Field></div>
            <KpiDetailEditor value={itemForm.evaluations} onChange={(evaluations) => setItemForm((prev) => ({ ...prev, evaluations }))} />
            <div className="row wizard-span">
              <button className="btn">{t('save')}</button>
              <button className="btn secondary" type="button" onClick={() => { setItemForm(null); setEditing(null); }}>{t('cancel')}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

export function TenderKpiList({ kpis }) {
  const { t } = useI18n();
  return <ProjectKpiList kpis={kpis} title={t('tenderKpiChecklist')} hint={t('tenderKpiChecklistHint')} />;
}
