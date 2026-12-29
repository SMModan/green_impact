import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, X } from 'lucide-react';
import { get, post } from '../api';
import { useAuth } from '../auth.jsx';
import { useI18n } from '../i18n.jsx';
import { isPlatformUser } from '../rbac.js';
import { Field } from '../ui.jsx';
import { PageGuideButton } from '../PageGuide.jsx';
import { KpiTable } from '../KpiTable.jsx';

const STEPS = ['basic', 'strategic', 'timeline', 'management', 'budget', 'review'];

const EMPTY = {
  organization_id: 'org_client',
  code: '',
  program_id: '',
  name_ar: '',
  name_en: '',
  kpi_ids: [],
  description: '',
  strategic_objective: '',
  impact_dimensions: [],
  region_id: '',
  city: '',
  start_date: '',
  end_date: '',
  progress_mode: 'MANUAL',
  manager_id: '',
  team: [],
  budget_sar: '0'
};

function programTypeOf(meta, programId) {
  const program = (meta?.programs || []).find((item) => item.id === programId);
  if (!program?.program_type) return null;
  return (meta?.project_types || []).find((item) => item.code === program.program_type) || null;
}

function programKpiIds(meta, programId) {
  return (programTypeOf(meta, programId)?.kpis || []).map((kpi) => kpi.id);
}

export default function ProjectWizardPage({ basePath = '/admin' }) {
  const { t, n } = useI18n();
  const { user } = useAuth();
  const nav = useNavigate();
  const [stepIdx, setStepIdx] = useState(0);
  const [returnToReview, setReturnToReview] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const step = STEPS[stepIdx];
  const isAdmin = isPlatformUser(user);

  useEffect(() => {
    let cancelled = false;
    const org = isAdmin ? form.organization_id : '';
    setMeta(null);
    get(`/api/projects/wizard-meta${org ? `?org=${encodeURIComponent(org)}` : ''}`)
      .then((data) => {
        if (cancelled) return;
        setMeta(data);
        const approved = data.programs || [];
        setForm((prev) => {
          if (prev.program_id && approved.some((program) => program.id === prev.program_id)) return prev;
          const programId = approved.length === 1 ? approved[0].id : '';
          return { ...prev, program_id: programId, kpi_ids: programKpiIds(data, programId) };
        });
      })
      .catch((err) => { if (!cancelled) setError(err.message); });
    return () => { cancelled = true; };
  }, [form.organization_id, isAdmin]);

  function set(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function validate(current) {
    if (current === 'basic') {
      if (!form.code.trim() || !form.name_ar.trim()) return t('wizardRequired');
      if (!form.program_id) return (meta?.pending_programs || []).length ? t('reviewProgramsFirst') : t('needApprovedProgram');
      if (selectedKpis.length && !form.kpi_ids.length) return t('selectKpisRequired');
    }
    if (current === 'timeline') {
      if (!form.start_date || !form.end_date) return t('wizardRequired');
      if (form.end_date <= form.start_date) return t('endAfterStart');
    }
    return '';
  }

  async function submit() {
    setBusy(true);
    setError('');
    try {
      const created = await post('/api/projects', {
        organization_id: isAdmin ? form.organization_id : undefined,
        code: form.code.trim(),
        program_id: form.program_id,
        name_ar: form.name_ar.trim(),
        name_en: form.name_en.trim(),
        description: form.description.trim(),
        kpi_ids: form.kpi_ids,
        strategic_objective: form.strategic_objective.trim(),
        impact_dimensions: form.impact_dimensions,
        region_id: form.region_id || null,
        city: form.city.trim(),
        start_date: form.start_date,
        end_date: form.end_date,
        progress_mode: form.progress_mode,
        manager_id: form.manager_id || null,
        budget_sar: Number(form.budget_sar || 0),
        status: 'draft',
        team: form.team.filter((row) => row.user_id)
      });
      nav(`${basePath}/projects/${created.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function next(e) {
    e.preventDefault();
    const message = validate(step);
    if (message) return setError(message);
    setError('');
    if (step === 'review') submit();
    else if (returnToReview) {
      setReturnToReview(false);
      setStepIdx(STEPS.indexOf('review'));
    } else setStepIdx((i) => i + 1);
  }

  const lookup = (rows, code) => {
    const row = (rows || []).find((item) => item.code === code);
    return row ? n(row.name_ar, row.name_en) : code;
  };
  const selectedType = programTypeOf(meta, form.program_id);
  const selectedKpis = selectedType?.kpis || [];
  const chosenKpis = selectedKpis.filter((kpi) => form.kpi_ids.includes(kpi.id));
  const managerLabel = (id) => {
    const row = (meta?.managers || []).find((item) => item.id === id);
    return row ? `${row.first_name} ${row.last_name}` : '—';
  };
  const programLabel = meta?.programs.find((item) => item.id === form.program_id);
  const programOption = (program) => {
    const name = `${program.code} — ${n(program.name_ar, program.name_en)}`;
    const orgName = n(program.org_name_ar, program.org_name_en);
    return orgName ? `${name} · ${orgName}` : name;
  };

  const codeField = <Field label={`${t('projectCode')} *`}><input dir="ltr" value={form.code} onChange={(e) => set('code', e.target.value)} required /></Field>;

  return (
    <>
      <div className="muted small wizard-crumb">
        <Link to={`${basePath}/projects`}>{t('projects')}</Link> / {t('create')}
      </div>
      <div className="page-head between">
        <div className="page-title-with-info">
          <h1>{t('newProject')}</h1>
          <PageGuideButton />
        </div>
        <button type="button" className="btn secondary" onClick={() => {
          const stamp = String(Date.now()).slice(-4);
          const program = (meta?.programs || [])[0];
          setForm((prev) => ({
            ...prev,
            code: `PRJ-${stamp}`,
            program_id: program?.id || '',
            name_ar: 'مشروع تشجير الحي السكني',
            name_en: 'Neighbourhood planting project',
            kpi_ids: programKpiIds(meta, program?.id),
            description: 'Plant native trees, install irrigation, and track survival for twelve months.',
            strategic_objective: 'Increase urban vegetation cover and measured environmental impact.',
            impact_dimensions: (meta?.impact_dimensions || []).slice(0, 2).map((item) => item.code),
            region_id: meta?.regions?.[0]?.id || '',
            city: 'Riyadh',
            start_date: '2027-01-15',
            end_date: '2027-12-15',
            manager_id: meta?.managers?.[0]?.id || '',
            budget_sar: '470000'
          }));
          setError(program ? '' : ((meta?.pending_programs || []).length ? t('reviewProgramsFirst') : t('needApprovedProgram')));
        }}>{n('تعبئة بيانات تجريبية', 'Fill sample data')}</button>
      </div>
      {meta && !(meta.programs || []).length && (
        <div className="alert">
          {(meta.pending_programs || []).length ? t('reviewProgramsFirst') : t('needApprovedProgram')}
          {' '}
          <Link to={(meta.pending_programs || []).length ? `${basePath}/programs` : `${basePath}/programs/new`}>{(meta.pending_programs || []).length ? t('programs') : t('newProgram')}</Link>
        </div>
      )}
      <div className="card wizard-card">
        <ol className="wizard-steps" aria-label={t('newProject')}>
          {STEPS.map((key, i) => (
            <li key={key} className={i === stepIdx ? 'active' : i < stepIdx ? 'done' : ''} aria-current={i === stepIdx ? 'step' : undefined}>
              {i + 1}. {t(`wizard_${key}`)}
            </li>
          ))}
        </ol>
        <p className="muted small">{t('wizardStep').replace('{n}', stepIdx + 1).replace('{total}', STEPS.length)}</p>
        {error && <div className="alert">{error}</div>}
        <form onSubmit={next}>
          <div className="wizard-grid wizard-step" key={step}>
            {step === 'basic' && (
              <>
                {isAdmin && (
                  <Field label={t('organisation')}>
                    <select value={form.organization_id} onChange={(e) => setForm({ ...form, organization_id: e.target.value, program_id: '', manager_id: '', team: [] })}>
                      {(meta?.organizations || []).map((org) => {
                        const label = n(org.name_ar, org.name_en);
                        const duplicate = (meta.organizations || []).filter((item) => n(item.name_ar, item.name_en) === label).length > 1;
                        return <option key={org.id} value={org.id}>{duplicate && org.city ? `${label} · ${org.city}` : label}</option>;
                      })}
                    </select>
                  </Field>
                )}
                <Field label={`${t('program')} *`}>
                  <select value={form.program_id} onChange={(e) => {
                    const program = (meta?.programs || []).find((item) => item.id === e.target.value);
                    setForm((prev) => ({
                      ...prev,
                      program_id: e.target.value,
                      kpi_ids: programKpiIds(meta, e.target.value),
                      organization_id: isAdmin && program?.organization_id ? program.organization_id : prev.organization_id,
                      manager_id: isAdmin && program?.organization_id && program.organization_id !== prev.organization_id ? '' : prev.manager_id,
                      team: isAdmin && program?.organization_id && program.organization_id !== prev.organization_id ? [] : prev.team
                    }));
                  }} required>
                    <option value="">{t('selectProgram')}</option>
                    {(meta?.programs || []).map((program) => <option key={program.id} value={program.id}>{programOption(program)}</option>)}
                    {(meta?.pending_programs || []).map((program) => <option key={program.id} value={program.id} disabled>{program.code} — {n(program.name_ar, program.name_en)} ({t('programAwaitingApproval')})</option>)}
                  </select>
                </Field>
                {!isAdmin && codeField}
                <Field label={`${t('nameArabic')} *`}><input value={form.name_ar} onChange={(e) => set('name_ar', e.target.value)} required /></Field>
                <Field label={t('nameEnglish')}><input dir="ltr" value={form.name_en} onChange={(e) => set('name_en', e.target.value)} /></Field>
                {isAdmin && codeField}
                {selectedType && (
                  <div className="wizard-span type-kpi-preview">
                    <p className="muted small" style={{ marginTop: 0 }}>{t('inheritedProgramType')}: <b>{n(selectedType.name_ar, selectedType.name_en)}</b></p>
                    {selectedKpis.length > 0 && <>
                    <b>{t('predefinedKpis')}</b>
                    <p className="muted small">{t('predefinedKpisHint')}</p>
                    <KpiTable
                      kpis={selectedKpis}
                      showDescription={false}
                      leading={(kpi) => (
                        <input
                          type="checkbox"
                          aria-label={n(kpi.name_ar, kpi.name_en)}
                          checked={form.kpi_ids.includes(kpi.id)}
                          onChange={(e) => set('kpi_ids', e.target.checked ? [...form.kpi_ids, kpi.id] : form.kpi_ids.filter((id) => id !== kpi.id))}
                        />
                      )}
                    />
                    </>}
                  </div>
                )}
                <div className="wizard-span">
                  <Field label={t('description')}><textarea value={form.description} onChange={(e) => set('description', e.target.value)} /></Field>
                </div>
              </>
            )}

            {step === 'strategic' && (
              <>
                <div className="wizard-span">
                  <Field label={t('strategicObjective')}><input value={form.strategic_objective} onChange={(e) => set('strategic_objective', e.target.value)} /></Field>
                </div>
                <fieldset className="wizard-span wizard-dims">
                  <legend>{t('impactDimensions')}</legend>
                  <p className="muted small">{t('impactDimensionsHint')}</p>
                  <div className="wizard-check-grid">
                    {(meta?.impact_dimensions || []).map((item) => (
                      <label key={item.code} className="wizard-check">
                        <input
                          type="checkbox"
                          checked={form.impact_dimensions.includes(item.code)}
                          onChange={(e) => set('impact_dimensions', e.target.checked ? [...form.impact_dimensions, item.code] : form.impact_dimensions.filter((code) => code !== item.code))}
                        />
                        {n(item.name_ar, item.name_en)}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <Field label={t('region')}>
                  <select value={form.region_id} onChange={(e) => set('region_id', e.target.value)}>
                    <option value="">{t('noneOption')}</option>
                    {(meta?.regions || []).map((region) => <option key={region.id} value={region.id}>{n(region.name_ar, region.name_en)}</option>)}
                  </select>
                </Field>
                <Field label={t('city')}><input value={form.city} onChange={(e) => set('city', e.target.value)} /></Field>
              </>
            )}

            {step === 'timeline' && (
              <>
                <Field label={`${t('startDate')} *`}><input name="start_date" type="date" dir="ltr" value={form.start_date} onChange={(e) => set('start_date', e.target.value)} required /></Field>
                <Field label={`${t('endDate')} *`}><input name="end_date" type="date" dir="ltr" value={form.end_date} onChange={(e) => set('end_date', e.target.value)} required /></Field>
                <Field label={t('progressMode')}>
                  <select value={form.progress_mode} onChange={(e) => set('progress_mode', e.target.value)}>
                    <option value="MANUAL">{t('progressManual')}</option>
                    <option value="TASK_BASED">{t('progressTaskBased')}</option>
                  </select>
                </Field>
              </>
            )}

            {step === 'management' && (
              <>
                <div className="wizard-span">
                  <Field label={t('manager')}>
                    <select value={form.manager_id} onChange={(e) => set('manager_id', e.target.value)}>
                      <option value="">{t('noneOption')}</option>
                      {(meta?.managers || []).map((person) => <option key={person.id} value={person.id}>{person.first_name} {person.last_name}</option>)}
                    </select>
                  </Field>
                </div>
                <div className="wizard-span">
                  <div className="between" style={{ marginBottom: 10 }}>
                    <b>{t('projectTeam')}</b>
                    <button className="btn secondary" type="button" onClick={() => set('team', [...form.team, { user_id: '', project_role: '', allocation_percentage: '' }])}>
                      <Plus size={14} />{t('addTeamMember')}
                    </button>
                  </div>
                  {form.team.map((row, i) => (
                    <div className="wizard-team-row" key={i}>
                      <Field label={t('users')}>
                        <select value={row.user_id} onChange={(e) => set('team', form.team.map((item, j) => j === i ? { ...item, user_id: e.target.value } : item))}>
                          <option value="">{t('noneOption')}</option>
                          {(meta?.managers || []).map((person) => <option key={person.id} value={person.id}>{person.first_name} {person.last_name}</option>)}
                        </select>
                      </Field>
                      <Field label={t('projectRole')}><input value={row.project_role} onChange={(e) => set('team', form.team.map((item, j) => j === i ? { ...item, project_role: e.target.value } : item))} /></Field>
                      <Field label={t('allocation')}><input type="number" min="0" max="100" dir="ltr" value={row.allocation_percentage} onChange={(e) => set('team', form.team.map((item, j) => j === i ? { ...item, allocation_percentage: e.target.value } : item))} /></Field>
                      <button className="icon-btn" type="button" aria-label={t('delete')} onClick={() => set('team', form.team.filter((_, j) => j !== i))}><X size={16} /></button>
                    </div>
                  ))}
                </div>
              </>
            )}

            {step === 'budget' && (
              <Field label={t('approvedBudgetSar')}>
                <input type="number" min="0" step="0.01" dir="ltr" value={form.budget_sar} onChange={(e) => set('budget_sar', e.target.value)} />
                <p className="muted small">{t('budgetHint')}</p>
              </Field>
            )}

            {step === 'review' && (
              <div className="wizard-span wizard-review-wrap">
                <div className="okbox">{isAdmin ? t('reviewHint') : t('reviewHintSubmit')}</div>
                {[
                  {
                    title: t('wizard_basic'),
                    step: 0,
                    rows: [
                      ...(isAdmin ? [[t('organisation'), n((meta?.organizations || []).find((org) => org.id === form.organization_id)?.name_ar, (meta?.organizations || []).find((org) => org.id === form.organization_id)?.name_en) || '—']] : []),
                      [t('projectCode'), form.code || '—', 'ltr'],
                      [t('program'), programLabel ? programOption(programLabel) : '—', '', true],
                      [t('nameArabic'), form.name_ar || '—'],
                      [t('nameEnglish'), form.name_en || '—', 'ltr'],
                      [t('projectType'), selectedType ? n(selectedType.name_ar, selectedType.name_en) : '—'],
                      [t('predefinedKpis'), chosenKpis.map((kpi) => n(kpi.name_ar, kpi.name_en)).join('، ') || '—', '', true],
                      [t('description'), form.description || '—', '', true]
                    ]
                  },
                  {
                    title: t('wizard_strategic'),
                    step: 1,
                    rows: [
                      [t('strategicObjective'), form.strategic_objective || '—', '', true],
                      [t('impactDimensions'), form.impact_dimensions.map((code) => lookup(meta?.impact_dimensions, code)).join('، ') || '—'],
                      [t('region'), form.region_id ? n((meta?.regions || []).find((region) => region.id === form.region_id)?.name_ar, (meta?.regions || []).find((region) => region.id === form.region_id)?.name_en) || '—' : '—'],
                      [t('city'), form.city || '—']
                    ]
                  },
                  {
                    title: t('wizard_timeline'),
                    step: 2,
                    rows: [
                      [t('startDate'), form.start_date || '—', 'ltr'],
                      [t('endDate'), form.end_date || '—', 'ltr'],
                      [t('progressMode'), form.progress_mode === 'TASK_BASED' ? t('progressTaskBased') : t('progressManual'), '', true]
                    ]
                  },
                  {
                    title: t('wizard_management'),
                    step: 3,
                    rows: [
                      [t('manager'), form.manager_id ? managerLabel(form.manager_id) : '—'],
                      [t('projectTeam'), form.team.filter((row) => row.user_id).map((row) => `${managerLabel(row.user_id)}${row.project_role ? ` · ${row.project_role}` : ''}${row.allocation_percentage !== '' ? ` · ${row.allocation_percentage}%` : ''}`).join('، ') || '—', '', true]
                    ]
                  },
                  {
                    title: t('wizard_budget'),
                    step: 4,
                    rows: [
                      [t('approvedBudgetSar'), form.budget_sar || '0', 'ltr']
                    ]
                  }
                ].map((section) => (
                  <section className="wizard-review-section" key={section.title}>
                    <div className="wizard-review-head">
                      <h2>{section.title}</h2>
                      <button className="btn secondary" type="button" onClick={() => { setError(''); setReturnToReview(true); setStepIdx(section.step); }}>{t('edit')}</button>
                    </div>
                    <dl className="wizard-review">
                      {section.rows.map(([label, value, dir, wide]) => (
                        <div key={label} className={wide ? 'wide' : ''}>
                          <dt>{label}</dt>
                          <dd dir={dir || undefined}>{value}</dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                ))}
              </div>
            )}
          </div>
          <div className="wizard-actions">
            {stepIdx > 0 && <button className="btn secondary" type="button" onClick={() => { setError(''); if (returnToReview) { setReturnToReview(false); setStepIdx(STEPS.indexOf('review')); } else setStepIdx((i) => i - 1); }}>{t('back')}</button>}
            <button className="btn" disabled={busy}>{step === 'review' ? (isAdmin ? t('createDraft') : t('submitForApproval')) : returnToReview ? t('wizard_review') : t('next')}</button>
            <button className="wizard-cancel" type="button" onClick={() => nav(`${basePath}/projects`)}>{t('cancel')}</button>
          </div>
        </form>
      </div>
    </>
  );
}
