import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { Info, X } from 'lucide-react';
import { useI18n } from './i18n.jsx';
import { GUIDE_LABELS, guideForPath, portalKey } from './pageGuides.js';

const GuideContext = createContext(null);

function pick(pair, locale) {
  return locale === 'ar' ? pair.ar : pair.en;
}

function GuideIcon({ claimSlot = true }) {
  const guide = useContext(GuideContext);
  const { locale } = useI18n();
  const claim = guide?.claim;
  useEffect(() => {
    if (!claimSlot || !claim) return undefined;
    return claim();
  }, [claim, claimSlot]);
  if (!guide) return null;
  const label = pick(GUIDE_LABELS.open, locale);
  return (
    <button type="button" className="page-guide-btn" aria-label={label} title={label} onClick={guide.open}>
      <Info size={16} />
    </button>
  );
}

export function PageGuideButton() {
  return <GuideIcon />;
}

function FallbackGuideButton() {
  const guide = useContext(GuideContext);
  if (!guide || guide.claims > 0) return null;
  return (
    <div className="page-guide-fallback">
      <GuideIcon claimSlot={false} />
    </div>
  );
}

function GuideDrawer() {
  const guide = useContext(GuideContext);
  const { locale } = useI18n();
  const location = useLocation();
  const closeRef = useRef(null);
  const content = useMemo(() => guideForPath(location.pathname, location.search), [location.pathname, location.search]);

  useEffect(() => {
    if (!guide?.visible) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    function onKey(event) {
      if (event.key === 'Escape') guide.close();
    }
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [guide]);

  if (!guide?.visible) return null;
  const title = pick(content.title, locale);
  return createPortal(
    <div className="page-guide-layer" onClick={guide.close}>
      <aside
        className="page-guide-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="page-guide-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="page-guide-drawer-head">
          <div>
            <p className="page-guide-kicker">{pick(GUIDE_LABELS.pageInfo, locale)}</p>
            <h2 id="page-guide-title">{title}</h2>
          </div>
          <button ref={closeRef} type="button" className="icon-btn" aria-label={locale === 'ar' ? 'إغلاق' : 'Close'} onClick={guide.close}>
            <X size={16} />
          </button>
        </div>
        <div className="page-guide-drawer-body">
          <section>
            <h3>{pick(GUIDE_LABELS.steps, locale)}</h3>
            <ol>
              {(content.steps || []).map((step) => <li key={pick(step, 'en')}>{pick(step, locale)}</li>)}
            </ol>
          </section>
          {(content.sections || []).map((section) => (
            <section key={pick(section.title, 'en')}>
              <h3>{pick(section.title, locale)}</h3>
              <ul>
                {section.points.map((point) => <li key={pick(point, 'en')}>{pick(point, locale)}</li>)}
              </ul>
            </section>
          ))}
        </div>
      </aside>
    </div>,
    document.body
  );
}

export function PageGuide({ children }) {
  const location = useLocation();
  const [visible, setVisible] = useState(false);
  const [claims, setClaims] = useState(0);
  const open = useCallback(() => setVisible(true), []);
  const close = useCallback(() => setVisible(false), []);
  const claim = useCallback(() => {
    setClaims((count) => count + 1);
    return () => setClaims((count) => Math.max(0, count - 1));
  }, []);

  useEffect(() => { setVisible(false); }, [location.pathname]);

  const value = useMemo(() => ({ visible, claims, open, close, claim }), [visible, claims, open, close, claim]);
  if (!portalKey(location.pathname)) return children;
  return (
    <GuideContext.Provider value={value}>
      <FallbackGuideButton />
      {children}
      <GuideDrawer />
    </GuideContext.Provider>
  );
}
