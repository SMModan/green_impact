import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, get, patch, post } from '../api';
import { useI18n } from '../i18n.jsx';
import { Field, Head, Modal, Skeleton, useToast } from '../ui.jsx';

const BLOCK_TYPES = [
  ['heading', 'blogBlockHeading'],
  ['text', 'blogBlockText'],
  ['image', 'blogBlockImage'],
  ['gallery', 'blogBlockGallery'],
  ['quote', 'blogBlockQuote'],
  ['list', 'blogBlockList'],
  ['button', 'blogBlockButton']
];

function newId() {
  return `blk_${Math.random().toString(36).slice(2, 10)}`;
}

function emptyBlock(type) {
  return {
    id: newId(),
    type,
    title: { ar: '', en: '' },
    body: { ar: '', en: '' },
    image: '',
    href: '',
    items: type === 'list' ? [{ ar: '', en: '' }] : [],
    images: type === 'gallery' ? [] : undefined
  };
}

function tx(value, locale) {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return value[locale] || value.en || value.ar || '';
}

export function BlogBlocks({ blocks, locale }) {
  return (
    <div className="blog-page-blocks">
      {(blocks || []).map((block) => {
        if (block.type === 'heading') return <h2 key={block.id}>{tx(block.title, locale) || tx(block.body, locale)}</h2>;
        if (block.type === 'image') {
          return block.image ? <img key={block.id} src={block.image} alt={tx(block.title, locale)} /> : null;
        }
        if (block.type === 'gallery') {
          return (
            <div className="blog-gallery-grid" key={block.id}>
              {(block.images || []).map((item, index) => (
                <figure key={`${block.id}-${index}`}>
                  <img src={item.image || item.image_path} alt={tx(item.title, locale)} />
                  {tx(item.title, locale) ? <figcaption className="muted small">{tx(item.title, locale)}</figcaption> : null}
                </figure>
              ))}
            </div>
          );
        }
        if (block.type === 'quote') return <blockquote key={block.id}>{tx(block.body, locale)}</blockquote>;
        if (block.type === 'list') {
          return (
            <ul key={block.id}>
              {(block.items || []).map((item, index) => <li key={index}>{tx(item, locale)}</li>)}
            </ul>
          );
        }
        if (block.type === 'button') {
          return <a key={block.id} className="btn" href={block.href || '#'}>{tx(block.title, locale) || tx(block.body, locale)}</a>;
        }
        return <p key={block.id}>{tx(block.body, locale)}</p>;
      })}
    </div>
  );
}

function ImageUploadField({ label, value, onUpload, onPick, t }) {
  return (
    <Field label={label}>
      <div className="blog-upload-row">
        <label className="btn secondary">
          {t('uploadImage')}
          <input type="file" accept="image/*" hidden onChange={(e) => onUpload(e.target.files?.[0])} />
        </label>
        <button className="btn secondary" type="button" onClick={onPick}>{t('chooseFromGallery')}</button>
      </div>
      {value && <img className="blog-cover-preview" src={value} alt="" />}
    </Field>
  );
}

export default function BlogBuilderPage() {
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const { t, n, locale } = useI18n();
  const toast = useToast();
  const nav = useNavigate();
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [editLocale, setEditLocale] = useState(locale === 'en' ? 'en' : 'ar');
  const [selected, setSelected] = useState(null);
  const [gallery, setGallery] = useState([]);
  const [picker, setPicker] = useState(null);
  const [form, setForm] = useState({
    title_ar: '',
    title_en: '',
    image_path: '',
    status: 'draft',
    blocks: [emptyBlock('heading'), emptyBlock('text')]
  });

  useEffect(() => {
    get('/api/admin/gallery').then((rows) => setGallery(rows || [])).catch(() => setGallery([]));
  }, []);

  useEffect(() => {
    if (isNew) return undefined;
    let cancelled = false;
    get(`/api/admin/blog/${id}`)
      .then((row) => {
        if (cancelled) return;
        setForm({
          title_ar: row.title_ar || '',
          title_en: row.title_en || '',
          image_path: row.image_path || '',
          status: row.status || 'draft',
          blocks: (row.blocks || []).length ? row.blocks : [emptyBlock('text')]
        });
      })
      .catch((err) => toast(err.message, 'err'))
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [id, isNew, toast]);

  const current = useMemo(() => form.blocks.find((block) => block.id === selected) || null, [form.blocks, selected]);
  const publishedGallery = gallery.filter((item) => (item.status || 'published') === 'published');

  function updateBlock(blockId, patchValue) {
    setForm((prev) => ({
      ...prev,
      blocks: prev.blocks.map((block) => block.id === blockId ? { ...block, ...patchValue } : block)
    }));
  }

  function moveBlock(blockId, direction) {
    setForm((prev) => {
      const index = prev.blocks.findIndex((block) => block.id === blockId);
      const nextIndex = index + direction;
      if (index < 0 || nextIndex < 0 || nextIndex >= prev.blocks.length) return prev;
      const blocks = [...prev.blocks];
      [blocks[index], blocks[nextIndex]] = [blocks[nextIndex], blocks[index]];
      return { ...prev, blocks };
    });
  }

  async function upload(file, apply) {
    if (!file) return;
    const body = new FormData();
    body.append('file', file);
    const uploaded = await api('/api/admin/blog/media', { method: 'POST', body });
    apply(uploaded.url);
  }

  function applyPicked(item) {
    if (!picker) return;
    if (picker.kind === 'cover') setForm((prev) => ({ ...prev, image_path: item.image_path }));
    if (picker.kind === 'image') updateBlock(picker.blockId, { image: item.image_path, title: { ar: item.title_ar || '', en: item.title_en || '' } });
    if (picker.kind === 'gallery') {
      const block = form.blocks.find((entry) => entry.id === picker.blockId);
      const images = [...(block?.images || [])];
      if (!images.some((entry) => (entry.image || entry.image_path) === item.image_path)) {
        images.push({ image: item.image_path, title: { ar: item.title_ar || '', en: item.title_en || '' } });
      }
      updateBlock(picker.blockId, { images });
    }
    if (picker.kind !== 'gallery') setPicker(null);
  }

  async function save(status = form.status) {
    if (!form.title_ar.trim() || !form.title_en.trim()) return toast(t('wizardRequired'), 'err');
    setSaving(true);
    try {
      const payload = { ...form, status };
      const saved = isNew ? await post('/api/admin/blog', payload) : await patch(`/api/admin/blog/${id}`, payload);
      toast(t('toastBlogSaved'));
      nav(`/admin/cms/blog/${saved.id}`, { replace: true });
    } catch (err) {
      toast(err.message, 'err');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Skeleton rows={6} />;

  return (
    <div className="blog-builder">
      <div className="muted small"><Link to="/admin/blog">{t('blog')}</Link> / {isNew ? t('addBlogPost') : t('editBlogPost')}</div>
      <Head
        title={t('blogPageBuilder')}
        hint={t('blogPageBuilderHint')}
        action={(
          <div className="row">
            <button className="btn secondary" type="button" disabled={saving} onClick={() => save('draft')}>{t('draft')}</button>
            <button className="btn" type="button" disabled={saving} onClick={() => save('published')}>{t('publish')}</button>
          </div>
        )}
      />
      <div className="blog-builder-layout">
        <aside className="card blog-builder-side">
          <Field label={`${t('nameArabic')} *`}><input value={form.title_ar} onChange={(e) => setForm({ ...form, title_ar: e.target.value })} /></Field>
          <Field label={`${t('nameEnglish')} *`}><input dir="ltr" value={form.title_en} onChange={(e) => setForm({ ...form, title_en: e.target.value })} /></Field>
          <ImageUploadField
            label={t('image')}
            value={form.image_path}
            t={t}
            onUpload={(file) => upload(file, (url) => setForm((prev) => ({ ...prev, image_path: url }))).catch((err) => toast(err.message, 'err'))}
            onPick={() => setPicker({ kind: 'cover' })}
          />
          <p className="muted small">{t('blogAddBlock')}</p>
          <div className="blog-block-add">
            {BLOCK_TYPES.map(([type, key]) => (
              <button key={type} type="button" className="btn secondary" onClick={() => {
                const block = emptyBlock(type);
                setForm((prev) => ({ ...prev, blocks: [...prev.blocks, block] }));
                setSelected(block.id);
              }}>{t(key)}</button>
            ))}
          </div>
        </aside>

        <section className="card blog-builder-preview">
          <div className="between">
            <b>{t('blogPreview')}</b>
            <div className="cms-lang-toggle">
              <button type="button" className={editLocale === 'ar' ? 'active' : ''} onClick={() => setEditLocale('ar')}>العربية</button>
              <button type="button" className={editLocale === 'en' ? 'active' : ''} onClick={() => setEditLocale('en')}>English</button>
            </div>
          </div>
          <article className="blog-preview-page" dir={editLocale === 'ar' ? 'rtl' : 'ltr'}>
            {form.image_path && <img className="blog-cover-preview" src={form.image_path} alt="" />}
            <h1>{editLocale === 'ar' ? form.title_ar || t('nameArabic') : form.title_en || t('nameEnglish')}</h1>
            {(form.blocks || []).map((block, index) => (
              <button
                key={block.id}
                type="button"
                className={`blog-preview-block ${selected === block.id ? 'active' : ''}`}
                onClick={() => setSelected(block.id)}
              >
                <span className="muted small">{index + 1}. {t(BLOCK_TYPES.find(([type]) => type === block.type)?.[1] || 'blogBlockText')}</span>
                <BlogBlocks blocks={[block]} locale={editLocale} />
              </button>
            ))}
          </article>
        </section>

        <aside className="card blog-builder-editor">
          {!current ? <p className="muted">{t('blogSelectBlock')}</p> : (
            <>
              <div className="between">
                <b>{t(BLOCK_TYPES.find(([type]) => type === current.type)?.[1] || 'blogBlockText')}</b>
                <div className="row">
                  <button className="btn secondary" type="button" onClick={() => moveBlock(current.id, -1)}>{t('blogMoveUp')}</button>
                  <button className="btn secondary" type="button" onClick={() => moveBlock(current.id, 1)}>{t('blogMoveDown')}</button>
                  <button className="btn secondary" type="button" onClick={() => {
                    setForm((prev) => ({ ...prev, blocks: prev.blocks.filter((block) => block.id !== current.id) }));
                    setSelected(null);
                  }}>{t('delete')}</button>
                </div>
              </div>
              {(current.type === 'heading' || current.type === 'button') && (
                <Field label={editLocale === 'ar' ? t('nameArabic') : t('nameEnglish')}>
                  <input
                    dir={editLocale === 'ar' ? 'rtl' : 'ltr'}
                    value={current.title?.[editLocale] || ''}
                    onChange={(e) => updateBlock(current.id, { title: { ...current.title, [editLocale]: e.target.value } })}
                  />
                </Field>
              )}
              {(current.type === 'text' || current.type === 'quote' || current.type === 'button') && (
                <Field label={editLocale === 'ar' ? t('descriptionArabic') : t('descriptionEnglish')}>
                  <textarea
                    dir={editLocale === 'ar' ? 'rtl' : 'ltr'}
                    value={current.body?.[editLocale] || ''}
                    onChange={(e) => updateBlock(current.id, { body: { ...current.body, [editLocale]: e.target.value } })}
                  />
                </Field>
              )}
              {current.type === 'image' && (
                <>
                  <ImageUploadField
                    label={t('image')}
                    value={current.image}
                    t={t}
                    onUpload={(file) => upload(file, (url) => updateBlock(current.id, { image: url })).catch((err) => toast(err.message, 'err'))}
                    onPick={() => setPicker({ kind: 'image', blockId: current.id })}
                  />
                  <Field label={editLocale === 'ar' ? t('nameArabic') : t('nameEnglish')}>
                    <input
                      dir={editLocale === 'ar' ? 'rtl' : 'ltr'}
                      value={current.title?.[editLocale] || ''}
                      onChange={(e) => updateBlock(current.id, { title: { ...current.title, [editLocale]: e.target.value } })}
                    />
                  </Field>
                </>
              )}
              {current.type === 'gallery' && (
                <>
                  <div className="blog-upload-row">
                    <label className="btn secondary">
                      {t('uploadImage')}
                      <input type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files?.[0], (url) => {
                        updateBlock(current.id, { images: [...(current.images || []), { image: url, title: { ar: '', en: '' } }] });
                      }).catch((err) => toast(err.message, 'err'))} />
                    </label>
                    <button className="btn secondary" type="button" onClick={() => setPicker({ kind: 'gallery', blockId: current.id })}>{t('chooseFromGallery')}</button>
                  </div>
                  <div className="blog-gallery-grid">
                    {(current.images || []).map((item, index) => (
                      <figure key={`${item.image}-${index}`}>
                        <img src={item.image} alt="" />
                        <button className="btn secondary" type="button" onClick={() => updateBlock(current.id, { images: current.images.filter((_, i) => i !== index) })}>{t('delete')}</button>
                      </figure>
                    ))}
                  </div>
                </>
              )}
              {current.type === 'list' && (
                <div className="blog-list-editor">
                  {(current.items || []).map((item, index) => (
                    <Field key={index} label={`${t('blogBlockList')} ${index + 1}`}>
                      <input
                        dir={editLocale === 'ar' ? 'rtl' : 'ltr'}
                        value={item[editLocale] || ''}
                        onChange={(e) => {
                          const items = [...(current.items || [])];
                          items[index] = { ...items[index], [editLocale]: e.target.value };
                          updateBlock(current.id, { items });
                        }}
                      />
                    </Field>
                  ))}
                  <button className="btn secondary" type="button" onClick={() => updateBlock(current.id, { items: [...(current.items || []), { ar: '', en: '' }] })}>{t('blogAddListItem')}</button>
                </div>
              )}
              {current.type === 'button' && (
                <Field label={t('blogButtonLink')}><input dir="ltr" value={current.href || ''} onChange={(e) => updateBlock(current.id, { href: e.target.value })} placeholder="/contact" /></Field>
              )}
            </>
          )}
        </aside>
      </div>
      {picker && (
        <Modal title={t('chooseFromGallery')} onClose={() => setPicker(null)} wide>
          {!publishedGallery.length ? <p className="muted">{t('galleryPickerEmpty')}</p> : (
            <div className="gallery-picker-grid">
              {publishedGallery.map((item) => (
                <button key={item.id} type="button" onClick={() => applyPicked(item)}>
                  <img src={item.image_path} alt={n(item.title_ar, item.title_en)} />
                  <span className="muted small">{n(item.title_ar, item.title_en)}</span>
                </button>
              ))}
            </div>
          )}
          <div className="row" style={{ marginTop: 12 }}>
            <button className="btn secondary" type="button" onClick={() => setPicker(null)}>{t('close')}</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
