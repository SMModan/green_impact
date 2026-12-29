import { useState } from 'react';
import { Leaf, Users, Layers, Handshake } from 'lucide-react';
import { GREEN_TRACKS, GREEN_PARTNERS } from './muzahimiyahContent.js';

const modes = [
  { key: 'subtracks', ar: 'المسارات', en: 'The framework' },
  { key: 'projects', ar: 'المشاريع', en: 'The portfolio' },
  { key: 'partners', ar: 'الشراكات', en: 'The partnerships' }
];
const icons = [Leaf, Users, Layers];
const colors = ['#278362', '#b38948', '#5086a2'];

export default function InitiativeVisuals({ locale }) {
  const [mode, setMode] = useState('subtracks');
  const [selected, setSelected] = useState(0);
  const ar = locale === 'ar';
  const text = (item) => item[locale];
  const format = (n) => new Intl.NumberFormat(ar ? 'ar-SA' : 'en').format(n);
  const values = GREEN_TRACKS.map((track) => (mode === 'projects' ? track.projects.length : track.subtracks.length));
  const total = values.reduce((sum, value) => sum + value, 0);
  const track = GREEN_TRACKS[selected];
  const items = mode === 'projects' ? track.projects : track.subtracks;
  const circumference = 2 * Math.PI * 92;
  let offset = 0;

  return (
    <div className="gm-visuals">
      <div className="gm-visuals-toolbar" role="group" aria-label={ar ? 'اختر العرض' : 'Choose a view'}>
        {modes.map((item) => (
          <button key={item.key} type="button" aria-pressed={mode === item.key} onClick={() => setMode(item.key)}>
            {text(item)}
          </button>
        ))}
      </div>
      {mode === 'partners' ? (
        <div className="gm-partnerships">
          <div className="gm-partner-heading">
            <span className="gm-partner-icon"><Handshake size={30} strokeWidth={1.5} aria-hidden /></span>
            <p>{ar ? 'جهود متكاملة' : 'CONNECTED EFFORTS'}</p>
            <h3>{ar ? 'ستة أدوار، غاية مشتركة.' : 'Six roles. A shared purpose.'}</h3>
            <span>{ar ? 'أدوار مقترحة تُحدد بالتنسيق والاتفاق مع الجهات المعنية.' : 'Proposed roles, subject to coordination and agreement with the relevant entities.'}</span>
          </div>
          <div className="gm-partner-visual-grid">
            {GREEN_PARTNERS.map(([title, body], i) => (
              <div key={title.en}>
                <span className="gm-partner-number">{format(i + 1)}</span>
                <h4>{text(title)}</h4>
                <p>{text(body)}</p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="gm-explorer">
          <div className="gm-chart-column">
            <div className="gm-chart">
              <svg viewBox="0 0 240 240" aria-hidden="true">
                <circle cx="120" cy="120" r="108" fill="none" className="gm-outer-ring" />
                {values.map((value, index) => {
                  const segment = (value / total) * circumference;
                  const currentOffset = offset;
                  offset += segment;
                  return (
                    <circle
                      key={GREEN_TRACKS[index].key}
                      cx="120"
                      cy="120"
                      r="92"
                      fill="none"
                      stroke={colors[index]}
                      strokeWidth={selected === index ? 24 : 14}
                      strokeDasharray={`${segment - 7} ${circumference - segment + 7}`}
                      strokeDashoffset={-currentOffset}
                      transform="rotate(-90 120 120)"
                      className="gm-segment"
                      opacity={selected === index ? 1 : 0.4}
                    />
                  );
                })}
              </svg>
              <div className="gm-chart-center">
                <strong>{format(total)}</strong>
                <span>{mode === 'projects' ? (ar ? 'مشروعًا مسمّى' : 'named projects') : (ar ? 'مسارًا فرعيًا' : 'sub-tracks')}</span>
              </div>
            </div>
            <p className="gm-chart-caption">
              {mode === 'projects'
                ? (ar ? 'المشاريع المسماة في الملف المقترح' : 'Projects named in the proposed profile')
                : (ar ? 'ثلاثة مسارات متكاملة لأثر مستدام' : 'Three connected tracks for lasting impact')}
            </p>
            <div className="gm-legend" role="group" aria-label={ar ? 'اختر المسار' : 'Choose a track'}>
              {GREEN_TRACKS.map((item, i) => {
                const Icon = icons[i];
                return (
                  <button type="button" key={item.key} aria-pressed={selected === i} onClick={() => setSelected(i)}>
                    <span className={`gm-legend-icon ${item.key}`}><Icon size={18} aria-hidden /></span>
                    <span>{text(item.name)}</span>
                    <b>{format(values[i])}</b>
                  </button>
                );
              })}
            </div>
          </div>
          <section className="gm-detail" aria-label={text(track.name)}>
            <p className="gm-detail-kicker">
              {mode === 'projects' ? (ar ? 'محفظة المشاريع المقترحة' : 'PROPOSED PROJECT PORTFOLIO') : (ar ? 'داخل المنظومة' : 'INSIDE THE FRAMEWORK')}
            </p>
            <h3>{text(track.name)}</h3>
            <p>{text(track.description)}</p>
            <ul className="gm-detail-items">
              {items.map((item, i) => (
                <li key={item.en}>
                  <span className={`gm-item-marker ${track.key}`} aria-hidden>
                    {mode === 'projects' ? <Leaf size={14} /> : `${track.code}${String(i + 1).padStart(2, '0')}`}
                  </span>
                  <span>{text(item)}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
      <p className="gm-visuals-footnote">
        {mode === 'projects'
          ? (ar ? 'يسمي الرسم 23 مشروعًا، بينما يذكر الملف إجمالي 24. تُعرض الأسماء الواردة دون إضافة مشاريع غير موثقة.' : 'The diagram names 23 projects; the profile states a total of 24. Only the documented project names are shown.')
          : mode === 'partners'
            ? (ar ? 'تكامل الجهود مع احترام الاختصاصات النظامية.' : 'Coordinated efforts, respecting each entity’s statutory responsibilities.')
            : (ar ? 'اختر مسارًا لاستكشاف مجالاته. جميع المسارات والمشاريع ضمن التصور المقترح 2027–2030.' : 'Select a track to explore its focus areas. All tracks and projects form part of the proposed 2027–2030 initiative.')}
      </p>
    </div>
  );
}
