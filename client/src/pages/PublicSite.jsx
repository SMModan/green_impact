import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import {
  Menu, Search, ChevronLeft, ChevronRight, ChevronDown, Leaf, Users, Building2, Globe, Handshake,
  Sprout, Droplets, ClipboardList, FileCheck2, ChartColumn, ShieldCheck, Layers, LockKeyhole,
  History, MapPin, Fingerprint, X
} from 'lucide-react';
import { useAuth, homeFor } from '../auth.jsx';
import { cmsIcon, useCms, useTx } from '../cms.jsx';
import { isCmsPreviewFrame } from '../cmsPages.js';
import { useI18n } from '../i18n.jsx';
import { LangThemeControls, Logo, PageFrame } from '../ui.jsx';
import {
  AboutPage, AccessibilityPage, AfforestationPage, CalculatorPage, CharterPage, ComplaintsPage,
  ContactPage, CookiePage, DataPage, DemoPage, FaqPage, HelpPage, HowPage, ImportantLinksPage,
  InvitePage, MarketplacePage, MobileAppsPage, MuzahimiyahPage, NewsPage, BlogPostPage, GalleryPage, NotFoundPage, OpenDataPage, PublicProjectDetailPage, PublicProjectsPage,
  PageFeedback, ParticipationPage, PlansPage, PlantsPage, PrivacyPage, ProviderJoinPage, ProvidersPage, PublicProviderDetailPage, PublicVolunteerDetailPage, PublicVolunteersPage, ReportConcernPage, SignupCompletePage, SignupPage,
  ProviderJoinCompletePage, VolunteerJoinCompletePage, VolunteerJoinPage,
  RssPage, SectorDetail, SectorsPage, SelectorPage, ServiceLevelPage, ServicesPage, SignLanguagePage,
  SitemapPage, TenderPublic, TermsPage
} from './publicPages.jsx';

const HOME_ICONS = {
  Users, Building2, Globe, Handshake, Sprout, Droplets, ClipboardList, FileCheck2,
  Leaf, ChartColumn, ShieldCheck, Layers, LockKeyhole, History, MapPin, Fingerprint
};

function Header() {
  const { t } = useI18n();
  const { tx, cms } = useTx();
  const { user } = useAuth();
  const preview = isCmsPreviewFrame();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState('');
  const [dismissed, setDismissed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [q, setQ] = useState('');
  const menus = useMemo(() => {
    const list = [...(cms.header?.menus || [])];
    if (!list.some((group) => group.to === '/projects')) {
      list.splice(2, 0, {
        to: '/projects',
        label: { ar: 'المشاريع', en: 'Projects' },
        items: [
          { to: '/projects', label: { ar: 'المشاريع', en: 'Projects' } },
          { to: '/marketplace', label: { ar: 'المنافسات المفتوحة', en: 'Open tenders' } }
        ]
      });
    }
    if (!list.some((group) => group.to === '/volunteers')) {
      const projectIndex = list.findIndex((group) => group.to === '/projects');
      list.splice(projectIndex >= 0 ? projectIndex + 1 : 2, 0, {
        to: '/volunteers',
        label: { ar: 'التطوع', en: 'Volunteering' },
        items: [
          { to: '/volunteers', label: { ar: 'فرص التطوع', en: 'Volunteer opportunities' } },
          { to: '/volunteers/join', label: { ar: 'سجّل كمتطوع', en: 'Register as a volunteer' } }
        ]
      });
    }
    return list;
  }, [cms.header?.menus]);
  const pages = cms.sitePages || [];
  const results = pages.filter((page) => `${tx(page.label)} ${page.to}`.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 9);
  function closeMenus() {
    setMenu('');
    setOpen(false);
    setDismissed(true);
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }
  useEffect(() => { closeMenus(); }, [location.pathname]);
  return (
    <header className="portal-header">
      <div className="portal-container portal-nav-row">
        <Link to="/" className="portal-brand" onClick={closeMenus}><Logo /></Link>
        <nav className="portal-desktop-nav">
          {menus.map((group) => (
            <div
              className={`portal-nav-group ${menu === group.to && !dismissed ? 'open' : ''} ${dismissed ? 'dismissed' : ''}`}
              key={group.to}
              onMouseEnter={() => { setDismissed(false); setMenu(group.to); }}
              onMouseLeave={() => { setMenu(''); setDismissed(false); }}
            >
              <NavLink to={group.to} end onClick={closeMenus}>
                <span className="portal-nav-label">{tx(group.label)}</span>
                <ChevronDown size={14} className="portal-nav-chevron" aria-hidden />
              </NavLink>
              <div className="portal-nav-dropdown">
                {(group.items || []).map((item) => <Link key={item.to} to={item.to} onClick={closeMenus}>{tx(item.label)}</Link>)}
              </div>
            </div>
          ))}
        </nav>
        <div className="portal-nav-actions">
          <LangThemeControls compact />
          <button className="portal-icon-button" type="button" onClick={() => setSearchOpen(true)} aria-label={t('search')}><Search size={18} /></button>
          {!preview && user ? <Link className="portal-button portal-button-green portal-login" to={homeFor(user.role)}>{t('dashboard')}</Link> : <Link className="portal-button portal-button-green portal-login" to="/login">{t('login')}</Link>}
          <button className="portal-menu-button portal-icon-button" type="button" onClick={() => setOpen(!open)} aria-label={t('menu')}><Menu size={20} /></button>
        </div>
      </div>
      {open && (
        <nav className="portal-mobile-nav open">
          <Link className="portal-button portal-button-green" to="/providers/join" onClick={closeMenus}>{tx(cms.header?.registerCta)}</Link>
          {menus.map((group) => (
            <div key={group.to}>
              <NavLink to={group.to} onClick={closeMenus}>{tx(group.label)}</NavLink>
              {(group.items || []).map((item) => <Link key={item.to} to={item.to} onClick={closeMenus}>{tx(item.label)}</Link>)}
            </div>
          ))}
        </nav>
      )}
      {searchOpen && (
        <div className="portal-search-overlay" onClick={() => setSearchOpen(false)}>
          <div className="portal-search-dialog" role="dialog" aria-modal="true" aria-labelledby="portal-search-title" onClick={(e) => e.stopPropagation()}>
            <div className="portal-search-head">
              <h2 id="portal-search-title">{tx(cms.header?.searchTitle)}</h2>
              <button type="button" onClick={() => setSearchOpen(false)} aria-label={t('close')}><X size={18} /></button>
            </div>
            <div className="portal-search-panel">
              <label htmlFor="portal-search">{tx(cms.header?.searchLabel)}</label>
              <input id="portal-search" type="search" autoFocus autoComplete="off" placeholder={tx(cms.header?.searchPlaceholder)} value={q} onChange={(e) => setQ(e.target.value)} />
              <p aria-live="polite">{results.length}</p>
              <nav aria-label={tx(cms.header?.searchLabel)}>
                {results.map((page) => <Link key={page.to} to={page.to} onClick={() => { setSearchOpen(false); setQ(''); }}>{tx(page.label)}</Link>)}
              </nav>
              {!results.length && <p>{tx(cms.header?.searchEmpty)}</p>}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

function Footer() {
  const { tx, cms } = useTx();
  const footer = cms.footer || {};
  return (
    <footer className="portal-footer">
      <div className="portal-container">
        <div className="portal-footer-grid">
          <div className="portal-footer-intro">
            <Link to="/" className="portal-footer-brand">
              <span className="portal-footer-logo"><img src={cms.site?.logo || '/brand/smart-responsibility.png'} alt="" /></span>
              <span>{tx(cms.site?.brand)}</span>
            </Link>
            <p>{tx(footer.intro)}</p>
          </div>
          <nav aria-label={tx(footer.platformTitle)}>
            <h2>{tx(footer.platformTitle)}</h2>
            {(footer.platformLinks || []).map((item) => <Link key={item.to} to={item.to}>{tx(item.label)}</Link>)}
          </nav>
          <nav aria-label={tx(footer.exploreTitle)}>
            <h2>{tx(footer.exploreTitle)}</h2>
            {(footer.exploreLinks || []).map((item) => <Link key={item.to} to={item.to}>{tx(item.label)}</Link>)}
          </nav>
        </div>
        <div className="portal-footer-signoff">
          <div className="portal-national-logos">
            {(footer.logos || []).map((logo) => <img key={logo.src} alt={tx(logo.alt)} src={logo.src} />)}
          </div>
        </div>
        <div className="portal-footer-bottom">
          <p>{tx(footer.copyright)}</p>
          <nav>
            {(footer.policyLinks || []).map((item) => <Link key={item.to} to={item.to}>{tx(item.label)}</Link>)}
          </nav>
          <a href="#public-main">{tx(footer.backToTop)}</a>
        </div>
      </div>
    </footer>
  );
}

function useHomeMotion(ready) {
  useEffect(() => {
    const nodes = [...document.querySelectorAll('.portal-home .reveal')];
    if (!nodes.length) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || typeof IntersectionObserver !== 'function') {
      nodes.forEach((node) => node.classList.add('in', 'settled'));
      return undefined;
    }
    const settle = (node) => {
      const onEnd = (event) => {
        if (event.target !== node) return;
        node.classList.add('settled');
        node.removeEventListener('animationend', onEnd);
      };
      node.addEventListener('animationend', onEnd);
    };
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        settle(entry.target);
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -4% 0px' });
    nodes.forEach((node) => observer.observe(node));
    const revealVisible = () => {
      nodes.forEach((node) => {
        const rect = node.getBoundingClientRect();
        if (rect.top < window.innerHeight && rect.bottom > 0) {
          node.classList.add('in');
          settle(node);
        }
      });
    };
    const frame = window.requestAnimationFrame(revealVisible);
    const fallback = window.setTimeout(revealVisible, 1200);
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frame);
      window.clearTimeout(fallback);
    };
  }, [ready]);
}

function CountUp({ value }) {
  const ref = useRef(null);
  const raw = String(value ?? '');
  const target = Number(raw.replace(/[^\d.]/g, '')) || 0;
  const suffix = raw.replace(/[\d.,\s]/g, '');
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setShown(target);
      return undefined;
    }
    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      const tick = (now) => {
        const progress = Math.min(1, (now - start) / 1100);
        const eased = 1 - (1 - progress) ** 3;
        setShown(Math.round(target * eased));
        if (progress < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [target]);
  return <b ref={ref}>{shown}{suffix}</b>;
}

function Home() {
  const { tx, cms } = useTx();
  const { locale } = useI18n();
  const home = cms.home || {};
  const slides = home.slides || [];
  const [slide, setSlide] = useState(0);
  useHomeMotion(`${locale}-${slides.length}-${(home.initiatives?.cards || []).length}-${(home.services?.cards || []).length}-${(home.data?.stats || []).length}`);
  useEffect(() => {
    if (!slides.length) return undefined;
    const timer = setInterval(() => setSlide((s) => (s + 1) % slides.length), 6500);
    return () => clearInterval(timer);
  }, [slides.length]);
  const current = slides[slide] || slides[0] || {};
  const Chevron = () => <ChevronRight size={16} className="sector-chevron" />;
  const initiatives = home.initiatives || {};
  const services = home.services || {};
  const platform = home.platform || {};
  const environment = home.environment || {};
  const method = home.method || {};
  const data = home.data || {};
  const security = home.security || {};
  const contact = home.contact || {};
  return (
    <div className="portal-home">
      <section className="portal-hero" aria-roledescription="carousel">
        <div className="portal-hero-photo">
          {slides.map((item, i) => (
            <img key={`${item.image}-${i}`} src={item.image} alt="" className={i === slide ? 'active' : ''} />
          ))}
        </div>
        <div className="portal-hero-shade" />
        <div className="portal-container portal-hero-content" key={slide}>
          <p className="portal-eyebrow"><Leaf size={19} /> {tx(current.kicker)}</p>
          <h1>{tx(current.title)}</h1>
          <p className="portal-hero-description">{tx(current.body)}</p>
          <Link className="portal-button portal-button-white" to={current.to || '/'}>{tx(current.cta)}</Link>
        </div>
        <div className="portal-container portal-hero-controls">
          <div className="portal-dots">
            {slides.map((item, i) => (
              <button key={`${tx(item.title)}-${i}`} type="button" aria-pressed={i === slide} aria-label={tx(item.title)} onClick={() => setSlide(i)} />
            ))}
          </div>
          <div className="portal-slide-controls">
            <button type="button" aria-label="Previous" onClick={() => setSlide((slide + slides.length - 1) % Math.max(slides.length, 1))}><ChevronLeft size={18} /></button>
            <button type="button" aria-label="Next" onClick={() => setSlide((slide + 1) % Math.max(slides.length, 1))}><ChevronRight size={18} /></button>
          </div>
        </div>
      </section>

      <section className="portal-section portal-initiatives" id="initiatives">
        <div className="portal-container">
          <div className="portal-section-heading reveal">
            <div>
              <p className="portal-kicker">{tx(initiatives.kicker)}</p>
              <h2>{tx(initiatives.title)}</h2>
            </div>
            <Link className="portal-button portal-button-outline" to={initiatives.ctaTo || '/marketplace'}>{tx(initiatives.cta)}</Link>
          </div>
          <div className="portal-initiative-grid">
            {(initiatives.cards || []).map((card) => (
              <article className="portal-initiative-card reveal" key={card.to || card.image || tx(card.title)}>
                <Link className={`portal-card-image ${card.logoCard ? 'portal-card-image-logo' : ''}`} to={card.to}><img src={card.image} alt="" /></Link>
                <div className="portal-card-body">
                  <span className="portal-card-tag"><Leaf size={14} /> {tx(card.tag)}</span>
                  <h3><Link to={card.to}>{tx(card.title)}</Link></h3>
                  <p>{tx(card.body)}</p>
                  <Link className="portal-button portal-button-green" to={card.to}>{tx(card.cta)}</Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="portal-section portal-services" id="services">
        <div className="portal-container">
          <div className="portal-centered-heading reveal">
            <p className="portal-kicker">{tx(services.kicker)}</p>
            <h2>{tx(services.title)}</h2>
            <p>{tx(services.intro)}</p>
          </div>
          <div className="portal-service-grid">
            {(services.cards || []).map((card) => {
              const Icon = cmsIcon(HOME_ICONS, card.icon, Users);
              return (
                <article className="portal-service-card reveal" key={card.to || card.icon || tx(card.title)}>
                  <span className="portal-icon"><Icon size={24} /></span>
                  <h3>{tx(card.title)}</h3>
                  <ul>{(card.items || []).map((item, index) => <li key={`${card.to || card.icon}-${index}`}>{tx(item)}</li>)}</ul>
                  <Link className="portal-button portal-button-green" to={card.to || '/services'}>{tx(services.cta)}</Link>
                </article>
              );
            })}
          </div>
          <div className="portal-section-action reveal">
            <Link className="portal-button portal-button-outline" to={services.viewAllTo || '/services'}>{tx(services.viewAll)}</Link>
          </div>
        </div>
      </section>

      <section className="portal-platform reveal" id="platform">
        <div className="portal-container">
          <span className="portal-platform-icon"><Sprout size={28} /></span>
          <p className="portal-kicker">{platform.kicker}</p>
          <h2>{tx(platform.title)}</h2>
          <p>{tx(platform.body)}</p>
          <div className="portal-platform-actions">
            <Link className="portal-button portal-button-white" to={platform.primaryTo || '/providers/join'}>{tx(platform.primaryCta)}</Link>
            <Link className="portal-button portal-button-light-outline" to={platform.secondaryTo || '/request-demo'}>{tx(platform.secondaryCta)}</Link>
          </div>
        </div>
      </section>

      <section className="portal-section" id="sectors">
        <div className="portal-container portal-environment-grid">
          <div className="portal-environment-photo reveal">
            <img src={environment.image} alt={tx(environment.imageAlt)} />
            <span><MapPin size={16} /> {tx(environment.badge)}</span>
          </div>
          <div className="portal-environment-copy reveal">
            <p className="portal-kicker">{tx(environment.kicker)}</p>
            <h2>{tx(environment.title)}</h2>
            <p>{tx(environment.body)}</p>
            <div className="portal-sector-links">
              {(environment.links || []).map((item) => {
                const Icon = cmsIcon(HOME_ICONS, item.icon, Sprout);
                return <Link key={item.to} to={item.to}><Icon size={21} /><span>{tx(item.label)}</span><Chevron /></Link>;
              })}
            </div>
            <Link className="portal-button portal-button-green" to={environment.ctaTo || '/sectors'}>{tx(environment.cta)}</Link>
          </div>
        </div>
      </section>

      <section className="portal-section portal-method" id="method">
        <div className="portal-container">
          <div className="portal-centered-heading reveal">
            <p className="portal-kicker">{tx(method.kicker)}</p>
            <h2>{tx(method.title)}</h2>
          </div>
          <div className="portal-method-grid">
            {(method.steps || []).map((step) => {
              const Icon = cmsIcon(HOME_ICONS, step.icon, ClipboardList);
              return (
                <article className="reveal" key={step.icon || tx(step.title)}>
                  <span className="portal-icon"><Icon size={26} /></span>
                  <h3>{tx(step.title)}</h3>
                  <p>{tx(step.body)}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="portal-section portal-data" id="data">
        <div className="portal-container">
          <div className="portal-centered-heading reveal">
            <p className="portal-kicker">{tx(data.kicker)}</p>
            <h2>{tx(data.title)}</h2>
          </div>
          <div className="portal-data-grid">
            {(data.stats || []).map((stat) => {
              const Icon = cmsIcon(HOME_ICONS, stat.icon, Leaf);
              return <div className="reveal" key={stat.icon || stat.value || tx(stat.label)}><Icon size={28} /><CountUp value={stat.value} /><p>{tx(stat.label)}</p></div>;
            })}
          </div>
          <div className="portal-data-note reveal">
            <ShieldCheck size={22} />
            <p>
              <b>{tx(data.noteTitle)}</b>
              <span>{tx(data.noteBody)}</span>
            </p>
            <Link className="portal-button portal-button-outline" to={data.ctaTo || '/request-demo'}>{tx(data.cta)}</Link>
          </div>
        </div>
      </section>

      <section className="portal-section portal-security" id="security">
        <div className="portal-container portal-security-layout">
          <div className="portal-security-intro reveal">
            <span className="portal-security-emblem"><ShieldCheck size={32} /></span>
            <p className="portal-kicker">{tx(security.kicker)}</p>
            <h2>{tx(security.title)}</h2>
            <p>{tx(security.body)}</p>
            <Link className="portal-button portal-button-light-outline" to={security.ctaTo || '/privacy'}>{tx(security.cta)}</Link>
          </div>
          <div className="portal-security-grid">
            {(security.cards || []).map((card) => {
              const Icon = cmsIcon(HOME_ICONS, card.icon, ShieldCheck);
              return <article className="reveal" key={card.icon || tx(card.title)}><Icon size={22} /><h3>{tx(card.title)}</h3><p>{tx(card.body)}</p></article>;
            })}
          </div>
        </div>
      </section>

      <section className="portal-contact-band reveal">
        <div className="portal-container">
          <div>
            <h2>{tx(contact.title)}</h2>
            <p>{tx(contact.body)}</p>
          </div>
          <Link className="portal-button portal-button-green" to={contact.ctaTo || '/request-demo'}>{tx(contact.cta)}</Link>
        </div>
      </section>
    </div>
  );
}

function HashScroll() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
      return undefined;
    }
    const id = hash.replace('#', '');
    const scroll = () => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    scroll();
    const first = setTimeout(scroll, 80);
    const second = setTimeout(scroll, 350);
    return () => { clearTimeout(first); clearTimeout(second); };
  }, [pathname, hash]);
  return null;
}

function CmsPreviewBridge() {
  const location = useLocation();
  useEffect(() => {
    if (!isCmsPreviewFrame()) return undefined;
    function post(payload) {
      window.parent.postMessage(payload, window.location.origin);
    }
    function onClick(event) {
      const link = event.target.closest('a');
      if (link) {
        const href = link.getAttribute('href') || '';
        event.preventDefault();
        event.stopPropagation();
        if (!href || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('http')) return;
        if (href.startsWith('#')) {
          document.getElementById(href.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
        post({ type: 'gi-cms-navigate', path: href });
        return;
      }
      const image = event.target.closest('img');
      const texts = [];
      let node = event.target;
      for (let i = 0; i < 6 && node; i += 1) {
        const text = (node.innerText || node.textContent || '').trim();
        if (text && text.length <= 400) texts.push(text);
        node = node.parentElement;
      }
      post({
        type: 'gi-cms-select',
        texts,
        text: texts[0] || '',
        src: image?.getAttribute('src') || ''
      });
    }
    function onSubmit(event) {
      event.preventDefault();
      event.stopPropagation();
    }
    const wrapHistory = (method) => {
      const original = window.history[method].bind(window.history);
      window.history[method] = (state, title, url) => {
        if (url) {
          const next = new URL(String(url), window.location.origin);
          if (next.origin === window.location.origin) {
            post({ type: 'gi-cms-navigate', path: `${next.pathname}${next.search}${next.hash}` });
            return;
          }
        }
        return original(state, title, url);
      };
      return original;
    };
    const originalPush = wrapHistory('pushState');
    const originalReplace = wrapHistory('replaceState');
    document.addEventListener('click', onClick, true);
    document.addEventListener('submit', onSubmit, true);
    post({ type: 'gi-cms-preview-ready', path: `${location.pathname}${location.search}${location.hash}` });
    return () => {
      window.history.pushState = originalPush;
      window.history.replaceState = originalReplace;
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('submit', onSubmit, true);
    };
  }, [location.pathname, location.search, location.hash]);
  return null;
}

export default function PublicSite() {
  const { pathname } = useLocation();
  const { reload } = useCms();
  const preview = isCmsPreviewFrame();
  useEffect(() => { if (!preview) reload(); }, [pathname, preview, reload]);
  return (
    <div className="portal-site">
      {preview && <CmsPreviewBridge />}
      <HashScroll />
      <Header />
      <main id="public-main">
        <PageFrame>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/how-to-use" element={<HowPage />} />
          <Route path="/plans" element={<PlansPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/signup/complete" element={<SignupCompletePage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/afforestation" element={<AfforestationPage />} />
          <Route path="/afforestation/plants" element={<PlantsPage />} />
          <Route path="/afforestation/selector" element={<SelectorPage />} />
          <Route path="/afforestation/calculator" element={<CalculatorPage />} />
          <Route path="/marketplace" element={<MarketplacePage />} />
          <Route path="/marketplace/:id" element={<TenderPublic />} />
          <Route path="/projects" element={<PublicProjectsPage />} />
          <Route path="/projects/:id" element={<PublicProjectDetailPage />} />
          <Route path="/invite/:token" element={<InvitePage />} />
          <Route path="/providers" element={<ProvidersPage />} />
          <Route path="/providers/join" element={<ProviderJoinPage />} />
          <Route path="/providers/join/complete" element={<ProviderJoinCompletePage />} />
          <Route path="/volunteers/join" element={<VolunteerJoinPage />} />
          <Route path="/volunteers/join/complete" element={<VolunteerJoinCompletePage />} />
          <Route path="/volunteers" element={<PublicVolunteersPage />} />
          <Route path="/volunteers/:id" element={<PublicVolunteerDetailPage />} />
          <Route path="/providers/:id" element={<PublicProviderDetailPage />} />
          <Route path="/sectors" element={<SectorsPage />} />
          <Route path="/sectors/:code" element={<SectorDetail />} />
          <Route path="/data" element={<DataPage />} />
          <Route path="/news" element={<NewsPage />} />
          <Route path="/news/:slug" element={<BlogPostPage />} />
          <Route path="/gallery" element={<GalleryPage />} />
          <Route path="/faq" element={<FaqPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/complaints" element={<ComplaintsPage />} />
          <Route path="/request-demo" element={<DemoPage />} />
          <Route path="/participation" element={<ParticipationPage />} />
          <Route path="/help" element={<HelpPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/open-data" element={<OpenDataPage />} />
          <Route path="/initiatives/green-muzahimiyah" element={<MuzahimiyahPage />} />
          <Route path="/sitemap" element={<SitemapPage />} />
          <Route path="/accessibility" element={<AccessibilityPage />} />
          <Route path="/client-charter" element={<CharterPage />} />
          <Route path="/cookie-policy" element={<CookiePage />} />
          <Route path="/service-level" element={<ServiceLevelPage />} />
          <Route path="/mobile-apps" element={<MobileAppsPage />} />
          <Route path="/important-links" element={<ImportantLinksPage />} />
          <Route path="/report-concern" element={<ReportConcernPage />} />
          <Route path="/sign-language-support" element={<SignLanguagePage />} />
          <Route path="/rss" element={<RssPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        </PageFrame>
      </main>
      <PageFeedback />
      <Footer />
    </div>
  );
}
