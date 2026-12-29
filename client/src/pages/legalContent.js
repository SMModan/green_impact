
const AR_PRIVACY = {
  title: 'سياسة الخصوصية',
  version: 'مسودة 0.1، تاريخ السريان: [يُحدَّد عند الاعتماد]',
  sections: [
    {
      id: 'who',
      title: 'من نحن ودورنا في معالجة بياناتك',
      paragraphs: [
        'تُشغِّل منصة «الأثر الأخضر» [الاسم النظامي للجهة المشغّلة]، سجل تجاري رقم [رقم السجل]، وعنوانها الوطني [العنوان الوطني].',
        'نحن جهة التحكم في بيانات حسابات مستخدمي المنصة وطلبات العروض التوضيحية وبيانات الاهتمام بالمنافسات المنشورة. أما بيانات المستفيدين والمتطوعين وجهات الاتصال التي تُدخلها الجهات المشتركة، فالجهة المشتركة هي جهة التحكم فيها، ونعالجها نيابة عنها ووفق تعليماتها فقط.',
      ],
    },
    {
      id: 'data',
      title: 'البيانات التي نعالجها',
      paragraphs: ['نقتصر على الحد الأدنى اللازم لتقديم الخدمة:'],
      bullets: [
        'بيانات الحساب: الاسم، والبريد الإلكتروني، ورقم الجوال عند إدخاله، والدور والصلاحيات داخل الجهة.',
        'سجلات الأمان والتدقيق: عنوان IP، ونوع المتصفح، ووقت العملية ونوعها، لحماية الحسابات وإثبات من فعل ماذا ومتى.',
        'طلبات العروض التوضيحية: الاسم، والجهة، ووسيلة التواصل، ونص الطلب.',
        'الاهتمام بالمنافسات: اسم الجهة، واسم جهة الاتصال، والبريد، والجوال، ونبذة الخبرة، وتُحال إلى الجهة صاحبة المنافسة.',
        'بيانات الجهات المشتركة: ما تُدخله الجهة عن مشاريعها ومستفيديها ومتطوعيها وشركائها، ويُصنَّف وفق مستويات مكتب إدارة البيانات الوطنية، والبيانات الشخصية الحساسة فيه مصنفة «سري».',
      ],
    },
    {
      id: 'purposes',
      title: 'أغراض المعالجة وأساسها النظامي',
      paragraphs: [],
      bullets: [
        'تقديم الخدمة وإدارة الحسابات: تنفيذ اتفاقية الاشتراك.',
        'الأمن وسجل التدقيق: التزامات نظامية ومصلحة مشروعة في حماية البيانات ومنع الوصول غير المصرح به.',
        'الرد على طلبات العروض والتواصل: موافقتك عند إرسال الطلب.',
        'إحالة الاهتمام بالمنافسات إلى الجهة الطالبة: موافقتك عند إرسال النموذج.',
        'معالجة بيانات الجهات المشتركة: تعليمات الجهة المشتركة بصفتها جهة التحكم، وهي المسؤولة عن الحصول على موافقات أصحاب البيانات لديها، وتوفر المنصة أدوات لتوثيقها.',
      ],
    },
    {
      id: 'sharing',
      title: 'الإفصاح عن البيانات',
      paragraphs: ['لا نبيع البيانات الشخصية ولا نؤجرها. نفصح عنها فقط في الحالات الآتية:'],
      bullets: [
        'الجهة صاحبة المنافسة، فيما يخص بيانات الاهتمام التي أرسلتها إليها.',
        'مزودو الخدمات التقنية الذين نتعاقد معهم لتشغيل المنصة، مثل [مزود الاستضافة] و[مزود البريد الإلكتروني]، بموجب عقود تُلزمهم بالحماية والسرية.',
        'الجهات المختصة عند وجود التزام نظامي.',
        'عند فتح خرائط التشجير يطلب متصفحك صور الخرائط من خوادم OpenStreetMap خارج المملكة، فيصلها عنوان IP ونوع المتصفح. [يُحذف هذا البند إن استُبدل مزود الخرائط بمزود داخل المملكة].',
      ],
    },
    {
      id: 'ai',
      title: 'مزايا الذكاء الاصطناعي',
      paragraphs: [
        'مزايا الذكاء الاصطناعي في المنصة اختيارية وتُفعِّلها الجهة المشتركة. قبل إرسال أي طلب إلى النموذج تُحذف منه حقول البيانات الشخصية، ويُسجَّل كل طلب. لا يحسب الذكاء الاصطناعي أرقاماً رسمية ولا يعتمد قرارات.',
        'عند تفعيل مزود نموذج تقع خوادمه خارج المملكة، يخضع ذلك لأحكام نقل البيانات أدناه. [يُستكمل بعد اعتماد المزود وتقييم النقل].',
      ],
    },
    {
      id: 'transfer',
      title: 'مكان حفظ البيانات ونقلها خارج المملكة',
      paragraphs: [
        'تُحفظ البيانات لدى [مزود الاستضافة] في [الموقع الجغرافي، يُحدَّد بعد اختيار الاستضافة].',
        'لا تُنقل البيانات الشخصية خارج المملكة إلا وفق نظام حماية البيانات الشخصية ولائحة نقل البيانات الشخصية خارج المملكة. [تُذكر هنا حالات النقل وضماناته إن وُجدت].',
      ],
    },
    {
      id: 'retention',
      title: 'مدة الاحتفاظ والإتلاف',
      paragraphs: [
        'نحتفظ بالبيانات مدة الحاجة إليها للغرض الذي جُمعت له أو المدة التي يفرضها نظام. تُدار المدد بسياسات احتفاظ معتمدة، ولا يُنفَّذ أي إتلاف قبل اعتماد السياسة، وكل تشغيل مسجل.',
        'بيانات الحساب: طوال مدة الاشتراك ثم [المدة] بعد انتهائه. سجلات التدقيق: [المدة]. [تُستكمل المدد].',
      ],
    },
    {
      id: 'security',
      title: 'حماية البيانات',
      paragraphs: [],
      bullets: [
        'عزل كامل بين بيانات الجهات، يُتحقق منه في الخادم في كل عملية.',
        'صلاحيات حسب الدور، والحقول الحساسة لا تظهر إلا لمن يملك صلاحية خاصة.',
        'التحقق الثنائي، وإدارة الجلسات، وتشفير الأسرار المخزنة.',
        'سجل تدقيق للعمليات الجوهرية يوضح من فعل ماذا ومتى.',
        'سجل لحوادث التسرب، ونبلغ الهيئة السعودية للبيانات والذكاء الاصطناعي خلال 72 ساعة من العلم بأي حادثة قد تضر بأصحاب البيانات، ونبلغ المتأثرين دون تأخير غير مبرر.',
      ],
    },
    {
      id: 'rights',
      title: 'حقوقك',
      paragraphs: ['يكفل لك نظام حماية البيانات الشخصية الحقوق الآتية:'],
      bullets: [
        'العلم بكيفية جمع بياناتك ومعالجتها والغرض منها.',
        'الوصول إلى بياناتك والحصول على نسخة منها.',
        'تصحيح بياناتك أو استكمالها أو تحديثها.',
        'طلب إتلاف بياناتك عند انتفاء الحاجة إليها، ما لم يوجب نظامٌ الاحتفاظ بها.',
        'الرجوع عن موافقتك على المعالجة في أي وقت، دون أثر على ما سبقه.',
      ],
    },
    {
      id: 'exercise',
      title: 'كيف تمارس حقوقك',
      paragraphs: [
        'راسلنا على [بريد مسؤول حماية البيانات]. نرد على طلبك خلال 30 يوماً من استلامه، وإن تعذّر تنفيذه أوضحنا لك السبب كتابياً.',
        'إذا كنت مستفيداً أو متطوعاً لدى جهة تستخدم المنصة، فوجّه طلبك إلى تلك الجهة لأنها جهة التحكم في بياناتك، وسنساعدها في تنفيذه.',
        'يحق لك تقديم شكوى إلى الهيئة السعودية للبيانات والذكاء الاصطناعي (سدايا).',
      ],
    },
    {
      id: 'cookies',
      title: 'ملفات تعريف الارتباط',
      paragraphs: [
        'نستخدم ثلاثة ملفات فقط: ملف الجلسة لإبقائك مسجلاً للدخول، وملف لغة العرض، وملف المظهر الفاتح أو الداكن. لا نستخدم ملفات تتبع إعلانية أو تحليلية.',
      ],
    },
    {
      id: 'changes',
      title: 'التعديلات والتواصل',
      paragraphs: [
        'قد نحدّث هذه السياسة، ونعلن أي تعديل جوهري على هذه الصفحة قبل سريانه. للتواصل: [بريد مسؤول حماية البيانات]، [رقم التواصل].',
      ],
    },
  ],
};

const AR_TERMS = {
  title: 'شروط الاستخدام',
  version: 'مسودة 0.1، تاريخ السريان: [يُحدَّد عند الاعتماد]',
  sections: [
    {
      id: 'parties',
      title: 'الأطراف والقبول',
      paragraphs: [
        'هذه الشروط اتفاق بين [الاسم النظامي للجهة المشغّلة] («المشغّل») والجهة المشتركة ومستخدميها. استخدام المنصة يعني قبول هذه الشروط وسياسة الخصوصية.',
      ],
    },
    {
      id: 'accounts',
      title: 'الحسابات والصلاحيات',
      paragraphs: [
        'تدير الجهة المشتركة حسابات مستخدميها وأدوارهم، وهي مسؤولة عن سرية بيانات الدخول وعن تفعيل التحقق الثنائي عند طلبه. يُبلَّغ المشغّل فوراً عن أي استخدام غير مصرح به.',
      ],
    },
    {
      id: 'use',
      title: 'الاستخدام المقبول',
      paragraphs: ['تلتزم الجهة المشتركة بما يلي:'],
      bullets: [
        'جمع البيانات الشخصية لمستفيديها ومتطوعيها بطريقة نظامية، والحصول على الموافقات اللازمة وتوثيقها.',
        'عدم رفع بيانات مصنفة «سري للغاية» وفق سياسة تصنيف البيانات الوطنية، فالمنصة لا تقبلها.',
        'عدم استخدام المنصة لأي غرض مخالف للأنظمة، أو محاولة الوصول إلى بيانات جهة أخرى.',
      ],
    },
    {
      id: 'data',
      title: 'بيانات الجهة وملكيتها',
      paragraphs: [
        'البيانات التي تُدخلها الجهة ملك لها. يعالجها المشغّل نيابة عنها ووفق تعليماتها ولغرض تقديم الخدمة فقط، وتحكم ذلك اتفاقية معالجة بيانات [تُرفق]. تستطيع الجهة تصدير بياناتها في أي وقت.',
      ],
    },
    {
      id: 'marketplace',
      title: 'سوق المنافسات',
      paragraphs: [
        'يتيح السوق نشر المنافسات واستقبال الاهتمام والعروض. المشغّل ليس طرفاً في أي تعاقد بين الجهة الطالبة ومزوّد الخدمة، ولا يضمن جودة العروض أو تنفيذها.',
        'سجل أداء المزوّد يُحسب آلياً من تنفيذه الفعلي للعقود على المنصة (القبول من أول تسليم، والتسليم في الموعد، وتحقيق المستهدف، والعقود المكتملة، والإنهاء لتقصير، والاعتراضات المحسومة لصالح العميل)، ويُعرض مجمّعاً دون أسماء العملاء أو قيم العقود، ولا يظهر قبل قبول 3 معالم.',
        'قرار المنصة في الاعتراض قرار وساطة يُسجَّل في سجل الأداء فقط؛ لا يُلزم أي طرف بالسداد، ولا يغيّر قبول المعالم، ولا يمنع اللجوء للجهات المختصة. [يراجَع مع المستشار القانوني.]',
      ],
    },
    {
      id: 'estimates',
      title: 'الحسابات والتقديرات',
      paragraphs: [
        'أرقام الكربون والمياه والبقاء في أدوات التشجير تقديرات استرشادية بمعاملات معلنة، ولا تُعد شهادات أو أرصدة كربون معتمدة. مؤشرات الأثر تُحتسب بقواعد معلنة من البيانات التي تُدخلها الجهة، والجهة مسؤولة عن صحة مدخلاتها.',
      ],
    },
    {
      id: 'ai',
      title: 'الذكاء الاصطناعي',
      paragraphs: [
        'مخرجات الذكاء الاصطناعي شرح وتلخيص مساعد، ولا تُعد أرقاماً رسمية ولا قرارات معتمدة، ويجب مراجعتها قبل الاعتماد عليها.',
      ],
    },
    {
      id: 'fees',
      title: 'الباقات والرسوم',
      paragraphs: [
        'تُحدَّد الرسوم وحدود الاستخدام في الباقة المختارة. [تُستكمل شروط الفوترة والتجديد والاسترداد].',
      ],
    },
    {
      id: 'availability',
      title: 'التوفر والدعم',
      paragraphs: [
        'يسعى المشغّل لإتاحة المنصة باستمرار، مع صيانة مجدولة يُعلن عنها مسبقاً. [تُستكمل مستويات الخدمة إن وُجدت].',
      ],
    },
    {
      id: 'termination',
      title: 'الإنهاء',
      paragraphs: [
        'لأي طرف إنهاء الاشتراك وفق [شروط الإنهاء]. بعد الإنهاء تُتاح للجهة مدة [المدة] لتصدير بياناتها، ثم تُتلف وفق سياسات الاحتفاظ، إلا ما يوجب نظامٌ الاحتفاظ به.',
      ],
    },
    {
      id: 'liability',
      title: 'حدود المسؤولية',
      paragraphs: ['[يُصاغ هذا البند من المستشار القانوني].'],
    },
    {
      id: 'law',
      title: 'النظام الواجب التطبيق',
      paragraphs: [
        'تخضع هذه الشروط لأنظمة المملكة العربية السعودية، وتختص [الجهة القضائية المختصة] بالنظر في أي نزاع.',
      ],
    },
    {
      id: 'changes',
      title: 'التعديلات والتواصل',
      paragraphs: [
        'قد تُحدَّث هذه الشروط، ويُعلن أي تعديل جوهري قبل سريانه. للتواصل: [البريد]، [رقم التواصل].',
      ],
    },
  ],
};

const EN_PRIVACY = {
  title: 'Privacy Policy',
  version: 'Draft 0.1, effective date: [set on approval]',
  sections: [
    {
      id: 'who',
      title: 'Who we are and our role',
      paragraphs: [
        'The "GreenImpact" platform is operated by [operator legal name], CR no. [number], national address [address].',
        'We are the controller of platform account data, demo requests and tender-interest submissions. For beneficiary, volunteer and contact data entered by subscribing organizations, each organization is the controller and we process that data on its behalf and only on its instructions.',
      ],
    },
    {
      id: 'data',
      title: 'Data we process',
      paragraphs: ['We keep to the minimum needed to provide the service:'],
      bullets: [
        'Account data: name, e-mail, mobile when entered, role and permissions.',
        'Security and audit logs: IP address, browser, time and type of operation.',
        'Demo requests: name, organization, contact details and message.',
        'Tender interest: organization, contact name, e-mail, mobile and experience summary, forwarded to the tendering organization.',
        "Subscribing organizations' data, classified on the National Data Management Office levels; sensitive personal data is classified Secret.",
      ],
    },
    {
      id: 'purposes',
      title: 'Purposes and legal basis',
      paragraphs: [],
      bullets: [
        'Providing the service and managing accounts: performance of the subscription agreement.',
        'Security and audit trail: legal obligations and a legitimate interest in protecting data.',
        'Answering demo requests: your consent when you submit.',
        'Forwarding tender interest to the tendering organization: your consent when you submit.',
        "Processing subscribing organizations' data: their instructions as controller; they are responsible for obtaining their data subjects' consent, and the platform provides tools to record it.",
      ],
    },
    {
      id: 'sharing',
      title: 'Disclosure',
      paragraphs: ['We do not sell or rent personal data. We disclose it only:'],
      bullets: [
        'To the tendering organization, for the interest you sent it.',
        'To technical providers we contract to run the platform, such as [hosting provider] and [e-mail provider], under confidentiality and protection obligations.',
        'To competent authorities where legally required.',
        'When you open the afforestation maps, your browser requests map images from OpenStreetMap servers outside the Kingdom, which receive your IP address and browser type. [Remove if the map provider is replaced with one in the Kingdom.]',
      ],
    },
    {
      id: 'ai',
      title: 'AI features',
      paragraphs: [
        'AI features are optional and enabled by the subscribing organization. Personal-data fields are removed before any request is sent to the model, and every request is logged. AI does not compute official figures or approve decisions.',
        'Where a model provider hosted outside the Kingdom is enabled, the transfer rules below apply. [To be completed after the provider is approved and the transfer assessed.]',
      ],
    },
    {
      id: 'transfer',
      title: 'Where data is stored and transfers outside the Kingdom',
      paragraphs: [
        'Data is stored with [hosting provider] in [location, to be set once hosting is chosen].',
        'Personal data is transferred outside the Kingdom only under the PDPL and the Regulation on Personal Data Transfer outside the Kingdom. [Transfers and safeguards, if any, are listed here.]',
      ],
    },
    {
      id: 'retention',
      title: 'Retention and destruction',
      paragraphs: [
        'Data is kept only as long as needed for its purpose or as required by law, under approved retention policies; nothing is destroyed before a policy is approved and every run is recorded.',
        'Account data: for the subscription and [period] after it ends. Audit logs: [period]. [To be completed.]',
      ],
    },
    {
      id: 'security',
      title: 'Security',
      paragraphs: [],
      bullets: [
        'Full isolation between organizations, enforced on the server for every operation.',
        'Role-based permissions; sensitive fields only visible with a dedicated permission.',
        'Two-factor authentication, session management and encryption of stored secrets.',
        'An audit trail of material operations.',
        'A breach register: SDAIA is notified within 72 hours of awareness of an incident that may harm data subjects, and affected people without undue delay.',
      ],
    },
    {
      id: 'rights',
      title: 'Your rights',
      paragraphs: ['Under the PDPL you have the right:'],
      bullets: [
        'To be informed how and why your data is processed.',
        'To access your data and obtain a copy.',
        'To have it corrected, completed or updated.',
        'To request its destruction when no longer needed, unless the law requires keeping it.',
        'To withdraw consent at any time, without affecting prior processing.',
      ],
    },
    {
      id: 'exercise',
      title: 'How to exercise your rights',
      paragraphs: [
        'Write to [data protection officer e-mail]. We answer within 30 days of receipt, and explain in writing if a request cannot be fulfilled.',
        'If you are a beneficiary or volunteer of an organization using the platform, send your request to that organization as the controller of your data; we will help it fulfil the request.',
        'You may lodge a complaint with the Saudi Data and AI Authority (SDAIA).',
      ],
    },
    {
      id: 'cookies',
      title: 'Cookies',
      paragraphs: [
        'We use only three cookies: the session cookie that keeps you signed in, the display language, and the light or dark theme. We use no advertising or analytics trackers.',
      ],
    },
    {
      id: 'changes',
      title: 'Changes and contact',
      paragraphs: [
        'We may update this policy and will announce material changes on this page before they take effect. Contact: [data protection officer e-mail], [phone].',
      ],
    },
  ],
};

const EN_TERMS = {
  title: 'Terms of Service',
  version: 'Draft 0.1, effective date: [set on approval]',
  sections: [
    {
      id: 'parties',
      title: 'Parties and acceptance',
      paragraphs: [
        'These terms are an agreement between [operator legal name] (the "Operator") and the subscribing organization and its users. Using the platform means accepting these terms and the privacy policy.',
      ],
    },
    {
      id: 'accounts',
      title: 'Accounts and permissions',
      paragraphs: [
        "The subscribing organization manages its users' accounts and roles and is responsible for keeping credentials confidential and enabling two-factor authentication when required. Unauthorized use must be reported to the Operator immediately.",
      ],
    },
    {
      id: 'use',
      title: 'Acceptable use',
      paragraphs: ['The subscribing organization undertakes:'],
      bullets: [
        "To collect its beneficiaries' and volunteers' personal data lawfully and to obtain and record the required consents.",
        'Not to upload data classified Top Secret under the national data classification policy; the platform does not accept it.',
        "Not to use the platform unlawfully or attempt to access another organization's data.",
      ],
    },
    {
      id: 'data',
      title: 'Customer data and ownership',
      paragraphs: [
        "Data entered by the organization belongs to it. The Operator processes it on the organization's behalf and instructions solely to provide the service, under a data processing agreement [to be attached]. The organization can export its data at any time.",
      ],
    },
    {
      id: 'marketplace',
      title: 'Tender marketplace',
      paragraphs: [
        'The marketplace lets organizations publish tenders and receive interest and bids. The Operator is not a party to any contract between a requesting organization and a provider and does not guarantee the quality or performance of bids.',
        'A provider track record is computed automatically from its actual contract delivery on the platform (first-time acceptance, on-time delivery, target achievement, completed contracts, terminations for under-performance, disputes decided for the customer). It is shown in aggregate, without customer names or contract values, and not before 3 milestones are accepted.',
        'A platform decision on a dispute is mediation recorded in the track record only; it obliges no party to pay, does not change milestone acceptance and does not bar recourse to the competent authorities. [To be reviewed with counsel.]',
      ],
    },
    {
      id: 'estimates',
      title: 'Calculations and estimates',
      paragraphs: [
        "Carbon, water and survival figures in the afforestation tools are indicative estimates with published coefficients and are not certified carbon credits. Impact indicators are computed by published rules from the organization's own inputs, for whose accuracy the organization is responsible.",
      ],
    },
    {
      id: 'ai',
      title: 'Artificial intelligence',
      paragraphs: [
        'AI output is assistive explanation and summary; it is not an official figure or an approved decision and must be reviewed before being relied on.',
      ],
    },
    {
      id: 'fees',
      title: 'Plans and fees',
      paragraphs: [
        'Fees and usage limits are set by the chosen plan. [Billing, renewal and refund terms to be completed.]',
      ],
    },
    {
      id: 'availability',
      title: 'Availability and support',
      paragraphs: [
        'The Operator aims for continuous availability, with scheduled maintenance announced in advance. [Service levels, if any, to be completed.]',
      ],
    },
    {
      id: 'termination',
      title: 'Termination',
      paragraphs: [
        'Either party may terminate under [termination terms]. After termination the organization has [period] to export its data, after which it is destroyed under the retention policies, except what the law requires keeping.',
      ],
    },
    {
      id: 'liability',
      title: 'Limitation of liability',
      paragraphs: ['[To be drafted by legal counsel.]'],
    },
    {
      id: 'law',
      title: 'Governing law',
      paragraphs: [
        'These terms are governed by the laws of the Kingdom of Saudi Arabia, and [competent judicial body] has jurisdiction over any dispute.',
      ],
    },
    {
      id: 'changes',
      title: 'Changes and contact',
      paragraphs: [
        'These terms may be updated, with material changes announced before they take effect. Contact: [e-mail], [phone].',
      ],
    },
  ],
};

export const LEGAL_DRAFTS = {
  privacy: { ar: AR_PRIVACY, en: EN_PRIVACY },
  terms: { ar: AR_TERMS, en: EN_TERMS },
};
