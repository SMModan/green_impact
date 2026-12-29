import { Fragment } from 'react';
import { Plus, X } from 'lucide-react';
import { useI18n } from './i18n.jsx';
import { Field } from './ui.jsx';
import { blankEvaluation } from './KpiEvaluations.jsx';

export const KPI_LEVELS = ['input', 'operational', 'output', 'outcome', 'impact'];

export function kpiLevelLabel(t, level) {
  if (!level) return '—';
  return KPI_LEVELS.includes(level) ? t(`kpiLevel_${level}`) : level;
}

export function NationalValue({ item }) {
  const { locale } = useI18n();
  return (
    <span className="kpi-national" dir={locale === 'ar' ? 'rtl' : 'ltr'}>
      <bdi>{item.national_baseline || '—'}</bdi> {locale === 'ar' ? '←' : '→'} <bdi>{item.national_target || '—'}</bdi>
    </span>
  );
}

export function kpiRows(item) {
  const rows = item.evaluations || [];
  if (rows.length && rows[0].level) return rows;
  return [{ id: item.id, title_ar: item.name_ar, title_en: item.name_en, level: item.level, unit: item.unit, national_baseline: item.national_baseline, national_target: item.national_target }];
}

export function KpiValues({ item }) {
  const { t, n } = useI18n();
  const rows = kpiRows(item);
  return (
    <div className="kpi-values-list">
      {rows.map((row) => (
        <div key={row.id}>
          {rows.length > 1 && <b className="small">{n(row.title_ar, row.title_en)}</b>}
          <dl className="kpi-values">
            <div><dt>{t('kpiLevel')}</dt><dd>{kpiLevelLabel(t, row.level)}</dd></div>
            <div><dt>{t('unit')}</dt><dd>{row.unit || '—'}</dd></div>
            <div><dt>{t('kpiNational')}</dt><dd><NationalValue item={row} /></dd></div>
          </dl>
        </div>
      ))}
    </div>
  );
}

export function KpiDetailEditor({ value, onChange }) {
  const { t } = useI18n();
  const rows = value || [];
  const update = (index, patch) => onChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  const add = () => {
    const last = rows[rows.length - 1] || {};
    onChange([...rows, blankEvaluation({ level: last.level, unit: last.unit })]);
  };
  return (
    <section className="wizard-span kpi-evaluations">
      <h4>{t('kpiEvaluations')}</h4>
      <p className="muted small">{t('kpiEvaluationsHint')}</p>
      {rows.map((row, index) => {
        const levels = row.level && !KPI_LEVELS.includes(row.level) ? [...KPI_LEVELS, row.level] : KPI_LEVELS;
        const set = (key) => (e) => update(index, { [key]: e.target.value });
        return (
          <div className="kpi-detail-row" key={row.id || index}>
            <div className="kpi-detail-titles">
              <Field label={t('evaluationTitleArabic')}>
                <input value={row.title_ar} onChange={set('title_ar')} />
              </Field>
              <Field label={t('evaluationTitleEnglish')}>
                <input dir="ltr" value={row.title_en} onChange={set('title_en')} />
              </Field>
              <div className="kpi-evaluation-actions">
                {rows.length > 1 && (
                  <button className="icon-btn" type="button" aria-label={t('delete')} title={t('delete')} onClick={() => onChange(rows.filter((_, i) => i !== index))}>
                    <X size={16} />
                  </button>
                )}
                {index === rows.length - 1 && (
                  <button className="icon-btn kpi-evaluation-add" type="button" aria-label={t('addEvaluation')} title={t('addEvaluation')} onClick={add}>
                    <Plus size={18} />
                  </button>
                )}
              </div>
            </div>
            <div className="kpi-detail-values">
              <Field label={t('kpiLevel')}>
                <select value={row.level || 'output'} onChange={set('level')}>
                  {levels.map((level) => <option key={level} value={level}>{kpiLevelLabel(t, level)}</option>)}
                </select>
              </Field>
              <Field label={t('unit')}>
                <input dir="ltr" value={row.unit} onChange={set('unit')} placeholder={t('kpiUnitHint')} />
              </Field>
              <Field label={t('kpiNational')}>
                <div className="kpi-national-inputs">
                  <input aria-label={t('kpiNationalBaseline')} placeholder={t('baseline')} value={row.national_baseline} onChange={set('national_baseline')} />
                  <span aria-hidden="true" className="kpi-arrow">→</span>
                  <input aria-label={t('kpiNationalTarget')} placeholder="2030" value={row.national_target} onChange={set('national_target')} />
                </div>
              </Field>
            </div>
          </div>
        );
      })}
    </section>
  );
}

export function KpiTable({ kpis, leading, actions, showDescription = true }) {
  const { t, n } = useI18n();
  return (
    <div className="table-wrap kpi-table-wrap">
      <table className="kpi-table">
        <thead>
          <tr>
            {leading && <th className="kpi-table-lead" />}
            <th>{t('kpiTitle')}</th>
            <th>{t('kpiLevel')}</th>
            <th>{t('unit')}</th>
            <th>{t('kpiNational')}</th>
            {actions && <th>{t('actions')}</th>}
          </tr>
        </thead>
        <tbody>
          {(kpis || []).map((item) => {
            const code = item.code || item.parameter;
            const description = n(item.description_ar, item.description_en) || item.description_en || item.description_ar;
            const [first, ...rest] = kpiRows(item);
            const name = n(item.name_ar, item.name_en);
            const firstTitle = n(first.title_ar, first.title_en);
            return (
              <Fragment key={item.id}>
                <tr>
                  {leading && <td className="kpi-table-lead">{leading(item)}</td>}
                  <td>
                    <b>{name}</b>
                    {code && <div className="small muted"><bdi>{code}</bdi></div>}
                    {firstTitle && firstTitle !== name && <div className="small">{firstTitle}</div>}
                    {showDescription && description && <div className="small muted kpi-table-desc">{description}</div>}
                  </td>
                  <td>{kpiLevelLabel(t, first.level)}</td>
                  <td>{first.unit || '—'}</td>
                  <td><NationalValue item={first} /></td>
                  {actions && <td>{actions(item)}</td>}
                </tr>
                {rest.map((row) => (
                  <tr key={row.id} className="kpi-subrow">
                    {leading && <td />}
                    <td>{n(row.title_ar, row.title_en)}</td>
                    <td>{kpiLevelLabel(t, row.level)}</td>
                    <td>{row.unit || '—'}</td>
                    <td><NationalValue item={row} /></td>
                    {actions && <td />}
                  </tr>
                ))}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
