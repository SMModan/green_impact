import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { get, post, put } from '../api';
import { useAuth } from '../auth.jsx';
import { useI18n } from '../i18n.jsx';
import { canAdmin } from '../rbac.js';
import { Field, Head, Skeleton, useLoad, useToast } from '../ui.jsx';
import { CMS_DEFAULTS, mergeCms } from '../cmsDefaults.js';
import { useCms } from '../cms.jsx';
import {
  CMS_CHROME, CMS_PAGE_GROUPS, findCmsPage, findCmsPath, getByPath, previewSrc
} from '../cmsPages.js';

const IMAGE_KEYS = new Set(['image', 'logo', 'src', 'pdfHref', 'photo']);

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function setPath(source, path, value) {
  const next = clone(source);
  let cursor = next;
  for (let i = 0; i < path.length - 1; i += 1) cursor = cursor[path[i]];
  cursor[path[path.length - 1]] = value;
  return next;
}

function isBi(value) {
  return value && typeof value === 'object' && !Array.isArray(value) && ('ar' in value || 'en' in value) && Object.keys(value).every((key) => key === 'ar' || key === 'en');
}

const FIELD_LABELS = {
  ar: {
    cta: 'نص الزر',
    to: 'رابط الزر',
    ctaTo: 'رابط الزر',
    kicker: 'عنوان صغير',
    crumb: 'مسار الصفحة',
    title: 'العنوان',
    intro: 'الوصف',
    body: 'النص',
    image: 'الصورة',
    logo: 'الشعار',
    src: 'الصورة',
    href: 'الرابط',
    label: 'التسمية',
    slides: 'الشرائح',
    menus: 'القوائم',
    items: 'العناصر'
  },
  en: {
    cta: 'Button text',
    to: 'Button link',
    ctaTo: 'Button link',
    kicker: 'Small heading',
    crumb: 'Breadcrumb',
    title: 'Title',
    intro: 'Description',
    body: 'Text',
    image: 'Image',
    logo: 'Logo',
    src: 'Image',
    href: 'Link',
    label: 'Label',
    slides: 'Slides',
    menus: 'Menus',
    items: 'Items'
  }
};

function labelFor(key, locale = 'en') {
  return FIELD_LABELS[locale]?.[key] || String(key).replace(/([A-Z])/g, ' $1').replace(/[_-]/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
}

function itemTitle(item, index, key, locale) {
  if (isBi(item?.title)) return item.title[locale] || item.title.en || item.title.ar;
  if (isBi(item?.label)) return item.label[locale] || item.label.en || item.label.ar;
  if (isBi(item?.name)) return item.name[locale] || item.name.en || item.name.ar;
  if (typeof item?.title === 'string' && item.title.trim()) return item.title;
  if (typeof item?.label === 'string' && item.label.trim()) return item.label;
  return `${labelFor(key, locale)} ${index + 1}`;
}

function isLongText(key, value) {
  return /body|text|description|intro|hint|answer|content|summary/i.test(String(key)) || String(value || '').length > 70;
}

function emptyLike(sample) {
  if (Array.isArray(sample)) return [];
  if (isBi(sample)) return { ar: '', en: '' };
  if (sample && typeof sample === 'object') {
    return Object.fromEntries(Object.entries(sample).map(([key, value]) => [key, emptyLike(value)]));
  }
  if (typeof sample === 'boolean') return false;
  if (typeof sample === 'number') return 0;
  return '';
}

function pathKey(path) {
  return (path || []).join('.');
}

function CmsField({ path, value, onChange, onUpload, highlight, editLocale, openKeys, toggleOpen }) {
  const { n, locale } = useI18n();
  const key = path[path.length - 1];
  const active = highlight && pathKey(highlight).startsWith(pathKey(path));
  const fieldProps = { onChange, onUpload, highlight, editLocale, openKeys, toggleOpen };

  if (isBi(value)) {
    const text = value[editLocale] || '';
    return (
      <div className={`cms-bi ${active ? 'cms-hit' : ''}`} data-cms-path={pathKey(path)}>
        <Field label={labelFor(key, locale)}>
          {isLongText(key, text) ? (
            <textarea dir={editLocale === 'ar' ? 'rtl' : 'ltr'} value={text} onChange={(e) => onChange(path, { ...value, [editLocale]: e.target.value })} />
          ) : (
            <input dir={editLocale === 'ar' ? 'rtl' : 'ltr'} value={text} onChange={(e) => onChange(path, { ...value, [editLocale]: e.target.value })} />
          )}
        </Field>
      </div>
    );
  }

  if (typeof value === 'boolean') {
    return (
      <label className={`cms-check ${active ? 'cms-hit' : ''}`} data-cms-path={pathKey(path)}>
        <input type="checkbox" checked={value} onChange={(e) => onChange(path, e.target.checked)} />
        {labelFor(key, locale)}
      </label>
    );
  }

  if (typeof value === 'string' || typeof value === 'number') {
    const image = IMAGE_KEYS.has(key) || /\.(png|jpe?g|webp|gif|svg|pdf)$/i.test(String(value));
    return (
      <div className={active ? 'cms-hit' : ''} data-cms-path={pathKey(path)}>
        <Field label={labelFor(key, locale)}>
          <div className={image ? 'cms-image-field' : ''}>
            {image && value ? <img src={value} alt="" /> : null}
            <input value={value ?? ''} onChange={(e) => onChange(path, e.target.value)} />
            {image && (
              <label className="btn secondary cms-upload">
                {n('رفع ملف', 'Upload')}
                <input type="file" accept="image/*,.pdf,.svg" hidden onChange={(e) => onUpload(path, e.target.files?.[0])} />
              </label>
            )}
          </div>
        </Field>
      </div>
    );
  }

  if (Array.isArray(value)) {
    return (
      <div className="cms-array" data-cms-path={pathKey(path)}>
        <div className="between">
          <h3>{labelFor(key, locale)}</h3>
          <button type="button" className="btn secondary" onClick={() => onChange(path, [...value, emptyLike(value[0] ?? '')])}>{n('إضافة', 'Add')}</button>
        </div>
        {value.map((item, index) => {
          const itemPath = [...path, index];
          const itemKey = pathKey(itemPath);
          const highlighted = highlight && pathKey(highlight).startsWith(itemKey);
          const open = highlighted || openKeys.has(itemKey) || (index === 0 && !openKeys.has(`${itemKey}:closed`));
          return (
            <div className={`cms-array-item ${open ? 'open' : ''}`} key={index}>
              <div className="cms-array-head">
                <button type="button" className="cms-array-toggle" onClick={() => toggleOpen(itemKey, open)}>
                  <b>{itemTitle(item, index, key, editLocale)}</b>
                </button>
                <div className="row">
                  <button type="button" className="btn secondary" disabled={index === 0} onClick={() => {
                    const next = [...value];
                    [next[index - 1], next[index]] = [next[index], next[index - 1]];
                    onChange(path, next);
                  }}>{n('أعلى', 'Up')}</button>
                  <button type="button" className="btn secondary" disabled={index === value.length - 1} onClick={() => {
                    const next = [...value];
                    [next[index + 1], next[index]] = [next[index], next[index + 1]];
                    onChange(path, next);
                  }}>{n('أسفل', 'Down')}</button>
                  <button type="button" className="btn secondary" onClick={() => onChange(path, value.filter((_, i) => i !== index))}>{n('حذف', 'Remove')}</button>
                </div>
              </div>
              {open && <CmsField path={itemPath} value={item} {...fieldProps} />}
            </div>
          );
        })}
      </div>
    );
  }

  if (value && typeof value === 'object') {
    const preferred = ['image', 'logo', 'src', 'kicker', 'title', 'label', 'name', 'body', 'cta', 'to', 'ctaTo', 'href'];
    const entries = Object.entries(value).sort(([a], [b]) => {
      const ai = preferred.indexOf(a);
      const bi = preferred.indexOf(b);
      if (ai === -1 && bi === -1) return 0;
      if (ai === -1) return 1;
      if (bi === -1) return -1;
      return ai - bi;
    });
    const groupSections = path.length <= 2 && entries.length > 2;
    const named = typeof key === 'string';
    return (
      <div className="cms-object" data-cms-path={pathKey(path)}>
        {path.length > 1 && named && !groupSections && <h3>{labelFor(key, locale)}</h3>}
        {entries.map(([childKey, childValue]) => {
          const childPath = [...path, childKey];
          const childKeyPath = pathKey(childPath);
          const nested = childValue && typeof childValue === 'object' && !Array.isArray(childValue);
          if (groupSections && nested) {
            const highlighted = highlight && pathKey(highlight).startsWith(childKeyPath);
            const open = highlighted || openKeys.has(childKeyPath);
            return (
              <section className={`cms-section ${open ? 'open' : ''}`} key={childKey}>
                <button type="button" className="cms-section-toggle" onClick={() => toggleOpen(childKeyPath, open)}>
                  {labelFor(childKey, locale)}
                </button>
                {open && <CmsField path={childPath} value={childValue} {...fieldProps} />}
              </section>
            );
          }
          return <CmsField key={childKey} path={childPath} value={childValue} {...fieldProps} />;
        })}
      </div>
    );
  }

  return null;
}

export function CmsContentBar({ section }) {
  const { t } = useI18n();
  const { user } = useAuth();
  return (
    <div className="cms-content-bar">
      <Link to="/admin/cms">{t('cms')}</Link>
      {canAdmin(user, 'cms') && <Link className={section === 'plans' ? 'active' : ''} to="/admin/cms/plans">{t('plans')}</Link>}
      {canAdmin(user, 'cms') && <Link className={section === 'services' ? 'active' : ''} to="/admin/cms/services">{t('services')}</Link>}
      {canAdmin(user, 'blog') && <Link className={section === 'blog' ? 'active' : ''} to="/admin/cms/blog">{t('blog')}</Link>}
      {canAdmin(user, 'gallery') && <Link className={section === 'gallery' ? 'active' : ''} to="/admin/cms/gallery">{t('gallery')}</Link>}
    </div>
  );
}

export function CmsAdminPage() {
  const { t, n, locale } = useI18n();
  const { user } = useAuth();
  const { reload: reloadPublic } = useCms();
  const toast = useToast();
  const { data, loading, reload, setData } = useLoad(() => get('/api/admin/cms'), []);
  const [pagePath, setPagePath] = useState('/');
  const [chromeKey, setChromeKey] = useState('');
  const [query, setQuery] = useState('');
  const [device, setDevice] = useState('desktop');
  const [editorOpen, setEditorOpen] = useState(true);
  const [editLocale, setEditLocale] = useState(locale === 'ar' ? 'ar' : 'en');
  const [openKeys, setOpenKeys] = useState(() => new Set(['home.slides']));
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [highlight, setHighlight] = useState(null);
  const [frameReady, setFrameReady] = useState(0);
  const [previewScale, setPreviewScale] = useState(1);
  const frameRef = useRef(null);
  const inspectorRef = useRef(null);
  const stageRef = useRef(null);
  const payload = draft || data?.payload || CMS_DEFAULTS;
  const savedPayload = data?.payload || CMS_DEFAULTS;
  const dirty = Boolean(draft) && JSON.stringify(draft) !== JSON.stringify(savedPayload);
  const page = findCmsPage(pagePath) || CMS_PAGE_GROUPS[0].pages[0];
  const media = data?.media || [];

  const visibleGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CMS_PAGE_GROUPS.map((group) => ({
      ...group,
      pages: group.pages.filter((item) => !q || `${item.en} ${item.ar} ${item.path}`.toLowerCase().includes(q))
    })).filter((group) => group.pages.length);
  }, [query]);
  const contentLinks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [
      canAdmin(user, 'cms') && { to: '/admin/cms/plans', en: 'Plans', ar: 'الباقات', terms: 'plans subscriptions باقات اشتراك' },
      canAdmin(user, 'cms') && { to: '/admin/cms/services', en: 'Services', ar: 'الخدمات', terms: 'services catalog خدمات' },
      canAdmin(user, 'blog') && { to: '/admin/cms/blog', en: 'Blog', ar: 'المدونة', terms: 'blog news posts مدونة أخبار مقالات' },
      canAdmin(user, 'gallery') && { to: '/admin/cms/gallery', en: 'Gallery', ar: 'المعرض', terms: 'gallery photos معرض صور' }
    ].filter((item) => item && (!q || `${item.en} ${item.ar} ${item.terms}`.toLowerCase().includes(q)));
  }, [query, user]);

  const inspectorSections = chromeKey
    ? [CMS_CHROME.find((item) => item.key === chromeKey)?.path].filter(Boolean)
    : (page.sections.length ? page.sections : []);

  function postDraft(nextPayload = payload) {
    frameRef.current?.contentWindow?.postMessage({ type: 'gi-cms-draft', payload: nextPayload }, window.location.origin);
  }

  useEffect(() => { postDraft(payload); }, [payload, frameReady, pagePath]);

  useEffect(() => {
    function onMessage(event) {
      if (event.origin !== window.location.origin) return;
      if (event.source !== frameRef.current?.contentWindow) return;
      if (event.data?.type === 'gi-cms-preview-ready') {
        setFrameReady((value) => value + 1);
        postDraft(payload);
      }
      if (event.data?.type === 'gi-cms-navigate' && event.data.path) {
        const next = findCmsPage(event.data.path);
        if (!next || next.path === pagePath) return;
        setChromeKey('');
        setPagePath(next.path);
        setHighlight(null);
      }
      if (event.data?.type === 'gi-cms-select') {
        const texts = event.data.texts || (event.data.text ? [event.data.text] : []);
        const found = (event.data.src && findCmsPath(payload, event.data.src))
          || texts.map((text) => findCmsPath(payload, text)).find(Boolean);
        if (!found) return;
        setHighlight(found);
        const root = found[0];
        const chrome = CMS_CHROME.find((item) => item.key === root);
        if (chrome) setChromeKey(chrome.key);
        else setChromeKey('');
        setEditorOpen(true);
      }
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [payload, pagePath]);

  useEffect(() => {
    if (!highlight || !inspectorRef.current) return;
    const node = inspectorRef.current.querySelector(`[data-cms-path="${pathKey(highlight)}"]`);
    node?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [highlight, chromeKey, pagePath, editLocale, openKeys]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    const update = () => {
      const target = device === 'desktop' ? 1280 : device === 'tablet' ? 768 : 390;
      setPreviewScale(Math.min(1, Math.max(0.35, stage.clientWidth / target)));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [device, editorOpen, loading, data]);

  function toggleOpen(key, currentlyOpen) {
    setOpenKeys((current) => {
      const next = new Set(current);
      if (currentlyOpen) {
        next.delete(key);
        next.add(`${key}:closed`);
      } else {
        next.delete(`${key}:closed`);
        next.add(key);
      }
      return next;
    });
  }

  function update(path, value) {
    setDraft(setPath(payload, path, value));
  }

  async function upload(path, file) {
    if (!file) return;
    const body = new FormData();
    body.append('file', file);
    const saved = await post('/api/admin/cms/media', body);
    update(path, saved.url);
    toast(t('toastMediaUploaded'));
    reload();
  }

  async function apply() {
    setSaving(true);
    try {
      const saved = await put('/api/admin/cms', { payload });
      setDraft(null);
      setData({ ...(data || {}), payload: saved.payload, updated_at: saved.updated_at });
      sessionStorage.removeItem('gi_cms_v1');
      sessionStorage.removeItem('gi_cms_v1_etag');
      await reloadPublic();
      postDraft(saved.payload);
      toast(n('تم تطبيق محتوى الموقع وحفظه', 'Website changes applied and saved'));
    } catch (err) {
      toast(err.message, 'danger');
    } finally {
      setSaving(false);
    }
  }

  async function reset() {
    if (!window.confirm(n('إعادة المحتوى الافتراضي؟', 'Restore the default website content?'))) return;
    const saved = await post('/api/admin/cms/reset', {});
    setDraft(null);
    setData({ ...(data || {}), payload: mergeCms(CMS_DEFAULTS, saved.payload), updated_at: saved.updated_at });
    sessionStorage.removeItem('gi_cms_v1');
    sessionStorage.removeItem('gi_cms_v1_etag');
    await reloadPublic();
    toast(n('تمت استعادة المحتوى الافتراضي', 'Default content restored'));
  }

  if (!canAdmin(user, 'cms') && canAdmin(user, 'blog')) return <Navigate to="/admin/cms/blog" replace />;
  if (!canAdmin(user, 'cms') && canAdmin(user, 'gallery')) return <Navigate to="/admin/cms/gallery" replace />;

  if (loading && !data) return <Skeleton rows={6} />;

  return (
    <div className="cms-admin cms-builder">
      <Head
        title={n('منشئ الموقع', 'Website builder')}
        hint={n('اختر صفحة، عدّل النص، ثم اضغط حفظ.', 'Choose a page, edit the text, then click Save.')}
        action={(
          <div className="row cms-head-actions">
            {dirty && <span className="badge warn">{n('تغييرات غير محفوظة', 'Unsaved changes')}</span>}
            <Link className="btn secondary" to={page.path} target="_blank">{n('فتح الصفحة', 'Open page')}</Link>
            <button className="btn secondary" type="button" onClick={reset}>{n('استعادة الافتراضي', 'Reset defaults')}</button>
            <button className="btn secondary" type="button" onClick={() => setEditorOpen(!editorOpen)}>{editorOpen ? n('إخفاء المحرر', 'Hide editor') : n('تعديل المحتوى', 'Edit content')}</button>
            <button className="btn" type="button" disabled={saving || !dirty} onClick={apply}>{saving ? n('جارٍ الحفظ…', 'Saving…') : n('حفظ', 'Save')}</button>
          </div>
        )}
      />
      <div className={`cms-builder-layout ${editorOpen ? 'with-editor' : ''}`}>
        <aside className="cms-nav card">
          <input className="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={n('ابحث عن صفحة', 'Search pages')} />
          {!!contentLinks.length && <p className="cms-nav-label">{n('محتوى الموقع', 'Website content')}</p>}
          {contentLinks.map((item) => (
            <Link key={item.to} className="cms-nav-link" to={item.to}>
              {locale === 'ar' ? item.ar : item.en}
            </Link>
          ))}
          <p className="cms-nav-label">{n('عناصر الموقع', 'Site chrome')}</p>
          {CMS_CHROME.map((item) => (
            <button key={item.key} type="button" className={chromeKey === item.key ? 'active' : ''} onClick={() => { setChromeKey(item.key); setHighlight(null); }}>
              {locale === 'ar' ? item.ar : item.en}
            </button>
          ))}
          {visibleGroups.map((group) => (
            <div key={group.key}>
              <p className="cms-nav-label">{locale === 'ar' ? group.ar : group.en}</p>
              {group.pages.map((item) => (
                <button
                  key={item.path}
                  type="button"
                  className={!chromeKey && page.path === item.path ? 'active' : ''}
                  onClick={() => { setChromeKey(''); setPagePath(item.path); setHighlight(null); if (item.path === '/gallery' || item.path === '/news') setEditorOpen(true); }}
                >
                  <span>{locale === 'ar' ? item.ar : item.en}</span>
                </button>
              ))}
            </div>
          ))}
        </aside>

        <section className="cms-preview card">
          <div className="cms-preview-bar">
            <div>
              <b>{locale === 'ar' ? page.ar : page.en}</b>
              <div className="muted small">{n('انقر أي نص في المعاينة لتعديله', 'Click any text in the preview to edit it')}</div>
            </div>
            <div className="row">
              {[['desktop', n('سطح المكتب', 'Desktop')], ['tablet', n('جهاز لوحي', 'Tablet')], ['mobile', n('جوال', 'Mobile')]].map(([key, label]) => (
                <button key={key} type="button" className={`btn secondary ${device === key ? 'active' : ''}`} onClick={() => setDevice(key)}>{label}</button>
              ))}
            </div>
          </div>
          <div
            className={`cms-preview-stage device-${device}`}
            ref={stageRef}
            style={{
              '--cms-scale': previewScale,
              '--cms-frame-width': `${device === 'desktop' ? 1280 : device === 'tablet' ? 768 : 390}px`
            }}
          >
            <div className="cms-preview-frame">
              <iframe
                key={page.path}
                ref={frameRef}
                title={n('معاينة الصفحة', 'Page preview')}
                src={previewSrc(page.path)}
                sandbox="allow-scripts allow-same-origin allow-forms"
                onLoad={() => { setFrameReady((value) => value + 1); postDraft(payload); }}
              />
            </div>
          </div>
        </section>

        {editorOpen && <aside className="card cms-editor" ref={inspectorRef}>
          <div className="between">
            <h2>{chromeKey ? (locale === 'ar' ? CMS_CHROME.find((item) => item.key === chromeKey)?.ar : CMS_CHROME.find((item) => item.key === chromeKey)?.en) : (locale === 'ar' ? page.ar : page.en)}</h2>
            {data?.updated_at && <span className="muted small">{n('آخر حفظ', 'Last saved')}: {String(data.updated_at).slice(0, 19).replace('T', ' ')}</span>}
          </div>
          <div className="cms-lang-toggle" role="tablist" aria-label={n('لغة التعديل', 'Editing language')}>
            <button type="button" className={editLocale === 'ar' ? 'active' : ''} onClick={() => setEditLocale('ar')}>العربية</button>
            <button type="button" className={editLocale === 'en' ? 'active' : ''} onClick={() => setEditLocale('en')}>English</button>
          </div>
          <p className="muted small">{n('عدّل اللغة المختارة فقط. تظهر التغييرات مباشرة في المعاينة.', 'Edit the selected language only. Changes appear immediately in the preview.')}</p>
          {!inspectorSections.length && page.path !== '/gallery' && page.path !== '/news' && (
            <p className="muted">{n('هذه الصفحة تعرض بيانات مباشرة من المنصة. يمكنك تعديل الترويسة والتذييل والهوية من عناصر الموقع.', 'This page shows live platform data. You can still edit the header, footer and brand from Site chrome.')}</p>
          )}
          {inspectorSections.map((sectionPath) => (
            <CmsField
              key={pathKey(sectionPath)}
              path={sectionPath}
              value={getByPath(payload, sectionPath)}
              onChange={update}
              onUpload={upload}
              highlight={highlight}
              editLocale={editLocale}
              openKeys={openKeys}
              toggleOpen={toggleOpen}
            />
          ))}
          {!chromeKey && page.path === '/plans' && canAdmin(user, 'cms') && (
            <Link className="btn secondary cms-manage-link" to="/admin/cms/plans">{n('إدارة الباقات', 'Manage plans')}</Link>
          )}
          {!chromeKey && page.path === '/services' && canAdmin(user, 'cms') && (
            <Link className="btn secondary cms-manage-link" to="/admin/cms/services">{n('إدارة الخدمات', 'Manage services')}</Link>
          )}
          {!chromeKey && page.path === '/news' && canAdmin(user, 'blog') && (
            <Link className="btn secondary cms-manage-link" to="/admin/cms/blog">{n('إدارة مقالات المدونة', 'Manage blog posts')}</Link>
          )}
          {!chromeKey && page.path === '/gallery' && canAdmin(user, 'gallery') && (
            <Link className="btn secondary cms-manage-link" to="/admin/cms/gallery">{n('إدارة صور المعرض', 'Manage gallery photos')}</Link>
          )}
          {!!media.length && (
            <div className="cms-media">
              <h3>{n('الملفات المرفوعة', 'Uploaded files')}</h3>
              <div className="cms-media-grid">
                {media.map((item) => (
                  <a key={item.id} href={item.url} target="_blank" rel="noreferrer">
                    {String(item.mime || '').startsWith('image/') ? <img src={item.url} alt="" /> : <span>{item.filename}</span>}
                  </a>
                ))}
              </div>
            </div>
          )}
        </aside>}
      </div>
    </div>
  );
}
