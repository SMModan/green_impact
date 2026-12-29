import { useI18n } from './i18n.jsx';

let seq = 0;
export function blankEvaluation(source = {}) {
  seq += 1;
  return {
    id: `ev_${Date.now().toString(36)}${seq}`,
    title_ar: source.title_ar || '',
    title_en: source.title_en || '',
    level: source.level || 'output',
    unit: source.unit || '',
    national_baseline: source.national_baseline || '',
    national_target: source.national_target || ''
  };
}

export function evaluationRows(kpi = {}) {
  const rows = kpi.evaluations || [];
  const primary = {
    title_ar: kpi.name_ar || '',
    title_en: kpi.name_en || '',
    level: kpi.level || 'output',
    unit: kpi.unit || '',
    national_baseline: kpi.national_baseline || '',
    national_target: kpi.national_target || ''
  };
  if (!rows.length) return [blankEvaluation(primary)];
  const mapped = rows.map((row) => ({ ...blankEvaluation(row), id: row.id || blankEvaluation().id }));
  if (!rows[0].level) return [blankEvaluation(primary), ...mapped];
  return mapped;
}

export function cleanEvaluations(rows, kpi = {}) {
  return (rows || [])
    .map((row, index) => (index === 0 ? { ...row, title_ar: row.title_ar || kpi.name_ar || '', title_en: row.title_en || kpi.name_en || '' } : row))
    .filter((row) => String(row.title_ar || '').trim() || String(row.title_en || '').trim());
}

export function kpiFormPayload(form) {
  const evaluations = cleanEvaluations(form.evaluations, form);
  const first = evaluations[0] || {};
  return {
    ...form,
    level: first.level || form.level || 'output',
    unit: first.unit ?? form.unit ?? '',
    national_baseline: first.national_baseline ?? form.national_baseline ?? '',
    national_target: first.national_target ?? form.national_target ?? '',
    evaluations
  };
}

export function syncKpiName(form, key, value) {
  const titleKey = key === 'name_ar' ? 'title_ar' : 'title_en';
  const rows = form.evaluations || [];
  const evaluations = rows.map((row, index) => (index === 0 && (!row[titleKey] || row[titleKey] === form[key]) ? { ...row, [titleKey]: value } : row));
  return { ...form, [key]: value, evaluations };
}

export function KpiEvaluationList({ items, results, onToggle }) {
  const { t, n } = useI18n();
  if (!(items || []).length) return null;
  if (onToggle || results) {
    const checked = new Set(results || []);
    return (
      <div className="kpi-evaluation-list">
        <span className="muted small">{t('kpiEvaluations')} · {items.filter((item) => checked.has(item.id)).length}/{items.length}</span>
        {items.map((item) => (
          <label key={item.id} className="kpi-evaluation-check">
            <input type="checkbox" checked={checked.has(item.id)} disabled={!onToggle} onChange={(e) => onToggle?.(item.id, e.target.checked)} />
            <span>
              {n(item.title_ar, item.title_en)}
              {(item.level || item.unit) && <small className="muted"> · {[item.level, item.unit, `${item.national_baseline || '—'} → ${item.national_target || '—'}`].filter(Boolean).join(' · ')}</small>}
            </span>
          </label>
        ))}
      </div>
    );
  }
  return (
    <div className="kpi-evaluation-tags" aria-label={t('kpiEvaluations')}>
      {items.map((item) => <span key={item.id}>{n(item.title_ar, item.title_en)}</span>)}
    </div>
  );
}
