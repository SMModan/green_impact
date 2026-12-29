import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { getApiActivity, subscribeApiActivity } from './api';
import { useI18n } from './i18n.jsx';

export function TreeLoader({ compact = false, banner = false, label, hint }) {
  const { t } = useI18n();
  const text = label || t('loaderLoading');
  return (
    <div className={`tree-loader${compact ? ' compact' : ''}${banner ? ' banner' : ''}`} role="status" aria-live="polite" aria-label={text}>
      <div className="tree-loader-stage" aria-hidden="true">
        <svg viewBox="0 0 160 160" className="tree-loader-svg">
          <circle className="tree-loader-glow" cx="80" cy="78" r="46" />
          <circle className="tree-loader-ring-track" cx="80" cy="80" r="68" />
          <circle className="tree-loader-ring" cx="80" cy="80" r="68" />
          <ellipse className="tree-loader-soil" cx="80" cy="126" rx="30" ry="6.5" />
          <path className="tree-loader-trunk" d="M73 124c1.2-14 2.4-26 7-40 4.6 14 5.8 26 7 40z" />
          <path className="tree-loader-branch" d="M80 92c-8-4-14-8-18-14M80 88c8-3 14-8 18-13" />
          <g className="tree-loader-canopy">
            <circle cx="80" cy="56" r="23" />
            <circle cx="59" cy="73" r="19" />
            <circle cx="101" cy="73" r="19" />
            <circle className="tree-loader-highlight" cx="72" cy="50" r="7" />
            <circle className="tree-loader-leaf leaf-a" cx="48" cy="60" r="4.2" />
            <circle className="tree-loader-leaf leaf-b" cx="112" cy="58" r="3.8" />
            <circle className="tree-loader-leaf leaf-c" cx="80" cy="36" r="3.4" />
          </g>
        </svg>
      </div>
      <div className="tree-loader-copy">
        <p>{text}</p>
        {hint ? <small>{hint}</small> : null}
      </div>
    </div>
  );
}

export function ApiLoader() {
  const { t } = useI18n();
  const [activity, setActivity] = useState(getApiActivity);
  const [visible, setVisible] = useState(false);
  const shownAt = useRef(0);

  useEffect(() => subscribeApiActivity(setActivity), []);

  useEffect(() => {
    let showTimer;
    let hideTimer;
    if (activity.pending > 0) {
      if (!visible) {
        showTimer = window.setTimeout(() => {
          shownAt.current = Date.now();
          setVisible(true);
        }, 120);
      }
    } else if (visible) {
      const wait = Math.max(0, 280 - (Date.now() - shownAt.current));
      hideTimer = window.setTimeout(() => setVisible(false), wait);
    }
    return () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(hideTimer);
    };
  }, [activity.pending, visible]);

  if (!visible || typeof document === 'undefined') return null;
  return createPortal(
    <div className="tree-loader-float" aria-busy="true">
      <div className="tree-loader-card">
        <TreeLoader banner compact label={t(activity.messageKey || 'loaderLoading')} hint={t('loaderHint')} />
      </div>
    </div>,
    document.body
  );
}
