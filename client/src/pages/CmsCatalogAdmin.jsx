import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { del, get, patch, post } from '../api';
import { useAuth } from '../auth.jsx';
import { useI18n } from '../i18n.jsx';
import { canAdmin } from '../rbac.js';
import { Empty, Field, Head, Modal, Skeleton, useLoad, useToast } from '../ui.jsx';
import { CmsContentBar } from './CmsAdmin.jsx';

const emptyPlan = {
  code: '',
  name_ar: '',
  name_en: '',
  billing: 'yearly',
  price_sar: 0,
  max_projects: '',
  max_users: '',
  trial_days: 14,
  summary_ar: '',
  summary_en: '',
  highlights_ar: '',
  highlights_en: '',
  cta_ar: 'ابدأ تجربة مجانية',
  cta_en: 'Start Free Trial',
  featured: false,
  sort_order: ''
};

const emptyService = {
  name_ar: '',
  name_en: '',
  summary_ar: '',
  summary_en: '',
  price_sar: '',
  category: 'service',
  category_ar: '',
  category_en: '',
  sort_order: ''
};

function planForm(row) {
  return {
    ...emptyPlan,
    ...row,
    max_projects: row.max_projects ?? '',
    max_users: row.max_users ?? '',
    featured: Boolean(row.featured),
    price_sar: row.price_sar ?? 0,
    trial_days: row.trial_days ?? 14,
    sort_order: row.sort_order ?? ''
  };
}

function serviceForm(row) {
  return {
    ...emptyService,
    ...row,
    price_sar: row.price_sar ?? '',
    sort_order: row.sort_order ?? ''
  };
}

export function CmsPlansPage() {
  const { t, n } = useI18n();
  const { user } = useAuth();
  const toast = useToast();
  const { data, reload, loading, error } = useLoad(() => get('/api/admin/cms/plans'), []);
  const [form, setForm] = useState(null);
  const [deleting, setDeleting] = useState(null);
  if (!canAdmin(user, 'cms')) return <Navigate to="/admin/cms" replace />;

  async function save(event) {
    event.preventDefault();
    try {
      const payload = {
        ...form,
        featured: Boolean(form.featured),
        price_sar: Number(form.price_sar || 0),
        trial_days: Number(form.trial_days || 0),
        sort_order: form.sort_order === '' ? undefined : Number(form.sort_order)
      };
      if (form.id) await patch(`/api/admin/cms/plans/${form.id}`, payload);
      else await post('/api/admin/cms/plans', payload);
      toast(t('toastPlanSaved'));
      setForm(null);
      reload();
    } catch (err) {
      toast(err.message, 'err');
    }
  }

  async function remove() {
    try {
      await del(`/api/admin/cms/plans/${deleting.id}`);
      toast(t('toastPlanDeleted'));
      setDeleting(null);
      reload();
    } catch (err) {
      toast(err.message, 'err');
    }
  }

  return (
    <>
      <CmsContentBar section="plans" />
      <Head
        title={t('websitePlans')}
        hint={t('websitePlansHint')}
        action={<button className="btn" type="button" onClick={() => setForm({ ...emptyPlan })}>{t('newPlan')}</button>}
      />
      <p className="muted"><Link to="/plans" target="_blank">{t('openWebsitePage')}</Link></p>
      {error && <div className="alert">{error}</div>}
      {loading && !data ? <Skeleton rows={4} /> : null}
      {form && (
        <form className="card catalog-form" onSubmit={save}>
          <h3>{form.id ? t('editPlan') : t('newPlan')}</h3>
          <div className="grid grid-2">
            {!form.id && <Field label={t('code')} required><input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} required /></Field>}
            <Field label={t('arabicName')} required><input value={form.name_ar} onChange={(e) => setForm({ ...form, name_ar: e.target.value })} required /></Field>
            <Field label={t('englishName')}><input value={form.name_en} onChange={(e) => setForm({ ...form, name_en: e.target.value })} /></Field>
            <Field label={t('billing')}>
              <select value={form.billing === 'monthly' ? 'monthly' : 'yearly'} onChange={(e) => setForm({ ...form, billing: e.target.value })}>
                <option value="monthly">{t('billingMonthly')}</option>
                <option value="yearly">{t('billingYearly')}</option>
              </select>
            </Field>
            <Field label={t('price')}><input type="number" min="0" value={form.price_sar} onChange={(e) => setForm({ ...form, price_sar: e.target.value })} /></Field>
            <Field label={t('maxProjects')} hint={t('unlimitedHint')}><input type="number" min="0" value={form.max_projects} onChange={(e) => setForm({ ...form, max_projects: e.target.value })} /></Field>
            <Field label={t('maxUsers')} hint={t('unlimitedHint')}><input type="number" min="0" value={form.max_users} onChange={(e) => setForm({ ...form, max_users: e.target.value })} /></Field>
            <Field label={t('trialDays')}><input type="number" min="0" value={form.trial_days} onChange={(e) => setForm({ ...form, trial_days: e.target.value })} /></Field>
            <Field label={t('sortOrder')}><input type="number" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: e.target.value })} /></Field>
            <Field label={t('summaryArabic')}><textarea value={form.summary_ar} onChange={(e) => setForm({ ...form, summary_ar: e.target.value })} /></Field>
            <Field label={t('summaryEnglish')}><textarea value={form.summary_en} onChange={(e) => setForm({ ...form, summary_en: e.target.value })} /></Field>
            <Field label={t('highlightsArabic')} hint={t('highlightsHint')}><textarea value={form.highlights_ar} onChange={(e) => setForm({ ...form, highlights_ar: e.target.value })} /></Field>
            <Field label={t('highlightsEnglish')} hint={t('highlightsHint')}><textarea value={form.highlights_en} onChange={(e) => setForm({ ...form, highlights_en: e.target.value })} /></Field>
            <Field label={t('ctaArabic')}><input value={form.cta_ar} onChange={(e) => setForm({ ...form, cta_ar: e.target.value })} /></Field>
            <Field label={t('ctaEnglish')}><input value={form.cta_en} onChange={(e) => setForm({ ...form, cta_en: e.target.value })} /></Field>
          </div>
          <label className="catalog-check">
            <input type="checkbox" checked={Boolean(form.featured)} onChange={(e) => setForm({ ...form, featured: e.target.checked })} />
            {t('featuredPlan')}
          </label>
          <div className="row">
            <button className="btn" type="submit">{t('save')}</button>
            <button className="btn secondary" type="button" onClick={() => setForm(null)}>{t('cancel')}</button>
          </div>
        </form>
      )}
      <div className="card">
        {!(data || []).length && <Empty text={t('empty')} />}
        {(data || []).map((row) => (
          <div className="item-row catalog-row" key={row.id}>
            <div>
              <b>{n(row.name_ar, row.name_en)}</b>
              <div className="muted small">{row.code} · {Number(row.price_sar || 0).toLocaleString()} SAR · {row.billing === 'monthly' ? t('billingMonthly') : t('billingYearly')}{row.featured ? ` · ${t('featuredPlan')}` : ''}</div>
            </div>
            <div className="row">
              <button className="btn secondary" type="button" onClick={() => setForm(planForm(row))}>{t('edit')}</button>
              <button className="btn secondary" type="button" onClick={() => setDeleting(row)}>{t('delete')}</button>
            </div>
          </div>
        ))}
      </div>
      {deleting && (
        <Modal title={t('deletePlanTitle')} onClose={() => setDeleting(null)}>
          <p>{t('deletePlanHint')}</p>
          <div className="row">
            <button className="btn" type="button" onClick={remove}>{t('delete')}</button>
            <button className="btn secondary" type="button" onClick={() => setDeleting(null)}>{t('close')}</button>
          </div>
        </Modal>
      )}
    </>
  );
}

export function CmsServicesPage() {
  const { t, n } = useI18n();
  const { user } = useAuth();
  const toast = useToast();
  const { data, reload, loading, error } = useLoad(() => get('/api/admin/cms/services'), []);
  const [form, setForm] = useState(null);
  const [deleting, setDeleting] = useState(null);
  if (!canAdmin(user, 'cms')) return <Navigate to="/admin/cms" replace />;

  async function save(event) {
    event.preventDefault();
    try {
      const payload = { ...form, sort_order: form.sort_order === '' ? undefined : Number(form.sort_order) };
      if (form.id) await patch(`/api/admin/cms/services/${form.id}`, payload);
      else await post('/api/admin/cms/services', payload);
      toast(t('toastServiceSaved'));
      setForm(null);
      reload();
    } catch (err) {
      toast(err.message, 'err');
    }
  }

  async function remove() {
    try {
      await del(`/api/admin/cms/services/${deleting.id}`);
      toast(t('toastServiceDeleted'));
      setDeleting(null);
      reload();
    } catch (err) {
      toast(err.message, 'err');
    }
  }

  return (
    <>
      <CmsContentBar section="services" />
      <Head
        title={t('websiteServices')}
        hint={t('websiteServicesHint')}
        action={<button className="btn" type="button" onClick={() => setForm({ ...emptyService })}>{t('newService')}</button>}
      />
      <p className="muted"><Link to="/services" target="_blank">{t('openWebsitePage')}</Link></p>
      {error && <div className="alert">{error}</div>}
      {loading && !data ? <Skeleton rows={4} /> : null}
      {form && (
        <form className="card catalog-form" onSubmit={save}>
          <h3>{form.id ? t('editService') : t('newService')}</h3>
          <div className="grid grid-2">
            <Field label={t('arabicName')} required><input value={form.name_ar} onChange={(e) => setForm({ ...form, name_ar: e.target.value })} required /></Field>
            <Field label={t('englishName')} required><input value={form.name_en} onChange={(e) => setForm({ ...form, name_en: e.target.value })} required /></Field>
            <Field label={t('categoryArabic')}><input value={form.category_ar || ''} onChange={(e) => setForm({ ...form, category_ar: e.target.value })} /></Field>
            <Field label={t('categoryEnglish')}><input value={form.category_en || ''} onChange={(e) => setForm({ ...form, category_en: e.target.value })} /></Field>
            <Field label={t('category')} hint={t('serviceCategoryHint')}><input value={form.category || ''} onChange={(e) => setForm({ ...form, category: e.target.value })} /></Field>
            <Field label={t('price')}><input type="number" min="0" value={form.price_sar} onChange={(e) => setForm({ ...form, price_sar: e.target.value })} /></Field>
            <Field label={t('sortOrder')}><input type="number" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: e.target.value })} /></Field>
            <Field label={t('summaryArabic')}><textarea value={form.summary_ar || ''} onChange={(e) => setForm({ ...form, summary_ar: e.target.value })} /></Field>
            <Field label={t('summaryEnglish')}><textarea value={form.summary_en || ''} onChange={(e) => setForm({ ...form, summary_en: e.target.value })} /></Field>
          </div>
          <div className="row">
            <button className="btn" type="submit">{t('save')}</button>
            <button className="btn secondary" type="button" onClick={() => setForm(null)}>{t('cancel')}</button>
          </div>
        </form>
      )}
      <div className="card">
        {!(data || []).length && <Empty text={t('empty')} />}
        {(data || []).map((row) => (
          <div className="item-row catalog-row" key={row.id}>
            <div>
              <b>{n(row.name_ar, row.name_en)}</b>
              <div className="muted small">{n(row.category_ar, row.category_en || row.category) || row.category}{row.price_sar != null ? ` · ${Number(row.price_sar).toLocaleString()} SAR` : ''}</div>
            </div>
            <div className="row">
              <button className="btn secondary" type="button" onClick={() => setForm(serviceForm(row))}>{t('edit')}</button>
              <button className="btn secondary" type="button" onClick={() => setDeleting(row)}>{t('delete')}</button>
            </div>
          </div>
        ))}
      </div>
      {deleting && (
        <Modal title={t('deleteServiceTitle')} onClose={() => setDeleting(null)}>
          <p>{t('deleteServiceHint')}</p>
          <div className="row">
            <button className="btn" type="button" onClick={remove}>{t('delete')}</button>
            <button className="btn secondary" type="button" onClick={() => setDeleting(null)}>{t('close')}</button>
          </div>
        </Modal>
      )}
    </>
  );
}
