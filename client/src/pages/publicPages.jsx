import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import {
  BookOpen, Calculator, Filter, Trees, Droplets, Users, Recycle, Landmark,
  Building2, Route as RouteIcon, ClipboardList, Smile, Frown, Info,
  CircleHelp, Mail, ShieldCheck, Check, Sparkles, Leaf, GraduationCap,
  Target, FileSearch, ListChecks, BarChart3, FileText, ExternalLink, FileSignature,
  Scale, Wheat, Wind, HandCoins, Mountain, MapPin, Phone, Download, Layers,
  ChartNoAxesCombined, ArrowLeft, AlertTriangle, ChevronLeft, ChevronRight
} from 'lucide-react';
import { del, get, post, setToken } from '../api';
import { useAuth } from '../auth.jsx';
import { cmsIcon, useTx } from '../cms.jsx';
import { useI18n } from '../i18n.jsx';
import { Field, PasswordInput, Status, ViewToggle, money, useLoad } from '../ui.jsx';
import { BidPackFields, bidPackFormData, emptyBidPack } from '../BidPack.jsx';
import SignaturePad from '../SignaturePad.jsx';
import SaudiMap from '../SaudiMap.jsx';
import { LEGAL_DRAFTS } from './legalContent.js';
import { BlogBlocks } from './BlogBuilder.jsx';
import { TenderKpiList } from '../ProgramKpiPanel.jsx';
import { ProjectKpiList, emptyKpiAnswers, kpiSelectionError } from '../BidKpiFields.jsx';
import { SECTOR_CATALOGUE, SAUDI_REGIONS, indicatorsLabel } from './sectorCatalogue.js';
import { bi } from './muzahimiyahContent.js';
import InitiativeVisuals from './InitiativeVisuals.jsx';

const sectorIcons = {
  trees: Trees, water: Droplets, wheat: Wheat, recycle: Recycle,
  climate: Wind, community: Users, economy: HandCoins, road: RouteIcon, tourism: Mountain
};

const PAGE_ICONS = {
  BookOpen, Leaf, ShieldCheck, BarChart3, CircleHelp, Mail, FileText, ExternalLink,
  ClipboardList, FileSignature, Scale, Landmark, Building2, Trees, Droplets, Users
};

export function TenGatesFigure() {
  const { locale, n } = useI18n();
  const src = locale === 'ar' ? '/media/gates/ten-gates-ar.jpg' : '/media/gates/ten-gates-en.jpg';
  const alt = n(
    'البوابات العشر لمنصة الأثر الأخضر: المستفيدون، التطوع، الموارد، التميز، الذكاء المؤسسي، النظام البيئي، القيادة، الاستثمار الاجتماعي، المشاريع، القيمة والأثر',
    'The ten gates of Green Impact: Beneficiaries, Volunteering, Resources, Excellence, Institutional Intelligence, Ecosystem, Leadership, Social Investment, Projects, Value and Impact'
  );
  return (
    <figure className="ten-gates">
      <img src={src} alt={alt} />
      <figcaption className="sr-only">{alt}</figcaption>
    </figure>
  );
}

export function HelpSidebar() {
  const { tx, cms } = useTx();
  const { pathname } = useLocation();
  const help = cms.helpSidebar || {};
  const icons = { '/how-to-use': BookOpen, '/faq': CircleHelp, '/contact': Mail, '/privacy': ShieldCheck };
  return (
    <aside className="portal-info-sidebar">
      <h2>{tx(help.title)}</h2>
      <p>{tx(help.intro)}</p>
      {(help.links || []).filter((item) => item.to !== pathname).map((item) => {
        const Icon = icons[item.to] || BookOpen;
        return <Link key={item.to} to={item.to}><Icon size={18} />{tx(item.label)}</Link>;
      })}
      <Link className="portal-button portal-button-green" to="/request-demo">{tx(help.cta)}</Link>
    </aside>
  );
}

export function PageEnd() {
  const { n } = useI18n();
  return (
    <div className="portal-page-end">
      <Link to="/services">{n('استكشف خدمات المنصة', 'Explore platform services')}</Link>
      <Link to="/contact">{n('تواصل معنا', 'Contact us')}</Link>
    </div>
  );
}

export function InfoPage({ crumb, kicker, title, intro, children, sidebar = true }) {
  const { n } = useI18n();
  return (
    <div className="public-content">
      <div className="portal-info-page">
        <header className="portal-page-heading">
          <nav aria-label={n('مسار الصفحة', 'Breadcrumb')}>
            <Link to="/">{n('الرئيسية', 'Home')}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{crumb}</span>
          </nav>
          {kicker && <p className="portal-kicker">{kicker}</p>}
          <h1>{title}</h1>
          {intro && <p>{intro}</p>}
        </header>
        {sidebar ? (
          <div className="portal-info-layout">
            <div>{children}</div>
            <HelpSidebar />
          </div>
        ) : children}
        <PageEnd />
      </div>
    </div>
  );
}

export function PageFeedback() {
  const { tx, cms } = useTx();
  const [vote, setVote] = useState('');
  const feedback = cms.feedback || {};
  return (
    <section className="portal-feedback" aria-label={tx(feedback.question)}>
      <div className="portal-container">
        <p><Info size={20} /> {tx(feedback.question)}</p>
        <div className="portal-feedback-actions">
          <button type="button" className={vote === 'yes' ? 'is-selected' : ''} onClick={() => setVote('yes')}><Smile size={18} /> {tx(feedback.yes)}</button>
          <button type="button" className={vote === 'no' ? 'is-selected' : ''} onClick={() => setVote('no')}><Frown size={18} /> {tx(feedback.no)}</button>
        </div>
        <div className="portal-feedback-response">
          {vote ? <Link to={`/contact?topic=feedback-${vote}`}>{tx(feedback.share)}</Link> : <Link to="/participation">{tx(feedback.help)}</Link>}
        </div>
      </div>
    </section>
  );
}

function Prose({ sections }) {
  const { tx } = useTx();
  return (
    <article className="portal-prose">
      {(sections || []).map((section) => {
        const title = Array.isArray(section) ? section[0] : tx(section.title);
        const body = Array.isArray(section) ? section[1] : section.body;
        return (
          <section key={title}>
            <h2>{title}</h2>
            {Array.isArray(body) ? <ul>{body.map((item) => <li key={tx(item)}>{tx(item)}</li>)}</ul> : <p>{tx(body)}</p>}
          </section>
        );
      })}
    </article>
  );
}

function CmsInfoPage({ pageKey, extra }) {
  const { tx, cms } = useTx();
  const page = cms.pages?.[pageKey] || {};
  return (
    <InfoPage crumb={tx(page.crumb)} kicker={tx(page.kicker)} title={tx(page.title)} intro={tx(page.intro)}>
      <Prose sections={page.sections} />
      {extra}
    </InfoPage>
  );
}

export function AboutPage() { return <CmsInfoPage pageKey="about" />; }
export function HowPage() { return <CmsInfoPage pageKey="how" />; }
export function HelpPage() { return <CmsInfoPage pageKey="help" />; }

export function FaqPage() {
  const { tx, cms } = useTx();
  const page = cms.pages?.faq || {};
  return (
    <InfoPage crumb={tx(page.crumb)} kicker={tx(page.kicker)} title={tx(page.title)} intro={tx(page.intro)}>
      <div className="portal-faq-list">
        {(page.items || []).map((item) => (
          <details key={tx(item.q)} open>
            <summary>{tx(item.q)}</summary>
            <p>{tx(item.a)}</p>
          </details>
        ))}
      </div>
    </InfoPage>
  );
}

export function NewsPage() {
  const { tx, cms, n } = useTx();
  const page = cms.pages?.news || {};
  const { data } = useLoad(() => get('/api/public/blog'), []);
  return (
    <InfoPage crumb={tx(page.crumb)} kicker={tx(page.kicker)} title={tx(page.title)} intro={tx(page.intro)}>
      {!!(data || []).length && (
        <div className="portal-guide-grid" style={{ marginBottom: 24 }}>
          {(data || []).map((item) => (
            <article id={item.slug || item.id} key={item.id}>
              {item.image_path && <img src={item.image_path} alt="" style={{ width: '100%', borderRadius: 12, marginBottom: 12 }} />}
              <h2>{n(item.title_ar, item.title_en)}</h2>
              <p>{n(item.body_ar, item.body_en)}</p>
              <Link className="portal-inline-link" to={`/news/${item.slug || item.id}`}>{n('اقرأ المقال', 'Read the post')}</Link>
            </article>
          ))}
        </div>
      )}
      <div className="portal-guide-grid">
        {(page.items || []).map((item) => {
          const Icon = cmsIcon(PAGE_ICONS, item.icon, BookOpen);
          return (
            <article id={item.id} key={item.id || tx(item.title)}>
              <span className="portal-icon"><Icon /></span>
              <h2>{tx(item.title)}</h2>
              <p>{tx(item.body)}</p>
              <Link className="portal-inline-link" to={item.to || '/'}>{n('اقرأ الدليل', 'Read the guide')}</Link>
            </article>
          );
        })}
      </div>
    </InfoPage>
  );
}

export function GalleryPage() {
  const { tx, cms, n } = useTx();
  const { locale } = useI18n();
  const page = cms.pages?.gallery || {};
  const { data, loading } = useLoad(() => get('/api/public/gallery'), []);
  const [category, setCategory] = useState('all');
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const items = data || [];
  const categories = useMemo(() => {
    const seen = new Map();
    for (const item of items) {
      if (!item.category_id || seen.has(item.category_id)) continue;
      seen.set(item.category_id, { id: item.category_id, name_ar: item.category_name_ar, name_en: item.category_name_en });
    }
    return [...seen.values()];
  }, [items]);
  const slides = category === 'all' ? items : items.filter((item) => item.category_id === category);
  const current = slides[index] || slides[0] || null;

  useEffect(() => { setIndex(0); }, [category]);
  useEffect(() => {
    if (index >= slides.length) setIndex(0);
  }, [index, slides.length]);
  useEffect(() => {
    if (paused || slides.length < 2) return undefined;
    const timer = setInterval(() => setIndex((value) => (value + 1) % slides.length), 5500);
    return () => clearInterval(timer);
  }, [paused, slides.length, category]);
  useEffect(() => {
    function onKey(event) {
      if (slides.length < 2) return;
      const rtl = locale === 'ar';
      if (event.key === 'ArrowRight') setIndex((value) => (value + (rtl ? -1 : 1) + slides.length) % slides.length);
      if (event.key === 'ArrowLeft') setIndex((value) => (value + (rtl ? 1 : -1) + slides.length) % slides.length);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [locale, slides.length]);

  function go(step) {
    if (!slides.length) return;
    setIndex((value) => (value + step + slides.length) % slides.length);
  }

  return (
    <InfoPage
      crumb={tx(page.crumb) || n('معرض الصور', 'Photo gallery')}
      kicker={tx(page.kicker) || n('المركز الإعلامي', 'Media center')}
      title={tx(page.title) || n('معرض الصور', 'Photo gallery')}
      intro={tx(page.intro) || n('صور المنصة والمبادرات.', 'Photos from the platform and initiatives.')}
      sidebar={false}
    >
      {loading ? <p className="muted">{n('جارٍ التحميل…', 'Loading…')}</p> : !items.length ? (
        <p className="muted">{n('لا توجد صور في المعرض بعد.', 'No gallery images yet.')}</p>
      ) : (
        <div className="gallery-showcase">
          <div className="gallery-category-tabs" role="tablist" aria-label={n('فئات المعرض', 'Gallery categories')}>
            <button type="button" role="tab" aria-selected={category === 'all'} className={category === 'all' ? 'active' : ''} onClick={() => setCategory('all')}>{n('الكل', 'All')}</button>
            {categories.map((item) => (
              <button key={item.id} type="button" role="tab" aria-selected={category === item.id} className={category === item.id ? 'active' : ''} onClick={() => setCategory(item.id)}>
                {n(item.name_ar, item.name_en)}
              </button>
            ))}
          </div>
          {current ? (
            <section
              className="gallery-slider"
              aria-roledescription="carousel"
              aria-label={n(current.title_ar, current.title_en)}
              onMouseEnter={() => setPaused(true)}
              onMouseLeave={() => setPaused(false)}
            >
              <div className="gallery-slider-stage">
                {slides.map((item, slideIndex) => (
                  <img
                    key={item.id}
                    src={item.image_path}
                    alt={n(item.title_ar, item.title_en)}
                    className={slideIndex === index ? 'active' : ''}
                  />
                ))}
                {slides.length > 1 && (
                  <>
                    <button className="gallery-slider-nav prev" type="button" aria-label={n('الصورة السابقة', 'Previous image')} onClick={() => go(-1)}><ChevronLeft size={22} /></button>
                    <button className="gallery-slider-nav next" type="button" aria-label={n('الصورة التالية', 'Next image')} onClick={() => go(1)}><ChevronRight size={22} /></button>
                  </>
                )}
              </div>
              <div className="gallery-slider-caption">
                <div>
                  <span className="gallery-category-label">{n(current.category_name_ar, current.category_name_en)}</span>
                  <h2>{n(current.title_ar, current.title_en)}</h2>
                  {n(current.caption_ar, current.caption_en) ? <p>{n(current.caption_ar, current.caption_en)}</p> : null}
                </div>
                <span className="gallery-slider-count">{index + 1} / {slides.length}</span>
              </div>
              {slides.length > 1 && (
                <div className="gallery-slider-dots">
                  {slides.map((item, slideIndex) => (
                    <button key={item.id} type="button" aria-label={n(item.title_ar, item.title_en)} aria-pressed={slideIndex === index} onClick={() => setIndex(slideIndex)} />
                  ))}
                </div>
              )}
              <div className="gallery-slider-thumbs">
                {slides.map((item, slideIndex) => (
                  <button key={item.id} type="button" className={slideIndex === index ? 'active' : ''} onClick={() => setIndex(slideIndex)}>
                    <img src={item.image_path} alt="" />
                  </button>
                ))}
              </div>
            </section>
          ) : (
            <p className="muted">{n('لا توجد صور في هذه الفئة.', 'No images in this category.')}</p>
          )}
        </div>
      )}
    </InfoPage>
  );
}

export function BlogPostPage() {
  const { slug } = useParams();
  const { n, locale } = useI18n();
  const { data, loading } = useLoad(() => get(`/api/public/blog/${slug}`), [slug]);
  if (loading) return <div className="public-content"><p className="muted">{n('جارٍ التحميل…', 'Loading…')}</p></div>;
  if (!data) return <div className="public-content"><p>{n('المقال غير موجود.', 'Post not found.')}</p></div>;
  return (
    <InfoPage crumb={n(data.title_ar, data.title_en)} kicker={n('المدونة', 'Blog')} title={n(data.title_ar, data.title_en)} intro="">
      {data.image_path && <img src={data.image_path} alt="" style={{ width: '100%', borderRadius: 16, marginBottom: 16 }} />}
      <BlogBlocks blocks={data.blocks || []} locale={locale} />
    </InfoPage>
  );
}

export function DataPage() {
  const { tx, cms } = useTx();
  const page = cms.pages?.data || {};
  const icons = [Leaf, BarChart3, ShieldCheck];
  return (
    <InfoPage crumb={tx(page.crumb)} kicker={tx(page.kicker)} title={tx(page.title)} intro={tx(page.intro)}>
      <div className="portal-resource-grid">
        {(page.stats || []).map((stat, i) => {
          const Icon = icons[i] || Leaf;
          return <article key={tx(stat.label)}><Icon size={27} /><b>{stat.value}</b><h2>{tx(stat.label)}</h2></article>;
        })}
      </div>
      <article className="portal-prose">
        <section>
          <h2>{tx(page.sectionTitle)}</h2>
          <p>{tx(page.sectionBody)}</p>
        </section>
      </article>
      <Link className="portal-button portal-button-green" to={page.ctaTo || '/request-demo'}>{tx(page.cta)}</Link>
    </InfoPage>
  );
}

export function OpenDataPage() {
  const { tx, cms } = useTx();
  const page = cms.pages?.openData || {};
  return (
    <InfoPage crumb={tx(page.crumb)} kicker={tx(page.kicker)} title={tx(page.title)} intro={tx(page.intro)}>
      <Prose sections={page.sections} />
      <div className="portal-related-cards">
        {(page.links || []).map((item) => <Link key={item.to} to={item.to}>{tx(item.label)}</Link>)}
      </div>
    </InfoPage>
  );
}

export function AccessibilityPage() { return <CmsInfoPage pageKey="accessibility" />; }
export function CharterPage() { return <CmsInfoPage pageKey="charter" />; }
export function CookiePage() { return <CmsInfoPage pageKey="cookies" />; }
export function ServiceLevelPage() { return <CmsInfoPage pageKey="serviceLevel" />; }
export function MobileAppsPage() { return <CmsInfoPage pageKey="mobileApps" />; }
export function ParticipationPage() { return <CmsInfoPage pageKey="participation" />; }

export function ImportantLinksPage() {
  const { tx, cms } = useTx();
  const page = cms.pages?.importantLinks || {};
  return (
    <InfoPage crumb={tx(page.crumb)} kicker={tx(page.kicker)} title={tx(page.title)} intro={tx(page.intro)}>
      <div className="portal-directory">
        {(page.items || []).map((item) => (
          <div key={tx(item.label)}>
            {item.href ? <a href={item.href}>{tx(item.label)}</a> : <span>{tx(item.label)}</span>}
            {!item.href && <span className="portal-pending-status"><ExternalLink size={16} />{tx(page.pending)}</span>}
          </div>
        ))}
        <Link to="/client-charter">{tx(cms.pages?.charter?.crumb)}</Link>
      </div>
    </InfoPage>
  );
}

export function SitemapPage() {
  const { tx, cms } = useTx();
  const page = cms.pages?.sitemap || {};
  return (
    <InfoPage crumb={tx(page.crumb)} kicker={tx(page.kicker)} title={tx(page.title)} intro={tx(page.intro)}>
      <nav className="portal-sitemap">
        {(cms.sitePages || []).map((item) => <Link key={item.to} to={item.to}><FileText size={17} />{tx(item.label)}</Link>)}
        <Link to="/rss"><FileText size={17} />RSS</Link>
      </nav>
    </InfoPage>
  );
}

export function RssPage() {
  const { tx, cms } = useTx();
  const page = cms.pages?.rss || {};
  return (
    <InfoPage crumb={tx(page.crumb)} kicker={tx(page.kicker)} title={tx(page.title)} intro={tx(page.intro)} sidebar={false}>
      <div className="grid">
        {(cms.pages?.news?.items || []).map((item) => <Link className="card" key={item.id} to={item.to}>{tx(item.title)}</Link>)}
      </div>
    </InfoPage>
  );
}

function withPlaceholders(text) {
  return String(text).split(/(\[[^\]]+\])/g).map((part, i) => (
    part.startsWith('[') && part.endsWith(']') ? <mark key={i}>{part}</mark> : <span key={i}>{part}</span>
  ));
}

function LegalDoc({ kind }) {
  const { n, locale } = useI18n();
  const { cms } = useTx();
  const doc = cms.legal?.[kind]?.[locale] || LEGAL_DRAFTS[kind][locale];
  return (
    <div className="public-content">
      <article className="legal-doc">
        <div className="legal-banner" role="note">
          <AlertTriangle size={20} />
          <div>
            <b>{n('مسودة بانتظار المراجعة القانونية', 'Draft pending legal review')}</b>
            <p>{n('هذا النص مُعد من واقع ما تطبقه المنصة فعلاً، ولم يُعتمد بعد. الحقول المظللة تُستكمل من الجهة المشغّلة، ويلزم مراجعة النص كاملاً من مستشار قانوني مرخص في المملكة قبل الاعتماد عليه.', 'This text is written from what the platform actually does and is not yet approved. Highlighted fields are for the operator to complete, and the full text must be reviewed by a lawyer licensed in the Kingdom before it is relied on.')}</p>
          </div>
        </div>
        <h1>{doc.title}</h1>
        <p className="legal-version">{withPlaceholders(doc.version)}</p>
        <nav className="legal-toc" aria-label={n('المحتويات', 'Contents')}>
          <p>{n('المحتويات', 'Contents')}</p>
          <ol>
            {doc.sections.map((section) => <li key={section.id}><a href={`#${section.id}`}>{section.title}</a></li>)}
          </ol>
        </nav>
        {doc.sections.map((section, i) => (
          <section key={section.id} id={section.id}>
            <h2><span dir="ltr">{i + 1}.</span>{section.title}</h2>
            {(section.paragraphs || []).map((p) => <p key={p}>{withPlaceholders(p)}</p>)}
            {section.bullets && <ul>{section.bullets.map((item) => <li key={item}>{withPlaceholders(item)}</li>)}</ul>}
          </section>
        ))}
      </article>
    </div>
  );
}

export function PrivacyPage() { return <LegalDoc kind="privacy" />; }
export function TermsPage() { return <LegalDoc kind="terms" />; }

export function InboxForm({ kind, title, intro, notes, compact = false }) {
  const { n } = useI18n();
  const [form, setForm] = useState({ name: '', organization: '', email: '', phone: '', message: '', consent: false });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  async function send(e) {
    e.preventDefault();
    if (!form.consent) return;
    setError('');
    try {
      await post('/api/public/inbox', { ...form, message: form.message || (kind === 'demo' ? 'Walkthrough request' : form.message), kind, subject: title || kind });
      setMsg(n('تم استلام طلبك. يمكن لفريقنا الرد باستخدام بيانات التواصل التي قدّمتها.', 'Your request has been received. Our team can reply using the contact details you provided.'));
    } catch {
      setError(n('تعذّر إرسال الطلب. يرجى المحاولة مجددًا.', 'We could not send your request. Please try again.'));
    }
  }
  const formEl = (
    <form className={compact ? 'portal-demo-page' : 'portal-form-card'} onSubmit={send}>
      {!compact && <h2>{n('أرسل طلبك', 'Send your request')}</h2>}
      {!compact && <p>{n('الحقول المطلوبة موضّحة في النموذج.', 'Complete the required fields below.')}</p>}
      {msg && <div className="okbox">{msg}</div>}
      {error && <div className="alert">{error}</div>}
      {!msg && (
        <>
          <Field label={`${n('الاسم', 'Name')} *`}><input name="name" required minLength={2} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label={`${n('المنظمة', 'Organization')} *`}><input name="organization" required value={form.organization} onChange={(e) => setForm({ ...form, organization: e.target.value })} /></Field>
          <Field label={`${n('البريد الإلكتروني', 'Email')} *`}><input name="email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          <Field label={n('الجوال', 'Mobile')}><input name="phone" data-validate="phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
          <Field label={`${kind === 'demo' ? n('المتطلبات', 'Requirements') : `${n('كيف يمكننا مساعدتك؟', 'How can we help you?')} *`}`}><textarea required={kind !== 'demo'} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></Field>
          <label className="consent"><input name="consent" type="checkbox" required checked={form.consent} onChange={(e) => setForm({ ...form, consent: e.target.checked })} /> {n('أوافق على أن يتواصل معي فريق الأثر الأخضر بخصوص هذا الطلب.', 'I agree to be contacted about this request.')}</label>
          <button className="btn">{kind === 'demo' ? n('اطلب عرضاً توضيحياً', 'Book a Walkthrough') : n('إرسال الطلب', 'Send request')}</button>
        </>
      )}
    </form>
  );
  if (compact) return formEl;
  return (
    <div className="public-content">
      <div className="portal-info-page">
        <header className="portal-page-heading">
          <nav><Link to="/">{n('الرئيسية', 'Home')}</Link><span>/</span><span>{title}</span></nav>
          <p className="portal-kicker">{title}</p>
          <h1>{intro?.[0] || title}</h1>
          {intro?.[1] && <p>{intro[1]}</p>}
        </header>
        <div className="portal-enquiry-layout">
          <article className="portal-prose">
            {(notes || []).map(([h, p]) => <section key={h}><h2>{h}</h2><p>{p}</p></section>)}
            <div className="portal-enquiry-note">
              <ShieldCheck size={22} />
              <p>{n('لا ترسل كلمات المرور أو رموز التحقق أو البيانات الشخصية الحساسة.', 'Do not send passwords, verification codes or sensitive personal data.')}</p>
            </div>
            <Link className="portal-inline-link" to="/privacy">{n('كيف نتعامل مع بياناتك', 'How we handle your information')}</Link>
          </article>
          {formEl}
        </div>
        <PageEnd />
      </div>
    </div>
  );
}

function CmsFormPage({ formKey, kind }) {
  const { tx, cms } = useTx();
  const form = cms.forms?.[formKey] || {};
  return (
    <InboxForm
      kind={kind}
      title={tx(form.title)}
      intro={[tx(form.heading), tx(form.intro)]}
      notes={(form.notes || []).map((note) => [tx(note.title), tx(note.body)])}
    />
  );
}

export function ContactPage() { return <CmsFormPage formKey="contact" kind="contact" />; }
export function ComplaintsPage() { return <CmsFormPage formKey="complaint" kind="complaint" />; }
export function ReportConcernPage() { return <CmsFormPage formKey="concern" kind="concern" />; }
export function SignLanguagePage() { return <CmsFormPage formKey="signLanguage" kind="sign-language" />; }

export function DemoPage() {
  const { tx, cms } = useTx();
  const page = cms.pages?.demo || {};
  return (
    <div className="public-content">
      <div className="portal-demo-page">
        <h1>{tx(page.title)}</h1>
        <p>{tx(page.intro)}</p>
        <InboxForm kind="demo" compact />
      </div>
    </div>
  );
}

const SIGNUP_ORG_TYPES = [
  ['government', 'جهة حكومية', 'Government'],
  ['private', 'قطاع خاص', 'Private'],
  ['nonprofit', 'غير ربحية', 'Non-profit'],
  ['university', 'جامعة', 'University'],
  ['other', 'أخرى', 'Other']
];

function signupPlanLabel(plan, locale, n) {
  const name = locale === 'ar' ? plan.name_ar : (plan.name_en || plan.name_ar);
  const price = Number(plan.price_sar || 0).toLocaleString(locale === 'ar' ? 'ar-SA' : 'en-US');
  const interval = plan.billing === 'monthly' ? n('شهري', 'Monthly') : n('سنوي', 'Annual');
  const trial = Number(plan.trial_days) ? ` · ${n('ابدأ تجربة مجانية', 'Start free trial')}` : '';
  return `${name} — ${price} SAR / ${interval}${trial}`;
}

function tAwaiting(n) {
  return n(
    'حسابك قيد مراجعة مسؤول المنصة. ستصلك رسالة عند الاعتماد أو إذا احتجنا معلومات إضافية.',
    'Your organisation account is waiting for platform review. You will receive an email when it is approved or if more information is needed.'
  );
}

export function SignupPage() {
  const { n, locale } = useI18n();
  const [params] = useSearchParams();
  const { data } = useLoad(() => get('/api/public/bootstrap'), []);
  const plans = data?.plans || [];
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    plan_id: params.get('plan') || '',
    org_name: '',
    org_type: '',
    sector: '',
    first_name: '',
    last_name: '',
    email: '',
    password: '',
    confirm: '',
    consent: false,
    signature_name: '',
    signature_data: '',
    submitted: false
  });
  useEffect(() => {
    if (!form.plan_id && plans[0]?.id) setForm((prev) => ({ ...prev, plan_id: params.get('plan') || plans[0].id }));
  }, [plans, form.plan_id, params]);
  function set(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }
  function revealFormMessage() {
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
  }
  useEffect(() => {
    if (form.submitted || error) revealFormMessage();
  }, [form.submitted, error]);
  function fillSampleData() {
    const stamp = String(Date.now()).slice(-8);
    const password = 'SampleOrg@2030';
    setError('');
    setForm((prev) => ({
      ...prev,
      plan_id: prev.plan_id || params.get('plan') || plans[0]?.id || '',
      org_name: locale === 'ar' ? 'جمعية الواحة الخضراء' : 'Green Oasis Association',
      org_type: 'nonprofit',
      sector: locale === 'ar' ? 'التشجير' : 'Afforestation',
      first_name: locale === 'ar' ? 'نورة' : 'Noura',
      last_name: locale === 'ar' ? 'العتيبي' : 'Alotaibi',
      email: `sample.org.${stamp}@greenimpact.sa`,
      password,
      confirm: password,
      consent: true
    }));
  }
  async function submit(e) {
    e.preventDefault();
    setError('');
    if (!form.plan_id) return setError(n('اختر باقة.', 'Choose a plan.'));
    if (!form.org_name.trim() || !form.org_type) return setError(n('أكمل بيانات المنظمة.', 'Complete the organisation details.'));
    if (!form.first_name.trim() || !form.last_name.trim()) return setError(n('أدخل الاسم الأول واسم العائلة.', 'Enter first and last name.'));
    if (form.password.length < 10) return setError(n('كلمة المرور يجب ألا تقل عن 10 أحرف.', 'Password must be at least 10 characters.'));
    if (form.password !== form.confirm) return setError(n('كلمتا المرور غير متطابقتين.', 'Passwords do not match.'));
    if (!form.consent) return setError(n('يلزم الموافقة على الشروط.', 'Please accept the terms.'));
    if (!form.signature_name.trim() || !form.signature_data) return setError(n('يلزم التوقيع قبل إرسال الطلب.', 'A signature is required before the application can be sent.'));
    setBusy(true);
    try {
      await post('/api/auth/register', { ...form, locale });
      setForm((prev) => ({ ...prev, submitted: true }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  if (form.submitted) {
    return (
      <div className="public-content">
        <div className="signup-success">
          <div className="signup-success-visual">
            <img src="/media/afforestation/park.jpg" alt="" />
            <div className="signup-success-bubbles" aria-hidden="true">
              <span /><span /><span /><span /><span /><span />
            </div>
            <div className="signup-success-badge">
              <Check size={28} />
            </div>
          </div>
          <div className="signup-success-body">
            <p className="signup-success-kicker">{n('طلب الحساب', 'Account request')}</p>
            <h1>{n('تم استلام طلب الحساب', 'Account request received')}</h1>
            <p className="lead">{tAwaiting(n)}</p>
            <ol className="signup-success-steps">
              <li className="done"><span>1</span>{n('تم إرسال الطلب', 'Request submitted')}</li>
              <li className="current"><span>2</span>{n('مراجعة مسؤول المنصة', 'Platform review')}</li>
              <li><span>3</span>{n('رسالة الاعتماد وتسجيل الدخول', 'Approval email and sign-in')}</li>
            </ol>
            <div className="signup-success-actions">
              <Link className="btn" to="/login">{n('تسجيل الدخول', 'Sign in')}</Link>
              <Link className="btn secondary" to="/">{n('العودة للرئيسية', 'Back to home')}</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="public-content">
      <div className="portal-signup-page">
        <h1>{n('إنشاء حساب مؤسستك', "Create your organization's account")}</h1>
        <p className="lead">{n('أنشئ حسابك وابدأ بإدارة مشاريعك وقياس أثرها خلال دقائق', 'Create your account and start managing your projects and measuring their impact in minutes')}</p>
        {error && (
          <div className="signup-notice" role="alert">
            <div className="signup-notice-icon"><AlertTriangle size={20} /></div>
            <div className="signup-notice-copy">
              <b>{/already registered/i.test(error)
                ? n('هذا البريد مسجّل مسبقاً', 'This email is already registered')
                : n('تعذر إكمال الطلب', 'The request could not be completed')}</b>
              <p>{/already registered/i.test(error)
                ? n('يوجد حساب مرتبط بهذا البريد. سجّل الدخول أو أعد تعيين كلمة المرور للمتابعة.', 'An account already uses this email. Sign in, or reset the password to continue.')
                : error}</p>
              {/already registered/i.test(error) && (
                <div className="signup-notice-actions">
                  <Link className="btn" to="/login">{n('تسجيل الدخول', 'Sign in')}</Link>
                  <Link className="btn secondary" to="/forgot-password">{n('نسيت كلمة المرور؟', 'Forgot password?')}</Link>
                </div>
              )}
            </div>
          </div>
        )}
        <form className="portal-signup-form" onSubmit={submit}>
          <div className="portal-signup-demo">
            <button type="button" className="btn secondary" onClick={fillSampleData}>
              {n('تعبئة بيانات تجريبية', 'Fill sample data')}
            </button>
          </div>
          <Field label={`${n('الباقة المختارة', 'Selected plan')} *`}>
            <select value={form.plan_id} onChange={(e) => set('plan_id', e.target.value)} required>
              <option value="">{n('اختر باقة', 'Choose a plan')}</option>
              {plans.map((plan) => <option key={plan.id} value={plan.id}>{signupPlanLabel(plan, locale, n)}</option>)}
            </select>
          </Field>
          <div className="portal-signup-grid">
            <Field label={`${n('المنظمة', 'Organization')} *`}>
              <input name="org_name" value={form.org_name} onChange={(e) => set('org_name', e.target.value)} required minLength={2} />
            </Field>
            <Field label={`${n('نوع المنظمة', 'Organization type')} *`}>
              <select value={form.org_type} onChange={(e) => set('org_type', e.target.value)} required>
                <option value="">{n('اختر النوع', 'Choose a type')}</option>
                {SIGNUP_ORG_TYPES.map(([value, ar, en]) => <option key={value} value={value}>{n(ar, en)}</option>)}
              </select>
            </Field>
          </div>
          <Field label={n('القطاع', 'Sector')}>
            <input value={form.sector} onChange={(e) => set('sector', e.target.value)} />
          </Field>
          <div className="portal-signup-grid">
            <Field label={`${n('الاسم الأول', 'First name')} *`}>
              <input name="first_name" autoComplete="given-name" value={form.first_name} onChange={(e) => set('first_name', e.target.value)} required minLength={2} />
            </Field>
            <Field label={`${n('اسم العائلة', 'Last name')} *`}>
              <input name="last_name" autoComplete="family-name" value={form.last_name} onChange={(e) => set('last_name', e.target.value)} required minLength={2} />
            </Field>
          </div>
          <Field label={`${n('البريد الإلكتروني', 'Email')} *`}>
            <input name="email" type="email" dir="ltr" autoComplete="username" value={form.email} onChange={(e) => set('email', e.target.value)} required />
          </Field>
          <div className="portal-signup-grid">
            <Field label={`${n('كلمة المرور الجديدة', 'New password')} *`}>
              <PasswordInput name="password" minLength={10} autoComplete="new-password" value={form.password} onChange={(e) => set('password', e.target.value)} required />
            </Field>
            <Field label={`${n('تأكيد كلمة المرور', 'Confirm password')} *`}>
              <PasswordInput name="confirm" minLength={10} autoComplete="new-password" value={form.confirm} onChange={(e) => set('confirm', e.target.value)} required />
            </Field>
          </div>
          <p className="portal-signup-hint">{n('كلمة المرور 10 أحرف على الأقل', 'Password must be at least 10 characters')}</p>
          <Field label={`${n('اسم الموقّع', 'Signer name')} *`}>
            <input value={form.signature_name} onChange={(e) => set('signature_name', e.target.value)} required />
          </Field>
          <SignaturePad value={form.signature_data} onChange={(signature_data) => set('signature_data', signature_data)} />
          <label className="portal-signup-check">
            <input name="consent" type="checkbox" required checked={form.consent} onChange={(e) => set('consent', e.target.checked)} />
            <span>{n('أوافق على شروط الاستخدام وسياسة الخصوصية الخاصة بالمنصة.', 'I agree to the platform Terms of Use and Privacy Policy.')}</span>
          </label>
          <button className="btn" disabled={busy}>{busy ? n('جارٍ إنشاء الحساب…', 'Creating account…') : n('إنشاء حساب', 'Create account')}</button>
        </form>
        <p className="portal-signup-foot">{n('لديك حساب بالفعل؟', 'Already have an account?')} <Link to="/login">{n('تسجيل الدخول', 'Sign in')}</Link></p>
      </div>
    </div>
  );
}

export function SignupCompletePage() {
  const { n, locale } = useI18n();
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const { data, error, loading } = useLoad(() => (token ? get(`/api/public/org-info/${token}`) : Promise.reject(new Error('Missing token'))), [token]);
  const [form, setForm] = useState({ response: '', phone: '', city: '', cr_number: '' });
  const [done, setDone] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setSubmitError('');
    if (!form.response.trim()) return setSubmitError(n('أدخل المعلومات المطلوبة.', 'Enter the requested information.'));
    setBusy(true);
    try {
      await post(`/api/public/org-info/${token}`, { ...form, locale });
      setDone(true);
      window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    } catch (err) {
      setSubmitError(err.message);
      window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="public-content">
      <div className="portal-signup-page">
        <h1>{n('استكمال معلومات الحساب', 'Complete account information')}</h1>
        {loading ? null : error ? <div className="alert">{error}</div> : done ? (
          <p className="lead">{n('تم إرسال المعلومات. سيعاود مسؤول المنصة مراجعة الطلب.', 'Your information was sent. A platform administrator will review the request again.')}</p>
        ) : (
          <>
            <p className="lead">{n(data.name_ar, data.name_en)}</p>
            <div className="org-chat public-org-chat">
              <div className="org-chat-thread">
                {(data.messages || []).length ? (data.messages || []).map((msg) => (
                  <article key={msg.id} className={`org-chat-msg ${msg.kind === 'info_response' || msg.actor_role === 'org' ? 'org' : 'admin'}`}>
                    <header>
                      <b>{msg.kind === 'info_response' || msg.actor_role === 'org' ? n('جهتك', 'Your organisation') : n('مسؤول المنصة', 'Platform administrator')}</b>
                      <span>{msg.created_at ? new Date(msg.created_at).toLocaleString(locale === 'en' ? 'en-GB' : 'ar-SA', { dateStyle: 'medium', timeStyle: 'short' }) : ''}</span>
                    </header>
                    <p>{msg.message || data.info_request}</p>
                  </article>
                )) : <div className="alert">{data.info_request}</div>}
              </div>
            </div>
            {submitError && <div className="alert">{submitError}</div>}
            <form className="portal-signup-form" onSubmit={submit}>
              <Field label={`${n('ردك', 'Your reply')} *`}>
                <textarea value={form.response} onChange={(e) => setForm({ ...form, response: e.target.value })} required />
              </Field>
              <div className="portal-signup-grid">
                <Field label={n('الجوال', 'Phone')}><input name="phone" data-validate="phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
                <Field label={n('المدينة', 'City')}><input name="city" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></Field>
              </div>
              <Field label={n('السجل التجاري', 'CR number')}><input name="cr_number" data-validate="cr" inputMode="numeric" maxLength={10} value={form.cr_number} onChange={(e) => setForm({ ...form, cr_number: e.target.value })} /></Field>
              <button className="btn" disabled={busy}>{n('إرسال المعلومات', 'Submit information')}</button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

function catalogLines(value) {
  return String(value || '').split(/\n+/).map((item) => item.trim()).filter(Boolean);
}

function planHighlights(plan, locale, n) {
  const managed = catalogLines(locale === 'ar' ? plan.highlights_ar : (plan.highlights_en || plan.highlights_ar));
  if (managed.length) return managed;
  const items = [];
  if (plan.max_projects == null) items.push(n('المشاريع (غير محدودة)', 'Projects (unlimited)'));
  else items.push(n(`المشاريع (${plan.max_projects})`, `Projects (${plan.max_projects})`));
  if (plan.max_users == null) items.push(n('المستخدمون (غير محدود)', 'Users (unlimited)'));
  else items.push(n(`المستخدمون (${plan.max_users})`, `Users (${plan.max_users})`));
  return items;
}

export function PlansPage() {
  const { n, locale } = useI18n();
  const { tx, cms } = useTx();
  const { data } = useLoad(() => get('/api/public/bootstrap'), []);
  return (
    <div className="public-content portal-plans-page">
      <header className="portal-plans-heading">
        <h1>{tx(cms.pages?.plans?.title)}</h1>
        <p>{tx(cms.pages?.plans?.intro)}</p>
      </header>
      <div className="portal-plans-grid">
        {(data?.plans || []).map((p) => {
          const featured = Boolean(p.featured);
          const period = p.billing === 'monthly' ? n('شهري', 'Monthly') : n('سنوي', 'Annual');
          const blurb = locale === 'ar' ? (p.summary_ar || '') : (p.summary_en || p.summary_ar || '');
          const cta = locale === 'ar' ? (p.cta_ar || 'ابدأ تجربة مجانية') : (p.cta_en || p.cta_ar || 'Start Free Trial');
          const items = planHighlights(p, locale, n);
          return (
            <article className={`portal-plan-card ${featured ? 'featured' : ''}`} key={p.id}>
              {featured && <span className="portal-plan-featured">{n('الأكثر طلباً', 'Most popular')}</span>}
              <header>
                <h2>{locale === 'ar' ? p.name_ar : (p.name_en || p.name_ar)}</h2>
                <span className="portal-plan-interval">{period}</span>
              </header>
              <div className="portal-plan-price">
                <b>{Number(p.price_sar || 0).toLocaleString()}</b>
                <span>SAR</span>
              </div>
              {blurb && <p>{blurb}</p>}
              <ul>{items.map((item) => <li key={item}><Check size={14} />{item}</li>)}</ul>
              <Link className={`portal-plan-cta ${featured ? 'featured' : ''}`} to={`/signup?plan=${p.id}`}>{cta}</Link>
            </article>
          );
        })}
      </div>
      <p className="portal-plans-demo"><Link to="/request-demo">{tx(cms.pages?.plans?.demo)} →</Link></p>
    </div>
  );
}

export function ServicesPage() {
  const { n, locale } = useI18n();
  const { tx, cms } = useTx();
  const { data } = useLoad(() => get('/api/public/bootstrap'), []);
  const tones = {
    sroi: { tone: 'sroi', Icon: Sparkles },
    esg: { tone: 'esg', Icon: Leaf },
    training: { tone: 'training', Icon: GraduationCap }
  };
  return (
    <div className="public-content portal-services-page">
      <header className="portal-services-heading">
        <h1>{tx(cms.pages?.services?.title)}</h1>
        <p>{tx(cms.pages?.services?.intro)}</p>
      </header>
      <div className="portal-services-grid">
        {(data?.services || []).map((s) => {
          const style = tones[s.category] || tones.sroi;
          const Icon = style.Icon;
          const title = locale === 'ar' ? s.name_ar : s.name_en;
          const summary = locale === 'ar' ? s.summary_ar : (s.summary_en || s.summary_ar);
          const category = locale === 'ar' ? (s.category_ar || s.category) : (s.category_en || s.category_ar || s.category);
          return (
            <Link className={`portal-service-tile ${style.tone}`} to="/login" key={s.id}>
              <Icon size={36} />
              <div>
                {category && <div className="portal-service-kicker">{category}</div>}
                <h2>{title}</h2>
                {summary && <p>{summary}</p>}
                <b>{n('طلب خدمة ←', 'Request Service ←')}</b>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function providerSectorText(provider, n) {
  if (provider.sectors?.length) return provider.sectors.map((sector) => n(sector.name_ar, sector.name_en)).join(' · ');
  return n(provider.sectors_ar, provider.sectors_en) || '—';
}

export function ProvidersPage() {
  const { n, t } = useI18n();
  const { tx, cms } = useTx();
  const [params, setParams] = useSearchParams();
  const sector = params.get('sector') || '';
  const { data, loading, error } = useLoad(() => get('/api/public/providers'), []);
  const [view, setView] = useState('grid');
  const allRows = data || [];
  const matchedRows = allRows.filter((provider) => !sector || (provider.sector_codes || []).includes(sector) || (provider.sectors || []).some((item) => item.code === sector || item.id === sector));
  const rows = matchedRows.length || !sector ? matchedRows : allRows;
  const selectedCategory = SECTOR_CATALOGUE.find((item) => item.code === sector);
  function changeSector(next) {
    setParams(next ? { sector: next } : {}, { replace: true });
  }
  function changeView(next) {
    setView(next);
  }
  return (
    <div className="public-content">
      <header className="providers-live-head">
        <div>
          <h1>{tx(cms.pages?.providers?.title)}</h1>
          <p>{tx(cms.pages?.providers?.intro)}</p>
        </div>
        <Link className="provider-gold" to="/providers/join">{tx(cms.pages?.providers?.cta)}</Link>
      </header>
      <div className="providers-live-toolbar">
        <div className="provider-category-filter">
          <span className="muted small">{t('category')}</span>
          <div className="provider-category-chips" role="group" aria-label={t('category')}>
            <button type="button" className={!sector ? 'active' : ''} onClick={() => changeSector('')}>{t('allSectors')}</button>
            {SECTOR_CATALOGUE.map((item) => (
              <button type="button" key={item.code} className={sector === item.code ? 'active' : ''} onClick={() => changeSector(item.code)}>
                {n(item.nameAr, item.nameEn)}
              </button>
            ))}
          </div>
        </div>
        <ViewToggle view={view} onChange={changeView} />
      </div>
      {loading ? (
        null
      ) : error ? (
        <p className="provider-empty">{error}</p>
      ) : !allRows.length ? (
        <p className="provider-empty">{tx(cms.pages?.providers?.empty)}</p>
      ) : (
        <>
          {sector && !matchedRows.length && (
            <div className="provider-empty" style={{ marginBottom: 16 }}>
              <p>{n(`لا يوجد مزوّدون معتمدون في ${selectedCategory?.nameAr || 'هذا القطاع'} بعد. تظهر أدناه كل المنشآت المعتمدة.`, `No verified providers in ${selectedCategory?.nameEn || 'this category'} yet. All verified providers are shown below.`)}</p>
              <button type="button" className="btn secondary" onClick={() => changeSector('')}>{t('allSectors')}</button>
            </div>
          )}
          {view === 'list' ? (
        <div className="card table-wrap">
          <table>
            <thead><tr><th>{t('name')}</th><th>{t('category')}</th><th>{t('city')}</th><th>{t('status')}</th><th>{t('actions')}</th></tr></thead>
            <tbody>
              {rows.map((provider) => (
                <tr key={provider.id}>
                  <td><Link to={`/providers/${provider.id}`}>{n(provider.name_ar, provider.name_en)}</Link></td>
                  <td>{providerSectorText(provider, n)}</td>
                  <td>{provider.city || '—'}</td>
                  <td><Status value={provider.verification_status} /></td>
                  <td><Link className="btn secondary" to={`/providers/${provider.id}`}>{t('viewDetail')}</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-3">
          {rows.map((provider) => (
            <Link className="card lift" key={provider.id} to={`/providers/${provider.id}`}>
              <h3>{n(provider.name_ar, provider.name_en)}</h3>
              <p className="muted">{provider.city || '—'}</p>
              <p className="muted small">{t('category')}: {providerSectorText(provider, n)}</p>
              <Status value={provider.verification_status} />
            </Link>
          ))}
        </div>
          )}
        </>
      )}
    </div>
  );
}

export function PublicProviderDetailPage() {
  const { id } = useParams();
  const { n, t } = useI18n();
  const { data, loading, error } = useLoad(() => get(`/api/public/providers/${id}`), [id]);
  if (loading) return <div className="public-content" />;
  if (error || !data) return <div className="public-content"><p className="muted">{error || t('empty')}</p></div>;
  return (
    <div className="public-content">
      <p className="muted"><Link to="/providers">{n('مزوّدو الخدمة المعتمدون', 'Verified service providers')}</Link></p>
      <h1>{n(data.name_ar, data.name_en)}</h1>
      <div className="card">
        <div className="detail-grid">
          <div><span className="muted small">{t('category')}</span><b>{providerSectorText(data, n)}</b></div>
          <div><span className="muted small">{t('city')}</span><b>{data.city || '—'}</b></div>
          <div><span className="muted small">{t('crNumber')}</span><b>{data.cr_number || '—'}</b></div>
          <div><span className="muted small">{t('status')}</span><Status value={data.verification_status} /></div>
          <div><span className="muted small">{t('regionsServe')}</span><b>{data.nationwide ? t('nationwide') : (n(data.regions_ar, data.regions_en) || '—')}</b></div>
        </div>
        {(data.bio_ar || data.bio_en) && <p style={{ marginTop: 16 }}>{n(data.bio_ar, data.bio_en)}</p>}
      </div>
    </div>
  );
}

function MarketplaceBackdrop() {
  const hub = { x: 470, y: 215 };
  const nodes = [
    { x: 205, y: 120 }, { x: 330, y: 70 }, { x: 430, y: 45 }, { x: 360, y: 145 },
    { x: 410, y: 175 }, { x: 270, y: 215 }, { x: 255, y: 285 }, { x: 300, y: 325 },
    { x: 340, y: 360 }, { x: 330, y: 395 }, { x: 440, y: 370 }, { x: 620, y: 175 }
  ];
  return (
    <div className="market-backdrop" aria-hidden>
      <svg viewBox="0 0 800 420" preserveAspectRatio="xMidYMid slice">
        {nodes.map((n, i) => {
          const cx = (n.x + hub.x) / 2 + (i % 2 ? 30 : -30);
          const cy = (n.y + hub.y) / 2 - 40;
          return <path key={`p${i}`} d={`M ${n.x} ${n.y} Q ${cx} ${cy} ${hub.x} ${hub.y}`} fill="none" stroke={i % 3 === 0 ? '#cda24b' : '#4ade80'} strokeWidth="1.4" />;
        })}
        {nodes.map((n, i) => <circle key={`n${i}`} cx={n.x} cy={n.y} r="3.5" fill="#86efac" />)}
        <circle cx={hub.x} cy={hub.y} r="18" fill="rgba(205,162,75,.2)" />
        <circle cx={hub.x} cy={hub.y} r="6" fill="#cda24b" />
      </svg>
      <div className="shade" />
    </div>
  );
}

export function MarketplacePage() {
  const { n } = useI18n();
  const { tx, cms } = useTx();
  const market = cms.marketplace || {};
  const { data } = useLoad(() => get('/api/public/tenders'), []);
  const projects = useLoad(() => get('/api/public/projects'), []);
  const tenders = data || [];
  const orgSteps = (market.orgSteps || []).map((step) => [tx(step.title), tx(step.body)]);
  const providerSteps = (market.providerSteps || []).map((step) => [tx(step.title), tx(step.body)]);
  const guarantees = (market.guarantees || []).map((item) => [cmsIcon(PAGE_ICONS, item.icon, ClipboardList), tx(item.title), tx(item.body)]);
  return (
    <div className="public-content market-page">
      <section className="market-hero">
        <MarketplaceBackdrop />
        <div className="market-hero-copy">
          <p className="eyebrow">{tx(market.kicker)}</p>
          <h1>{tx(market.title)}</h1>
          <p>{tx(market.intro)}</p>
          <div className="market-hero-actions">
            {tenders.length > 0 ? (
              <>
                <a className="market-gold" href="#open">{tx(market.browse)} · {n(`${tenders.length} منافسة مفتوحة`, `${tenders.length} open tenders`)}</a>
                <Link className="market-ghost" to="/signup">{tx(market.publish)}</Link>
              </>
            ) : (
              <Link className="market-gold" to="/signup">{tx(market.firstPublish)}</Link>
            )}
            <Link className="market-ghost" to="/providers/join">{tx(market.register)}</Link>
          </div>
        </div>
      </section>
      <section className="market-how">
        <h2>{tx(market.howTitle)}</h2>
        <div className="market-how-grid">
          {[[Landmark, tx(market.orgTitle), orgSteps], [Building2, tx(market.providerTitle), providerSteps]].map(([Icon, title, steps]) => (
            <div className="market-how-card" key={title}>
              <h3><Icon size={20} />{title}</h3>
              <ol>
                {steps.map(([stepTitle, desc], i) => (
                  <li key={stepTitle}><span className="market-step">{i + 1}</span><div><b>{stepTitle}</b><p>{desc}</p></div></li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </section>
      <section className="market-open">
        <div className="market-open-head">
          <h2>{n('المشاريع', 'Projects')}</h2>
          <Link to="/projects">{n('عرض الكل', 'View all')}</Link>
        </div>
        {!(projects.data || []).length ? <p className="muted">{n('تظهر المشاريع هنا بعد اعتماد مسؤول المنصة.', 'Projects appear here after the platform admin approves them.')}</p> : (
          <div className="grid grid-3">
            {(projects.data || []).slice(0, 6).map((project) => (
              <Link className="card lift" key={project.id} to={`/projects/${project.id}`}>
                <h3>{n(project.name_ar, project.name_en)}</h3>
                <p className="muted">{n(project.program_ar, project.program_en) || '—'} · {n(project.org_ar, project.org_en)}</p>
                <Status value={project.status} />
              </Link>
            ))}
          </div>
        )}
      </section>
      <section className="market-open" id="open">
        <div className="market-open-head">
          <h2>{tx(market.openTitle)}</h2>
          <span className="market-open-count">{n(`${tenders.length} منافسة مفتوحة`, `${tenders.length} open tenders`)}</span>
        </div>
        {tenders.length === 0 ? (
          <div className="market-empty">
            <FileSignature size={40} />
            <p>{tx(market.emptyTitle)}</p>
            <div className="market-empty-grid">
              <div>
                <Landmark size={20} />
                <p>{tx(market.emptyOrg)}</p>
                <Link to="/signup">{tx(market.firstPublish)}</Link>
              </div>
              <div>
                <Building2 size={20} />
                <p>{tx(market.emptyProvider)}</p>
                <Link to="/providers/join">{tx(market.register)}</Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-2">
            {tenders.map((t) => (
              <Link className="card lift" to={`/marketplace/${t.id}`} key={t.id}>
                <div className="between"><h3>{n(t.title_ar, t.title_en)}</h3><Status value={t.status} /></div>
                <p className="muted">{n(t.org_ar, t.org_en)} · {money(t.budget_sar)} · {t.deadline}</p>
              </Link>
            ))}
          </div>
        )}
      </section>
      <section className="market-guarantee">
        <h2>{tx(market.guaranteesTitle)}</h2>
        <ul>
          {guarantees.map(([Icon, title, desc]) => (
            <li key={title}><Icon size={20} /><div><h3>{title}</h3><p>{desc}</p></div></li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export function PublicProjectsPage() {
  const { n, t } = useI18n();
  const { data } = useLoad(() => get('/api/public/projects'), []);
  return (
    <div className="public-content">
      <h1>{t('publicProjects')}</h1>
      <p className="muted">{n('تظهر هنا المشاريع بعد اعتماد مسؤول المنصة.', 'Projects appear here after the platform admin approves them.')}</p>
      {!(data || []).length ? <p className="muted">{t('empty')}</p> : (
        <div className="grid grid-3">
          {(data || []).map((project) => (
            <Link className="card lift" key={project.id} to={`/projects/${project.id}`}>
              {project.status === 'completed' && project.cover_image && <img className="public-project-cover" src={project.cover_image} alt="" />}
              <h3>{n(project.name_ar, project.name_en)}</h3>
              <p className="muted">{n(project.program_ar, project.program_en) || '—'} · {n(project.org_ar, project.org_en)} · {project.city || '—'}</p>
              <p className="muted">{t('price')}: {money(project.tender_budget_sar ?? project.budget_sar)} · {t('bidDeadline')}: {publicDay(project.bid_deadline || project.end_date)} · {t('bidCount')}: {project.bid_count || 0}</p>
              {project.volunteer_open && <p className="muted">{t('publicVolunteers')}: {t('volunteersNeeded')} {project.volunteer_needed || 0} · {t('volunteerInterestCount')} {project.volunteer_interest_count || 0}</p>}
              <Status value={project.status} />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function publicDay(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value).slice(0, 10);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function PublicProjectDetailPage() {
  const { id } = useParams();
  const { n, t } = useI18n();
  const { user } = useAuth();
  const { data } = useLoad(() => get(`/api/public/projects/${id}`), [id]);
  if (!data) return <div className="public-content" />;
  const bidPath = data.tender_id ? `/provider/opportunities/${data.tender_id}` : `/projects/${id}`;
  const bidTo = !user ? `/login?next=${encodeURIComponent(bidPath)}` : user.role === 'provider' && data.tender_id ? bidPath : `/login?next=${encodeURIComponent(bidPath)}`;
  return (
    <div className="public-content">
      <p className="muted"><Link to="/projects">{t('publicProjects')}</Link></p>
      <h1>{n(data.name_ar, data.name_en)}</h1>
      <p>{n(data.summary_ar, data.summary_en)}</p>
      <div className="card">
        <div className="snap-grid">
          <div><span className="muted small">{t('program')}</span><b>{n(data.program_ar, data.program_en) || '—'}</b></div>
          <div><span className="muted small">{t('organisation')}</span><b>{n(data.org_ar, data.org_en) || '—'}</b></div>
          <div><span className="muted small">{t('projectCode')}</span><b dir="ltr">{data.code || '—'}</b></div>
          <div><span className="muted small">{t('projectType')}</span><b>{n(data.project_type_ar, data.project_type_en) || data.project_type || '—'}</b></div>
          <div><span className="muted small">{t('region')}</span><b>{n(data.region_ar, data.region_en) || '—'}</b></div>
          <div><span className="muted small">{t('city')}</span><b>{data.city || '—'}</b></div>
          <div><span className="muted small">{t('price')}</span><b>{money(data.tender_budget_sar ?? data.budget_sar)}</b></div>
          <div><span className="muted small">{t('bidCount')}</span><b>{data.bid_count || 0}</b></div>
          <div><span className="muted small">{t('startDate')}</span><b dir="ltr">{publicDay(data.start_date)}</b></div>
          <div><span className="muted small">{t('endDate')}</span><b dir="ltr">{publicDay(data.end_date)}</b></div>
          <div><span className="muted small">{t('bidDeadline')}</span><b dir="ltr">{publicDay(data.bid_deadline || data.end_date)}</b></div>
          <div><span className="muted small">{t('status')}</span><b><Status value={data.status === 'completed' ? 'completed' : data.tender_status === 'awarded' ? 'awarded' : data.status} /></b></div>
        </div>
        {data.strategic_objective && <p style={{ marginTop: 16 }}><span className="muted small">{t('strategicObjective')}</span><br /><b>{data.strategic_objective}</b></p>}
        {(data.impact_dimensions || []).length > 0 && <p className="muted">{(data.impact_dimensions || []).map((item) => n(item.name_ar, item.name_en) || item).join(' · ')}</p>}
        <ProjectKpiList kpis={data.kpis || []} />
        {data.bidding_open && (
          <div className="row" style={{ marginTop: 16 }}>
            <Link className="btn" to={bidTo}>{t('bidNow')}</Link>
            {!user && <span className="muted">{t('loginToBid')}</span>}
          </div>
        )}
        {!data.bidding_open && data.tender_status === 'awarded' && data.status !== 'completed' && (
          <p className="muted" style={{ marginTop: 16 }}>{t('biddingClosedAwarded')}</p>
        )}
        {data.volunteer_open && data.volunteer_opportunity_id && (
          <div className="card" style={{ marginTop: 16, background: '#f7faf8' }}>
            <h3>{n(data.volunteer_title_ar, data.volunteer_title_en) || t('publicVolunteers')}</h3>
            <p className="muted">{t('volunteerMeaning')}</p>
            <p className="muted">{t('volunteersNeeded')}: {data.volunteer_needed || 0} · {t('volunteerInterestCount')}: {data.volunteer_interest_count || 0}</p>
            <div className="row" style={{ marginTop: 12 }}>
              <Link className="btn" to={`/volunteers/${data.volunteer_opportunity_id}`}>{t('volunteerNow')}</Link>
            </div>
          </div>
        )}
        {!data.volunteer_open && data.status === 'completed' && (
          <p className="muted" style={{ marginTop: 16 }}>{t('volunteerClosed')}</p>
        )}
      </div>
      {data.status === 'completed' && (
        <div className="card" style={{ marginTop: 16 }}>
          <h2>{t('projectPhotos')}</h2>
          {!(data.images || []).length ? <p className="muted">{t('empty')}</p> : (
            <div className="public-project-gallery">
              {(data.images || []).map((image) => (
                <figure key={image.id}>
                  <a href={image.file_path} target="_blank" rel="noreferrer"><img src={image.file_path} alt={image.title || ''} /></a>
                  <figcaption>{image.title}</figcaption>
                </figure>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function TenderPublic() {
  const { id } = useParams();
  const { n } = useI18n();
  const { data } = useLoad(() => get(`/api/public/tenders/${id}`), [id]);
  const [form, setForm] = useState({ org_name: '', contact_name: '', email: '', phone: '', experience: '' });
  const [msg, setMsg] = useState('');
  if (!data) return <div className="public-content" />;
  async function send(e) {
    e.preventDefault();
    await post(`/api/public/tenders/${id}/interest`, form);
    setMsg(n('تم تسجيل الاهتمام. ستصلك دعوة خاصة عند القبول.', 'Interest registered. A private invitation follows if accepted.'));
  }
  return (
    <div className="public-content">
      <h1>{n(data.title_ar, data.title_en)}</h1>
      <div className="card">
        <p>{n('نطاق مجمّد لحظة الطرح', 'Scope frozen at posting')}</p>
        <div className="snap-grid">
          <div><span className="muted small">{n('المشروع', 'Project')}</span><b>{data.snapshot?.name_ar || data.snapshot?.project || '—'}</b></div>
          <div><span className="muted small">{n('الميزانية', 'Budget')}</span><b>{money(data.snapshot?.budget_sar || data.budget_sar)}</b></div>
          <div><span className="muted small">{n('المدينة', 'City')}</span><b>{data.snapshot?.city || '—'}</b></div>
          <div><span className="muted small">{n('الموعد', 'Deadline')}</span><b>{data.deadline}</b></div>
        </div>
      </div>
      <TenderKpiList kpis={data.kpis || []} />
      <form className="card" onSubmit={send} style={{ marginTop: 16 }}>
        <h3>{n('أبدِ اهتمامك', 'Register interest')}</h3>
        {msg && <div className="okbox">{msg}</div>}
        <Field label={n('اسم الجهة', 'Organisation')}><input name="org_name" value={form.org_name} onChange={(e) => setForm({ ...form, org_name: e.target.value })} required /></Field>
        <Field label={n('جهة الاتصال', 'Contact')}><input name="contact_name" value={form.contact_name} onChange={(e) => setForm({ ...form, contact_name: e.target.value })} required minLength={2} /></Field>
        <Field label="Email"><input name="email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></Field>
        <Field label={n('الخبرة', 'Experience')}><textarea value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} /></Field>
        <button className="btn">{n('إرسال', 'Submit')}</button>
      </form>
    </div>
  );
}

export function InvitePage() {
  const { token } = useParams();
  const { n } = useI18n();
  const { data, error } = useLoad(() => get(`/api/public/invite/${token}`), [token]);
  const [form, setForm] = useState(emptyBidPack());
  useEffect(() => {
    if (data?.tender?.kpis) setForm((prev) => ({ ...prev, kpi_answers: emptyKpiAnswers(data.tender.kpis, prev.kpi_answers || []) }));
  }, [data?.tender?.id]);
  const [msg, setMsg] = useState('');
  const [sendError, setSendError] = useState('');
  if (error) return <div className="public-content">{error}</div>;
  if (!data) return <div className="public-content" />;
  async function send(e) {
    e.preventDefault();
    setSendError('');
    if (kpiSelectionError(data.tender.kpis, form)) {
      setSendError(n('اختر مؤشر أداء واحداً على الأقل يمكنك تقديمه.', 'Select at least one KPI you can provide.'));
      return;
    }
    try {
      await post(`/api/public/invite/${token}/bid`, bidPackFormData(form));
      setMsg(n('تم تقديم العرض. الرابط لم يعد يقبل عرضاً آخر.', 'Bid submitted. This invitation cannot accept another bid.'));
    } catch (err) {
      setSendError(err.message);
    }
  }
  return (
    <div className="public-content">
      <h1>{n(data.tender.title_ar, data.tender.title_en)}</h1>
      <TenderKpiList kpis={data.tender.kpis || []} />
      <form className="card" onSubmit={send} style={{ marginTop: 16 }}>
        {msg && <div className="okbox">{msg}</div>}
        {sendError && <div className="alert">{sendError}</div>}
        <BidPackFields pack={form} setPack={setForm} profile={data.provider_profile} kpis={data.tender.kpis || []} />
        <button className="btn">{n('تقديم العرض', 'Submit bid')}</button>
      </form>
    </div>
  );
}

const SECTOR_COPY = {
  afforestation: { tagAr: 'أشجار تُحصى وأراضٍ تُستعاد', tagEn: 'Trees counted, land restored', sumAr: 'مشاريع التشجير وإعادة تأهيل الأراضي المتدهورة ورصدها: خطة زراعة لكل مشروع يُحسب أثرها الكربوني والمائي آلياً، ومتابعة المزروع فعلياً مقابل المخطط.', sumEn: 'Afforestation and degraded-land rehabilitation projects and their monitoring: a planting plan per project with carbon and water impact computed automatically, and trees actually planted tracked against plan.' },
  water: { tagAr: 'كل لتر يُقاس', tagEn: 'Every litre measured', sumAr: 'مشاريع ترشيد الاستهلاك، وإعادة استخدام المياه المعالجة، وكفاءة الري، ومعالجة التسرب في المباني والشبكات.', sumEn: 'Projects for consumption efficiency, treated-water reuse, irrigation efficiency and leak reduction.' },
  agriculture: { tagAr: 'من المزرعة إلى المائدة', tagEn: 'From farm to table', sumAr: 'خفض الفاقد والهدر وتمكين صغار المزارعين.', sumEn: 'Reducing loss and waste and enabling smallholders.' },
  waste: { tagAr: 'أقل إلى المرادم، أكثر إلى الدورة', tagEn: 'Less to landfill, more back into use', sumAr: 'الفرز من المصدر والتدوير وتحويل النفايات عن المرادم.', sumEn: 'Source sorting, recycling and landfill diversion.' },
  climate: { tagAr: 'انبعاثات أقل بأرقام موثقة', tagEn: 'Lower emissions, documented figures', sumAr: 'كفاءة الطاقة والطاقة المتجددة وخفض الانبعاثات.', sumEn: 'Energy efficiency, renewables and emissions reduction.' },
  community: { tagAr: 'أثر يُروى بالأرقام', tagEn: 'Impact told in numbers', sumAr: 'المستفيدون والتدريب والتطوع وجودة الحياة.', sumEn: 'Beneficiaries, training, volunteering and quality of life.' },
  economy: { tagAr: 'قيمة كل ريال يُنفق', tagEn: 'The value of every riyal spent', sumAr: 'الوفورات والفرص والقيمة المتولدة ودراسات SROI.', sumEn: 'Savings, opportunities, value created and SROI studies.' },
  roads: { tagAr: 'تشجير يلتزم بالكود', tagEn: 'Planting aligned with the code', sumAr: 'تشجير جوانب الطرق وتثبيت الميول وفق كود الطرق.', sumEn: 'Roadside planting and slope cover aligned with the highway code.' },
  tourism: { tagAr: 'زيارة تحفظ المكان', tagEn: 'A visit that protects the place', sumAr: 'رحلات ومواقع طبيعية وتراثية تُدار باستدامة.', sumEn: 'Sustainably managed nature and heritage visits.' }
};

export function SectorsPage() {
  const { n, locale } = useI18n();
  const { tx, cms } = useTx();
  const sectors = cms.sectors || {};
  return (
    <div className="public-content">
      <header className="sectors-live-head">
        <p className="eyebrow">{tx(sectors.kicker)}</p>
        <h1>{tx(sectors.title)}</h1>
        <p>{tx(sectors.intro)}</p>
      </header>
      <div className="sectors-live-grid">
        {SECTOR_CATALOGUE.map((s) => {
          const Icon = sectorIcons[s.icon] || Trees;
          const head = s.headlines[0];
          return (
            <Link className="sector-live-card" to={`/sectors/${s.code}`} key={s.code}>
              <div className="sector-live-top">
                <span className="sector-live-icon"><Icon size={20} /></span>
                <div>
                  <h3>{n(s.nameAr, s.nameEn)}</h3>
                  <div className="tag">{n(s.tagAr, s.tagEn)}</div>
                </div>
              </div>
              <div className="sector-live-body">
                {head ? (
                  <>
                    <p className="sector-live-kicker">{n('المستهدف الوطني', 'National target')}</p>
                    <p className="sector-live-value">{n(head.valueAr, head.valueEn)}</p>
                    <p>{n(head.labelAr, head.labelEn)}</p>
                    {head.fromEn && <p className="sector-live-from">{n(head.fromAr, head.fromEn)}</p>}
                    {s.headlines[1] && <p className="sector-live-second"><b>{n(s.headlines[1].valueAr, s.headlines[1].valueEn)}</b> {n(s.headlines[1].labelAr, s.headlines[1].labelEn)}</p>}
                  </>
                ) : (
                  <>
                    <p className="sector-live-kicker">{n('يُقاس بـ', 'Measured by')}</p>
                    {(locale === 'ar' ? s.measuredAr : s.measuredEn).map((item) => <p key={item}>{item}</p>)}
                  </>
                )}
              </div>
              <div className="sector-live-foot">
                <span>{indicatorsLabel(s.indicators, locale)}</span>
                <b>{n('مؤشرات القطاع', 'Sector indicators')} <ArrowLeft size={14} className="sector-chevron" /></b>
              </div>
            </Link>
          );
        })}
      </div>
      <p className="sectors-live-note">{tx(sectors.note)}</p>
    </div>
  );
}

export function SectorDetail() {
  const { code } = useParams();
  const { n } = useI18n();
  const { data, error } = useLoad(() => get(`/api/public/sectors/${code}`), [code]);
  if (error) return <div className="public-content">{error}</div>;
  if (!data) return <div className="public-content" />;
  const copy = SECTOR_COPY[code] || {};
  return (
    <div className="public-content">
      <p className="muted"><Link to="/sectors">{n('كل القطاعات', 'All sectors')}</Link> / {n(data.sector.name_ar, data.sector.name_en)}</p>
      <p className="portal-kicker">{n(copy.tagAr, copy.tagEn)}</p>
      <h1>{n(data.sector.name_ar, data.sector.name_en)}</h1>
      <p className="muted">{n(copy.sumAr || data.sector.summary_ar, copy.sumEn || data.sector.summary_en)}</p>
      <div className="card" style={{ margin: '18px 0' }}>
        <div className="muted small">{n('المستهدف الوطني', 'National target')}</div>
        <b>{n(data.sector.national_target_ar, data.sector.national_target_en)}</b>
      </div>
      <h2>{n(`المؤشرات · ${data.indicators.length} مؤشرات`, `Indicators · ${data.indicators.length} indicators`)}</h2>
      <p className="muted">{n('تُستورد هذه المؤشرات إلى قاموس الجهة بنقرة، ثم تُربط بالمشاريع وتُقاس بأدلة.', 'These indicators are imported into an organization’s dictionary in one click, then linked to projects and measured with evidence.')}</p>
      <div className="card table-wrap">
        <table>
          <thead><tr><th>{n('المؤشر', 'Indicator')}</th><th>{n('المستوى', 'Level')}</th><th>{n('الوحدة', 'Unit')}</th><th>{n('الوطني: الأساس ← 2030', 'National: baseline → 2030')}</th></tr></thead>
          <tbody>{data.indicators.map((i) => <tr key={i.id}><td>{n(i.name_ar, i.name_en)}<div className="small muted">{i.code}</div></td><td>{i.level}</td><td>{i.unit}</td><td>{i.baseline || '—'} ← {i.target_2030 || '—'}</td></tr>)}</tbody>
        </table>
      </div>
      <p className="muted">{n('الأرقام الوطنية للمقارنة فقط.', 'National figures are for comparison only.')}</p>
      {code === 'afforestation' && (
        <div className="row" style={{ flexWrap: 'wrap', marginTop: 16 }}>
          <Link className="btn secondary" to="/afforestation">{n('التقدم الوطني والخريطة', 'National progress and map')}</Link>
          <Link className="btn secondary" to="/afforestation/plants">{n('الموسوعة النباتية', 'Plant encyclopedia')}</Link>
          <Link className="btn secondary" to="/afforestation/selector">{n('مرشّح الأنواع', 'Species selector')}</Link>
          <Link className="btn secondary" to="/afforestation/calculator">{n('حاسبة الكربون والمياه', 'Carbon and water calculator')}</Link>
        </div>
      )}
    </div>
  );
}

function AfforestTabs({ current }) {
  const { n } = useI18n();
  const tabs = [
    ['/afforestation', n('نظرة عامة', 'Overview')],
    ['/afforestation/plants', n('الموسوعة النباتية', 'Plant encyclopedia')],
    ['/afforestation/selector', n('مرشّح الأنواع', 'Species selector')],
    ['/afforestation/calculator', n('حاسبة الأثر', 'Impact calculator')]
  ];
  return <nav className="afforest-tabs">{tabs.map(([to, label]) => <Link key={to} className={current === to ? 'active' : ''} to={to}>{label}</Link>)}</nav>;
}

function compact(value, locale) {
  return new Intl.NumberFormat(locale === 'ar' ? 'ar-SA' : 'en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(value);
}

export function AfforestationPage() {
  const { n, locale } = useI18n();
  const { tx, cms } = useTx();
  const page = cms.afforestation || {};
  const c = (value) => compact(value, locale);
  const points = useMemo(() => ([
    { lat: 21.368, lng: 40.284, title: n('معاً لتشجير السعودية: الهدا', 'Together to Green Saudi: Al-Hada'), lines: [n('الطائف · الغابات الجبلية', 'Taif · Mountain forests'), c(5000)], weight: 5000 },
    { lat: 16.889, lng: 42.551, title: n('زراعة 100 مليون شجرة مانجروف', '100 million mangroves'), lines: [n('جازان · البيئات الساحلية والمانجروف', 'Jazan · Coastal and mangrove'), c(100e6)], weight: 100e6 },
    { lat: 24.713, lng: 46.675, title: n('مشروع الرياض الخضراء', 'Green Riyadh'), lines: [n('الرياض · التشجير الحضري', 'Riyadh · Urban greening'), c(7.5e6)], weight: 7.5e6 },
    { lat: 24.86, lng: 46.62, title: n('متنزه الملك سلمان البري', 'King Salman Safari Park'), lines: [n('الرياض · التشجير الحضري', 'Riyadh · Urban greening'), c(1e6)], weight: 1e6 },
    { lat: 18.22, lng: 42.51, title: n('زراعة 45 مليون شجرة في التضاريس الجبلية', '45 million trees in mountain terrain'), lines: [n('عسير · الغابات الجبلية', 'Asir · Mountain forests'), c(45e6)], weight: 45e6 },
    { lat: 26.43, lng: 50.1, title: n('مليونا شجرة على جوانب الطرق السريعة', 'Two million trees along highways'), lines: [n('الشرقية · الأحزمة الخضراء ومصدات الرياح', 'Eastern Province · Green belts and windbreaks'), c(2e6)], weight: 2e6 }
  ]), [locale]);
  const progress = [
    [n(`أشجار 2030 (${c(215e6)})`, `2030 trees (${c(215e6)})`), (159e6 / 215e6) * 100, false],
    [n(`هكتارات 2030 (${c(2.5e6)})`, `2030 hectares (${c(2.5e6)})`), (1e6 / 2.5e6) * 100, false],
    [n(`أشجار 2100 (${c(10e9)})`, `2100 trees (${c(10e9)})`), (159e6 / 10e9) * 100, true]
  ];
  return (
    <div className="public-content afforest-page">
      <AfforestTabs current="/afforestation" />
      <section className="afforest-hero">
        <img src={page.image || '/media/afforestation/hero-home.jpg'} alt="" />
        <div className="shade" />
        <div className="copy">
          <p className="afforest-eyebrow">{tx(page.kicker)}</p>
          <h1>{tx(page.title)}</h1>
          <p>{tx(page.intro)}</p>
          <div className="row" style={{ marginTop: 22 }}>
            <Link className="btn gold-btn" to="/afforestation/selector">{tx(page.primaryCta)}</Link>
            <Link className="btn secondary" to="/afforestation/calculator" style={{ color: 'white', borderColor: 'rgba(255,255,255,.4)' }}>{tx(page.secondaryCta)}</Link>
          </div>
        </div>
      </section>
      <section className="card afforest-initiative">
        <p className="portal-kicker">{tx(page.initiativeKicker)}</p>
        <h2>{tx(page.initiativeTitle)}</h2>
        <p className="muted">{tx(page.initiativeBody)}</p>
        <Link className="afforest-text-link" to="/initiatives/green-muzahimiyah">{tx(page.initiativeCta)}</Link>
      </section>
      <section className="afforest-national">
        <div className="between"><h2>{tx(page.progressTitle)}</h2><span className="small muted">{tx(page.progressSource)}</span></div>
        <div className="grid grid-4 afforest-kpis">
          {[[c(159e6), n('شجرة مزروعة حتى 2025', 'trees planted by 2025'), false], [c(1e6), n('هكتار أُعيد تأهيله', 'hectares rehabilitated'), false], [c(215e6), n('مستهدف الأشجار 2030', '2030 tree target'), true], [c(278e6), n('طن CO₂ خفض مستهدف سنوياً', 'tonnes CO₂ annual reduction target'), true]].map(([v, l, gold]) => (
            <div className="card kpi" key={l}><b className={gold ? 'gold' : ''}>{v}</b><span className="muted">{l}</span></div>
          ))}
        </div>
        <div className="grid grid-2 afforest-charts">
          <div className="card">
            {progress.map(([label, pct, gold]) => (
              <div className="progress-row" key={label}><div className="between"><b>{label}</b><span dir="ltr">{pct < 10 ? pct.toFixed(1) : Math.round(pct)}%</span></div><div className="progress"><span className={gold ? 'gold' : ''} style={{ width: `${Math.max(pct, 1.2)}%` }} /></div></div>
            ))}
          </div>
          <div className="card">
            <h3>{n('مسار الإنجاز السنوي (تراكمي)', 'Annual progress (cumulative)')}</h3>
            <div className="bar-chart" dir="ltr">
              {[[2021, 1e6], [2022, 20e6], [2023, 44e6], [2024, 123e6], [2025, 159e6]].map(([year, trees]) => (
                <div className="col" key={year}><span className="small">{c(trees)}</span><div className="bar" style={{ height: `${Math.round((trees / 159e6) * 100)}%` }} /><span className="small muted">{year}</span></div>
              ))}
            </div>
          </div>
        </div>
        <h3 className="afforest-map-title">{n('خريطة المبادرات الوطنية', 'National initiatives map')}</h3>
        <p className="small muted">{n('مواقع تقريبية للمبادرات القائمة، وحجم الدائرة يعكس عدد الأشجار.', 'Approximate locations of existing initiatives; circle size reflects the number of trees.')}</p>
        <SaudiMap points={points} />
      </section>
      <section className="afforest-tools">
        <h2 className="center-head">{tx(page.toolsTitle)}</h2>
        <div className="grid grid-4">
          <Link className="card lift" to="/afforestation/plants"><BookOpen color="#1b8354" /><h3>{n('الموسوعة النباتية', 'Plant encyclopedia')}</h3><p className="muted">{n('أنواع محلية ومستوردة بالملوحة والحرارة والنمو وبيئات الاستزراع، ولكل بطاقة مرجع صفحتها في الدليل.', 'Native and imported species with salinity, temperature, growth and planting environments, each citing its page in the guide.')}</p></Link>
          <Link className="card lift" to="/afforestation/selector"><Target color="#1b8354" /><h3>{n('مرشّح الأنواع', 'Species selector')}</h3><p className="muted">{n('أدخل المنطقة والبيئة والملوحة ومصدر المياه، واحصل على الأنواع الملائمة بدرجة تطابق وأسباب.', 'Enter region, environment, salinity and water source, and get suitable species with a match score and reasons.')}</p></Link>
          <Link className="card lift" to="/afforestation/calculator"><Calculator color="#1b8354" /><h3>{n('حاسبة الأثر', 'Impact calculator')}</h3><p className="muted">{n('احتجاز الكربون والاحتياج المائي ومعدل البقاء المتوقع، بمعاملات معلنة قابلة للمعايرة.', 'Carbon sequestration, water demand and expected survival, with published, calibratable coefficients.')}</p></Link>
          <Link className="card lift" to="/login"><ClipboardList color="#1b8354" /><h3>{n('خطة التشجير في المشروع', 'Project planting plan')}</h3><p className="muted">{n('سطور زراعة لكل مشروع بأثر محسوب آلياً، وتقدّم ميداني، وربط مباشر بمؤشر عدد الأشجار.', 'Planting lines per project with computed impact, field progress, and a direct link to the tree-count indicator.')}</p></Link>
        </div>
      </section>
      <section className="card afforest-why">
        <h2>{tx(page.whyTitle)}</h2>
        <div className="grid grid-3">
          <div className="afforest-why-item"><FileSearch size={20} /><div><h3>{n('المحتوى موجود لكنه حبيس', 'The content exists but is locked')}</h3><p className="muted">{n('972 صفحة بيانات نباتية و168 صفحة خطط تنفيذية غير قابلة للبحث أو الحساب في صيغتها الأصلية.', '972 pages of plant data and 168 pages of implementation plans, not searchable or computable in their original form.')}</p></div></div>
          <div className="afforest-why-item"><ListChecks size={20} /><div><h3>{n('الأثر يُحسب ولا يُكتب', 'Impact is computed, not typed')}</h3><p className="muted">{n('نموذج المشاريع التقليدي يطلب الأثر البيئي نصاً حراً. هنا يُحسب من النوع والبيئة والمنطقة والعدد.', 'Traditional project forms ask for environmental impact as free text. Here it is computed from species, environment, region and count.')}</p></div></div>
          <div className="afforest-why-item"><ShieldCheck size={20} /><div><h3>{n('جاهز للتحقق', 'Ready for verification')}</h3><p className="muted">{n('المزروع فعلياً يُسجَّل مقابل المخطط، والأثر يرتبط بالمؤشرات والأدلة وتقارير الأثر في المنصة.', 'Trees actually planted are recorded against the plan, and impact links to indicators, evidence and impact reports.')}</p></div></div>
        </div>
      </section>
      <section className="afforest-field">
        <h2>{tx(page.fieldTitle)}</h2>
        <div className="grid grid-3">
          {(page.field || []).map((item) => (
            <figure className="card field-card" key={tx(item.title)}><img src={item.image} alt={tx(item.title)} /><figcaption><h3>{tx(item.title)}</h3><p className="muted">{tx(item.body)}</p></figcaption></figure>
          ))}
        </div>
      </section>
      <section className="afforest-cta">
        <h2>{tx(page.ctaTitle)}</h2>
        <p>{tx(page.ctaBody)}</p>
        <div className="row" style={{ justifyContent: 'center', marginTop: 16 }}>
          <Link className="btn gold-btn" to="/signup">{n('ابدأ تجربة مجانية', 'Start a free trial')}</Link>
          <Link className="btn secondary" to="/login" style={{ color: 'white', borderColor: 'rgba(255,255,255,.4)' }}>{n('لديّ حساب', 'I have an account')}</Link>
        </div>
      </section>
    </div>
  );
}

export function PlantsPage() {
  const { n } = useI18n();
  const [q, setQ] = useState('');
  const [origin, setOrigin] = useState('');
  const { data } = useLoad(() => get(`/api/public/plants?q=${encodeURIComponent(q)}${origin ? `&origin=${origin}` : ''}`), [q, origin]);
  return (
    <div className="public-content">
      <AfforestTabs current="/afforestation/plants" />
      <h1>{n('الموسوعة النباتية', 'Plant encyclopedia')}</h1>
      <p className="muted">{n('بيانات مستخرجة من دليل النباتات المحلية (788 صفحة) ودليل النباتات المستوردة (184 صفحة)، وكل بطاقة تحمل مرجع صفحتها.', 'Data extracted from the Native Plants Guide (788 pages) and the Imported Plants Guide (184 pages); every card cites its page.')}</p>
      <div className="row" style={{ margin: '16px 0', flexWrap: 'wrap' }}>
        <input className="search" placeholder={n('بحث بالاسم أو الاستخدام', 'Search by name or use')} value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={origin} onChange={(e) => setOrigin(e.target.value)}>
          <option value="">{n('الكل', 'All')}</option>
          <option value="native">{n('محلي', 'Native')}</option>
          <option value="imported">{n('مستورد', 'Imported')}</option>
        </select>
      </div>
      <p className="muted">{n(`${(data || []).length} من 15 نوعاً`, `${(data || []).length} of 15 species`)}</p>
      <div className="grid grid-3">
        {(data || []).map((p) => (
          <div className="card plant-card" key={p.id}>
            <span className="badge">{p.origin === 'native' ? n('محلي', 'Native') : n('مستورد', 'Imported')}</span>
            <h3>{n(p.name_ar, p.name_en)}</h3>
            <div className="muted"><i>{p.scientific}</i></div>
            <p className="small">{p.uses_ar}</p>
            <div className="small muted">{n('الملوحة', 'Salinity')}: {p.salinity_ppm} ppm · {p.growth} · {p.source}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SelectorPage() {
  const { n } = useI18n();
  const [form, setForm] = useState({ habitat: 'urban', salinity: 4000, irrigation: 'low' });
  const [rows, setRows] = useState([]);
  async function run(e) {
    e.preventDefault();
    setRows(await post('/api/public/selector', form));
  }
  return (
    <div className="public-content">
      <AfforestTabs current="/afforestation/selector" />
      <h1>{n('ما الشجرة المناسبة لموقعك؟', 'Which tree suits your site?')}</h1>
      <p className="muted">{n('يطابق المرشّح مدخلاتك مع بيئات الدليل الاسترشادي وبيانات تحمّل الملوحة والجفاف، ويرتب النتائج بدرجة تطابق مع الأسباب.', 'The selector matches your inputs against the guidance manual environments and the salinity and drought data, ranking results by match score with reasons.')}</p>
      <form className="card" onSubmit={run}>
        <div className="grid grid-3">
          <Field label={n('البيئة المستهدفة', 'Target environment')}><select value={form.habitat} onChange={(e) => setForm({ ...form, habitat: e.target.value })}>
            {[['urban', n('التشجير الحضري', 'Urban greening')], ['sand', n('مناطق زحف الرمال', 'Sand encroachment areas')], ['coastal', n('البيئات الساحلية والمانجروف', 'Coastal and mangrove')], ['wadi', n('الأودية والروضات والفياض', 'Wadis and rawdahs')], ['sabkha', n('السبخات الملحية', 'Saline flats (sabkha)')], ['mountain', n('الغابات الجبلية', 'Mountain forests')], ['greenbelt', n('الأحزمة الخضراء ومصدات الرياح', 'Green belts and windbreaks')]].map(([v, l]) => <option value={v} key={v}>{l}</option>)}
          </select></Field>
          <Field label={n('ملوحة التربة أو المياه', 'Soil or water salinity')}><input type="number" value={form.salinity} onChange={(e) => setForm({ ...form, salinity: e.target.value })} /></Field>
          <Field label={n('مصدر المياه', 'Water source')}><select value={form.irrigation} onChange={(e) => setForm({ ...form, irrigation: e.target.value })}><option value="low">{n('ري منخفض', 'Low irrigation')}</option><option value="rainfed">{n('بدون ري (بعلي)', 'Rain-fed (no irrigation)')}</option></select></Field>
        </div>
        <button className="btn"><Filter size={16} />{n('اعرض الأنواع الملائمة', 'Show suitable species')}</button>
      </form>
      <p className="small muted">{n('قواعد معلنة: البيئة +3، المنطقة +2، الملوحة +2 (−2 إن لم يتحملها)، البعلي +1، احتياج مائي منخفض +1، سريع النمو +1، محلي +1.', 'Published rules: environment +3, region +2, salinity +2 (−2 if not tolerated), rain-fed +1, low water need +1, fast growth +1, native +1.')}</p>
      <div className="grid" style={{ marginTop: 16 }}>{rows.map((p) => <div className="card between" key={p.id}><div><b>{n(p.name_ar, p.name_en)}</b><div className="muted small">{(p.reasons || []).join(', ')}</div></div><span className="badge">{p.score}</span></div>)}</div>
    </div>
  );
}

export function CalculatorPage() {
  const { n } = useI18n();
  const plants = useLoad(() => get('/api/public/plants'), []);
  const [form, setForm] = useState({ plant_id: 'plt_01', quantity: 10000 });
  const [result, setResult] = useState(null);
  async function run(e) { e.preventDefault(); setResult(await post('/api/public/calculator', form)); }
  return (
    <div className="public-content">
      <AfforestTabs current="/afforestation/calculator" />
      <h1>{n('كم يحتجز مشروعك من الكربون، وكم يستهلك من المياه؟', 'How much carbon will your project capture, and how much water will it use?')}</h1>
      <p className="muted">{n('الكربون وفق فئة النمو (منهجية IPCC Tier-1 مبسطة)، والمياه وفق التبخر-نتح الإقليمي ET₀ × معامل المحصول Kc، مع معدل بقاء متوقع لكل بيئة.', 'Carbon by growth class (simplified IPCC Tier-1), water by regional reference evapotranspiration ET₀ × crop coefficient Kc, with expected survival per environment.')}</p>
      <form className="card" onSubmit={run}>
        <Field label={n('النوع النباتي', 'Species')}><select value={form.plant_id} onChange={(e) => setForm({ ...form, plant_id: e.target.value })}>{(plants.data || []).map((p) => <option value={p.id} key={p.id}>{n(p.name_ar, p.name_en)} ({p.scientific})</option>)}</select></Field>
        <Field label={n('عدد الأشجار', 'Number of trees')}><input type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} /></Field>
        <button className="btn"><Calculator size={16} />{n('احسب الأثر', 'Calculate impact')}</button>
      </form>
      {result && <div className="grid grid-3" style={{ marginTop: 16 }}>
        <div className="card stat"><b>{result.carbon_tco2e_year}</b><span>tCO₂e / year</span></div>
        <div className="card stat"><b>{result.water_m3_year}</b><span>m³ / year</span></div>
        <div className="card stat"><b>{result.expected_survival_pct}%</b><span>{n('بقاء متوقع', 'Expected survival')}</span></div>
      </div>}
    </div>
  );
}

export function MuzahimiyahPage() {
  const { locale } = useI18n();
  const { tx, cms } = useTx();
  const page = cms.muzahimiyah || {};
  const ar = locale === 'ar';
  const text = (value) => tx(value);
  const copy = (arabic, english) => tx(bi(arabic, english));
  const icons = { environment: Leaf, community: Users, smart: Layers };
  const format = (n) => new Intl.NumberFormat(ar ? 'ar-SA' : 'en').format(n);
  return (
    <div className="public-content">
      <article className="gm-page">
        <nav className="gm-breadcrumb" aria-label={copy('مسار الصفحة', 'Breadcrumb')}>
          <Link to="/">{copy('الرئيسية', 'Home')}</Link>
          <span aria-hidden>/</span>
          <span aria-current="page">{tx(page.crumb)}</span>
        </nav>
        <header className="gm-hero">
          <div>
            <p className="gm-eyebrow"><span className="gm-status-dot" aria-hidden />{tx(page.kicker)}</p>
            <h1>{tx(page.title)}<br /><span>{tx(page.titleAccent)}</span></h1>
            <p className="gm-lead">{tx(page.lead)}</p>
            <p className="gm-intro">{tx(page.intro)}</p>
            <div className="gm-actions">
              <a className="portal-button portal-button-green" href="#initiative-tracks">{tx(page.explore)}</a>
              <a className="portal-button portal-button-outline" href={page.pdfHref} download>
                <Download size={17} />{tx(page.pdfLabel)}
              </a>
            </div>
            <p className="gm-location"><MapPin size={16} />{tx(page.location)}</p>
          </div>
          <div className="gm-hero-art">
            <div className="gm-hero-logo"><img src={page.logo} alt="" /></div>
            <div className="gm-art-label">{(page.artLabels || []).map((item) => <span key={tx(item)}>{tx(item)}</span>)}</div>
            <p>{tx(page.artCaption)}</p>
          </div>
        </header>
        <div className="gm-stats">
          {(page.stats || []).map((stat) => (
            <div key={tx(stat.label)}><strong>{stat.value}</strong><span>{tx(stat.label)}</span></div>
          ))}
        </div>
        <nav className="gm-section-nav" aria-label={copy('أقسام المبادرة', 'Initiative sections')}>
          {[['idea', copy('الفكرة والرؤية', 'Purpose & vision')], ['initiative-tracks', copy('المسارات والمشاريع', 'Tracks & projects')], ['partners', copy('التكامل والشراكات', 'Partnerships')], ['delivery', copy('التنفيذ والأثر', 'Delivery & impact')], ['visuals', copy('الملف والرسوم', 'Profile & visuals')]].map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}
        </nav>
        <section id="idea" className="gm-section">
          <div className="gm-split">
            <div>
              <p className="gm-eyebrow">{tx(page.ideaKicker)}</p>
              <h2>{tx(page.ideaTitle)}</h2>
            </div>
            <div className="gm-prose">
              {(page.ideaBody || []).map((item) => <p key={tx(item)}>{tx(item)}</p>)}
            </div>
          </div>
          <div className="gm-vision">
            <div>
              <span className="gm-eyebrow">{tx(page.visionKicker)}</span>
              <h3>{tx(page.vision)}</h3>
            </div>
            <div>
              <span className="gm-eyebrow">{tx(page.missionKicker)}</span>
              <p>{tx(page.mission)}</p>
            </div>
          </div>
          <div className="gm-goals">
            {(page.goals || []).map((goal) => <div key={tx(goal.title)}><h3>{tx(goal.title)}</h3><p>{tx(goal.body)}</p></div>)}
          </div>
        </section>
        <section id="initiative-tracks" className="gm-section">
          <div className="gm-heading">
            <p className="gm-eyebrow">{tx(page.tracksKicker)}</p>
            <h2>{tx(page.tracksTitle)}</h2>
            <p>{tx(page.tracksIntro)}</p>
          </div>
          <div className="gm-tracks">
            {(page.tracks || []).map((track) => {
              const Icon = icons[track.key] || Leaf;
              return (
                <section className={`gm-track ${track.key}`} key={track.key}>
                  <span className="gm-track-icon"><Icon size={25} strokeWidth={1.6} /></span>
                  <h3>{text(track.name)}</h3>
                  <p>{text(track.description)}</p>
                  <div className="gm-track-meta">
                    <span>{format((track.subtracks || []).length)} {copy('مسارات فرعية', 'sub-tracks')}</span>
                    <span>{format((track.projects || []).length)} {copy('مشاريع مسماة', 'named projects')}</span>
                  </div>
                  <details>
                    <summary>{copy('استكشف المسارات الفرعية', 'Explore sub-tracks')}</summary>
                    <ol className="gm-subtracks">
                      {(track.subtracks || []).map((item, i) => <li key={text(item)}><span dir="ltr">{track.code}{String(i + 1).padStart(2, '0')}</span>{text(item)}</li>)}
                    </ol>
                  </details>
                  <h4>{copy('المشاريع المقترحة', 'Proposed projects')}</h4>
                  <ul className="gm-projects">{(track.projects || []).map((item) => <li key={text(item)}>{text(item)}</li>)}</ul>
                </section>
              );
            })}
          </div>
          <p className="gm-note">{tx(page.tracksNote)}</p>
        </section>
        <section className="gm-section gm-scope">
          <MapPin size={28} strokeWidth={1.5} />
          <div>
            <p className="gm-eyebrow">{tx(page.scopeKicker)}</p>
            <h2>{tx(page.scopeTitle)}</h2>
            <p>{tx(page.scopeBody)}</p>
            <ul className="gm-tags">
              {(page.scopeTags || []).map((item) => <li key={tx(item)}>{tx(item)}</li>)}
            </ul>
            <p className="gm-note">{tx(page.scopeNote)}</p>
          </div>
        </section>
        <section id="partners" className="gm-section">
          <div className="gm-heading">
            <p className="gm-eyebrow">{tx(page.partnersKicker)}</p>
            <h2>{tx(page.partnersTitle)}</h2>
            <p>{tx(page.partnersIntro)}</p>
          </div>
          <div className="gm-partners">
            {(page.partners || []).map((item) => <div key={tx(item.title)}><h3>{tx(item.title)}</h3><p>{tx(item.body)}</p></div>)}
          </div>
        </section>
        <section id="delivery" className="gm-section">
          <div className="gm-heading">
            <p className="gm-eyebrow">{tx(page.deliveryKicker)}</p>
            <h2>{tx(page.deliveryTitle)}</h2>
          </div>
          <ol className="gm-steps">
            {(page.steps || []).map((step, i) => <li key={tx(step.title)}><span>{format(i + 1).padStart(2, ar ? '٠' : '0')}</span><h3>{tx(step.title)}</h3><p>{tx(step.body)}</p></li>)}
          </ol>
          <div className="gm-platform">
            <ChartNoAxesCombined size={33} />
            <div>
              <h3>{tx(page.platformTitle)}</h3>
              <p>{tx(page.platformBody)}</p>
            </div>
            <Link to="/about">{tx(page.platformCta)}</Link>
          </div>
          <h3 className="gm-impact-title">{tx(page.impactTitle)}</h3>
          <div className="gm-impacts">
            {(page.impacts || []).map((item) => <div key={tx(item.title)}><h4>{tx(item.title)}</h4><p>{tx(item.body)}</p></div>)}
          </div>
          <p className="gm-note">{tx(page.impactNote)}</p>
          <div className="gm-align">
            <h3>{tx(page.alignTitle)}</h3>
            <p>{tx(page.alignBody)}</p>
          </div>
        </section>
        <section id="visuals" className="gm-section">
          <div className="gm-heading">
            <p className="gm-eyebrow">{tx(page.visualsKicker)}</p>
            <h2>{tx(page.visualsTitle)}</h2>
            <p>{tx(page.visualsIntro)}</p>
          </div>
          <InitiativeVisuals locale={locale} />
          <p className="gm-note">{tx(page.source)}</p>
        </section>
        <footer className="gm-contact">
          <p className="gm-eyebrow">{tx(page.contactKicker)}</p>
          <h2>{tx(page.contactTitle)}</h2>
          <p>{tx(page.contactBody)}</p>
          <div className="gm-actions">
            <a href={`mailto:${page.email}`}><Mail size={18} /><span dir="ltr">{page.email}</span></a>
            <a href={page.phoneHref}><Phone size={18} /><span dir="ltr">{page.phone}</span></a>
          </div>
        </footer>
      </article>
    </div>
  );
}

export function ProviderJoinPage() {
  const { n, locale } = useI18n();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [license, setLicense] = useState({ title: '', license_no: '', expires_at: '', file: null });
  const [draftLicenses, setDraftLicenses] = useState([]);
  const [licenseInputKey, setLicenseInputKey] = useState(0);
  const [form, setForm] = useState({
    name: '', name_en: '', cr_number: '', city: '', email: '', phone: '',
    first_name: '', last_name: '', admin_email: '', password: '', confirm: '',
    sectors: [], regions: [], nationwide: false, consent: false, signature_name: '', signature_data: ''
  });
  const emptyLicense = { title: '', license_no: '', expires_at: '', file: null };
  function fillDemoData() {
    const stamp = String(Date.now()).slice(-8);
    const password = 'DemoJoin@2030';
    setError('');
    setForm((prev) => ({
      name: 'شركة الواحة الخضراء للتشجير',
      name_en: 'Green Oasis Planting Co.',
      cr_number: `10${stamp}`,
      city: locale === 'ar' ? 'الرياض' : 'Riyadh',
      email: prev.email || `contact.${stamp}@greenimpact.sa`,
      phone: '0551234567',
      first_name: locale === 'ar' ? 'عبدالله' : 'Abdullah',
      last_name: locale === 'ar' ? 'السبيعي' : 'Alsubaie',
      admin_email: prev.admin_email || prev.email || `join.demo.${stamp}@greenimpact.sa`,
      password,
      confirm: password,
      sectors: ['afforestation', 'water'],
      regions: ['RIYADH'],
      nationwide: false,
      consent: true
    }));
    setLicense({
      title: locale === 'ar' ? 'السجل التجاري' : 'Commercial registration',
      license_no: `CR-${stamp.slice(-6)}`,
      expires_at: '2028-12-31',
      file: null
    });
    setDraftLicenses([]);
    setLicenseInputKey((key) => key + 1);
  }
  const infoItems = [
    n('سجّل بيانات منشأتك وقطاعاتها ومناطقها وتراخيصها', 'Register your company, sectors, regions and licences'),
    n('يتحقق فريق المنصة من السجل والتراخيص', 'The platform team verifies registration and licences'),
    n('تصلك المنافسات المطابقة وتقدّم عليها', 'Receive matching tenders and bid')
  ];
  function toggle(key, value) {
    setForm((prev) => ({ ...prev, [key]: prev[key].includes(value) ? prev[key].filter((x) => x !== value) : [...prev[key], value] }));
  }
  function resetLicenseFields() {
    setLicense(emptyLicense);
    setLicenseInputKey((key) => key + 1);
  }
  function collectLicenses() {
    const items = [...draftLicenses];
    if (license.title.trim()) items.push({ ...license, title: license.title.trim() });
    return items;
  }
  function addDraftLicense() {
    setError('');
    if (!license.title.trim()) return setError(n('أدخل اسم الترخيص أو الشهادة.', 'Enter the licence or certificate name.'));
    setDraftLicenses((prev) => [...prev, { ...license, title: license.title.trim() }]);
    resetLicenseFields();
  }
  async function submitApplication(e) {
    e.preventDefault();
    setError('');
    if (!form.sectors.length) return setError(n('اختر قطاعاً واحداً على الأقل.', 'Choose at least one sector.'));
    if (!form.nationwide && !form.regions.length) return setError(n('اختر منطقة واحدة على الأقل، أو «نخدم كل مناطق المملكة».', 'Choose at least one region, or "We serve every region".'));
    if (form.password !== form.confirm) return setError(n('كلمتا المرور غير متطابقتين.', 'Passwords do not match.'));
    if (form.password.length < 10) return setError(n('كلمة المرور يجب ألا تقل عن 10 أحرف.', 'Password must be at least 10 characters.'));
    if (!form.consent) return setError(n('يلزم الموافقة على الشروط.', 'Please accept the terms.'));
    if (!String(form.signature_name || '').trim() || !form.signature_data) return setError(n('يلزم التوقيع قبل إرسال الطلب.', 'A signature is required before the application can be sent.'));
    const items = collectLicenses();
    if (!items.length) return setError(n('أضف ترخيصاً أو شهادة واحدة على الأقل.', 'Add at least one licence or certificate.'));
    setBusy(true);
    try {
      const body = new FormData();
      body.append('name', form.name);
      body.append('name_en', form.name_en || '');
      body.append('cr_number', form.cr_number);
      body.append('city', form.city || '');
      body.append('email', form.admin_email);
      body.append('contact_email', form.email);
      body.append('phone', form.phone || '');
      body.append('first_name', form.first_name);
      body.append('last_name', form.last_name);
      body.append('password', form.password);
      body.append('confirm', form.confirm);
      body.append('sectors', JSON.stringify(form.sectors));
      body.append('regions', JSON.stringify(form.nationwide ? [] : form.regions));
      body.append('nationwide', form.nationwide ? 'true' : 'false');
      body.append('consent', 'true');
      body.append('signature_name', form.signature_name);
      body.append('signature_data', form.signature_data);
      body.append('locale', locale);
      body.append('licenses', JSON.stringify(items.map((item) => ({ title: item.title, license_no: item.license_no || '', expires_at: item.expires_at || '' }))));
      items.forEach((item, index) => {
        if (item.file) body.append(`license_file_${index}`, item.file);
      });
      await post('/api/public/providers/join', body);
      setSubmitted(true);
      window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err.message);
      window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    } finally {
      setBusy(false);
    }
  }
  const licenseFields = (
    <>
      <h2>{n('التراخيص والشهادات', 'Licences and certificates')}</h2>
      <p className="muted">{n('أضف السجل التجاري وأي ترخيص أو شهادة يعتمد عليها فريق المنصة قبل ظهور ملفك للجهات.', 'Add the commercial registration and any licence or certificate the platform team will review before your profile is shown.')}</p>
      <div className="grid grid-2" style={{ marginTop: 16 }}>
        <Field label={`${n('اسم الترخيص أو الشهادة', 'Licence or certificate name')} *`}><input value={license.title} onChange={(e) => setLicense({ ...license, title: e.target.value })} /></Field>
        <Field label={n('رقم الترخيص', 'Licence number')}><input value={license.license_no} onChange={(e) => setLicense({ ...license, license_no: e.target.value })} /></Field>
        <Field label={n('تاريخ الانتهاء', 'Expiry date')}><input type="date" value={license.expires_at} onChange={(e) => setLicense({ ...license, expires_at: e.target.value })} /></Field>
        <Field label={n('مرفق الترخيص', 'Licence file')}><input key={licenseInputKey} type="file" accept=".pdf,image/*" onChange={(e) => setLicense({ ...license, file: e.target.files?.[0] || null })} /></Field>
        <div style={{ gridColumn: '1 / -1' }}>
          <button type="button" className="btn secondary" onClick={addDraftLicense}>{n('إضافة ترخيص آخر', 'Add another licence')}</button>
        </div>
      </div>
      <div className="provider-license-list">
        {draftLicenses.map((item, index) => (
          <div className="item-row" key={`${item.title}-${index}`}>
            <span>{item.title}{item.license_no ? ` · ${item.license_no}` : ''}{item.file ? ` · ${n('مرفق', 'file attached')}` : ''}</span>
            <button type="button" className="btn secondary" onClick={() => setDraftLicenses((prev) => prev.filter((_, i) => i !== index))}>{n('حذف', 'Remove')}</button>
          </div>
        ))}
      </div>
    </>
  );
  if (submitted) {
    return (
      <div className="public-content">
        <div className="signup-success">
          <div className="signup-success-visual">
            <img src="/media/afforestation/mangrove-farm.jpg" alt="" />
            <div className="signup-success-badge"><Check size={28} /></div>
          </div>
          <div className="signup-success-body">
            <p className="signup-success-kicker">{n('طلب مزوّد الخدمة', 'Provider application')}</p>
            <h1>{n('تم استلام طلب الحساب', 'Account request received')}</h1>
            <p className="lead">{n('حساب مزوّد الخدمة قيد مراجعة مسؤول المنصة. ستصلك رسالة عند الاعتماد أو إذا احتجنا معلومات إضافية.', 'Your provider account is waiting for platform review. You will receive an email when it is approved or if more information is needed.')}</p>
            <ol className="signup-success-steps">
              <li className="done"><span>1</span>{n('تم إرسال الطلب', 'Request submitted')}</li>
              <li className="current"><span>2</span>{n('مراجعة مسؤول المنصة', 'Platform review')}</li>
              <li><span>3</span>{n('رسالة الاعتماد وتسجيل الدخول', 'Approval email and sign-in')}</li>
            </ol>
            <div className="signup-success-actions">
              <Link className="btn" to="/login">{n('تسجيل الدخول', 'Sign in')}</Link>
              <Link className="btn secondary" to="/">{n('العودة للرئيسية', 'Back to home')}</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="public-content">
      <div className="provider-join-layout">
        <aside>
          <h1>{n('انضم إلى المنصة مزوّداً للخدمة', 'Join the platform as a service provider')}</h1>
          <p>{n('تصلك المنافسات المطروحة في قطاعاتك ومناطقك، وتبدي اهتمامك من ملفك بنقرة، وتستلم دعوات الجهات مباشرة. يظهر ملفك للجهات بعد تحقق فريق المنصة من سجلك التجاري.', 'Receive tenders in your sectors and regions, express interest from your profile in one click, and receive invitations directly. Your profile is shown to organizations once the platform team verifies your commercial registration.')}</p>
          <ul className="provider-join-info">
            {infoItems.map((label, i) => (
              <li key={label}><span>{i + 1}</span>{label}</li>
            ))}
          </ul>
        </aside>
        <div className="provider-join-form">
          {error && <div className="alert">{/already registered/i.test(error) ? n('هذا البريد مسجّل مسبقاً لحساب جهة أو مزوّد أو متطوع. استخدم بريداً آخر أو سجّل الدخول.', 'This email is already used by an organisation, provider, or volunteer account. Use another email or sign in.') : error}</div>}
            <form onSubmit={submitApplication}>
              <div className="provider-demo-fill">
                <button type="button" className="btn ghost" onClick={fillDemoData}>
                  {n('تعبئة بيانات تجريبية', 'Fill demo data')}
                </button>
              </div>
              <div className="grid grid-2">
                <Field label={`${n('اسم المنشأة', 'Company name (Arabic)')} *`}><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
                <Field label={n('الاسم بالإنجليزية (اختياري)', 'Company name (English, optional)')}><input value={form.name_en} onChange={(e) => setForm({ ...form, name_en: e.target.value })} /></Field>
                <div>
                  <Field label={`${n('رقم السجل التجاري', 'Commercial registration number')} *`}><input name="cr_number" data-validate="cr" required inputMode="numeric" maxLength={10} minLength={10} value={form.cr_number} onChange={(e) => setForm({ ...form, cr_number: e.target.value })} /></Field>
                  <p className="hint">{n('عشرة أرقام، ويتحقق منه فريق المنصة قبل ظهور ملفك.', 'Ten digits; verified by the platform team before your profile is shown.')}</p>
                </div>
                <Field label={n('المدينة', 'City')}><input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></Field>
                <Field label={`${n('بريد المنشأة للتواصل', 'Company contact e-mail')} *`}><input name="contact_email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
                <div>
                  <Field label={n('هاتف المنشأة', 'Company phone')}><input name="phone" data-validate="phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
                  <p className="hint">{n('أدخل رقم جوال سعودي يبدأ بـ 05.', 'Enter a Saudi mobile number starting with 05.')}</p>
                </div>
                <fieldset>
                  <legend>{n('القطاعات التي تخدمها', 'Sectors you serve')} *</legend>
                  <Field label={n('الفئة', 'Category')}>
                    <select
                      value=""
                      onChange={(e) => {
                        const code = e.target.value;
                        if (code && !form.sectors.includes(code)) setForm({ ...form, sectors: [...form.sectors, code] });
                      }}
                    >
                      <option value="">{n('اختر فئة', 'Choose a category')}</option>
                      {SECTOR_CATALOGUE.filter((item) => !form.sectors.includes(item.code)).map((item) => (
                        <option key={item.code} value={item.code}>{n(item.nameAr, item.nameEn)}</option>
                      ))}
                    </select>
                  </Field>
                  <div className="provider-selected-cats">
                    {form.sectors.map((code) => {
                      const item = SECTOR_CATALOGUE.find((sector) => sector.code === code);
                      return (
                        <button type="button" className="provider-cat-chip" key={code} onClick={() => toggle('sectors', code)}>
                          {item ? n(item.nameAr, item.nameEn) : code} ×
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
                <fieldset>
                  <legend>{n('المناطق التي تخدمها', 'Regions you serve')} *</legend>
                  <label className="provider-check" style={{ marginBottom: 12 }}>
                    <input type="checkbox" checked={form.nationwide} onChange={(e) => setForm({ ...form, nationwide: e.target.checked })} />
                    {n('نخدم كل مناطق المملكة', 'We serve every region of the Kingdom')}
                  </label>
                  {!form.nationwide && (
                    <div className="provider-check-grid regions">
                      {SAUDI_REGIONS.map((r) => (
                        <label className="provider-check" key={r.code}>
                          <input type="checkbox" checked={form.regions.includes(r.code)} onChange={() => toggle('regions', r.code)} />
                          {locale === 'ar' ? r.ar : r.en}
                        </label>
                      ))}
                    </div>
                  )}
                </fieldset>
                <Field label={`${n('الاسم الأول', 'First name')} *`}><input required value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} /></Field>
                <Field label={`${n('اسم العائلة', 'Last name')} *`}><input required value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} /></Field>
                <div style={{ gridColumn: '1 / -1' }}>
                  <Field label={`${n('بريد الدخول', 'Sign-in e-mail')} *`}><input name="admin_email" type="email" required value={form.admin_email} onChange={(e) => setForm({ ...form, admin_email: e.target.value })} /></Field>
                  <p className="hint">{n('استخدم هذا البريد لتسجيل الدخول بعد اعتماد الحساب. لا يمكن تكرار بريد مستخدم لجهة أو مزوّد أو متطوع.', 'Use this email to sign in after the account is approved. An email already used by an organisation, provider, or volunteer cannot be registered again.')}</p>
                </div>
                <Field label={`${n('كلمة المرور', 'Password')} *`}><PasswordInput required minLength={10} autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
                <Field label={`${n('تأكيد كلمة المرور', 'Confirm password')} *`}><PasswordInput required minLength={10} autoComplete="new-password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} /></Field>
              </div>
              <div className="provider-join-licenses">{licenseFields}</div>
              <Field label={`${n('اسم الموقّع', 'Signer name')} *`}><input required value={form.signature_name} onChange={(e) => setForm({ ...form, signature_name: e.target.value })} /></Field>
              <SignaturePad value={form.signature_data} onChange={(signature_data) => setForm({ ...form, signature_data })} />
              <label className="consent"><input name="consent" type="checkbox" required checked={form.consent} onChange={(e) => setForm({ ...form, consent: e.target.checked })} /> {n('أوافق على شروط الاستخدام وسياسة الخصوصية', 'I accept the terms of service and privacy policy')}</label>
              <button className="btn" disabled={busy}>{busy ? n('جارٍ إرسال الطلب…', 'Submitting application…') : n('إرسال الطلب', 'Submit application')}</button>
            </form>
        </div>
      </div>
    </div>
  );
}

export function ProviderJoinCompletePage() {
  const { n, locale } = useI18n();
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const { data, error, loading } = useLoad(() => (token ? get(`/api/public/provider-info/${token}`) : Promise.reject(new Error('Missing token'))), [token]);
  const [form, setForm] = useState({ response: '', phone: '', city: '', cr_number: '' });
  const [license, setLicense] = useState({ title: '', license_no: '', expires_at: '', file: null });
  const [done, setDone] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setSubmitError('');
    if (!form.response.trim()) return setSubmitError(n('أدخل المعلومات المطلوبة.', 'Enter the requested information.'));
    setBusy(true);
    try {
      const body = new FormData();
      body.append('response', form.response);
      body.append('phone', form.phone || '');
      body.append('city', form.city || '');
      body.append('cr_number', form.cr_number || '');
      body.append('locale', locale);
      if (license.title.trim()) {
        body.append('licenses', JSON.stringify([{ title: license.title.trim(), license_no: license.license_no || '', expires_at: license.expires_at || '' }]));
        if (license.file) body.append('license_file_0', license.file);
      }
      await post(`/api/public/provider-info/${token}`, body);
      setDone(true);
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="public-content">
      <div className="portal-signup-page">
        <h1>{n('استكمال معلومات مزوّد الخدمة', 'Complete provider information')}</h1>
        {loading ? null : error ? <div className="alert">{error}</div> : done ? (
          <p className="lead">{n('تم إرسال المعلومات. سيعاود مسؤول المنصة مراجعة الطلب.', 'Your information was sent. A platform administrator will review the request again.')}</p>
        ) : (
          <>
            <p className="lead">{n(data.name_ar, data.name_en)}</p>
            <div className="alert">{data.info_request}</div>
            {submitError && <div className="alert">{submitError}</div>}
            <form className="portal-signup-form" onSubmit={submit}>
              <Field label={`${n('ردك', 'Your reply')} *`}><textarea value={form.response} onChange={(e) => setForm({ ...form, response: e.target.value })} required /></Field>
              <div className="portal-signup-grid">
                <Field label={n('الجوال', 'Phone')}><input name="phone" data-validate="phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
                <Field label={n('المدينة', 'City')}><input name="city" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></Field>
              </div>
              <Field label={n('السجل التجاري', 'CR number')}><input name="cr_number" data-validate="cr" inputMode="numeric" maxLength={10} value={form.cr_number} onChange={(e) => setForm({ ...form, cr_number: e.target.value })} /></Field>
              <Field label={n('ترخيص إضافي', 'Additional licence')}><input value={license.title} onChange={(e) => setLicense({ ...license, title: e.target.value })} /></Field>
              <div className="portal-signup-grid">
                <Field label={n('رقم الترخيص', 'Licence number')}><input value={license.license_no} onChange={(e) => setLicense({ ...license, license_no: e.target.value })} /></Field>
                <Field label={n('مرفق الترخيص', 'Licence file')}><input type="file" accept=".pdf,image/*" onChange={(e) => setLicense({ ...license, file: e.target.files?.[0] || null })} /></Field>
              </div>
              <button className="btn" disabled={busy}>{n('إرسال المعلومات', 'Submit information')}</button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

function volunteerParticipatePath(user, opportunityId) {
  if (!user) return `/login?next=${encodeURIComponent(`/volunteers/${opportunityId}`)}`;
  if (user.role === 'volunteer') return `/volunteers/${opportunityId}`;
  if (user.role === 'org_admin' || user.role === 'org_member') return `/volunteers/${opportunityId}`;
  return `/volunteers/${opportunityId}`;
}

function VolunteerJourney() {
  const { t } = useI18n();
  return (
    <div className="volunteer-workflow">
      <div className="step"><b>1</b>{t('volunteerStepRegister')}</div>
      <div className="step"><b>2</b>{t('volunteerStepInterest')}</div>
      <div className="step"><b>3</b>{t('volunteerStepGrant')}</div>
      <div className="step"><b>4</b>{t('volunteerStepSubmit')}</div>
      <div className="step"><b>5</b>{t('volunteerStepRecognise')}</div>
    </div>
  );
}

export function PublicVolunteersPage() {
  const { n, t } = useI18n();
  const { data } = useLoad(() => get('/api/public/volunteer-opportunities'), []);
  return (
    <div className="public-content">
      <h1>{t('publicVolunteers')}</h1>
      <p className="lead">{t('volunteerMeaning')}</p>
      <VolunteerJourney />
      <div className="row" style={{ marginBottom: 20 }}>
        <Link className="btn" to="/volunteers/join">{n('سجّل كمتطوع', 'Register as a volunteer')}</Link>
        <Link className="btn secondary" to="/login">{t('login')}</Link>
      </div>
      {!(data || []).length ? <p className="muted">{t('empty')}</p> : (
        <div className="grid grid-3">
          {(data || []).map((row) => (
            <Link className="card lift" key={row.id} to={`/volunteers/${row.id}`}>
              <p className="muted small">{n(row.org_name_ar, row.org_name_en) || '—'}</p>
              <h3>{n(row.title_ar, row.title_en)}</h3>
              <p className="muted">{n(row.name_ar, row.name_en) || '—'} · {row.region || row.project_city || '—'}</p>
              <p className="muted">{t('volunteersNeeded')}: {row.required_volunteers || 0} · {t('volunteerInterestCount')}: {row.interest_count || 0}</p>
              <Status value={row.interest?.status || row.status} />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function PublicVolunteerDetailPage() {
  const { id } = useParams();
  const { n, t } = useI18n();
  const { user } = useAuth();
  const { data, reload, setData } = useLoad(() => get(`/api/public/volunteer-opportunities/${id}`), [id, user?.id]);
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  if (!data) return <div className="public-content" />;
  const canParticipate = user && ['volunteer', 'org_admin', 'org_member'].includes(user.role);
  async function submitInterest(e) {
    e.preventDefault();
    setError('');
    try {
      const interest = await post(`/api/volunteer/opportunities/${id}/interest`, { message });
      setNotice(t('volunteerInterestSent'));
      setData({ ...data, interest, interest_count: Number(data.interest_count || 0) + 1 });
      reload();
    } catch (err) {
      setError(err.message);
      reload();
    }
  }
  return (
    <div className="public-content">
      <p className="muted"><Link to="/volunteers">{t('publicVolunteers')}</Link></p>
      <h1>{n(data.title_ar, data.title_en)}</h1>
      <p className="lead">{t('volunteerMeaning')}</p>
      <VolunteerJourney />
      <div className="card">
        <div className="snap-grid">
          <div><span className="muted small">{t('organisation')}</span><b>{n(data.org_name_ar, data.org_name_en) || '—'}</b></div>
          <div><span className="muted small">{t('projects')}</span><b>{data.project_id ? <Link to={`/projects/${data.project_id}`}>{n(data.name_ar, data.name_en) || data.code || '—'}</Link> : '—'}</b></div>
          <div><span className="muted small">{t('region')}</span><b>{data.region || data.project_city || '—'}</b></div>
          <div><span className="muted small">{t('volunteersNeeded')}</span><b>{data.required_volunteers || 0}</b></div>
          <div><span className="muted small">{t('volunteerInterestCount')}</span><b>{data.interest_count || 0}</b></div>
          <div><span className="muted small">{t('status')}</span><b><Status value={data.interest?.status || data.status} /></b></div>
        </div>
        {data.description && <p style={{ marginTop: 16 }}>{data.description}</p>}
        {data.required_skills && <p className="muted">{data.required_skills}</p>}
        {notice && <div className="okbox" style={{ marginTop: 16 }}>{notice}</div>}
        {error && <div className="alert" style={{ marginTop: 16 }}>{error}</div>}
        {!user && (
          <div className="row" style={{ marginTop: 16 }}>
            <Link className="btn" to="/volunteers/join">{n('سجّل كمتطوع', 'Register as a volunteer')}</Link>
            <Link className="btn secondary" to={volunteerParticipatePath(user, id)}>{t('login')}</Link>
            <span className="muted">{t('loginToVolunteer')}</span>
          </div>
        )}
        {user && !canParticipate && <p className="muted" style={{ marginTop: 16 }}>{t('volunteerOnlyParticipants')}</p>}
        {canParticipate && data.interest && (
          <p style={{ marginTop: 16 }}>{t('volunteerInterestCount')}: <Status value={data.interest.status} /></p>
        )}
        {canParticipate && !data.interest && data.status === 'open' && (
          <form className="grid" style={{ marginTop: 16 }} onSubmit={submitInterest}>
            <Field label={n('رسالة المشاركة', 'Participation message')}><textarea value={message} onChange={(e) => setMessage(e.target.value)} /></Field>
            <button className="btn">{t('participateVolunteer')}</button>
          </form>
        )}
        {canParticipate && user.role === 'volunteer' && <p style={{ marginTop: 12 }}><Link to="/volunteer/work">{t('volunteerWork')}</Link></p>}
        {canParticipate && ['org_admin', 'org_member'].includes(user.role) && <p style={{ marginTop: 12 }}><Link to="/app/volunteer-work">{t('volunteerWork')}</Link></p>}
      </div>
    </div>
  );
}

export function VolunteerJoinPage() {
  const { n, locale } = useI18n();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    first_name: '', last_name: '', email: '', phone: '', city: '', region: '',
    skills: '', interests: '', availability: '', password: '', confirm: '',
    consent: false, submitted: false
  });
  function set(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }
  function fillSampleData() {
    const stamp = String(Date.now()).slice(-8);
    const password = 'SampleVol@2030';
    setError('');
    setForm({
      first_name: locale === 'ar' ? 'سارة' : 'Sara',
      last_name: locale === 'ar' ? 'القحطاني' : 'Alqahtani',
      email: `sample.volunteer.${stamp}@greenimpact.sa`,
      phone: '0559876543',
      city: locale === 'ar' ? 'الرياض' : 'Riyadh',
      region: locale === 'ar' ? 'الرياض' : 'Riyadh',
      skills: locale === 'ar' ? 'زراعة ميدانية, توعية مجتمعية' : 'Field planting, community outreach',
      interests: locale === 'ar' ? 'التشجير وخدمة المجتمع' : 'Afforestation and community service',
      availability: locale === 'ar' ? 'عطلات نهاية الأسبوع' : 'Weekends',
      password,
      confirm: password,
      consent: true,
      submitted: false
    });
  }
  async function submit(e) {
    e.preventDefault();
    setError('');
    if (!form.first_name.trim() || !form.last_name.trim()) return setError(n('أدخل الاسم الأول واسم العائلة.', 'Enter first and last name.'));
    if (form.password.length < 10) return setError(n('كلمة المرور يجب ألا تقل عن 10 أحرف.', 'Password must be at least 10 characters.'));
    if (form.password !== form.confirm) return setError(n('كلمتا المرور غير متطابقتين.', 'Passwords do not match.'));
    if (!form.consent) return setError(n('يلزم الموافقة على الشروط.', 'Please accept the terms.'));
    setBusy(true);
    try {
      await post('/api/public/volunteers/join', { ...form, locale });
      setForm((prev) => ({ ...prev, submitted: true }));
      window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err.message);
      window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    } finally {
      setBusy(false);
    }
  }
  if (form.submitted) {
    return (
      <div className="public-content">
        <div className="signup-success">
          <div className="signup-success-visual">
            <img src="/media/afforestation/rehab.jpg" alt="" />
            <div className="signup-success-badge"><Check size={28} /></div>
          </div>
          <div className="signup-success-body">
            <p className="signup-success-kicker">{n('طلب حساب متطوع', 'Volunteer account request')}</p>
            <h1>{n('تم استلام طلب الحساب', 'Account request received')}</h1>
            <p className="lead">{n('حساب المتطوع قيد مراجعة مسؤول المنصة. ستصلك رسالة عند الاعتماد أو إذا احتجنا معلومات إضافية.', 'Your volunteer account is waiting for platform review. You will receive an email when it is approved or if more information is needed.')}</p>
            <ol className="signup-success-steps">
              <li className="done"><span>1</span>{n('تم إرسال الطلب', 'Request submitted')}</li>
              <li className="current"><span>2</span>{n('مراجعة مسؤول المنصة', 'Platform review')}</li>
              <li><span>3</span>{n('رسالة الاعتماد وتسجيل الدخول', 'Approval email and sign-in')}</li>
            </ol>
            <div className="signup-success-actions">
              <Link className="btn" to="/login">{n('تسجيل الدخول', 'Sign in')}</Link>
              <Link className="btn secondary" to="/">{n('العودة للرئيسية', 'Back to home')}</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="public-content">
      <div className="portal-signup-page">
        <h1>{n('إنشاء حساب متطوع', 'Create your volunteer account')}</h1>
        <p className="lead">{n('سجّل بياناتك، وانتظر اعتماد مسؤول المنصة، ثم أبدِ الاهتمام بالعمل التطوعي.', 'Register your details, wait for platform approval, then submit interest in volunteer work.')}</p>
        <p className="muted">{n('بعد الاعتماد يمكنك فتح فرص التطوع على المشاريع المعتمدة والمشاركة فيها.', 'After approval you can open volunteer opportunities on approved projects and participate.')} <Link to="/volunteers">{n('عرض فرص التطوع', 'View volunteer opportunities')}</Link></p>
        {error && (
          <div className="signup-notice" role="alert">
            <div className="signup-notice-icon"><AlertTriangle size={20} /></div>
            <div className="signup-notice-copy">
              <b>{/already registered/i.test(error) ? n('هذا البريد مسجّل مسبقاً', 'This email is already registered') : n('تعذر إكمال الطلب', 'The request could not be completed')}</b>
              <p>{/already registered/i.test(error) ? n('يوجد حساب مرتبط بهذا البريد. سجّل الدخول أو أعد تعيين كلمة المرور للمتابعة.', 'An account already uses this email. Sign in, or reset the password to continue.') : error}</p>
            </div>
          </div>
        )}
        <form className="portal-signup-form" onSubmit={submit}>
          <div className="portal-signup-demo">
            <button type="button" className="btn secondary" onClick={fillSampleData}>{n('تعبئة بيانات تجريبية', 'Fill sample data')}</button>
          </div>
          <div className="portal-signup-grid">
            <Field label={`${n('الاسم الأول', 'First name')} *`}><input name="first_name" minLength={2} value={form.first_name} onChange={(e) => set('first_name', e.target.value)} required /></Field>
            <Field label={`${n('اسم العائلة', 'Last name')} *`}><input name="last_name" minLength={2} value={form.last_name} onChange={(e) => set('last_name', e.target.value)} required /></Field>
          </div>
          <Field label={`${n('البريد الإلكتروني', 'Email')} *`}><input name="email" type="email" dir="ltr" value={form.email} onChange={(e) => set('email', e.target.value)} required /></Field>
          <div className="portal-signup-grid">
            <Field label={n('الجوال', 'Phone')}><input name="phone" data-validate="phone" value={form.phone} onChange={(e) => set('phone', e.target.value)} /></Field>
            <Field label={n('المدينة', 'City')}><input value={form.city} onChange={(e) => set('city', e.target.value)} /></Field>
          </div>
          <div className="portal-signup-grid">
            <Field label={n('المنطقة', 'Region')}><input value={form.region} onChange={(e) => set('region', e.target.value)} /></Field>
            <Field label={n('التفرغ', 'Availability')}><input value={form.availability} onChange={(e) => set('availability', e.target.value)} /></Field>
          </div>
          <Field label={n('المهارات', 'Skills')}><input value={form.skills} onChange={(e) => set('skills', e.target.value)} placeholder={n('افصل المهارات بفاصلة', 'Separate skills with commas')} /></Field>
          <Field label={n('الاهتمامات', 'Interests')}><input value={form.interests} onChange={(e) => set('interests', e.target.value)} /></Field>
          <div className="portal-signup-grid">
            <Field label={`${n('كلمة المرور الجديدة', 'New password')} *`}><PasswordInput name="password" minLength={10} autoComplete="new-password" value={form.password} onChange={(e) => set('password', e.target.value)} required /></Field>
            <Field label={`${n('تأكيد كلمة المرور', 'Confirm password')} *`}><PasswordInput name="confirm" minLength={10} autoComplete="new-password" value={form.confirm} onChange={(e) => set('confirm', e.target.value)} required /></Field>
          </div>
          <p className="portal-signup-hint">{n('كلمة المرور 10 أحرف على الأقل', 'Password must be at least 10 characters')}</p>
          <label className="portal-signup-check">
            <input name="consent" type="checkbox" required checked={form.consent} onChange={(e) => set('consent', e.target.checked)} />
            <span>{n('أوافق على شروط الاستخدام وسياسة الخصوصية الخاصة بالمنصة.', 'I agree to the platform Terms of Use and Privacy Policy.')}</span>
          </label>
          <button className="btn" disabled={busy}>{busy ? n('جارٍ إنشاء الحساب…', 'Creating account…') : n('إنشاء حساب', 'Create account')}</button>
        </form>
        <p className="portal-signup-foot">{n('لديك حساب بالفعل؟', 'Already have an account?')} <Link to="/login">{n('تسجيل الدخول', 'Sign in')}</Link></p>
      </div>
    </div>
  );
}

export function VolunteerJoinCompletePage() {
  const { n, locale } = useI18n();
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const { data, error, loading } = useLoad(() => (token ? get(`/api/public/volunteer-info/${token}`) : Promise.reject(new Error('Missing token'))), [token]);
  const [form, setForm] = useState({ response: '', phone: '', city: '', region: '' });
  const [done, setDone] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setSubmitError('');
    if (!form.response.trim()) return setSubmitError(n('أدخل المعلومات المطلوبة.', 'Enter the requested information.'));
    setBusy(true);
    try {
      await post(`/api/public/volunteer-info/${token}`, { ...form, locale });
      setDone(true);
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="public-content">
      <div className="portal-signup-page">
        <h1>{n('استكمال معلومات المتطوع', 'Complete volunteer information')}</h1>
        {loading ? null : error ? <div className="alert">{error}</div> : done ? (
          <p className="lead">{n('تم إرسال المعلومات. سيعاود مسؤول المنصة مراجعة الطلب.', 'Your information was sent. A platform administrator will review the request again.')}</p>
        ) : (
          <>
            <p className="lead">{data.name}</p>
            <div className="alert">{data.info_request}</div>
            {submitError && <div className="alert">{submitError}</div>}
            <form className="portal-signup-form" onSubmit={submit}>
              <Field label={`${n('ردك', 'Your reply')} *`}><textarea value={form.response} onChange={(e) => setForm({ ...form, response: e.target.value })} required /></Field>
              <div className="portal-signup-grid">
                <Field label={n('الجوال', 'Phone')}><input name="phone" data-validate="phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
                <Field label={n('المدينة', 'City')}><input name="city" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></Field>
              </div>
              <Field label={n('المنطقة', 'Region')}><input value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} /></Field>
              <button className="btn" disabled={busy}>{n('إرسال المعلومات', 'Submit information')}</button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

export function NotFoundPage() {
  const { n } = useI18n();
  return <div className="public-content"><h1>404</h1><Link to="/">{n('العودة للرئيسية', 'Back home')}</Link></div>;
}
