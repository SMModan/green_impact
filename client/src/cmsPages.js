import { SECTOR_CATALOGUE } from './pages/sectorCatalogue.js';

export const CMS_CHROME = [
  { key: 'site', path: ['site'], en: 'Brand', ar: 'الهوية' },
  { key: 'header', path: ['header'], en: 'Header', ar: 'الترويسة' },
  { key: 'footer', path: ['footer'], en: 'Footer', ar: 'التذييل' },
  { key: 'helpSidebar', path: ['helpSidebar'], en: 'Help sidebar', ar: 'شريط المساعدة' },
  { key: 'feedback', path: ['feedback'], en: 'Page feedback', ar: 'تقييم الصفحة' },
  { key: 'sitePages', path: ['sitePages'], en: 'Search pages', ar: 'صفحات البحث' }
];

const PAGE_GROUPS = [
  {
    key: 'main',
    en: 'Main pages',
    ar: 'الصفحات الرئيسية',
    pages: [
      { path: '/', en: 'Home', ar: 'الرئيسية', sections: [['home']] },
      { path: '/about', en: 'About the platform', ar: 'عن المنصة', sections: [['pages', 'about']] },
      { path: '/how-to-use', en: 'How to use', ar: 'كيفية الاستخدام', sections: [['pages', 'how']] },
      { path: '/plans', en: 'Plans & subscriptions', ar: 'الباقات والاشتراكات', sections: [['pages', 'plans']] },
      { path: '/signup', en: 'Organisation signup', ar: 'تسجيل منظمة', sections: [] },
      { path: '/help', en: 'Help & support', ar: 'المساعدة والدعم', sections: [['pages', 'help']] }
    ]
  },
  {
    key: 'services',
    en: 'Services',
    ar: 'الخدمات',
    pages: [
      { path: '/services', en: 'E-services', ar: 'الخدمات الإلكترونية', sections: [['pages', 'services']] },
      { path: '/sectors', en: 'Sustainability sectors', ar: 'قطاعات الاستدامة', sections: [['sectors']] },
      { path: '/marketplace', en: 'Initiatives & opportunities', ar: 'المبادرات والفرص', sections: [['marketplace']] },
      { path: '/projects', en: 'Public projects', ar: 'المشاريع العامة', sections: [] },
      { path: '/providers', en: 'Service providers', ar: 'مقدمو الخدمات', sections: [['pages', 'providers']] },
      { path: '/providers/join', en: 'Register as a provider', ar: 'التسجيل كمزوّد', sections: [] },
      { path: '/providers/join/complete', en: 'Complete provider information', ar: 'استكمال معلومات المزوّد', sections: [] },
      { path: '/volunteers/join', en: 'Register as a volunteer', ar: 'التسجيل كمتطوع', sections: [] },
      { path: '/afforestation', en: 'Afforestation', ar: 'التشجير', sections: [['afforestation']] },
      { path: '/afforestation/plants', en: 'Plant encyclopedia', ar: 'الموسوعة النباتية', sections: [] },
      { path: '/afforestation/selector', en: 'Species selector', ar: 'مرشّح الأنواع', sections: [] },
      { path: '/afforestation/calculator', en: 'Impact calculator', ar: 'حاسبة الأثر', sections: [] },
      { path: '/initiatives/green-muzahimiyah', en: 'Green Muzahimiyah', ar: 'المزاحمية الخضراء', sections: [['muzahimiyah']] }
    ]
  },
  {
    key: 'media',
    en: 'Media & data',
    ar: 'الإعلام والبيانات',
    pages: [
      { path: '/news', en: 'News & guides', ar: 'المستجدات والأدلة', sections: [['pages', 'news']] },
      { path: '/gallery', en: 'Photo gallery', ar: 'معرض الصور', sections: [['pages', 'gallery']] },
      { path: '/data', en: 'Data & indicators', ar: 'البيانات والمؤشرات', sections: [['pages', 'data']] },
      { path: '/open-data', en: 'Open resources', ar: 'الموارد المفتوحة', sections: [['pages', 'openData']] },
      { path: '/participation', en: 'E-participation', ar: 'المشاركة الإلكترونية', sections: [['pages', 'participation']] },
      { path: '/rss', en: 'RSS', ar: 'RSS', sections: [['pages', 'rss']] },
      { path: '/sitemap', en: 'Sitemap', ar: 'خريطة الموقع', sections: [['pages', 'sitemap'], ['sitePages']] }
    ]
  },
  {
    key: 'help',
    en: 'Help & forms',
    ar: 'المساعدة والنماذج',
    pages: [
      { path: '/faq', en: 'FAQ', ar: 'الأسئلة الشائعة', sections: [['pages', 'faq']] },
      { path: '/contact', en: 'Contact us', ar: 'تواصل معنا', sections: [['forms', 'contact']] },
      { path: '/complaints', en: 'Make a complaint', ar: 'تقديم شكوى', sections: [['forms', 'complaint']] },
      { path: '/report-concern', en: 'Report a concern', ar: 'الإبلاغ عن مخالفة', sections: [['forms', 'concern']] },
      { path: '/sign-language-support', en: 'Sign language support', ar: 'الدعم بلغة الإشارة', sections: [['forms', 'signLanguage']] },
      { path: '/request-demo', en: 'Request a demo', ar: 'طلب عرض توضيحي', sections: [['pages', 'demo']] }
    ]
  },
  {
    key: 'legal',
    en: 'Legal & policies',
    ar: 'السياسات',
    pages: [
      { path: '/privacy', en: 'Privacy policy', ar: 'سياسة الخصوصية', sections: [['legal', 'privacy']] },
      { path: '/terms', en: 'Terms of use', ar: 'شروط الاستخدام', sections: [['legal', 'terms']] },
      { path: '/cookie-policy', en: 'Cookie policy', ar: 'سياسة ملفات الارتباط', sections: [['pages', 'cookies']] },
      { path: '/accessibility', en: 'Accessibility', ar: 'إمكانية الوصول', sections: [['pages', 'accessibility']] },
      { path: '/client-charter', en: 'Client charter', ar: 'ميثاق المستفيد', sections: [['pages', 'charter']] },
      { path: '/service-level', en: 'Service level', ar: 'مستوى الخدمة', sections: [['pages', 'serviceLevel']] },
      { path: '/mobile-apps', en: 'Mobile applications', ar: 'تطبيقات الجوال', sections: [['pages', 'mobileApps']] },
      { path: '/important-links', en: 'Important links', ar: 'روابط مهمة', sections: [['pages', 'importantLinks']] }
    ]
  }
];

const SECTOR_PAGES = SECTOR_CATALOGUE.map((sector) => ({
  path: `/sectors/${sector.code}`,
  en: sector.nameEn,
  ar: sector.nameAr,
  sections: [['sectors']],
  group: 'sectors'
}));

export const CMS_PAGE_GROUPS = [
  ...PAGE_GROUPS,
  {
    key: 'sectors',
    en: 'Sector pages',
    ar: 'صفحات القطاعات',
    pages: SECTOR_PAGES
  }
];

export const CMS_SITE_PAGES = CMS_PAGE_GROUPS.flatMap((group) => group.pages);

export function findCmsPage(pathname) {
  const path = String(pathname || '/').split('?')[0].split('#')[0] || '/';
  const clean = path.replace(/\/$/, '') || '/';
  return CMS_SITE_PAGES.find((page) => page.path === clean)
    || CMS_SITE_PAGES.find((page) => page.path !== '/' && clean.startsWith(`${page.path}/`))
    || null;
}

export function previewSrc(path) {
  const [base, hash] = String(path || '/').split('#');
  const join = base.includes('?') ? '&' : '?';
  return `${base}${join}cmsPreview=1${hash ? `#${hash}` : ''}`;
}

export function isCmsPreviewFrame() {
  try {
    return window.parent !== window && new URLSearchParams(window.location.search).get('cmsPreview') === '1';
  } catch {
    return false;
  }
}

export function getByPath(source, path) {
  return (path || []).reduce((cursor, key) => (cursor == null ? cursor : cursor[key]), source);
}

function isBi(value) {
  return value && typeof value === 'object' && !Array.isArray(value) && ('ar' in value || 'en' in value);
}

export function findCmsPath(node, needle, path = []) {
  const text = String(needle || '').trim();
  if (!text || node == null) return null;
  if (typeof node === 'string' && node.trim() === text) return path;
  if (isBi(node) && [node.ar, node.en].some((value) => String(value || '').trim() === text)) return path;
  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i += 1) {
      const found = findCmsPath(node[i], text, [...path, i]);
      if (found) return found;
    }
    return null;
  }
  if (typeof node === 'object') {
    for (const [key, value] of Object.entries(node)) {
      const found = findCmsPath(value, text, [...path, key]);
      if (found) return found;
    }
  }
  return null;
}
