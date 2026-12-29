import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, LayoutGrid, List, Moon, Sun, X } from 'lucide-react';
import { useCms } from './cms.jsx';
import { useI18n } from './i18n.jsx';
import { PageGuide, PageGuideButton } from './PageGuide.jsx';
const PORTALS = new Set(['admin', 'app', 'provider', 'partner', 'volunteer', 'beneficiary', 'government']);

export function isInnerPath(pathname) {
  const parts = String(pathname || '').split('/').filter(Boolean);
  if (!parts.length) return false;
  if (PORTALS.has(parts[0])) {
    if (parts.length >= 3) return true;
    return parts[1] === 'programs' || parts[1] === 'operations';
  }
  if (parts[0] === 'signup' || parts[0] === 'plans') return true;
  return parts.length >= 2;
}

function parentPath(pathname) {
  const parts = String(pathname || '').split('/').filter(Boolean);
  parts.pop();
  return parts.length ? `/${parts.join('/')}` : '/';
}

export function BackButton({ fallback }) {
  const { t, dir } = useI18n();
  const nav = useNavigate();
  const location = useLocation();
  const Icon = dir === 'rtl' ? ArrowRight : ArrowLeft;
  function goBack() {
    const idx = window.history.state?.idx;
    if (typeof idx === 'number' ? idx > 0 : window.history.length > 1) nav(-1);
    else nav(fallback || parentPath(location.pathname));
  }
  return (
    <button type="button" className="back-btn" onClick={goBack}>
      <Icon size={16} />
      {t('back')}
    </button>
  );
}

export function PageFrame({ children, fallback }) {
  const location = useLocation();
  return (
    <div className="page-frame" key={location.pathname}>
      <PageGuide>
        {isInnerPath(location.pathname) && <BackButton fallback={fallback} />}
        {children}
      </PageGuide>
    </div>
  );
}

const ToastContext = createContext(() => {});

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  function push(message, tone = 'ok') {
    const id = Date.now() + Math.random();
    setItems((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => setItems((prev) => prev.filter((item) => item.id !== id)), 3200);
  }
  const value = useMemo(() => push, []);
  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-stack">
        {items.map((item) => <div key={item.id} className={`toast ${item.tone}`}>{item.message}</div>)}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

export function Logo({ compact = false }) {
  const { locale } = useI18n();
  const { cms } = useCms();
  const brand = cms?.site?.brand?.[locale] || (locale === 'ar' ? 'الأثر الأخضر' : 'GreenImpact');
  const brandAlt = cms?.site?.brandAlt?.[locale] || (locale === 'ar' ? 'GreenImpact' : 'الأثر الأخضر');
  const logo = cms?.site?.logo || '/brand/smart-responsibility.png';
  return (
    <>
      <span className="portal-brand-mark">
        <img src={logo} alt="" />
      </span>
      {!compact && (
        <span>
          <b>{brand}</b>
          <small>{brandAlt}</small>
        </span>
      )}
    </>
  );
}

function placeTip(trigger, tip, side) {
  const gap = 8;
  const pad = 8;
  const r = trigger.getBoundingClientRect();
  const tw = tip.offsetWidth;
  const th = tip.offsetHeight;
  const space = {
    top: r.top - pad,
    bottom: window.innerHeight - r.bottom - pad,
    left: r.left - pad,
    right: window.innerWidth - r.right - pad
  };
  let next = side;
  if (next === 'top' && space.top < th + gap && space.bottom > space.top) next = 'bottom';
  if (next === 'bottom' && space.bottom < th + gap && space.top > space.bottom) next = 'top';
  if (next === 'right' && space.right < tw + gap && space.left > space.right) next = 'left';
  if (next === 'left' && space.left < tw + gap && space.right > space.left) next = 'right';

  let top;
  let left;
  if (next === 'bottom') {
    top = r.bottom + gap;
    left = r.left + (r.width - tw) / 2;
  } else if (next === 'right') {
    top = r.top + (r.height - th) / 2;
    left = r.right + gap;
  } else if (next === 'left') {
    top = r.top + (r.height - th) / 2;
    left = r.left - tw - gap;
  } else {
    top = r.top - th - gap;
    left = r.left + (r.width - tw) / 2;
  }

  left = Math.min(Math.max(pad, left), Math.max(pad, window.innerWidth - tw - pad));
  top = Math.min(Math.max(pad, top), Math.max(pad, window.innerHeight - th - pad));
  return { top, left };
}

export function Tip({ text, children, side = 'top', block = false }) {
  const wrapRef = useRef(null);
  const tipRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);

  useLayoutEffect(() => {
    if (!open || !wrapRef.current || !tipRef.current) return undefined;
    const update = () => {
      if (!wrapRef.current || !tipRef.current) return;
      setPos(placeTip(wrapRef.current, tipRef.current, side));
    };
    update();
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, [open, side, text]);

  function show() {
    if (text) setOpen(true);
  }
  function hide() {
    setOpen(false);
    setPos(null);
  }

  return (
    <span
      ref={wrapRef}
      className={`tip tip-${side}${block ? ' tip-block' : ''}`}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
    >
      {children}
      {open && text && createPortal(
        <span
          ref={tipRef}
          className="tip-float"
          role="tooltip"
          style={{ top: pos?.top ?? 0, left: pos?.left ?? 0, visibility: pos ? 'visible' : 'hidden' }}
        >
          {text}
        </span>,
        document.body
      )}
    </span>
  );
}

export function LangThemeControls({ compact = false, labeled = false }) {
  const { t, locale, setLocale, theme, setTheme } = useI18n();
  return (
    <>
      <Tip text={locale === 'ar' ? t('switchToEn') : t('switchToAr')} side="bottom">
        <button className={labeled ? 'auth-lang' : compact ? 'portal-icon-button lang-btn' : 'icon-btn lang-btn'} type="button" onClick={() => setLocale(locale === 'ar' ? 'en' : 'ar')} aria-label={t('language')}>
          {labeled ? (locale === 'ar' ? 'English' : 'العربية') : (locale === 'ar' ? 'EN' : 'ع')}
        </button>
      </Tip>
      <Tip text={theme === 'dark' ? t('lightMode') : t('darkMode')} side="bottom">
        <button className={compact || labeled ? 'portal-icon-button' : 'icon-btn'} type="button" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={t('theme')}>
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </Tip>
    </>
  );
}

export function Status({ value }) {
  const { statusLabel } = useI18n();
  const tone = ['verified', 'active', 'accepted', 'paid', 'approved', 'awarded', 'open', 'completed'].includes(value)
    ? ''
    : ['pending', 'info_requested', 'draft', 'submitted', 'in_review', 'trial', 'issued', 'offered', 'invoiced', 'responded', 'pending_approval', 'logged', 'queued'].includes(value)
      ? 'warn'
      : ['rejected', 'terminated', 'returned', 'cancelled', 'declined', 'suspended', 'overdue', 'escalated', 'failed'].includes(value)
        ? 'danger'
        : 'neutral';
  return <span className={`badge ${tone}`}>{statusLabel(value)}</span>;
}

export function Empty({ text }) {
  return <div className="card muted empty-card">{text}</div>;
}

export function Skeleton() {
  return null;
}

export function useLoad(fn, deps = []) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  async function reload() {
    setLoading(true); setError('');
    try { setData(await fn()); }
    catch (e) {
      try {
        await new Promise((resolve) => setTimeout(resolve, 700));
        setData(await fn());
      } catch (retryError) {
        setError(retryError.message || e.message);
      }
    }
    finally { setLoading(false); }
  }
  useEffect(() => { reload(); }, deps);
  return { data, error, loading, reload, setData };
}

export function Field({ label, children, error, hint, required }) {
  return (
    <div className={`field${error ? ' invalid' : ''}`}>
      <label>{label}{required ? ' *' : ''}</label>
      {children}
      {hint && !error ? <p className="hint">{hint}</p> : null}
      {error ? <div className="field-error" role="alert">{error}</div> : null}
    </div>
  );
}

function PasswordEyeIcon({ off }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {off ? (
        <>
          <path d="M3 3l18 18" />
          <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
          <path d="M9.9 5.1A10.8 10.8 0 0 1 12 5c5.2 0 9.4 3.4 11 7.5a12.3 12.3 0 0 1-3.2 4.4" />
          <path d="M6.1 6.1C3.8 7.6 2.1 9.8 1 12.5 2.6 16.6 6.8 20 12 20c1.6 0 3.1-.3 4.4-.9" />
        </>
      ) : (
        <>
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
          <circle cx="12" cy="12" r="3" />
        </>
      )}
    </svg>
  );
}

export function PasswordInput({ value, onChange, autoComplete = 'current-password', required, minLength, dir = 'ltr', name, id }) {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);
  return (
    <div className="password-field">
      <input
        id={id}
        name={name}
        type={visible ? 'text' : 'password'}
        dir={dir}
        autoComplete={autoComplete}
        data-password="true"
        value={value}
        onChange={onChange}
        required={required}
        minLength={minLength}
      />
      <button
        type="button"
        className="password-toggle"
        onClick={() => setVisible((open) => !open)}
        aria-label={visible ? t('hidePassword') : t('showPassword')}
        aria-pressed={visible}
      >
        <PasswordEyeIcon off={visible} />
      </button>
    </div>
  );
}

export function Head({ title, action, hint }) {
  return (
    <div className="page-head">
      <div className="page-head-row between">
        <div className="page-title-with-info">
          <h1>{title}</h1>
          <PageGuideButton />
        </div>
        {action}
      </div>
      {hint && <p className="muted">{hint}</p>}
    </div>
  );
}

export function Modal({ title, onClose, children, wide = false }) {
  const { t } = useI18n();
  const [leaving, setLeaving] = useState(false);
  function requestClose() {
    if (leaving) return;
    setLeaving(true);
    window.setTimeout(onClose, 180);
  }
  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') requestClose();
    }
    window.addEventListener('keydown', onKey);
    const prevBody = document.body.style.overflow;
    const prevHtml = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevBody;
      document.documentElement.style.overflow = prevHtml;
    };
  }, [onClose, leaving]);
  return createPortal(
    <div className={`modal-backdrop${leaving ? ' leaving' : ''}`} onClick={requestClose}>
      <div className={`card modal-card${wide ? ' wide' : ''}${leaving ? ' leaving' : ''}`} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="modal-close" type="button" onClick={requestClose} aria-label={t('close')}>
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>,
    document.body
  );
}

export function money(n) {
  return `${Number(n || 0).toLocaleString()} SAR`;
}

function pageItems(page, totalPages) {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, index) => index + 1);
  const items = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(totalPages - 1, page + 1);
  if (start > 2) items.push('gap-start');
  for (let value = start; value <= end; value += 1) items.push(value);
  if (end < totalPages - 1) items.push('gap-end');
  items.push(totalPages);
  return items;
}

export function Pagination({ page, pageSize, total, onPageChange, pageSizeOptions, onPageSizeChange }) {
  const { t, dir } = useI18n();
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const from = total ? (page - 1) * pageSize + 1 : 0;
  const to = Math.min(page * pageSize, total);
  const PrevIcon = dir === 'rtl' ? ChevronRight : ChevronLeft;
  const NextIcon = dir === 'rtl' ? ChevronLeft : ChevronRight;

  function go(next) {
    const clamped = Math.min(totalPages, Math.max(1, next));
    if (clamped !== page) onPageChange(clamped);
  }

  if (!total) return null;

  return (
    <nav className="pager" aria-label={t('pagination')}>
      <p className="pager-summary">
        {t('showingRange').replace('{from}', from).replace('{to}', to).replace('{total}', total)}
      </p>
      <div className="pager-controls">
        {onPageSizeChange && pageSizeOptions?.length ? (
          <label className="pager-size">
            <span>{t('perPage')}</span>
            <select value={pageSize} onChange={(e) => onPageSizeChange(Number(e.target.value))}>
              {pageSizeOptions.map((size) => <option key={size} value={size}>{size}</option>)}
            </select>
          </label>
        ) : null}
        <button type="button" className="pager-btn" disabled={page <= 1} onClick={() => go(page - 1)} aria-label={t('previous')}>
          <PrevIcon size={16} />
          <span>{t('previous')}</span>
        </button>
        <div className="pager-pages">
          {pageItems(page, totalPages).map((item) => (
            typeof item === 'number' ? (
              <button
                key={item}
                type="button"
                className={`pager-page${item === page ? ' is-active' : ''}`}
                aria-current={item === page ? 'page' : undefined}
                aria-label={t('pageNumber').replace('{n}', item)}
                onClick={() => go(item)}
              >
                {item}
              </button>
            ) : <span key={item} className="pager-ellipsis" aria-hidden="true">…</span>
          ))}
        </div>
        <button type="button" className="pager-btn" disabled={page >= totalPages} onClick={() => go(page + 1)} aria-label={t('next')}>
          <span>{t('next')}</span>
          <NextIcon size={16} />
        </button>
      </div>
    </nav>
  );
}

export function useDirectoryView(storageKey, defaultView = 'grid') {
  const [view, setView] = useState(() => localStorage.getItem(storageKey) || defaultView);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(() => ((localStorage.getItem(storageKey) || defaultView) === 'grid' ? 9 : 10));
  function changeView(next) {
    setView(next);
    localStorage.setItem(storageKey, next);
    setPageSize(next === 'grid' ? 9 : 10);
    setPage(1);
  }
  function changePage(next) {
    setPage(next);
    const scroller = document.querySelector('.content');
    if (scroller) scroller.scrollTo({ top: 0, behavior: 'smooth' });
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function changePageSize(next) {
    setPageSize(next);
    setPage(1);
  }
  return { view, page, pageSize, setPage, changeView, changePage, changePageSize };
}

export function ViewToggle({ view, onChange }) {
  const { t } = useI18n();
  return (
    <div className="view-toggle" role="group" aria-label={t('viewMode')}>
      <button type="button" className={view === 'list' ? 'is-active' : ''} aria-pressed={view === 'list'} onClick={() => onChange('list')}>
        <List size={16} />
        <span>{t('listView')}</span>
      </button>
      <button type="button" className={view === 'grid' ? 'is-active' : ''} aria-pressed={view === 'grid'} onClick={() => onChange('grid')}>
        <LayoutGrid size={16} />
        <span>{t('gridView')}</span>
      </button>
    </div>
  );
}

export function DirectoryView({
  storageKey,
  rows = [],
  columns = [],
  renderCard,
  emptyText,
  loading = false,
  onRowClick,
  toolbar,
  search,
  onSearch,
  searchPlaceholder,
  directory: directoryProp,
  hideToggle = false,
  defaultView = 'grid'
}) {
  const { t } = useI18n();
  const localDirectory = useDirectoryView(storageKey, defaultView);
  const directory = directoryProp || localDirectory;
  const [localSearch, setLocalSearch] = useState('');
  const query = onSearch ? (search || '') : localSearch;
  const visibleRows = useMemo(() => {
    if (onSearch || hideToggle) return rows;
    const q = localSearch.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) => JSON.stringify(row).toLowerCase().includes(q));
  }, [rows, localSearch, onSearch, hideToggle]);
  const totalPages = Math.max(1, Math.ceil(visibleRows.length / directory.pageSize));
  const currentPage = Math.min(directory.page, totalPages);
  const pageRows = visibleRows.slice((currentPage - 1) * directory.pageSize, currentPage * directory.pageSize);
  const actionCol = columns.find((col) => col.key === 'actions');
  const dataCols = columns.filter((col) => col.key !== 'actions');
  const showToolbar = Boolean(toolbar || !hideToggle);
  useEffect(() => { if (directory.page > totalPages) directory.setPage(totalPages); }, [directory.page, totalPages]);
  function cell(col, row) {
    if (!col) return '—';
    return col.render ? col.render(row) : String(row[col.key] ?? '—');
  }
  function defaultCard(row) {
    return (
      <article
        className={`card org-card compact${onRowClick ? ' is-clickable' : ''}`}
        key={row.id}
        onClick={onRowClick ? () => onRowClick(row) : undefined}
      >
        <div className="between org-card-head">
          <div>
            <h3>{cell(dataCols[0], row)}</h3>
            {dataCols[1] && <p className="muted small">{cell(dataCols[1], row)}</p>}
          </div>
        </div>
        {dataCols.length > 2 && (
          <div className="org-card-meta">
            {dataCols.slice(2).map((col) => <span key={col.key}>{cell(col, row)}</span>)}
          </div>
        )}
        {actionCol && <div className="admin-actions" onClick={(e) => e.stopPropagation()}>{cell(actionCol, row)}</div>}
      </article>
    );
  }
  return (
    <>
      {showToolbar && (
        <div className="admin-toolbar org-toolbar">
          {!hideToggle && (
            <Field label={t('search')}>
              <input
                className="search"
                placeholder={searchPlaceholder || t('search')}
                value={query}
                onChange={(e) => {
                  const next = e.target.value;
                  if (onSearch) onSearch(next);
                  else setLocalSearch(next);
                  directory.setPage(1);
                }}
              />
            </Field>
          )}
          {toolbar}
          {!hideToggle && <ViewToggle view={directory.view} onChange={directory.changeView} />}
        </div>
      )}
      {loading ? <Skeleton /> : !visibleRows.length ? <Empty text={emptyText || t('empty')} /> : directory.view === 'grid' ? (
        <div className="org-grid">{pageRows.map((row) => renderCard ? renderCard(row) : defaultCard(row))}</div>
      ) : (
        <div className="card table-wrap approval-table">
          <table>
            <thead><tr>{columns.map((col) => <th key={col.key}>{col.label}</th>)}</tr></thead>
            <tbody>
              {pageRows.map((row) => (
                <tr key={row.id} onClick={onRowClick ? () => onRowClick(row) : undefined} style={onRowClick ? { cursor: 'pointer' } : undefined}>
                  {columns.map((col) => (
                    <td key={col.key} onClick={col.key === 'actions' ? (e) => e.stopPropagation() : undefined}>{cell(col, row)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!loading && visibleRows.length > 0 && (
        <Pagination
          page={currentPage}
          pageSize={directory.pageSize}
          total={visibleRows.length}
          onPageChange={directory.changePage}
          pageSizeOptions={directory.view === 'grid' ? [6, 9, 12] : [10, 20, 50]}
          onPageSizeChange={directory.changePageSize}
        />
      )}
    </>
  );
}
