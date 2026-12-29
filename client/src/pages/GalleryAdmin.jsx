import { useMemo, useState } from 'react';
import { api, del, get, patch, post } from '../api';
import { useI18n } from '../i18n.jsx';
import { Empty, Field, Head, Modal, Status, useLoad, useToast } from '../ui.jsx';
import { CmsContentBar } from './CmsAdmin.jsx';

const emptyUpload = {
  title_ar: '',
  title_en: '',
  caption_ar: '',
  caption_en: '',
  category_id: 'gcat_general',
  status: 'published'
};

export function GalleryManager({ embedded = false, onChange }) {
  const { t, n } = useI18n();
  const toast = useToast();
  const { data, reload, loading, error } = useLoad(() => get('/api/admin/gallery'), []);
  const { data: categories, reload: reloadCategories } = useLoad(() => get('/api/admin/gallery/categories'), []);
  const [current, setCurrent] = useState(null);
  const [form, setForm] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deletingCategory, setDeletingCategory] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [upload, setUpload] = useState(emptyUpload);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [categoryForm, setCategoryForm] = useState({ name_ar: '', name_en: '' });
  const [editingCategory, setEditingCategory] = useState(null);

  const rows = useMemo(() => {
    const list = data || [];
    if (categoryFilter === 'all') return list;
    return list.filter((row) => row.category_id === categoryFilter);
  }, [data, categoryFilter]);

  async function refresh() {
    await reload();
    await reloadCategories();
    onChange?.();
  }

  async function uploadFiles(files) {
    const list = [...(files || [])];
    if (!list.length) return;
    if (!upload.title_ar.trim() && !upload.title_en.trim()) {
      toast(t('galleryTitleRequired'), 'err');
      return;
    }
    setUploading(true);
    try {
      for (const [index, file] of list.entries()) {
        const suffix = list.length > 1 ? ` ${index + 1}` : '';
        const body = new FormData();
        body.append('file', file);
        body.append('title_ar', `${upload.title_ar.trim() || upload.title_en.trim()}${suffix}`);
        body.append('title_en', `${upload.title_en.trim() || upload.title_ar.trim()}${suffix}`);
        body.append('caption_ar', upload.caption_ar.trim());
        body.append('caption_en', upload.caption_en.trim());
        body.append('category_id', upload.category_id || 'gcat_general');
        body.append('status', upload.status || 'published');
        await api('/api/admin/gallery/media', { method: 'POST', body });
      }
      toast(t('toastGallerySaved'));
      setUpload((prev) => ({ ...emptyUpload, category_id: prev.category_id, status: prev.status }));
      await refresh();
    } catch (err) {
      toast(err.message, 'err');
    } finally {
      setUploading(false);
    }
  }

  function openEdit(row) {
    setDeleting(null);
    setCurrent(row);
    setForm({
      title_ar: row.title_ar || '',
      title_en: row.title_en || '',
      caption_ar: row.caption_ar || '',
      caption_en: row.caption_en || '',
      category_id: row.category_id || 'gcat_general',
      status: row.status || 'published',
      image_path: row.image_path || ''
    });
  }

  async function save(e) {
    e.preventDefault();
    try {
      await patch(`/api/admin/gallery/${current.id}`, form);
      toast(t('toastGallerySaved'));
      setCurrent(null);
      setForm(null);
      await refresh();
    } catch (err) {
      toast(err.message, 'err');
    }
  }

  async function remove() {
    try {
      await del(`/api/admin/gallery/${deleting.id}`);
      toast(t('toastGalleryDeleted'));
      setDeleting(null);
      await refresh();
    } catch (err) {
      toast(err.message, 'err');
    }
  }

  async function move(row, direction) {
    const index = rows.findIndex((item) => item.id === row.id);
    const next = rows[index + direction];
    if (!next) return;
    try {
      await patch(`/api/admin/gallery/${row.id}`, { sort_order: next.sort_order });
      await patch(`/api/admin/gallery/${next.id}`, { sort_order: row.sort_order });
      await refresh();
    } catch (err) {
      toast(err.message, 'err');
    }
  }

  async function saveCategory(e) {
    e.preventDefault();
    try {
      if (editingCategory) await patch(`/api/admin/gallery/categories/${editingCategory.id}`, categoryForm);
      else await post('/api/admin/gallery/categories', categoryForm);
      toast(t('galleryCategorySaved'));
      setEditingCategory(null);
      setCategoryForm({ name_ar: '', name_en: '' });
      await refresh();
    } catch (err) {
      toast(err.message, 'err');
    }
  }

  async function removeCategory() {
    try {
      await del(`/api/admin/gallery/categories/${deletingCategory.id}`);
      toast(t('galleryCategoryDeleted'));
      if (categoryFilter === deletingCategory.id) setCategoryFilter('all');
      if (upload.category_id === deletingCategory.id) setUpload((prev) => ({ ...prev, category_id: 'gcat_general' }));
      setDeletingCategory(null);
      await refresh();
    } catch (err) {
      toast(err.message, 'err');
    }
  }

  const categoryOptions = categories || [];

  return (
    <>
      {!embedded && <CmsContentBar section="gallery" />}
      {!embedded && (
        <Head title={t('gallery')} hint={t('galleryHint')} />
      )}
      {error && <div className="alert">{error}</div>}
      {!embedded && (
        <div className="card gallery-category-card">
          <div className="gallery-admin-meta">
            <div>
              <h3>{t('galleryCategories')}</h3>
              <p className="muted small">{t('galleryCategoryHint')}</p>
            </div>
          </div>
          <div className="gallery-category-list">
            {categoryOptions.map((category) => (
              <span className="gallery-category-chip" key={category.id}>
                {n(category.name_ar, category.name_en)}
                <button type="button" onClick={() => { setEditingCategory(category); setCategoryForm({ name_ar: category.name_ar, name_en: category.name_en }); }}>{t('edit')}</button>
                <button type="button" onClick={() => setDeletingCategory(category)}>{t('delete')}</button>
              </span>
            ))}
          </div>
          <form className="gallery-category-form" onSubmit={saveCategory}>
            <Field label={t('nameArabic')}><input required value={categoryForm.name_ar} onChange={(e) => setCategoryForm({ ...categoryForm, name_ar: e.target.value })} /></Field>
            <Field label={t('nameEnglish')}><input required dir="ltr" value={categoryForm.name_en} onChange={(e) => setCategoryForm({ ...categoryForm, name_en: e.target.value })} /></Field>
            <button className="btn" type="submit">{editingCategory ? t('save') : t('addGalleryCategory')}</button>
            {editingCategory && <button className="btn secondary" type="button" onClick={() => { setEditingCategory(null); setCategoryForm({ name_ar: '', name_en: '' }); }}>{t('cancel')}</button>}
          </form>
        </div>
      )}
      <div className={`card gallery-upload-card ${embedded ? 'gallery-upload-embedded' : ''}`}>
        {embedded && <p className="muted small">{t('galleryHint')}</p>}
        <div className="grid grid-2">
          <Field label={t('galleryTitleArabic')}><input value={upload.title_ar} onChange={(e) => setUpload({ ...upload, title_ar: e.target.value })} /></Field>
          <Field label={t('galleryTitleEnglish')}><input dir="ltr" value={upload.title_en} onChange={(e) => setUpload({ ...upload, title_en: e.target.value })} /></Field>
          <div className="wizard-span"><Field label={t('descriptionArabic')}><textarea value={upload.caption_ar} onChange={(e) => setUpload({ ...upload, caption_ar: e.target.value })} /></Field></div>
          <div className="wizard-span"><Field label={t('descriptionEnglish')}><textarea dir="ltr" value={upload.caption_en} onChange={(e) => setUpload({ ...upload, caption_en: e.target.value })} /></Field></div>
          <Field label={t('category')}>
            <select value={upload.category_id} onChange={(e) => setUpload({ ...upload, category_id: e.target.value })}>
              {categoryOptions.map((category) => <option key={category.id} value={category.id}>{n(category.name_ar, category.name_en)}</option>)}
            </select>
          </Field>
          <Field label={t('status')}>
            <select value={upload.status} onChange={(e) => setUpload({ ...upload, status: e.target.value })}>
              <option value="published">{t('publish')}</option>
              <option value="draft">{t('draft')}</option>
            </select>
          </Field>
        </div>
        <Field label={t('uploadImages')} hint={t('galleryUploadHint')}>
          <input type="file" accept="image/*" multiple disabled={uploading} onChange={(e) => { uploadFiles(e.target.files); e.target.value = ''; }} />
        </Field>
      </div>
      <div className="gallery-filter-row">
        <button className={`btn ${categoryFilter === 'all' ? '' : 'secondary'}`} type="button" onClick={() => setCategoryFilter('all')}>{t('galleryAllCategories')}</button>
        {categoryOptions.map((category) => (
          <button key={category.id} className={`btn ${categoryFilter === category.id ? '' : 'secondary'}`} type="button" onClick={() => setCategoryFilter(category.id)}>
            {n(category.name_ar, category.name_en)}
          </button>
        ))}
      </div>
      {loading ? <p className="muted">{t('loading') || 'Loading…'}</p> : !rows.length ? <Empty text={t('galleryEmpty')} /> : (
        <div className={`gallery-admin-grid ${embedded ? 'embedded' : ''}`}>
          {rows.map((row, index) => (
            <article className="card gallery-admin-item" key={row.id}>
              <img src={row.image_path} alt={n(row.title_ar, row.title_en)} />
              <div className="gallery-admin-meta">
                <b>{n(row.title_ar, row.title_en) || t('galleryUntitled')}</b>
                <Status value={row.status || 'published'} />
              </div>
              <span className="gallery-category-label">{n(row.category_name_ar, row.category_name_en) || t('category')}</span>
              <p className="muted small">{n(row.caption_ar, row.caption_en) || '—'}</p>
              <div className="admin-actions">
                <button className="btn secondary" type="button" disabled={index === 0} onClick={() => move(row, -1)}>{t('blogMoveUp')}</button>
                <button className="btn secondary" type="button" disabled={index === rows.length - 1} onClick={() => move(row, 1)}>{t('blogMoveDown')}</button>
                <button className="btn secondary" type="button" onClick={() => openEdit(row)}>{t('edit')}</button>
                <button className="btn danger-outline" type="button" onClick={() => { setCurrent(null); setForm(null); setDeleting(row); }}>{t('delete')}</button>
              </div>
            </article>
          ))}
        </div>
      )}
      {current && form && (
        <Modal title={t('editGalleryItem')} onClose={() => { setCurrent(null); setForm(null); }} wide>
          <form className="grid grid-2" onSubmit={save}>
            <img className="gallery-dialog-preview wizard-span" src={form.image_path || current.image_path} alt="" />
            <div className="wizard-span">
              <Field label={t('uploadImage')}>
                <input type="file" accept="image/*" onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  try {
                    const body = new FormData();
                    body.append('file', file);
                    const uploaded = await api('/api/admin/gallery/upload', { method: 'POST', body });
                    setForm((prev) => ({ ...prev, image_path: uploaded.url }));
                  } catch (err) {
                    toast(err.message, 'err');
                  }
                }} />
              </Field>
            </div>
            <Field label={t('galleryTitleArabic')}><input value={form.title_ar} onChange={(e) => setForm({ ...form, title_ar: e.target.value })} /></Field>
            <Field label={t('galleryTitleEnglish')}><input dir="ltr" value={form.title_en} onChange={(e) => setForm({ ...form, title_en: e.target.value })} /></Field>
            <div className="wizard-span"><Field label={t('descriptionArabic')}><textarea value={form.caption_ar} onChange={(e) => setForm({ ...form, caption_ar: e.target.value })} /></Field></div>
            <div className="wizard-span"><Field label={t('descriptionEnglish')}><textarea dir="ltr" value={form.caption_en} onChange={(e) => setForm({ ...form, caption_en: e.target.value })} /></Field></div>
            <Field label={t('category')}>
              <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>
                {categoryOptions.map((category) => <option key={category.id} value={category.id}>{n(category.name_ar, category.name_en)}</option>)}
              </select>
            </Field>
            <Field label={t('status')}>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="published">{t('publish')}</option>
                <option value="draft">{t('draft')}</option>
              </select>
            </Field>
            <div className="row wizard-span">
              <button className="btn">{t('save')}</button>
              <button className="btn secondary" type="button" onClick={() => { setCurrent(null); setForm(null); }}>{t('cancel')}</button>
            </div>
          </form>
        </Modal>
      )}
      {deletingCategory && (
        <Modal title={t('galleryDeleteCategoryTitle')} onClose={() => setDeletingCategory(null)}>
          <div className="gallery-delete-dialog">
            <p><b>{n(deletingCategory.name_ar, deletingCategory.name_en)}</b></p>
            <p>{t('galleryDeleteCategoryHint')}</p>
            <div className="gallery-delete-actions">
              <button className="btn secondary" type="button" onClick={() => setDeletingCategory(null)}>{t('cancel')}</button>
              <button className="btn danger" type="button" onClick={removeCategory}>{t('delete')}</button>
            </div>
          </div>
        </Modal>
      )}
      {deleting && (
        <Modal title={t('galleryDeleteTitle')} onClose={() => setDeleting(null)}>
          <div className="gallery-delete-dialog">
            <div className="gallery-delete-preview">
              <img src={deleting.image_path} alt="" />
              <div>
                <b>{n(deleting.title_ar, deleting.title_en) || t('galleryUntitled')}</b>
                <p className="muted small">{n(deleting.caption_ar, deleting.caption_en) || n(deleting.category_name_ar, deleting.category_name_en)}</p>
              </div>
            </div>
            <p>{t('galleryDeleteHint')}</p>
            <div className="gallery-delete-actions">
              <button className="btn secondary" type="button" onClick={() => setDeleting(null)}>{t('cancel')}</button>
              <button className="btn danger" type="button" onClick={remove}>{t('delete')}</button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}

export default function GalleryAdminPage() {
  return <GalleryManager />;
}
