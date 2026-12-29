import { Field, Status } from './ui.jsx';
import { useI18n } from './i18n.jsx';
import { post } from './api';
import { KpiEvaluationList } from './KpiEvaluations.jsx';
import { KpiTable, KpiValues } from './KpiTable.jsx';

export function emptyKpiAnswers(kpis = [], existing = []) {
  const byId = Object.fromEntries((existing || []).map((row) => [row.kpi_item_id || row.id, row]));
  return (kpis || []).map((item) => {
    const row = byId[item.id];
    return {
      kpi_item_id: item.id,
      selected: row ? row.selected !== false : false,
      answer_text: row?.answer_text || '',
      document_path: row?.document_path || '',
      review_status: row?.review_status || 'pending',
      review_note: row?.review_note || '',
      file: row?.file || null
    };
  });
}

export function kpiSelectionError(kpis, pack) {
  if (!(kpis || []).length) return false;
  return !(pack?.kpi_answers || []).some((row) => row.selected);
}

export function KpiDetails({ item }) {
  const { n } = useI18n();
  const description = n(item.description_ar, item.description_en) || item.description_en || item.description_ar;
  return (
    <div className="kpi-details">
      {description && <p className="kpi-description">{description}</p>}
      <KpiValues item={item} />
    </div>
  );
}

export function ProjectKpiList({ kpis, title, hint }) {
  const { t } = useI18n();
  if (!(kpis || []).length) return null;
  return (
    <section className="card project-kpi-list" style={{ marginTop: 16 }}>
      <h3>{title || t('projectKpis')} · {kpis.length}</h3>
      <p className="muted small">{hint || t('projectKpisHint')}</p>
      <KpiTable kpis={kpis} />
    </section>
  );
}

export function BidKpiFields({ kpis, answers, setAnswers }) {
  const { t, n } = useI18n();
  if (!(kpis || []).length) return null;
  const rows = (kpis || []).map((item) => answers.find((row) => row.kpi_item_id === item.id) || { kpi_item_id: item.id, selected: false, answer_text: '' });
  const selectedCount = rows.filter((row) => row.selected).length;
  function update(id, patch) {
    setAnswers((prev) => {
      const base = kpis.map((item) => prev.find((row) => row.kpi_item_id === item.id) || { kpi_item_id: item.id, selected: false, answer_text: '', document_path: '', file: null });
      return base.map((row) => (id === null || row.kpi_item_id === id ? { ...row, ...patch } : row));
    });
  }
  return (
    <section className="bid-section bid-kpi-select">
      <div className="between">
        <h3>{t('bidKpiSelect')}</h3>
        <span className="muted small">{t('bidKpiSelectedCount').replace('{n}', selectedCount).replace('{total}', kpis.length)}</span>
      </div>
      <p className="muted small">{t('bidKpiSelectHint')}</p>
      <div className="row" style={{ marginBottom: 12 }}>
        <button className="btn secondary" type="button" onClick={() => update(null, { selected: true })}>{t('selectAllKpis')}</button>
        {selectedCount > 0 && <button className="btn secondary" type="button" onClick={() => update(null, { selected: false })}>{t('clearKpis')}</button>}
      </div>
      {kpis.map((item, index) => {
        const answer = rows[index];
        return (
          <div className={`card bid-kpi-option${answer.selected ? ' is-selected' : ''}`} key={item.id}>
            <label className="bid-kpi-check">
              <input type="checkbox" checked={Boolean(answer.selected)} onChange={(e) => update(item.id, { selected: e.target.checked })} />
              <span>
                <b>{n(item.name_ar, item.name_en)}</b>
                <small className="muted">{t('canProvideKpi')}</small>
              </span>
            </label>
            <KpiDetails item={item} />
            {answer.review_status && answer.review_status !== 'pending' && (
              <p className="muted small">{t('kpiReview')}: {answer.review_status}{answer.review_note ? ` · ${answer.review_note}` : ''}</p>
            )}
            {answer.selected && (
              <div className="bid-kpi-answer">
                <Field label={t('kpiAnswerOptional')}>
                  <textarea value={answer.answer_text} onChange={(e) => update(item.id, { answer_text: e.target.value })} />
                </Field>
                {answer.document_path && <p className="muted small"><a href={answer.document_path} target="_blank" rel="noreferrer">{t('currentFile')}</a></p>}
                <Field label={t('kpiEvidence')}>
                  <input type="file" accept=".pdf,image/*,.txt" onChange={(e) => update(item.id, { file: e.target.files?.[0] || null })} />
                </Field>
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
}

export function BidKpiReview({ bid, canReview, onChanged }) {
  const { t, n } = useI18n();
  const answers = bid?.kpi_answers || [];
  if (!answers.length) return null;
  const skipped = bid.kpi_not_offered || [];
  return (
    <section className="bid-section">
      <div className="between">
        <h3>{t('technicalKpiReview')}</h3>
        <Status value={bid.technical_status || 'pending'} />
      </div>
      <p className="muted small">{t('bidKpiOfferedCount').replace('{n}', answers.length).replace('{total}', bid.kpi_total || answers.length)}</p>
      {bid.technical_review_note && <p className="muted">{bid.technical_review_note}</p>}
      {answers.map((item) => (
        <div className="card" key={item.kpi_item_id || item.id} style={{ marginBottom: 12 }}>
          <div className="between">
            <b>{n(item.name_ar, item.name_en)}</b>
            <Status value={item.review_status || 'pending'} />
          </div>
          <KpiDetails item={item} />
          {item.answer_text && <p className="bid-copy">{item.answer_text}</p>}
          {item.document_path && <p><a href={item.document_path} target="_blank" rel="noreferrer">{t('kpiEvidence')}</a></p>}
          {item.review_note && <p className="muted small">{item.review_note}</p>}
          <KpiEvaluationList
            items={item.evaluations}
            results={item.evaluation_results || []}
            onToggle={canReview ? async (evaluationId, checked) => {
              const current = item.evaluation_results || [];
              const next = checked ? [...current, evaluationId] : current.filter((value) => value !== evaluationId);
              await post(`/api/bids/${bid.id}/kpis/${item.kpi_item_id || item.id}/review`, { evaluation_results: next, review_note: item.review_note || '' });
              onChanged?.();
            } : undefined}
          />
          {canReview && (
            <div className="row">
              {['pass', 'fail', 'needs_review'].map((status) => (
                <button key={status} className="btn secondary" type="button" onClick={async () => {
                  await post(`/api/bids/${bid.id}/kpis/${item.kpi_item_id || item.id}/review`, { review_status: status, review_note: item.review_note || '' });
                  onChanged?.();
                }}>{t(`kpi_${status}`)}</button>
              ))}
            </div>
          )}
        </div>
      ))}
      {skipped.length > 0 && (
        <p className="muted small">{t('kpisNotOffered')}: {skipped.map((item) => n(item.name_ar, item.name_en)).join(' · ')}</p>
      )}
    </section>
  );
}
