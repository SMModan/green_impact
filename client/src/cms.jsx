import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { beginApiActivity, endApiActivity } from './api';
import { CMS_DEFAULTS, ensureGalleryNav, mergeCms } from './cmsDefaults.js';
import { isCmsPreviewFrame } from './cmsPages.js';
import { useI18n } from './i18n.jsx';

const CACHE_KEY = 'gi_cms_v1';
const CmsContext = createContext({ cms: CMS_DEFAULTS, ready: true, reload: async () => {} });

function readCache() {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.payload) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeCache(payload, updatedAt) {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ payload, updated_at: updatedAt }));
  } catch {
    /* ignore quota */
  }
}

export async function fetchPublicCms({ silent = false } = {}) {
  if (!silent) beginApiActivity('loaderLoading');
  try {
    const cached = readCache();
    const headers = {};
    const etag = (() => { try { return sessionStorage.getItem(`${CACHE_KEY}_etag`); } catch { return null; } })();
    if (etag) headers['If-None-Match'] = etag;
    const res = await fetch('/api/public/cms', { headers, cache: 'no-store' });
    if (res.status === 304 && cached) return ensureGalleryNav(mergeCms(CMS_DEFAULTS, cached.payload));
    const json = await res.json().catch(() => ({ ok: false }));
    if (!res.ok || json.ok === false) throw new Error(json.error || 'CMS unavailable');
    const payload = ensureGalleryNav(mergeCms(CMS_DEFAULTS, json.data?.payload));
    writeCache(payload, json.data?.updated_at);
    try {
      const nextEtag = res.headers.get('ETag');
      if (nextEtag) sessionStorage.setItem(`${CACHE_KEY}_etag`, nextEtag);
    } catch { /* ignore */ }
    return payload;
  } finally {
    if (!silent) endApiActivity();
  }
}

export function CmsProvider({ children }) {
  const preview = typeof window !== 'undefined' && isCmsPreviewFrame();
  const cached = typeof sessionStorage === 'undefined' ? null : readCache();
  const [cms, setCms] = useState(() => ensureGalleryNav(mergeCms(CMS_DEFAULTS, cached?.payload)));
  const [ready, setReady] = useState(Boolean(cached) || preview);

  const reload = useCallback(async ({ silent = false } = {}) => {
    if (preview) return;
    try {
      const payload = await fetchPublicCms({ silent });
      setCms(payload);
    } catch {
      setCms((current) => current || CMS_DEFAULTS);
    } finally {
      setReady(true);
    }
  }, [preview]);

  useEffect(() => {
    if (!preview) {
      reload();
      const onVisible = () => { if (document.visibilityState === 'visible') reload({ silent: true }); };
      document.addEventListener('visibilitychange', onVisible);
      return () => document.removeEventListener('visibilitychange', onVisible);
    }

    document.documentElement.classList.add('cms-preview-mode');
    function onMessage(event) {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type !== 'gi-cms-draft' || !event.data.payload) return;
      setCms(ensureGalleryNav(mergeCms(CMS_DEFAULTS, event.data.payload)));
      setReady(true);
    }
    window.addEventListener('message', onMessage);
    window.parent.postMessage({ type: 'gi-cms-preview-ready' }, window.location.origin);
    return () => {
      window.removeEventListener('message', onMessage);
      document.documentElement.classList.remove('cms-preview-mode');
    };
  }, [preview, reload]);

  const value = useMemo(() => ({ cms, ready, reload, setCms, preview }), [cms, ready, reload, preview]);
  return <CmsContext.Provider value={value}>{children}</CmsContext.Provider>;
}

export function useCms() {
  return useContext(CmsContext);
}

export function useTx() {
  const { locale, n } = useI18n();
  const { cms } = useCms();
  function tx(value, ar, en) {
    if (value && typeof value === 'object' && (value.ar != null || value.en != null)) {
      return value[locale] || value.en || value.ar || '';
    }
    if (typeof value === 'string' && value) return value;
    if (ar != null || en != null) return n(ar, en);
    return '';
  }
  return { tx, cms, locale, n };
}

export function cmsIcon(map, name, fallback) {
  return map[name] || fallback;
}
