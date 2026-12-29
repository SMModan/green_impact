import { LEGAL_DRAFTS } from './pages/legalContent.js';
import {
  GREEN_GOALS, GREEN_IMPACTS, GREEN_PARTNERS, GREEN_STEPS, GREEN_TRACKS
} from './pages/muzahimiyahContent.js';

export const bi = (ar, en) => ({ ar, en });

export const CMS_DEFAULTS = {
  site: {
    brand: bi('الأثر الأخضر', 'GreenImpact'),
    brandAlt: bi('GreenImpact', 'الأثر الأخضر'),
    logo: '/brand/smart-responsibility.png'
  },
  header: {
    menus: [
      {
        to: '/about',
        label: bi('عن المنصة', 'About us'),
        items: [
          { to: '/about', label: bi('الأثر الأخضر', 'Our platform') },
          { to: '/how-to-use', label: bi('منهجية العمل', 'How it works') },
          { to: '/#security', label: bi('حماية البيانات', 'Data security') },
          { to: '/plans', label: bi('الباقات', 'Plans & subscriptions') }
        ]
      },
      {
        to: '/projects',
        label: bi('المشاريع', 'Projects'),
        items: [
          { to: '/projects', label: bi('المشاريع', 'Projects') },
          { to: '/marketplace', label: bi('المنافسات المفتوحة', 'Open tenders') }
        ]
      },
      {
        to: '/volunteers',
        label: bi('التطوع', 'Volunteering'),
        items: [
          { to: '/volunteers', label: bi('فرص التطوع', 'Volunteer opportunities') },
          { to: '/volunteers/join', label: bi('سجّل كمتطوع', 'Register as a volunteer') }
        ]
      },
      {
        to: '/services',
        label: bi('الخدمات الإلكترونية', 'E-services'),
        items: [
          { to: '/services', label: bi('جميع الخدمات', 'All services') },
          { to: '/afforestation', label: bi('خدمات التشجير', 'Afforestation') },
          { to: '/providers', label: bi('مقدمو الخدمات', 'Service providers') },
          { to: '/providers/join', label: bi('سجّل منشأتك مزوّداً', 'Register as a provider') }
        ]
      },
      {
        to: '/news',
        label: bi('المركز الإعلامي', 'Media center'),
        items: [
          { to: '/news', label: bi('المستجدات والأدلة', 'News & guides') },
          { to: '/gallery', label: bi('معرض الصور', 'Photo gallery') },
          { to: '/initiatives/green-muzahimiyah', label: bi('المزاحمية الخضراء', 'Green Muzahimiyah') },
          { to: '/participation', label: bi('المشاركة الإلكترونية', 'E-participation') },
          { to: '/sectors', label: bi('قطاعات الاستدامة', 'Sustainability sectors') }
        ]
      },
      {
        to: '/data',
        label: bi('البيانات والمؤشرات', 'Data & indicators'),
        items: [
          { to: '/data', label: bi('مكتبات القياس', 'Measurement libraries') },
          { to: '/open-data', label: bi('الموارد المفتوحة', 'Open resources') },
          { to: '/marketplace', label: bi('المبادرات والفرص', 'Initiatives & opportunities') }
        ]
      },
      {
        to: '/help',
        label: bi('المساعدة', 'Help & support'),
        items: [
          { to: '/contact', label: bi('تواصل معنا', 'Contact us') },
          { to: '/faq', label: bi('الأسئلة الشائعة', 'FAQ') },
          { to: '/complaints', label: bi('تقديم شكوى', 'Make a complaint') },
          { to: '/request-demo', label: bi('طلب عرض توضيحي', 'Request a demo') }
        ]
      }
    ],
    registerCta: bi('سجّل كمقدم خدمة', 'Register as a provider'),
    searchTitle: bi('كيف يمكننا مساعدتك؟', 'How can we help?'),
    searchLabel: bi('ابحث عن صفحة أو خدمة', 'Find a page or service'),
    searchPlaceholder: bi('مثال: التشجير، الخصوصية، تواصل معنا', 'Try afforestation, privacy or contact'),
    searchEmpty: bi('جرّب كلمة أخرى أو تواصل مع فريقنا.', 'Try another term or contact our team.')
  },
  footer: {
    intro: bi(
      'مسؤولية تجمعنا، وأثر ينمو. أدوات متكاملة للمبادرات والاستدامة وقياس الأثر.',
      'Shared responsibility. Growing impact. Connected tools for initiatives, sustainability and measurable outcomes.'
    ),
    platformTitle: bi('المنصة', 'The platform'),
    platformLinks: [
      { to: '/about', label: bi('عن الأثر الأخضر', 'About GreenImpact') },
      { to: '/how-to-use', label: bi('كيفية الاستخدام', 'How it works') },
      { to: '/news', label: bi('المستجدات والأدلة', 'News & guides') },
      { to: '/gallery', label: bi('معرض الصور', 'Photo gallery') },
      { to: '/faq', label: bi('الأسئلة الشائعة', 'Frequently asked questions') }
    ],
    exploreTitle: bi('استكشف', 'Explore'),
    exploreLinks: [
      { to: '/initiatives/green-muzahimiyah', label: bi('المزاحمية الخضراء', 'Green Muzahimiyah') },
      { to: '/afforestation', label: bi('التشجير', 'Afforestation') },
      { to: '/sectors', label: bi('قطاعات الاستدامة', 'Sustainability sectors') },
      { to: '/data', label: bi('البيانات والمؤشرات', 'Data & indicators') },
      { to: '/volunteers', label: bi('التطوع', 'Volunteering') }
    ],
    copyright: bi('© 2026 الأثر الأخضر. جميع الحقوق محفوظة.', '© 2026 GreenImpact. All rights reserved.'),
    policyLinks: [
      { to: '/privacy', label: bi('الخصوصية', 'Privacy') },
      { to: '/terms', label: bi('الشروط والأحكام', 'Terms & conditions') },
      { to: '/sitemap', label: bi('خريطة الموقع', 'Sitemap') }
    ],
    backToTop: bi('العودة إلى الأعلى', 'Back to top'),
    logos: [
      { src: '/media/mewa/year-of-ai.svg', alt: bi('عام الذكاء الاصطناعي', 'Year of AI') },
      { src: '/media/mewa/vision-2030.svg', alt: bi('رؤية السعودية 2030', 'Saudi Vision 2030') }
    ]
  },
  home: {
    slides: [
      {
        image: '/media/hero-poster.jpg',
        kicker: bi('معًا نحو تنمية مستدامة', 'Together for sustainable development'),
        title: bi('أثر ينمو.. ومستقبل يزدهر', 'Growing impact. A thriving future.'),
        body: bi(
          'نربط المسؤولية المجتمعية بالعمل البيئي، ونحوّل المبادرات إلى أثر قابل للقياس.',
          'Connecting social responsibility with environmental action. Turning every initiative into measurable impact.'
        ),
        cta: bi('سجّل كمقدم خدمة', 'Register as a provider'),
        to: '/providers/join'
      },
      {
        image: '/media/afforestation/hero-home.jpg',
        kicker: bi('من أجل وطن أكثر خضرة', 'For a greener tomorrow'),
        title: bi('طبيعتنا.. مسؤوليتنا', 'Our nature. Our responsibility.'),
        body: bi(
          'اكتشف قطاعات الاستدامة، وابدأ مبادرة تصنع فرقًا للإنسان والبيئة.',
          'Explore sustainability sectors and start an initiative that makes a difference for people and nature.'
        ),
        cta: bi('استكشف القطاعات', 'Explore sectors'),
        to: '/sectors'
      },
      {
        image: '/media/afforestation/mangrove-farm.jpg',
        kicker: bi('استعادة النظم البيئية', 'Restoring our ecosystems'),
        title: bi('نزرع اليوم.. لنحصد الغد', 'Plant today. Restore tomorrow.'),
        body: bi(
          'خطط لمشاريع التشجير، واختر الأنواع الملائمة، وتابع الأثر البيئي لمبادرتك.',
          'Plan an afforestation project, choose suitable species and understand the environmental impact of your initiative.'
        ),
        cta: bi('اكتشف التشجير', 'Explore afforestation'),
        to: '/afforestation'
      }
    ],
    initiatives: {
      kicker: bi('من الفكرة إلى الأثر', 'FROM IDEAS TO IMPACT'),
      title: bi('مبادرات تصنع الفرق', 'Initiatives that make a difference'),
      cta: bi('جميع المبادرات', 'Explore all initiatives'),
      ctaTo: '/marketplace',
      cards: [
        {
          image: '/media/afforestation/hero-home.jpg',
          logoCard: false,
          to: '/sectors',
          tag: bi('البيئة والاستدامة', 'Environment & Sustainability'),
          title: bi('مبادرات اليوم.. لمستقبل أكثر استدامة', 'Local action. Lasting environmental impact.'),
          body: bi('استكشف قطاعات الاستدامة واربط مبادرتك بالأهداف الوطنية.', 'Discover sustainability sectors and connect your initiative with national goals.'),
          cta: bi('اكتشف المزيد', 'Learn more')
        },
        {
          image: '/brand/smart-responsibility.png',
          logoCard: true,
          to: '/initiatives/green-muzahimiyah',
          tag: bi('مبادرة مقترحة · 2027–2030', 'Proposed initiative · 2027–2030'),
          title: bi('مبادرة المزاحمية الخضراء', 'Green Muzahimiyah. Growing together.'),
          body: bi('اكتشف نموذجًا يجمع المسؤولية البيئية والاجتماعية والذكية لأثر مستدام.', 'Discover a proposed model connecting environmental, social and digital responsibility.'),
          cta: bi('اكتشف المزيد', 'Learn more')
        },
        {
          image: '/media/afforestation/park.jpg',
          logoCard: false,
          to: '/marketplace',
          tag: bi('المسؤولية المجتمعية', 'Social responsibility'),
          title: bi('فرص تجمع الشركاء لصناعة الأثر', 'Connecting the people who make a difference.'),
          body: bi('اكتشف فرص المبادرات ومقدمي الخدمات في مكان واحد.', 'Find initiatives, opportunities and experienced service providers in one place.'),
          cta: bi('اكتشف المزيد', 'Learn more')
        }
      ]
    },
    services: {
      kicker: bi('خدمات متكاملة.. لاحتياجاتك', 'CONNECTED SERVICES. SHARED PURPOSE.'),
      title: bi('الخدمات الإلكترونية', 'E-services'),
      intro: bi('حلول متكاملة تمكّن كل قطاع من تحقيق أثر مستدام.', 'Practical tools to help every sector create sustainable impact.'),
      cta: bi('استكشف الخدمات', 'Explore services'),
      viewAll: bi('عرض جميع الخدمات', 'View all services'),
      viewAllTo: '/services',
      cards: [
        { icon: 'Users', title: bi('القطاع غير الربحي', 'Nonprofit organizations'), items: [bi('إدارة المبادرات والمشاريع', 'Initiative & project management'), bi('قياس الأثر المجتمعي', 'Social impact measurement'), bi('إدارة المتطوعين والمستفيدين', 'Volunteers & beneficiaries')], to: '/services' },
        { icon: 'Building2', title: bi('قطاع الأعمال', 'Business sector'), items: [bi('برامج المسؤولية المجتمعية', 'Corporate social responsibility'), bi('الاستدامة والحوكمة', 'Sustainability & governance'), bi('الشراكات ومتابعة الأثر', 'Partnerships & impact tracking')], to: '/services' },
        { icon: 'Globe', title: bi('القطاع العام', 'Public sector'), items: [bi('مواءمة الأهداف الوطنية', 'National goal alignment'), bi('المؤشرات والتقارير', 'Indicators & reporting'), bi('حوكمة المبادرات', 'Initiative governance')], to: '/request-demo' },
        { icon: 'Handshake', title: bi('مقدمو الخدمات', 'Service providers'), items: [bi('عرض الخدمات والخبرات', 'Showcase services & expertise'), bi('الوصول إلى فرص جديدة', 'Discover new opportunities'), bi('بناء شراكات مستدامة', 'Build lasting partnerships')], to: '/providers/join' }
      ]
    },
    platform: {
      kicker: 'GREENIMPACT',
      title: bi('منصة واحدة.. لأثر متكامل', 'One platform. A world of impact.'),
      body: bi(
        'من التخطيط للمبادرات وإدارة الشراكات إلى قياس النتائج وإعداد التقارير. الأثر الأخضر تجمع أدوات الاستدامة والعمل المجتمعي في تجربة موحدة، تدعم قراراتك وتوثّق أثر أعمالك.',
        'From planning initiatives and managing partnerships to measuring outcomes and reporting results. GreenImpact brings sustainability and social impact into one connected experience, helping you make informed decisions and document your progress.'
      ),
      primaryCta: bi('سجّل كمقدم خدمة', 'Register as a provider'),
      primaryTo: '/providers/join',
      secondaryCta: bi('طلب عرض توضيحي', 'Request a demo'),
      secondaryTo: '/request-demo'
    },
    environment: {
      image: '/media/afforestation/hero-home.jpg',
      imageAlt: bi('الجبال والغطاء النباتي في المملكة العربية السعودية', 'Mountains and vegetation in Saudi Arabia'),
      badge: bi('طبيعة تلهم.. وأثر يستمر', 'Inspired by nature. Driven by impact.'),
      kicker: bi('للإنسان والبيئة', 'FOR PEOPLE AND THE PLANET'),
      title: bi('ننمو معًا، ونحافظ على ما يهم', 'Growing together. Protecting what matters.'),
      body: bi(
        'كل مبادرة فرصة لبناء مستقبل أفضل. استكشف قطاعات التنمية، وخطط لمشاريع تعزز جودة الحياة وتحافظ على الموارد الطبيعية.',
        'Every initiative is an opportunity to build a better future. Explore development sectors and plan projects that improve quality of life and protect natural resources.'
      ),
      links: [
        { to: '/afforestation', icon: 'Sprout', label: bi('التشجير والغطاء النباتي', 'Afforestation & vegetation') },
        { to: '/sectors', icon: 'Droplets', label: bi('البيئة والاستدامة', 'Environment & sustainability') },
        { to: '/marketplace', icon: 'Handshake', label: bi('المبادرات المجتمعية', 'Community initiatives') }
      ],
      cta: bi('استكشف جميع القطاعات', 'Explore all sectors'),
      ctaTo: '/sectors'
    },
    method: {
      kicker: bi('رحلتك مع الأثر الأخضر', 'YOUR PATH TO MEANINGFUL CHANGE'),
      title: bi('من طموحك.. إلى أثر ملموس', 'From ambition to measurable impact'),
      steps: [
        { icon: 'ClipboardList', title: bi('خطط لمبادرتك', 'Plan your initiative'), body: bi('حدد أهدافك، ونظّم فريقك، واربط مشروعك بالأولويات المناسبة.', 'Define your goals, organize your team and connect your project to relevant priorities.') },
        { icon: 'Handshake', title: bi('فعّل شراكاتك', 'Bring partners together'), body: bi('تعاون مع مقدمي الخدمات والشركاء لإدارة التنفيذ ومتابعة التقدم.', 'Work with providers and partners to manage delivery and track progress.') },
        { icon: 'FileCheck2', title: bi('قِس وشارك الأثر', 'Measure and share results'), body: bi('تابع المؤشرات ووثّق النتائج بتقارير تساعدك على اتخاذ القرار.', 'Track indicators and document outcomes with reports that support better decisions.') }
      ]
    },
    data: {
      kicker: bi('معرفة تدعم القرار', 'KNOWLEDGE THAT GUIDES ACTION'),
      title: bi('بيانات ومؤشرات', 'Data & indicators'),
      stats: [
        { icon: 'Leaf', value: '15', label: bi('مرجع للمواءمة الوطنية والدولية', 'National & international alignment references') },
        { icon: 'ChartColumn', value: '28', label: bi('مؤشر في مكتبة قياس الأثر', 'Indicators in the impact library') },
        { icon: 'ShieldCheck', value: '51', label: bi('متطلب في مكتبة الامتثال', 'Requirements in the compliance library') },
        { icon: 'Layers', value: '202', label: bi('هدف مرتبط بالمراجع', 'Targets connected to references') }
      ],
      noteTitle: bi('أدوات مواءمة وقياس في مكان واحد', 'Alignment and measurement, connected'),
      noteBody: bi('استكشف المراجع والمؤشرات داخل المنصة.', 'Explore the references and indicator libraries inside the platform.'),
      cta: bi('اكتشف المنصة', 'See the platform'),
      ctaTo: '/request-demo'
    },
    security: {
      kicker: bi('حماية البيانات والثقة', 'DATA PROTECTION & TRUST'),
      title: bi('مصممة مع مراعاة أمان بياناتك', 'Designed with your data security in mind.'),
      body: bi(
        'بيانات مؤسستك تستحق العناية. تجمع المنصة ضوابط الوصول وإدارة الجلسات وسجل العمليات لدعم الاستخدام المسؤول للبيانات.',
        'Your organization’s information deserves care. Access controls, session management and activity records help your team handle data responsibly.'
      ),
      cta: bi('اطّلع على سياسة الخصوصية', 'Read our privacy policy'),
      ctaTo: '/privacy',
      cards: [
        { icon: 'Building2', title: bi('الوصول ضمن مؤسستك', 'Organization-scoped access'), body: bi('تتحقق المنصة من العضوية النشطة وسياق المؤسسة عند الوصول إلى البيانات.', 'Active membership and organization context are checked when accessing organization data.') },
        { icon: 'LockKeyhole', title: bi('صلاحيات حسب الدور', 'Permissions by role'), body: bi('تحدّد صلاحيات الفريق العمليات المتاحة لكل مستخدم.', 'Team permissions control which actions each user can perform.') },
        { icon: 'Fingerprint', title: bi('جلسات مُدارة', 'Managed sessions'), body: bi('جلسات موقّعة ومحددة المدة، مع إمكانية إلغائها من جهة الخادم.', 'Signed, time-limited sessions can be revoked on the server.') },
        { icon: 'History', title: bi('سجل للعمليات', 'Activity audit trail'), body: bi('تسجّل المنصة العمليات المهمة لدعم المراجعة والمساءلة.', 'Material actions are recorded to support review and accountability.') }
      ]
    },
    contact: {
      title: bi('ابدأ بخطوة.. واصنع أثرًا', 'Take the first step. Make an impact.'),
      body: bi('فريقنا يساعدك على اختيار الحل المناسب لمؤسستك.', 'Our team can help you find the right solution for your organization.'),
      cta: bi('تواصل معنا', 'Contact our team'),
      ctaTo: '/request-demo'
    }
  },
  pages: {
    about: {
      crumb: bi('عن المنصة', 'About the platform'),
      kicker: bi('عن المنصة', 'About the platform'),
      title: bi('مسؤولية تجمعنا.. وأثر ينمو', 'Responsibility, connected.'),
      intro: bi('تجمع الأثر الأخضر إدارة المشاريع والاستدامة وقياس الأثر في منصة واحدة للمؤسسات وشركائها.', 'GreenImpact brings project operations, sustainability and impact measurement into one platform for organizations and their partners.'),
      sections: [
        { title: bi('هدف يجمعنا', 'A shared purpose'), body: bi('اربط المبادرات بالمراجع الوطنية والدولية المناسبة، ونظّم التنفيذ ووثّق النتائج بالأدلة.', 'Connect initiatives with relevant national and international references, organize delivery and document outcomes with evidence.') },
        { title: bi('أدوات تدعم عملك', 'Built around your work'), body: bi('أدر المشاريع والمستفيدين والمتطوعين والشراكات. استخدم مكتبات المؤشرات ومسارات الحوكمة والتقارير لفهم التقدم.', 'Manage projects, beneficiaries, volunteers and partnerships. Use indicator libraries, governance workflows and reporting tools to understand progress.') },
        { title: bi('للمؤسسات والشركاء', 'For organizations and partners'), body: bi('مصممة للجهات غير الربحية والشركات وفرق القطاع العام ومقدمي الخدمات الذين يعملون من أجل التنمية المستدامة.', 'Designed for nonprofit organizations, businesses, public-sector teams and service providers working towards sustainable development.') }
      ]
    },
    how: {
      crumb: bi('كيفية الاستخدام', 'How to use'),
      kicker: bi('كيفية الاستخدام', 'How to use'),
      title: bi('رحلة واضحة من الفكرة إلى الأثر', 'A clear path from idea to impact.'),
      intro: bi('ابدأ بمؤسستك، وأنشئ مبادرتك الأولى، وابنِ سجلًا موثوقًا للنتائج.', 'Start with your organization, build your first initiative and develop a reliable record of results.'),
      sections: [
        { title: bi('أنشئ مؤسستك', 'Create your organization'), body: bi('اختر الباقة المناسبة، وأنشئ حسابًا وأكمل ملف المؤسسة. ادعُ أعضاء الفريق وحدّد الصلاحيات المناسبة لكل منهم.', 'Choose a suitable plan, create an account and complete your organization profile. Invite team members and assign the permissions they need.') },
        { title: bi('خطّط ونفّذ', 'Plan and deliver'), body: bi('أنشئ مشروعًا بأهداف واضحة وقطاعات مناسبة وأنشطة تنفيذ ومؤشرات. سجّل التقدم وأرفق الأدلة الداعمة.', 'Set up a project with clear objectives, relevant sectors, delivery activities and indicators. Record progress and attach supporting evidence.') },
        { title: bi('راجع وشارك النتائج', 'Review and report'), body: bi('استخدم مسار المراجعة والاعتماد في مؤسستك قبل مشاركة التقارير. احتفظ بالأدلة وافتراضات القياس مع النتائج.', 'Use your organization’s review and approval workflow before sharing reports. Keep source evidence and measurement assumptions with the results.') }
      ]
    },
    help: {
      crumb: bi('المساعدة والدعم', 'Help & support'),
      kicker: bi('المساعدة والدعم', 'Help & support'),
      title: bi('كيف يمكننا مساعدتك؟', 'How can we help?'),
      intro: bi('اعثر على إرشادات البدء واستخدام المنصة والتواصل مع فريقنا.', 'Find guidance for getting started, using the platform and reaching our team.'),
      sections: [
        { title: bi('البدء', 'Getting started'), body: bi('يشرح دليل الاستخدام إعداد المؤسسة وصلاحيات الفريق ومشروعك الأول. وتغطي الأسئلة الشائعة الحسابات والباقات والأدوات العامة.', 'The how-to guide explains organization setup, team permissions and your first project. The FAQ covers accounts, plans and public tools.') },
        { title: bi('دعم الحساب والمشكلات التقنية', 'Account or technical help'), body: bi('استخدم استعادة كلمة المرور إذا تعذّر تسجيل الدخول. وللمشكلات الأخرى، أرسل عنوان الصفحة ووصفًا مختصرًا ووقت حدوث المشكلة. لا تشارك كلمة المرور أو رموز التحقق.', 'Use password recovery if you cannot sign in. For other issues, send the page address, a short description and the time the problem occurred. Never share your password or verification codes.') },
        { title: bi('المقترحات والملاحظات', 'Ideas and concerns'), body: bi('استخدم نموذج التواصل للأسئلة والمقترحات. وتساعدك نماذج الشكاوى والبلاغات على توضيح مشكلة في الخدمة أو رفع ملاحظة للفريق.', 'Use the contact form for questions and suggestions. The complaint and concern forms help you explain a service issue or raise a concern with the team.') }
      ]
    },
    faq: {
      crumb: bi('الأسئلة الشائعة', 'Frequently asked questions'),
      kicker: bi('الأسئلة الشائعة', 'Frequently asked questions'),
      title: bi('إجابات لأسئلتك', 'Questions, answered.'),
      intro: bi('موارد واضحة تساعدك على فهم المنصة والوصول إلى ما تحتاجه.', 'Clear resources to help you understand the platform and find what you need.'),
      items: [
        { q: bi('لمن صُممت المنصة؟', 'Who is the platform for?'), a: bi('للمؤسسات غير الربحية والشركات وفرق القطاع العام ومقدمي الخدمات الذين يديرون أعمال الاستدامة والأثر المجتمعي.', 'Nonprofit organizations, businesses, public-sector teams and service providers managing sustainability and social-impact work.') },
        { q: bi('هل يمكنني الاستكشاف قبل إنشاء حساب؟', 'Can I explore before creating an account?'), a: bi('نعم. يمكنك تصفّح قطاعات الاستدامة وسوق المبادرات ومقدمي الخدمات وأدوات التشجير العامة. وتتطلب عمليات المؤسسة حسابًا وصلاحيات مناسبة.', 'Yes. You can browse sustainability sectors, the marketplace, providers and public afforestation tools. Organization operations require an account and suitable permissions.') },
        { q: bi('كيف أختار الباقة المناسبة؟', 'How do I choose a plan?'), a: bi('راجع صفحة الباقات أو اطلب عرضًا توضيحيًا. ويمكن للفريق مساعدتك في مقارنة المزايا المتاحة باحتياجات مؤسستك.', 'Review the plans page or request a demonstration. The team can help you compare available features against your organization’s needs.') },
        { q: bi('لا أستطيع تسجيل الدخول، ماذا أفعل؟', 'I cannot sign in. What should I do?'), a: bi('استخدم رابط استعادة كلمة المرور في صفحة تسجيل الدخول. وإذا استمرت المشكلة فتواصل مع الفريق ووضّحها، دون إرسال كلمات مرور أو رموز تحقق.', 'Use the password-recovery link on the sign-in page. If the problem continues, contact the team with a description of the issue. Do not send passwords or verification codes.') },
        { q: bi('كيف تُدار صلاحيات المؤسسة؟', 'How are organization permissions managed?'), a: bi('يعتمد الوصول على العضوية النشطة في المؤسسة وصلاحيات الدور المعيّن. ويدير مسؤول المؤسسة المخوّل وصول أعضاء الفريق.', 'Access depends on active organization membership and assigned role permissions. An authorized organization administrator manages team access.') },
        { q: bi('هل استخدام المنصة يعني اعتمادًا حكوميًا؟', 'Does using the platform mean government approval?'), a: bi('لا. أدوات المنصة وروابط المراجع الوطنية لا تمثل اعتمادًا أو شهادة حكومية للمؤسسة أو المشروع أو التقرير.', 'No. Platform tools and national-reference links do not constitute government approval or certification of an organization, project or report.') }
      ]
    },
    gallery: {
      crumb: bi('معرض الصور', 'Photo gallery'),
      kicker: bi('المركز الإعلامي', 'Media center'),
      title: bi('معرض الصور', 'Photo gallery'),
      intro: bi('صور المنصة والمبادرات.', 'Photos from the platform and initiatives.')
    },
    news: {
      crumb: bi('المستجدات والأدلة', 'News & guides'),
      kicker: bi('المستجدات والأدلة', 'News & guides'),
      title: bi('مستجدات وأفكار وأدلة عملية', 'Updates, ideas and practical guides.'),
      intro: bi('موارد واضحة تساعدك على فهم المنصة والوصول إلى ما تحتاجه.', 'Clear resources to help you understand the platform and find what you need.'),
      items: [
        { id: 'getting-started', to: '/how-to-use', icon: 'BookOpen', title: bi('ابدأ مبادرتك الأولى', 'Start your first initiative'), body: bi('دليل عملي لإعداد المؤسسة والتخطيط للمشاريع والتقارير.', 'A practical guide to organization setup, project planning and reporting.') },
        { id: 'nature', to: '/afforestation', icon: 'Leaf', title: bi('خطّط لمستقبل أكثر خضرة', 'Plan for a greener future'), body: bi('استكشف مكتبة النباتات وأداة اختيار الأنواع وحاسبة التشجير.', 'Explore the plant library, species selector and planting calculator.') },
        { id: 'data-protection', to: '/#security', icon: 'ShieldCheck', title: bi('افهم ضوابط الوصول للبيانات', 'Understand data access'), body: bi('تعرّف على وصول المؤسسة وصلاحيات الأدوار وإدارة الجلسات.', 'Learn about organization access, role permissions and managed sessions.') }
      ]
    },
    data: {
      crumb: bi('البيانات والمؤشرات', 'Data & indicators'),
      kicker: bi('البيانات والمؤشرات', 'Data & indicators'),
      title: bi('أساس لأثر قابل للقياس', 'A foundation for measurable impact.'),
      intro: bi('موارد واضحة تساعدك على فهم المنصة والوصول إلى ما تحتاجه.', 'Clear resources to help you understand the platform and find what you need.'),
      stats: [
        { value: '15', label: bi('مراجع المواءمة', 'Alignment references') },
        { value: '28', label: bi('مؤشرات القياس', 'Measurement indicators') },
        { value: '51', label: bi('متطلبات الامتثال', 'Compliance requirements') }
      ],
      sectionTitle: bi('أدوات تدعم القياس', 'Libraries that support measurement'),
      sectionBody: bi('تعرض الأرقام حجم المكتبات المضمّنة في المنصة، ولا تمثل نتائج مشاريع أو مؤشرات أداء حكومية. استخدم المراجع المناسبة لسياق مؤسستك ووثّق مصدر البيانات وافتراضات القياس.', 'These figures describe the libraries included in the platform. They are not project outcomes or government performance statistics. Select references relevant to your organization and document data sources and measurement assumptions.'),
      cta: bi('استكشف مكتبات المنصة', 'Explore the platform libraries'),
      ctaTo: '/request-demo'
    },
    openData: {
      crumb: bi('الموارد المفتوحة', 'Open resources'),
      kicker: bi('الموارد المفتوحة', 'Open resources'),
      title: bi('معرفة لقرارات أفضل', 'Knowledge for better decisions.'),
      intro: bi('استكشف الأدوات العامة للمنصة وتعرّف على دور مكتبات القياس في التخطيط المستنير.', 'Explore the platform’s public tools and learn how its measurement libraries support more informed planning.'),
      sections: [
        { title: bi('الموارد العامة', 'Public resources'), body: bi('يتاح دليل قطاعات الاستدامة ومكتبة النباتات وأداة اختيار الأنواع وحاسبة التشجير من الموقع العام.', 'The sustainability sector directory, plant library, species selector and planting calculator are available from the public website.') },
        { title: bi('الاستخدام المسؤول', 'Responsible use'), body: bi('تساعد الموارد على التخطيط ولا تغني عن التقييم الميداني أو المشورة المتخصصة. راجع المصدر والافتراضات ومدى ملاءمتها لمشروعك قبل التنفيذ.', 'Resources help inform planning and do not replace field assessment or professional advice. Check the source, assumptions and suitability for your project before acting.') },
        { title: bi('فصل بيانات المؤسسات', 'Organization data stays separate'), body: bi('لا تُنشر سجلات المستفيدين والمشاريع الداخلية وتقارير المؤسسات كمجموعات بيانات مفتوحة عبر هذه الصفحة.', 'Beneficiary records, internal projects and organization reports are not published as open datasets through this page.') }
      ],
      links: [
        { to: '/sectors', label: bi('قطاعات الاستدامة', 'Sustainability sectors') },
        { to: '/afforestation/plants', label: bi('دليل النباتات', 'Plant library') },
        { to: '/afforestation/selector', label: bi('اختيار الأنواع', 'Species selector') },
        { to: '/afforestation/calculator', label: bi('حاسبة التشجير', 'Planting calculator') }
      ]
    },
    accessibility: {
      crumb: bi('إمكانية الوصول', 'Accessibility'),
      kicker: bi('إمكانية الوصول', 'Accessibility'),
      title: bi('تجربة أسهل للجميع', 'A more accessible experience.'),
      intro: bi('استخدم الموقع بالعربية أو الإنجليزية، وتنقّل بلوحة المفاتيح واضبط المظهر بما يناسب احتياجاتك.', 'Use the website in Arabic or English, navigate with a keyboard and adjust its appearance to suit your needs.'),
      sections: [
        { title: bi('أدوات أسفل الصفحة', 'Tools in the footer'), body: bi('يتضمن التذييل أدوات التباين العالي والقراءة الصوتية وتكبير النص وإعادة ضبطه وتصغيره. وتعتمد القراءة الصوتية على الأصوات المتاحة في متصفحك.', 'The footer includes high contrast, read-aloud, larger text, reset text and smaller text controls. Read-aloud depends on the voices available in your browser.') },
        { title: bi('لوحة المفاتيح والحركة', 'Keyboard and motion'), body: bi('استخدم Tab للتنقل بين عناصر التحكم وEnter لفتح الروابط. واضغط Escape لإغلاق القوائم والبحث. تعطل تفضيلات تقليل الحركة الرسوم الزخرفية والتمرير المتحرك.', 'Use Tab to move between controls and Enter to activate links. Press Escape to close menus and search. Reduced-motion preferences disable decorative animation and smooth scrolling.') },
        { title: bi('أبلغ عن عائق في الوصول', 'Report an accessibility barrier'), body: bi('إذا واجهت صعوبة في الاستخدام، أخبرنا بالصفحة والمتصفح والإجراء الذي كنت تحاول تنفيذه. نرحّب بمقترحاتك لتسهيل استخدام المنصة.', 'If something is difficult to use, tell us the page, browser and action you were trying. We welcome suggestions that make the platform easier to use.') }
      ]
    },
    charter: {
      crumb: bi('ميثاق المستفيد', 'Client charter'),
      kicker: bi('ميثاق المستفيد', 'Client charter'),
      title: bi('عناية ومسؤولية مشتركة', 'A shared standard of care.'),
      intro: bi('توجّه هذه المبادئ العلاقة البنّاءة بين فريق المنصة والمؤسسات ومقدمي الخدمات.', 'These principles guide a constructive relationship between the platform team, organizations and service providers.'),
      sections: [
        { title: bi('ما نسعى إلى تقديمه', 'What we aim to provide'), body: bi('معلومات واضحة عن خدمات المنصة وتواصل محترم وضوابط وصول مناسبة وقنوات لطرح الأسئلة والملاحظات.', 'Clear information about platform services, respectful communication, appropriate access controls and ways to raise questions or concerns.') },
        { title: bi('ما نطلبه من المستخدمين', 'What we ask of users'), body: bi('قدّم معلومات دقيقة واحمِ بيانات حسابك واحترم حقوق الآخرين واحصل على الأذونات اللازمة قبل إضافة بيانات شخصية أو مشاركة التقارير.', 'Provide accurate information, protect account credentials, respect others’ rights and obtain the permissions needed before adding personal data or sharing reports.') },
        { title: bi('مسار للملاحظات', 'A route for feedback'), body: bi('استخدم صفحات التواصل والشكاوى لتوضيح الملاحظات. وتظل الحقوق والالتزامات التعاقدية خاضعة للاتفاقية والشروط المعمول بها.', 'Use the contact and complaint pages to explain concerns. Contractual rights and obligations remain governed by the applicable agreement and terms.') }
      ]
    },
    cookies: {
      crumb: bi('سياسة ملفات الارتباط', 'Cookie policy'),
      kicker: bi('سياسة ملفات الارتباط', 'Cookie policy'),
      title: bi('ملفات ارتباط لغرض واضح', 'Cookies with a clear purpose.'),
      intro: bi('تستخدم المنصة ملفات ارتباط من الطرف الأول لدعم تسجيل الدخول وتذكّر تفضيلات اللغة والمظهر.', 'The platform uses first-party cookies to support sign-in and remember language and appearance preferences.'),
      sections: [
        { title: bi('ملفات الجلسة الأساسية', 'Essential session cookies'), body: bi('يساعد ملف جلسة موقّع المنصة على التعرّف على الحساب المسجّل. وتُراجع الجلسة أيضًا مع السجلات على الخادم ويمكن إلغاؤها.', 'A signed session cookie helps the platform recognize an authenticated account. The session is also checked against server-side records and can be revoked.') },
        { title: bi('تفضيلات العرض', 'Display preferences'), body: bi('تتذكّر ملفات اللغة والمظهر اختيارات العرض التي تحدّدها. ويمكنك تغيير هذه الاختيارات باستخدام أدوات الترويسة.', 'Language and theme cookies remember the display choices you make. You can change these choices using the header controls.') },
        { title: bi('إدارة ملفات الارتباط', 'Managing cookies'), body: bi('يمكنك حذف ملفات الارتباط أو حظرها من إعدادات المتصفح. وقد يؤدي حظر الملفات الأساسية إلى منع تسجيل الدخول أو حفظ التفضيلات.', 'You can delete or block cookies using your browser settings. Blocking essential cookies may prevent sign-in or stop preferences from being saved.') }
      ]
    },
    serviceLevel: {
      crumb: bi('مستوى الخدمة', 'Service level'),
      kicker: bi('مستوى الخدمة', 'Service level'),
      title: bi('توقعات واضحة للخدمة', 'Clear expectations for service.'),
      intro: bi('تعرّف على طريقة طلب الدعم وعلاقة ترتيبات الخدمة باشتراك مؤسستك.', 'Understand how to request support and how service arrangements relate to your organization’s subscription.'),
      sections: [
        { title: bi('طلبات الدعم', 'Support requests'), body: bi('حدّد الخدمة المتأثرة ووصف المشكلة وتأثيرها على العمل. وقد يطلب الفريق معلومات إضافية لفهم المشكلة ومعالجتها.', 'Provide the affected service, a description and the impact on your work. The team can request additional information to understand and resolve the issue.') },
        { title: bi('التزامات الخدمة', 'Service commitments'), body: bi('يعتمد التوافر ومستهدفات الاستجابة ونطاق الدعم على الشروط المتفق عليها مع مؤسستك. ولا تحل هذه الصفحة محل اشتراكك أو اتفاقية الخدمة.', 'Availability, response targets and support coverage depend on the terms agreed with your organization. This page does not replace your subscription or service agreement.') },
        { title: bi('إحصاءات الخدمة', 'Service statistics'), body: bi('لم تُنشر هنا إحصاءات عامة موثّقة لأداء الخدمة بعد. ولا نعرض تقديرات التوافر أو الاستجابة على أنها نتائج مقاسة.', 'Verified public service-performance statistics are not published here yet. We do not display estimated uptime or response figures as measured results.') }
      ]
    },
    mobileApps: {
      crumb: bi('تطبيقات الجوال', 'Mobile applications'),
      kicker: bi('تطبيقات الجوال', 'Mobile applications'),
      title: bi('عملك معك أينما كنت', 'Your work, wherever you are.'),
      intro: bi('استخدم الموقع المتجاوب من هاتفك أو جهازك اللوحي أو حاسوبك.', 'Use the responsive website from your phone, tablet or computer.'),
      sections: [
        { title: bi('الاستخدام عبر الجوال', 'Mobile web access'), body: bi('افتح الموقع في متصفح حديث. تتكيف القوائم والنماذج والأدوات العامة مع الشاشات الصغيرة. ويمكنك حفظ الموقع في المفضلة للوصول السريع.', 'Open the website in a current browser. The navigation, forms and public tools adapt to smaller screens. You can bookmark the website for quick access.') },
        { title: bi('توافر التطبيقات', 'App availability'), body: bi('لم تُضبط روابط موثّقة للتطبيق على App Store وGoogle Play وAppGallery. وتبقى الشارات غير مفعلة حتى تتوافر الروابط الرسمية.', 'Verified App Store, Google Play and AppGallery links have not been configured. The badges remain inactive until official application links are available.') }
      ]
    },
    participation: {
      crumb: bi('المشاركة الإلكترونية', 'E-participation'),
      kicker: bi('المشاركة الإلكترونية', 'E-participation'),
      title: bi('رأيك يساهم في تطوير المنصة', 'Your voice helps shape the platform.'),
      intro: bi('شارك أفكارك وأبلغنا بالمعلومات غير الواضحة واقترح طرقًا لتحسين تجربة المؤسسات ومجتمعاتها.', 'Share ideas, report unclear information and suggest ways to improve the experience for organizations and their communities.'),
      sections: [
        { title: bi('قدّم مقترحًا مفيدًا', 'Make a useful suggestion'), body: bi('وضّح المهمة التي تحاول إنجازها وما يمكن تحسينه ومن سيستفيد. وتساعد الأمثلة المحددة الفريق على فهم مقترحك.', 'Explain the task you are trying to complete, what could be improved and who would benefit. Specific examples help the team understand your suggestion.') },
        { title: bi('مشاركة مسؤولة', 'Respectful participation'), body: bi('حافظ على صلة الملاحظات بالموضوع وعلى احترام الآخرين. ولا ترسل معلومات خاصة عن أشخاص آخرين أو سجلات سرية أو محتوى لا تملك إذنًا بمشاركته.', 'Keep feedback relevant and respectful. Do not include private information about other people, confidential records or content you do not have permission to share.') }
      ]
    },
    importantLinks: {
      crumb: bi('روابط مهمة', 'Important links'),
      kicker: bi('روابط مهمة', 'Important links'),
      title: bi('روابط مفيدة في مكان واحد', 'Useful connections, in one place.'),
      intro: bi('موارد واضحة تساعدك على فهم المنصة والوصول إلى ما تحتاجه.', 'Clear resources to help you understand the platform and find what you need.'),
      pending: bi('الرابط غير مفعّل بعد', 'Link pending'),
      items: [
        { label: bi('البوابة الوطنية السعودية', 'National Saudi Portal'), href: '' },
        { label: bi('منصة البيانات المفتوحة', 'Open Data Portal'), href: '' },
        { label: bi('منصة المشاركة المجتمعية', 'E-Participation Portal'), href: '' },
        { label: bi('منصة اعتماد', 'Etimad Portal'), href: '' },
        { label: bi('وزارة النقل والخدمات اللوجستية', 'Ministry of Transport and Logistics Services'), href: '' }
      ]
    },
    sitemap: {
      crumb: bi('خريطة الموقع', 'Sitemap'),
      kicker: bi('خريطة الموقع', 'Sitemap'),
      title: bi('اعثر على ما تحتاجه', 'Find your way around.'),
      intro: bi('موارد واضحة تساعدك على فهم المنصة والوصول إلى ما تحتاجه.', 'Clear resources to help you understand the platform and find what you need.')
    },
    rss: {
      crumb: bi('RSS', 'RSS'),
      kicker: bi('RSS', 'RSS'),
      title: bi('مستجدات وأدلة', 'Guides'),
      intro: bi('روابط الأدلة العملية في المنصة.', 'Practical guides from the platform.')
    },
    plans: {
      title: bi('الباقات', 'Plans'),
      intro: bi('اختر الباقة المناسبة لحجم منظمتك — كل الباقات تشمل إدارة المشاريع وقياس الأثر', 'Choose the plan that fits your organization — every plan includes project management and impact measurement'),
      demo: bi('اطلب عرضاً توضيحياً', 'Book a Walkthrough')
    },
    services: {
      title: bi('الخدمات', 'Services'),
      intro: bi('كتالوج الخدمات، طلبات الخدمة، الاشتراكات، العقود، الفواتير التجارية والدعم', 'Service catalog, service requests, subscriptions, contracts, commercial invoicing and support')
    },
    providers: {
      title: bi('دليل مزوّدي الخدمة الموثّقين', 'Verified service providers'),
      intro: bi('شركات ومؤسسات تحقق فريق المنصة من سجلها التجاري وتراخيصها، وتصلها المنافسات المطروحة في قطاعاتها ومناطقها.', 'Companies whose commercial registration and licences the platform team has verified, and who receive tenders in their sectors and regions.'),
      cta: bi('سجّل منشأتك مزوّداً', 'Register as a provider'),
      empty: bi('لا يوجد مزوّدون موثّقون في هذا القطاع بعد.', 'No verified providers in this sector yet.')
    },
    demo: {
      title: bi('اطلب عرضاً توضيحياً', 'Book a Walkthrough'),
      intro: bi('كتالوج الخدمات، طلبات الخدمة، الاشتراكات، العقود، الفواتير التجارية والدعم', 'Service catalog, service requests, subscriptions, contracts, commercial invoicing and support')
    }
  },
  forms: {
    contact: {
      title: bi('تواصل معنا', 'Contact us'),
      heading: bi('لنبنِ الأثر معًا', 'Let’s create impact together.'),
      intro: bi('أخبرنا كيف يمكننا مساعدة مؤسستك. أرسل استفسارًا عن المنصة أو الشراكات أو الخدمة التي تحتاجها.', 'Tell us how we can help your organization. Send an enquiry about the platform, partnerships or a service you need.'),
      notes: [
        { title: bi('لنبدأ بتفاصيل واضحة', 'A useful first conversation'), body: bi('أضف اسم مؤسستك ووصفًا مختصرًا لاحتياجك. شارك فقط المعلومات اللازمة لهذا الطلب.', 'Include your organization name and a brief description of what you need. Share only the information necessary for this enquiry.') },
        { title: bi('بيانات التواصل', 'Your contact details'), body: bi('يمكن للفريق الرد عبر البريد الإلكتروني أو رقم الهاتف الذي تقدّمه. ويمكنك أيضًا طلب عرض توضيحي لاستكشاف المنصة مع فريقك.', 'The team can reply using the email address or phone number you provide. You can also request a product demonstration to explore the platform with your team.') }
      ]
    },
    complaint: {
      title: bi('تقديم شكوى', 'Make a complaint'),
      heading: bi('ساعدنا على تحسين تجربتك', 'Help us put things right.'),
      intro: bi('استخدم هذا النموذج لإبلاغنا عن مشكلة في إحدى خدمات المنصة أو في تجربتك.', 'Use this form to tell us about a problem with a platform service or your experience.'),
      notes: [
        { title: bi('وضّح ما حدث', 'Describe what happened'), body: bi('اذكر الصفحة أو الخدمة المعنية ووقت حدوث المشكلة والنتيجة المتوقعة. لا تُرفق كلمات مرور أو وثائق هوية أو سجلات المستفيدين.', 'Include the relevant page or service, when the problem occurred, and the outcome you expected. Do not include passwords, identity documents or beneficiary records.') },
        { title: bi('المراجعة والمتابعة', 'Review and follow-up'), body: bi('يُحفظ طلبك ليتمكن الفريق من مراجعته. احتفظ بنسخة من التفاصيل المرسلة للرجوع إليها إذا احتاج الفريق إلى توضيح.', 'Your request is saved for the team to review. Keep a copy of the details you submit so you can refer to them if the team asks for clarification.') }
      ]
    },
    concern: {
      title: bi('الإبلاغ عن مخالفة', 'Report a concern'),
      heading: bi('شارك ملاحظتك بمسؤولية', 'Raise a concern responsibly.'),
      intro: bi('أبلغ فريقنا عن ملاحظة تتعلق باستخدام الأثر الأخضر أو خدمة مقدّمة عبر المنصة.', 'Tell our team about a concern involving the use of GreenImpact or a service offered through the platform.'),
      notes: [
        { title: bi('قدّم وصفًا مختصرًا', 'Share a brief summary'), body: bi('اذكر الخدمة المعنية والوقائع التي لاحظتها. تجنّب إرسال بيانات شخصية حساسة أو ادعاءات لا تدعمها معلومات.', 'State the relevant service and the facts you observed. Avoid uploading sensitive personal data or making claims you cannot support.') },
        { title: bi('القناة المناسبة', 'The right channel'), body: bi('يصل هذا النموذج إلى فريق المنصة. أما المسائل التي تتطلب بلاغًا حكوميًا رسميًا، فاستخدم قناة الإبلاغ الرسمية لدى الجهة المختصة.', 'This form reaches the platform team. For matters requiring an official government report, use the appropriate authority’s official reporting channel.') }
      ]
    },
    signLanguage: {
      title: bi('الدعم بلغة الإشارة', 'Sign language support'),
      heading: bi('دعم يراعي احتياجاتك', 'Support that considers your needs.'),
      intro: bi('أخبرنا إذا كنت تحتاج إلى مساعدة بلغة الإشارة أو ترتيبات أخرى عند التواصل مع فريق المنصة.', 'Let us know if you need sign language assistance or another adjustment when discussing the platform with our team.'),
      notes: [
        { title: bi('اطلب الترتيب المناسب', 'Request an arrangement'), body: bi('وضّح وسيلة التواصل المفضلة وما تحتاج إلى المساعدة فيه. سيناقش الفريق معك الترتيبات المتاحة؛ ولا توفّر هذه الصفحة مترجمًا مباشرًا.', 'Describe your preferred communication method and what you need help with. The team will discuss the available arrangements with you; a live interpreter is not provided through this page.') },
        { title: bi('الدعم الكتابي', 'Written assistance'), body: bi('يمكنك استخدام النموذج أدناه للتواصل كتابيًا. لا يلزم تقديم معلومات طبية أو وثائق داعمة.', 'You can use the form below to communicate in writing. There is no need to provide medical information or supporting documents.') }
      ]
    }
  },
  marketplace: {
    kicker: bi('خدمة ربط المشاريع بمزوّدي الخدمة', 'Connecting projects with service providers'),
    title: bi('المشاريع المتاحة للطرح، في مكان واحد، بنطاق عمل كامل', 'Projects open for bidding, in one place, with the full scope of work'),
    intro: bi('الجهات المشتركة تنشر منافساتها بنطاق العمل والميزانية والموعد، ومزوّدو الخدمة يتصفحونها ويبدون اهتمامهم دون حساب، ثم يستلمون رابط دعوة خاصاً لتقديم عرضهم. الترسية تُنشئ اتفاقية الخدمة تلقائياً.', 'Subscribed organizations publish their tenders with scope, budget and deadline; providers browse and express interest without an account, then receive a private invitation link to bid. Awarding creates the service agreement automatically.'),
    browse: bi('تصفّح المشاريع المطروحة', 'Browse open tenders'),
    publish: bi('اطرح مشروعك', 'Publish your project'),
    firstPublish: bi('كن أول من يطرح مشروعه', 'Be the first to publish a project'),
    register: bi('سجّل منشأتك مزوّداً', 'Register as a provider'),
    howTitle: bi('كيف تعمل الخدمة', 'How the service works'),
    orgTitle: bi('للجهات الطالبة', 'For requesting organizations'),
    providerTitle: bi('لمزوّدي الخدمة', 'For service providers'),
    orgSteps: [
      { title: bi('اطرح من صفحة المشروع', 'Publish from the project page'), body: bi('نطاق العمل والأنشطة والميزانية المعتمدة تُلتقط تلقائياً من المشروع ولا تُكتب من جديد.', 'Scope, activities and approved budget are captured from the project automatically, never retyped.') },
      { title: bi('انشر في السوق أو ادعُ مباشرة', 'List publicly or invite directly'), body: bi('اختر النشر العلني بملخص للمزوّدين، أو أرسل روابط دعوة خاصة لمزوّديك المعروفين، أو الاثنين معاً.', 'Publish with a provider-facing summary, send private invitation links to known providers, or both.') },
      { title: bi('قارن وأرسِ', 'Compare and award'), body: bi('العروض جنباً إلى جنب بالقيمة والمدة والمنهجية، والترسية تُنشئ اتفاقية خدمة مسودة في سجل الشركاء.', 'Bids side by side by amount, duration and method; awarding creates a draft service agreement in the partner registry.') }
    ],
    providerSteps: [
      { title: bi('تصفّح بلا حساب', 'Browse without an account'), body: bi('كل المنافسات المفتوحة بنطاقها وميزانيتها وموعدها ومنطقتها.', 'Every open tender with scope, budget range, deadline and region.') },
      { title: bi('أبدِ اهتمامك', 'Express interest'), body: bi('بيانات جهتك وجهة الاتصال في نموذج واحد، وتصلك دعوة خاصة عند القبول.', 'Your organization and contact details in one form; a private invitation follows if selected.') },
      { title: bi('قدّم عرضك عبر الرابط', 'Bid through the link'), body: bi('رابط الدعوة هو كامل الصلاحية: يفتح النطاق ويقبل عرضاً واحداً، ولا يحتاج تسجيلاً.', 'The invitation link is the whole credential: it opens the scope and accepts one bid, no sign-up.') }
    ],
    openTitle: bi('مطروحة الآن', 'Open now'),
    emptyTitle: bi('لا توجد منافسات مفتوحة الآن', 'No tenders are open right now'),
    emptyOrg: bi('للجهات: اطرح مشروعك بنطاق عمله وميزانيته وموعده، فيصل إلى مزوّدي الخدمة الموثّقين في قطاعه ومنطقته.', 'For organizations: publish your project with its scope, budget and deadline, and it reaches verified providers in its sector and region.'),
    emptyProvider: bi('للمزوّدين: سجّل منشأتك لتصلك المنافسات في قطاعاتك ومناطقك فور طرحها.', 'For providers: register your company to receive tenders in your sectors and regions as soon as they are published.'),
    guaranteesTitle: bi('ضوابط الخدمة', 'Service guarantees'),
    guarantees: [
      { icon: 'ClipboardList', title: bi('نطاق مثبَّت', 'Frozen scope'), body: bi('ما يراه المزوّد هو لقطة من المشروع لحظة الطرح، فلا يتغير النطاق تحت قدميه.', 'What a provider sees is a snapshot of the project at publication; the scope never shifts underneath them.') },
      { icon: 'FileSignature', title: bi('عرض واحد لكل دعوة', 'One bid per invitation'), body: bi('الرابط يقبل عرضاً واحداً فقط، ولا يعمل بعد الإغلاق.', 'The link accepts exactly one bid and stops working after the deadline.') },
      { icon: 'ShieldCheck', title: bi('كل خطوة مسجّلة', 'Every step audited'), body: bi('الطرح والدعوة والعرض والترسية في سجل التدقيق.', 'Publication, invitation, bid and award are all in the audit trail.') },
      { icon: 'Scale', title: bi('مقارنة عادلة', 'Fair comparison'), body: bi('العروض لا تُرى إلا بعد تقديمها، وتُرفض تلقائياً كل العروض غير الفائزة عند الترسية.', 'Bids are only visible after submission, and all non-winning bids are rejected automatically on award.') }
    ]
  },
  sectors: {
    kicker: bi('القطاعات التي تخدمها المنصة', 'Sectors the platform serves'),
    title: bi('قطاع لكل أثر، ومؤشرات لكل قطاع', 'A sector for every impact, indicators for every sector'),
    intro: bi('تقيس المنصة مشاريع تسعة قطاعات بمؤشرات محددة. حيث توجد استراتيجية وطنية منشورة، تحمل المؤشرات خط الأساس الوطني ومستهدف 2030 بمرجعها.', 'The platform measures projects in nine sectors with defined indicators. Where a published national strategy exists, indicators carry the national baseline and 2030 target with their source.'),
    note: bi('الأرقام الوطنية للمقارنة فقط: يُقاس كل مشروع بقيمته هو إلى جانبها، ولا يُحتسب منها «نصيب» للمشروع من المستهدف الوطني.', 'National figures are for comparison only: each project reports its own value next to them, and no "share" of the national target is attributed to a project.')
  },
  afforestation: {
    image: '/media/afforestation/hero-home.jpg',
    kicker: bi('التشجير وقياس الأثر البيئي', 'Afforestation and environmental impact'),
    title: bi('من أدلة النباتات إلى قرارات تشجير محسوبة', 'From plant guides to afforestation decisions you can compute'),
    intro: bi('موسوعة نباتية ببيانات الأدلة الرسمية، ومرشّح أنواع يطابق موقعك، وحاسبة للكربون والمياه، وخطة تشجير داخل كل مشروع يُحسب أثرها آلياً وتغذّي مؤشراته، دعماً لمستهدف 10 مليارات شجرة.', 'A plant encyclopedia built on the official guides, a species selector matched to your site, a carbon and water calculator, and a planting plan inside every project whose impact is computed automatically and feeds its indicators, in support of the 10 billion trees target.'),
    primaryCta: bi('جرّب مرشّح الأنواع', 'Try the species selector'),
    secondaryCta: bi('احسب أثر مشروعك', 'Calculate your project impact'),
    initiativeKicker: bi('مبادرة محلية مقترحة · 2027–2030', 'Proposed local initiative · 2027–2030'),
    initiativeTitle: bi('المزاحمية الخضراء', 'Green Muzahimiyah'),
    initiativeBody: bi('نموذج متكامل يجمع حماية البيئة وتمكين المجتمع والإدارة الذكية لتحقيق أثر تنموي مستدام بمحافظة المزاحمية.', 'An integrated model connecting environmental protection, community empowerment and smart management for sustainable development in Al-Muzahimiyah.'),
    initiativeCta: bi('اكتشف المبادرة ومساراتها ومشاريعها المقترحة', 'Explore the initiative, its tracks and proposed projects'),
    progressTitle: bi('التقدم نحو المستهدفات الوطنية', 'Progress toward national targets'),
    progressSource: bi('المصدر: معاً لتشجير السعودية (أغسطس 2026)', 'Source: معاً لتشجير السعودية (أغسطس 2026)'),
    toolsTitle: bi('أدوات التشجير في المنصة', 'Afforestation tools in the platform'),
    whyTitle: bi('لماذا دمجناها في المنصة', 'Why it is part of the platform'),
    fieldTitle: bi('من الميدان', 'From the field'),
    ctaTitle: bi('خطط مشروع التشجير وقِس أثره داخل المنصة', 'Plan afforestation projects and measure their impact in the platform'),
    ctaBody: bi('أضف خطة التشجير إلى مشروعك، فتحصل فوراً على الأثر الكربوني والمائي المتوقع، وتتابع المزروع فعلياً، ويُحدَّث مستهدف مؤشر الأشجار بنقرة.', 'Add a planting plan to your project to get expected carbon and water impact immediately, track trees actually planted, and update the tree indicator target in one click.'),
    field: [
      { image: '/media/afforestation/mangrove-farm.jpg', title: bi('استزراع المانجروف', 'Mangrove planting'), body: bi('شتلات القرم في السبخات الساحلية ضمن مستهدف 100 مليون شجرة قرم.', 'Grey mangrove seedlings on coastal flats, part of the 100 million mangroves target.') },
      { image: '/media/afforestation/rehab.jpg', title: bi('إعادة تأهيل الأراضي', 'Land rehabilitation'), body: bi('شجيرات محلية تستعيد الغطاء النباتي في البيئات الرملية.', 'Native shrubs restoring vegetation cover in sandy environments.') },
      { image: '/media/afforestation/park.jpg', title: bi('التشجير الحضري', 'Urban greening'), body: bi('متنزه الملك سلمان البري، أحد أكبر المتنزهات الحضرية في العالم.', 'King Salman Safari Park, one of the largest urban parks in the world.') }
    ]
  },
  muzahimiyah: {
    crumb: bi('المزاحمية الخضراء', 'Green Muzahimiyah'),
    kicker: bi('تصور مقترح · 2027–2030', 'PROPOSED INITIATIVE · 2027–2030'),
    title: bi('المزاحمية', 'Muzahimiyah,'),
    titleAccent: bi('الخضراء', 'greener together.'),
    lead: bi('مسؤولية مشتركة. إدارة ذكية. أثر مستدام.', 'Shared responsibility. Smart management. Lasting impact.'),
    intro: bi('نموذج محلي يجمع البيئة والمجتمع والابتكار، لحماية الموارد وتمكين الإنسان وتنمية الفرص في محافظة المزاحمية.', 'A local development model connecting nature, community and innovation to protect resources, empower people and create opportunities in Al-Muzahimiyah.'),
    explore: bi('اكتشف المبادرة', 'Explore the initiative'),
    pdfLabel: bi('الملف التعريفي (عربي)', 'Profile PDF (Arabic)'),
    pdfHref: '/media/green-muzahimiyah/green-muzahimiyah-profile-ar.pdf',
    location: bi('محافظة المزاحمية، المملكة العربية السعودية', 'Al-Muzahimiyah, Saudi Arabia'),
    logo: '/brand/smart-responsibility.png',
    artLabels: [bi('البيئة', 'NATURE'), bi('المجتمع', 'COMMUNITY'), bi('الابتكار', 'INNOVATION')],
    artCaption: bi('ثلاثة مسارات، غاية واحدة.', 'Three tracks. One shared purpose.'),
    stats: [
      { value: '3', label: bi('مسارات رئيسية متكاملة', 'integrated main tracks') },
      { value: '33', label: bi('مسارًا فرعيًا', 'sub-tracks') },
      { value: '24', label: bi('مشروعًا حسب إجمالي الملف*', 'projects stated in the profile*') },
      { value: '2030', label: bi('متطوعًا مستهدفًا بحلول 2030', 'volunteers targeted by 2030') }
    ],
    ideaKicker: bi('من المقومات المحلية إلى أثر متكامل', 'ROOTED LOCALLY. CONNECTED BY PURPOSE.'),
    ideaTitle: bi('مكان واحد. فرص تنمو معًا.', 'One place. Possibilities that grow together.'),
    ideaBody: [
      bi('مبادرة تنموية محلية تجمع المسؤولية البيئية والاجتماعية والذكية في منظومة واحدة لحماية الموارد الطبيعية وتمكين المجتمع وإدارة المشاريع والفرص وتحقيق أثر تنموي مستدام بمحافظة المزاحمية.', 'A local development initiative bringing environmental, social and digital responsibility into one framework to protect natural resources, empower communities, manage projects and opportunities, and create sustainable development impact in Al-Muzahimiyah.'),
      bi('لماذا المزاحمية؟ مقومات طبيعية وزراعية وصناعية وسياحية، وفرص لتكامل الجهود المؤسسية والمجتمعية. يربط النموذج المشاريع والبرامج والأنشطة بالاحتياجات المحلية والنتائج القابلة للقياس.', 'Why Al-Muzahimiyah? Its natural, agricultural, industrial and tourism assets offer opportunities to connect institutional and community efforts. The model links projects, programs and activities to local needs and measurable results.')
    ],
    visionKicker: bi('الرؤية', 'OUR VISION'),
    vision: bi('مزاحمية خضراء، متوازنة بيئيًا، فاعلة مجتمعيًا، وذكية تنمويًا، تقدم نموذجًا للمسؤولية والتنمية المستدامة.', 'A green Al-Muzahimiyah: environmentally balanced, socially engaged and smart in its development—a model for responsibility and sustainable development.'),
    missionKicker: bi('الرسالة', 'OUR MISSION'),
    mission: bi('تفعيل المسؤولية البيئية والاجتماعية والذكية، وحماية الموارد وتمكين المجتمع والمنشآت والقطاعات وإدارة الممكنات لتحقيق أثر مستدام.', 'Activate environmental, social and digital responsibility; protect resources; empower communities, organizations and sectors; and coordinate the enablers of lasting impact.'),
    goals: GREEN_GOALS.map(([title, body]) => ({ title, body })),
    tracksKicker: bi('منظومة مترابطة', 'A CONNECTED FRAMEWORK'),
    tracksTitle: bi('ثلاثة مسارات. غاية واحدة.', 'Three tracks. One shared purpose.'),
    tracksIntro: bi('حماية البيئة، وتمكين المجتمع، وإدارة الأثر بذكاء.', 'Protect nature, empower communities and manage impact intelligently.'),
    tracks: GREEN_TRACKS,
    tracksNote: bi('* يذكر الملف 24 مشروعًا (10 بيئية، 10 اجتماعية، 4 ذكية)، بينما يسمي الرسم 23 مشروعًا: 10 بيئية و9 اجتماعية و4 ذكية، مع تكرار أحد الرموز. تُعرض هنا الأسماء الواردة فقط؛ ويحتاج الإجمالي والترقيم إلى مراجعة الجهة المالكة.', '* The profile states 24 projects (10 environmental, 10 social, 4 smart). Its diagram names 23: 10 environmental, 9 social and 4 smart, and repeats a project code. Only the named projects appear here; the owner needs to reconcile the total and numbering.'),
    scopeKicker: bi('النطاق والمستفيدون', 'PLACE & PEOPLE'),
    scopeTitle: bi('من المجتمع، وللمجتمع.', 'Built around the local community.'),
    scopeBody: bi('محافظة المزاحمية ومراكزها ضمن النطاق المعتمد: الأحياء والمرافق العامة والمواقع الطبيعية والأودية والمزارع والمنشآت والمؤسسات التعليمية والوجهات السياحية.', 'Al-Muzahimiyah Governorate and its centers within the approved scope: neighborhoods, public facilities, natural sites, valleys, farms, businesses, educational institutions and tourism destinations.'),
    scopeTags: [
      bi('الأفراد والأسر والشباب والمتطوعون', 'Individuals, families, young people & volunteers'),
      bi('الطلاب والمعلمون والمؤسسات التعليمية والتدريبية', 'Students, teachers & education and training institutions'),
      bi('الشركات والمصانع والمزارع ورواد الأعمال', 'Businesses, factories, farms & entrepreneurs'),
      bi('الجهات الحكومية والمنظمات غير الربحية والشركاء', 'Government, nonprofits & partners')
    ],
    scopeNote: bi('الأولوية للاحتياجات الفعلية والمقومات المحلية.', 'Priority goes to actual local needs and existing local assets.'),
    partnersKicker: bi('التكامل والشراكات', 'STRONGER THROUGH COLLABORATION'),
    partnersTitle: bi('أدوار تتكامل. أثر يتسع.', 'Connected roles. Wider impact.'),
    partnersIntro: bi('أدوار مقترحة تُحدد بالتنسيق والاتفاق مع الجهات المعنية، مع احترام الاختصاصات النظامية.', 'Proposed roles, subject to coordination and agreement with the relevant entities and respect for their statutory responsibilities.'),
    partners: GREEN_PARTNERS.map(([title, body]) => ({ title, body })),
    deliveryKicker: bi('آلية التنفيذ', 'FROM INTENT TO DELIVERY'),
    deliveryTitle: bi('خطوات واضحة لأثر قابل للقياس.', 'A clear path to measurable impact.'),
    steps: GREEN_STEPS.map(([title, body]) => ({ title, body })),
    platformTitle: bi('منصة الأثر الأخضر', 'GreenImpact Platform'),
    platformBody: bi('ممكن رقمي مقترح لإدارة المشاريع والحوكمة والمستفيدين والتطوع والموارد والبيانات والمؤشرات، ودعم اتخاذ القرار وقياس الأثر.', 'A proposed digital enabler for managing projects, governance, beneficiaries, volunteering, resources, data and indicators, supporting decision-making and impact measurement.'),
    platformCta: bi('تعرف على المنصة', 'About the platform'),
    impactTitle: bi('الأثر المتوقع والقيمة المضافة', 'Expected impact & added value'),
    impacts: GREEN_IMPACTS.map(([title, body]) => ({ title, body })),
    impactNote: bi('هذه مجالات قياس متوقعة وليست نتائج محققة. تُعتمد المستهدفات الرقمية بعد استكمال خط الأساس.', 'These are intended measurement areas, rather than achieved results. Quantitative targets are to be approved after the baseline is completed.'),
    alignTitle: bi('المواءمة الوطنية والدولية', 'National & international alignment'),
    alignBody: bi('رؤية المملكة 2030 · مبادرة السعودية الخضراء · الاستراتيجية الوطنية للبيئة · الاستراتيجية الوطنية للمسؤولية الاجتماعية · أهداف التنمية المستدامة.', 'Saudi Vision 2030 · Saudi Green Initiative · National Environment Strategy · National Social Responsibility Strategy · Sustainable Development Goals.'),
    visualsKicker: bi('من الملف الأصلي', 'FROM THE ORIGINAL PROFILE'),
    visualsTitle: bi('الصورة الكاملة، بتفاصيلها.', 'The complete picture.'),
    visualsIntro: bi('استكشف المسارات والمشاريع والشراكات في عرض تفاعلي. اختر مجالًا لتتعرف على تفاصيله بالعربية أو الإنجليزية.', 'Explore the framework, portfolio and partnerships. Select a track to discover its focus areas in Arabic or English.'),
    source: bi('المصدر: الملف التعريفي التنفيذي لمبادرة المزاحمية الخضراء، جمعية المسؤولية البيئية، إصدار 2026، الفترة المقترحة 2027–2030. فكرة وتقديم: بجاد بن زايد العتيبي.', 'Source: Green Muzahimiyah Executive Profile, Environmental Responsibility Association, 2026 edition, proposed period 2027–2030. Concept and presentation: Bajad bin Zayed Al-Otaibi. English wording is an editorial translation of the Arabic source.'),
    contactKicker: bi('نحو مزاحمية خضراء', 'TOWARDS A GREENER MUZAHIMIYAH'),
    contactTitle: bi('نموذج للمسؤولية والتنمية المستدامة.', 'A shared model for sustainable development.'),
    contactBody: bi('التعاون المنشود مع المحافظة: دعم التوجه العام، وتيسير التنسيق المؤسسي، وتحديد الأولويات، وتطوير خارطة تنفيذ مشتركة وفق الإمكانات والاعتمادات والموافقات.', 'The proposed collaboration with the Governorate includes strategic support, institutional coordination, priority setting and a shared implementation roadmap, subject to available resources, funding and approvals.'),
    email: 'info@envresp.org.sa',
    phone: '050 144 1059',
    phoneHref: 'tel:+966501441059'
  },
  legal: LEGAL_DRAFTS,
  feedback: {
    question: bi('هل استفدت من المعلومات المقدمة في هذه الصفحة؟', 'Did you find the information on this page useful?'),
    yes: bi('نعم', 'Yes'),
    no: bi('لا', 'No'),
    share: bi('شاركنا ملاحظاتك', 'Share your feedback'),
    help: bi('رأيك يساعدنا على التطوير', 'Your opinion helps us improve')
  },
  helpSidebar: {
    title: bi('يمكننا مساعدتك', 'Here to help'),
    intro: bi('استكشف الأدلة أو تواصل مع فريقنا.', 'Explore the guides or speak with our team.'),
    cta: bi('طلب عرض توضيحي', 'Request a demo'),
    links: [
      { to: '/how-to-use', label: bi('دليل البدء', 'Getting started') },
      { to: '/faq', label: bi('الأسئلة الشائعة', 'Common questions') },
      { to: '/contact', label: bi('تواصل مع فريقنا', 'Talk to our team') },
      { to: '/privacy', label: bi('الخصوصية والبيانات', 'Privacy & data') }
    ]
  },
  sitePages: [
    { to: '/', label: bi('الرئيسية', 'Home') },
    { to: '/about', label: bi('عن المنصة', 'About the platform') },
    { to: '/services', label: bi('الخدمات الإلكترونية', 'E-services') },
    { to: '/sectors', label: bi('قطاعات الاستدامة', 'Sustainability sectors') },
    { to: '/projects', label: bi('المشاريع', 'Projects') },
    { to: '/volunteers', label: bi('التطوع', 'Volunteering') },
    { to: '/volunteers/join', label: bi('تسجيل متطوع', 'Volunteer registration') },
    { to: '/marketplace', label: bi('المبادرات والفرص', 'Initiatives & opportunities') },
    { to: '/providers', label: bi('مقدمو الخدمات', 'Service providers') },
    { to: '/afforestation', label: bi('التشجير', 'Afforestation') },
    { to: '/initiatives/green-muzahimiyah', label: bi('المزاحمية الخضراء', 'Green Muzahimiyah') },
    { to: '/how-to-use', label: bi('كيفية الاستخدام', 'How to use') },
    { to: '/news', label: bi('المستجدات والأدلة', 'News & guides') },
    { to: '/gallery', label: bi('معرض الصور', 'Photo gallery') },
    { to: '/data', label: bi('البيانات والمؤشرات', 'Data & indicators') },
    { to: '/open-data', label: bi('الموارد المفتوحة', 'Open resources') },
    { to: '/participation', label: bi('المشاركة الإلكترونية', 'E-participation') },
    { to: '/service-level', label: bi('مستوى الخدمة', 'Service level') },
    { to: '/accessibility', label: bi('إمكانية الوصول', 'Accessibility') },
    { to: '/help', label: bi('المساعدة والدعم', 'Help & support') },
    { to: '/faq', label: bi('الأسئلة الشائعة', 'Frequently asked questions') },
    { to: '/contact', label: bi('تواصل معنا', 'Contact us') },
    { to: '/complaints', label: bi('تقديم شكوى', 'Make a complaint') },
    { to: '/report-concern', label: bi('الإبلاغ عن مخالفة', 'Report a concern') },
    { to: '/sign-language-support', label: bi('الدعم بلغة الإشارة', 'Sign language support') },
    { to: '/client-charter', label: bi('ميثاق المستفيد', 'Client charter') },
    { to: '/important-links', label: bi('روابط مهمة', 'Important links') },
    { to: '/mobile-apps', label: bi('تطبيقات الجوال', 'Mobile applications') },
    { to: '/privacy', label: bi('سياسة الخصوصية', 'Privacy policy') },
    { to: '/terms', label: bi('شروط الاستخدام', 'Terms of use') },
    { to: '/cookie-policy', label: bi('سياسة ملفات الارتباط', 'Cookie policy') },
    { to: '/sitemap', label: bi('خريطة الموقع', 'Sitemap') },
    { to: '/plans', label: bi('الباقات والاشتراكات', 'Plans & subscriptions') },
    { to: '/request-demo', label: bi('طلب عرض توضيحي', 'Request a demo') }
  ]
};

export function mergeCms(base, extra) {
  if (extra === undefined || extra === null) return base;
  if (Array.isArray(extra)) return extra;
  if (typeof extra === 'object' && base && typeof base === 'object' && !Array.isArray(base)) {
    const out = { ...base };
    for (const key of Object.keys(extra)) out[key] = mergeCms(base[key], extra[key]);
    return out;
  }
  return extra;
}

function insertAfter(list, afterTo, item) {
  const next = Array.isArray(list) ? [...list] : [];
  if (next.some((entry) => entry?.to === item.to)) return next;
  const index = next.findIndex((entry) => entry?.to === afterTo);
  if (index >= 0) next.splice(index + 1, 0, item);
  else next.push(item);
  return next;
}

export function ensureGalleryNav(cms) {
  if (!cms || typeof cms !== 'object') return cms;
  const link = { to: '/gallery', label: bi('معرض الصور', 'Photo gallery') };
  const menus = (cms.header?.menus || []).map((menu) => {
    if (menu?.to !== '/news') return menu;
    return { ...menu, items: insertAfter(menu.items, '/news', link) };
  });
  return {
    ...cms,
    header: { ...(cms.header || {}), menus },
    footer: {
      ...(cms.footer || {}),
      platformLinks: insertAfter(cms.footer?.platformLinks, '/news', link)
    },
    sitePages: insertAfter(cms.sitePages, '/news', link),
    pages: {
      ...(cms.pages || {}),
      gallery: cms.pages?.gallery || {
        crumb: bi('معرض الصور', 'Photo gallery'),
        kicker: bi('المركز الإعلامي', 'Media center'),
        title: bi('معرض الصور', 'Photo gallery'),
        intro: bi('صور المنصة والمبادرات.', 'Photos from the platform and initiatives.')
      }
    }
  };
}
