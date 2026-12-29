import { withGuideExtras } from './pageGuideExtras.js';
import { tabGuideFor } from './tabGuides.js';

const g = (en, ar) => ({ en, ar });
const s = (title, points) => ({ title, points });

const GUIDES = [
  // ---------------- Shared ----------------
  { key: 'notifications', re: /^\/[a-z]+\/notifications$/, title: g('Notifications', 'الإشعارات'), steps: [
    g('The platform creates a notification when something needs your attention, such as a program or project waiting for approval, a new bid, a returned bid, an awarded tender, a contract offer, or a milestone update.', 'تنشئ المنصة إشعاراً عندما يحتاج أمر ما إلى انتباهك، مثل برنامج أو مشروع بانتظار الاعتماد، أو عرض جديد، أو عرض معاد، أو منافسة مُرساة، أو عرض عقد، أو تحديث معلم.'),
    g('Open a notification to go straight to the related record.', 'افتح الإشعار للانتقال مباشرة إلى السجل المرتبط.'),
    g('Unread notifications show a badge on the bell in the top bar.', 'تظهر الإشعارات غير المقروءة بشارة على الجرس في الشريط العلوي.')
  ], sections: [
    s(g('Who receives them', 'من يستلمها'), [
      g('Each portal receives only the notifications meant for its own role and organisation.', 'يستلم كل بوابة الإشعارات المخصصة لدورها وجهتها فقط.')
    ])
  ] },
  { key: 'account', re: /^\/[a-z]+\/account$/, title: g('Account security', 'أمان الحساب'), steps: [
    g('Change your password and review your sign-in security here.', 'غيّر كلمة المرور وراجع أمان تسجيل الدخول من هنا.'),
    g('Platform admins may be required to confirm sign-in with a one-time code.', 'قد يُطلب من مسؤولي المنصة تأكيد تسجيل الدخول برمز لمرة واحدة.')
  ] },
  { key: 'task-detail', re: /^\/[a-z]+\/my-work\/[^/]+$/, title: g('Task details', 'تفاصيل المهمة'), steps: [
    g('A task is created by the system (KPI plan, bid review, contract) or assigned by a colleague.', 'تُنشأ المهمة من النظام (خطة المؤشرات، مراجعة عرض، عقد) أو يسندها لك زميل.'),
    g('Open the task, review the description and due date, then mark it done when the work is complete.', 'افتح المهمة، راجع الوصف وتاريخ الاستحقاق، ثم علّمها كمنجزة عند اكتمال العمل.')
  ] },
  { key: 'my-work', re: /^\/[a-z]+\/my-work$/, title: g('My work', 'أعمالي'), steps: [
    g('Tasks appear here when they are assigned to you or created automatically by a workflow, for example when a project is approved and KPI milestones are created, or when a bid needs review.', 'تظهر المهام هنا عند إسنادها لك أو عند إنشائها تلقائياً من سير عمل، مثل اعتماد مشروع وإنشاء معالم المؤشرات، أو عند الحاجة لمراجعة عرض.'),
    g('Filter and open a task to update its status.', 'صنّف المهام وافتح المهمة لتحديث حالتها.')
  ], sections: [
    s(g('Who uses it', 'من يستخدمها'), [g('Platform staff, organisation users, and service providers each see their own tasks.', 'يرى موظفو المنصة ومستخدمو الجهات ومزودو الخدمة مهامهم الخاصة.')])
  ] },
  { key: 'objections', re: /^\/[a-z]+\/objections$/, title: g('Objections', 'الاعتراضات'), steps: [
    g('A service provider raises an objection on a contract from the provider portal.', 'يرفع مزوّد الخدمة اعتراضاً على عقد من بوابة المزوّد.'),
    g('The organisation and the platform admin see the objection and respond.', 'ترى الجهة ومسؤول المنصة الاعتراض ويردّون عليه.'),
    g('The platform admin records the ruling to close it.', 'يسجّل مسؤول المنصة الحكم لإغلاق الاعتراض.')
  ] },
  { key: 'logs', re: /^\/(admin\/audit|app\/logs)$/, title: g('Logs', 'السجلات'), steps: [
    g('Every important action, such as creating, approving, awarding, or editing, is written to the audit log automatically.', 'يُسجَّل كل إجراء مهم، مثل الإنشاء أو الاعتماد أو الترسية أو التعديل، في سجل التدقيق تلقائياً.'),
    g('Filter by user, action, or date, then open a row to see the details and IP address.', 'صنّف حسب المستخدم أو الإجراء أو التاريخ، ثم افتح السجل لرؤية التفاصيل وعنوان IP.')
  ] },

  // ---------------- Platform admin ----------------
  { key: 'command', re: /^\/admin$/, title: g('Dashboard', 'لوحة التحكم'), steps: [
    g('The Dashboard summarises projects, reviews, tasks, milestones, and risks.', 'تلخّص لوحة التحكم المشاريع والمراجعات والمهام والمعالم والمخاطر.'),
    g('Open a card or a chart bar to reach the matching tab and see the records behind that number.', 'افتح بطاقة أو شريط رسم للوصول إلى التبويب المطابق ورؤية السجلات التي يقف وراءها الرقم.'),
    g('The charts show project status, project health, and task counts.', 'تعرض الرسوم حالة المشاريع وصحة المشاريع وأعداد المهام.')
  ] },
  { key: 'program-types', re: /^\/admin\/program-types$/, title: g('Program Types', 'أنواع البرامج'), steps: [
    g('Program Types follow the sustainability sectors on the website. Each sector indicator is a KPI.', 'تتبع أنواع البرامج قطاعات الاستدامة في الموقع، وكل مؤشر قطاع هو مؤشر أداء.'),
    g('Each KPI has a level, a unit, and a national baseline → 2030 value. The first title is the KPI itself; press + to add more titles.', 'لكل مؤشر مستوى ووحدة وقيمة وطنية من الأساس إلى 2030. العنوان الأول هو المؤشر نفسه، واضغط + لإضافة عناوين أخرى.'),
    g('When a program is created with a Program Type, these KPIs become the program KPI set.', 'عند إنشاء برنامج بنوع برنامج، تصبح هذه المؤشرات مجموعة مؤشرات البرنامج.')
  ], sections: [
    s(g('Who', 'من'), [g('Only the platform admin can add, edit, or delete Program Types and KPIs.', 'مسؤول المنصة فقط يمكنه إضافة أنواع البرامج والمؤشرات أو تعديلها أو حذفها.')]),
    s(g('Functions', 'الوظائف'), [
      g('Add Program Type, manage its KPIs, edit, deactivate, or delete it.', 'إضافة نوع برنامج، وإدارة مؤشراته، وتعديله، وتعطيله، أو حذفه.'),
      g('A Program Type used by programs or projects can be deactivated but not deleted.', 'نوع البرنامج المستخدم في برامج أو مشاريع يمكن تعطيله ولا يمكن حذفه.')
    ])
  ] },
  { key: 'program-type-kpis', re: /^\/admin\/program-types\/[^/]+$/, title: g('Program Type KPIs', 'مؤشرات نوع البرنامج'), steps: [
    g('Add KPI opens a form for the Arabic and English names and description.', 'يفتح زر إضافة مؤشر نموذجاً للاسم والوصف بالعربية والإنجليزية.'),
    g('Each title carries the three values: Level, Unit, and National baseline → 2030. The + button adds another title.', 'يحمل كل عنوان القيم الثلاث: المستوى والوحدة والوطني من الأساس إلى 2030. زر + يضيف عنواناً آخر.'),
    g('Edit reopens the same form with the saved values.', 'يعيد التعديل فتح النموذج نفسه بالقيم المحفوظة.'),
    g('Changes apply to programs created after the change. Programs that already published their KPI set keep their version until they publish a new one.', 'تنطبق التغييرات على البرامج التي تُنشأ بعدها. البرامج التي نشرت مجموعتها تحتفظ بنسختها حتى تنشر نسخة جديدة.')
  ] },
  { key: 'program-new', re: /^\/(admin|app)\/programs\/new$/, title: g('New program', 'برنامج جديد'), steps: [
    g('An organisation user or the platform admin fills in the program details.', 'يملأ مستخدم الجهة أو مسؤول المنصة تفاصيل البرنامج.'),
    g('Program Type is required. The KPIs of that type are listed and copied into the program as its first published KPI set.', 'نوع البرنامج إلزامي. تُعرض مؤشرات هذا النوع وتُنسخ إلى البرنامج كأول مجموعة مؤشرات منشورة.'),
    g('A program created by the platform admin is approved immediately. A program created by an organisation waits for platform admin approval.', 'البرنامج الذي ينشئه مسؤول المنصة يُعتمد فوراً. البرنامج الذي تنشئه الجهة ينتظر اعتماد مسؤول المنصة.'),
    g('Only approved programs can be used to create projects.', 'البرامج المعتمدة فقط يمكن استخدامها لإنشاء المشاريع.')
  ] },
  { key: 'program-detail', re: /^\/(admin|app)\/programs\/[^/]+$/, title: g('Program details', 'تفاصيل البرنامج'), steps: [
    g('Shows the program, its Program Type, organisation, and dates.', 'يعرض البرنامج ونوعه وجهته وتواريخه.'),
    g('The KPI set lists every KPI with its description, level, unit, and national values.', 'تعرض مجموعة المؤشرات كل مؤشر مع وصفه ومستواه ووحدته وقيمه الوطنية.'),
    g('Edit KPIs creates a draft version. Add, edit, or delete KPIs, upload the standards document, then publish. Publishing freezes this version for new tenders.', 'ينشئ تعديل المؤشرات نسخة مسودة. أضف المؤشرات أو عدّلها أو احذفها، وارفع وثيقة المعايير، ثم انشر. النشر يثبّت هذه النسخة للمنافسات الجديدة.'),
    g('Projects created under this program inherit its Program Type and KPIs.', 'ترث المشاريع التي تُنشأ ضمن هذا البرنامج نوعه ومؤشراته.')
  ], sections: [
    s(g('Who', 'من'), [
      g('Organisation admins and members manage their own program KPIs.', 'يدير مسؤولو الجهة وأعضاؤها مؤشرات برامجهم.'),
      g('The platform admin approves a pending program or rejects it with a reason.', 'يعتمد مسؤول المنصة البرنامج المعلّق أو يرفضه مع ذكر السبب.')
    ])
  ] },
  { key: 'programs', re: /^\/(admin|app)\/programs$/, title: g('Programs', 'البرامج'), steps: [
    g('Programs group related projects under one Program Type and one KPI set.', 'تجمع البرامج المشاريع المترابطة تحت نوع برنامج واحد ومجموعة مؤشرات واحدة.'),
    g('An organisation submits a program, and the platform admin approves or rejects it.', 'تقدّم الجهة البرنامج، ويعتمده مسؤول المنصة أو يرفضه.'),
    g('Open a program to manage its KPIs and see its projects.', 'افتح البرنامج لإدارة مؤشراته ورؤية مشاريعه.')
  ], sections: [
    s(g('Functions', 'الوظائف'), [g('Search, filter by approval status and organisation, and switch between grid and list views.', 'البحث، والتصفية حسب حالة الاعتماد والجهة، والتبديل بين عرض الشبكة والقائمة.')])
  ] },
  { key: 'project-new', re: /^\/(admin|app)\/projects\/new$/, title: g('New project', 'مشروع جديد'), steps: [
    g('An organisation admin or member creates the project. The platform admin can also create it and choose the organisation.', 'ينشئ مسؤول الجهة أو عضو فيها المشروع. ويمكن لمسؤول المنصة أيضاً إنشاء المشروع واختيار الجهة.'),
    g('Only an approved program can be selected. The project inherits that program’s Program Type and KPIs. Program Type is not chosen on this page.', 'يمكن اختيار برنامج معتمد فقط. يرث المشروع نوع ذلك البرنامج ومؤشراته. لا يُختار نوع البرنامج في هذه الصفحة.'),
    g('Tick the KPIs this project will cover. Each KPI shows its description, level, unit, and national baseline → 2030.', 'حدّد المؤشرات التي سيغطيها المشروع. يعرض كل مؤشر وصفه ومستواه ووحدته والقيمة الوطنية من الأساس إلى 2030.'),
    g('Complete the steps: basic information, strategic context, timeline, management, and budget, then review and save.', 'أكمل الخطوات: المعلومات الأساسية والسياق الاستراتيجي والجدول الزمني والإدارة والميزانية، ثم راجع واحفظ.'),
    g('An organisation project is submitted and waits for the platform admin. The platform admin must approve every KPI and then approve the project.', 'يُقدَّم مشروع الجهة وينتظر مسؤول المنصة. يجب أن يعتمد مسؤول المنصة كل مؤشر ثم يعتمد المشروع.'),
    g('A project created by the platform admin is approved directly once its KPIs are approved.', 'المشروع الذي ينشئه مسؤول المنصة يُعتمد مباشرة بعد اعتماد مؤشراته.'),
    g('After approval, the platform creates a milestone and tasks for each KPI, the project is shown on the website, and providers can bid.', 'بعد الاعتماد تنشئ المنصة معلماً ومهاماً لكل مؤشر، ويظهر المشروع في الموقع، ويمكن للمزوّدين تقديم العروض.'),
    g('The platform admin can reject, cancel, or disapprove the project. A reason is required.', 'يمكن لمسؤول المنصة رفض المشروع أو إلغاءه أو عدم الموافقة عليه. السبب مطلوب.')
  ], sections: [
    s(g('Who creates', 'من ينشئ'), [
      g('Organisation admin and organisation members with project access.', 'مسؤول الجهة وأعضاء الجهة الذين لديهم صلاحية المشاريع.'),
      g('Platform admin, on behalf of an organisation.', 'مسؤول المنصة، نيابة عن جهة.')
    ]),
    s(g('Who accepts', 'من يعتمد'), [
      g('The platform admin reviews the project and its KPIs.', 'يراجع مسؤول المنصة المشروع ومؤشراته.'),
      g('The project is accepted only after the KPIs are approved and the project itself is approved.', 'لا يُقبل المشروع إلا بعد اعتماد المؤشرات واعتماد المشروع نفسه.')
    ]),
    s(g('Functions on this page', 'وظائف هذه الصفحة'), [
      g('Choose the organisation (platform admin) and an approved program.', 'اختيار الجهة (لمسؤول المنصة) وبرنامج معتمد.'),
      g('Enter the Arabic and English names, project code, description, and strategic objective.', 'إدخال الاسم بالعربية والإنجليزية ورمز المشروع والوصف والهدف الاستراتيجي.'),
      g('Select region, city, start and end dates, manager, team, and budget.', 'اختيار المنطقة والمدينة وتاريخ البداية والنهاية والمدير والفريق والميزانية.'),
      g('Select project KPIs from the program KPI set.', 'اختيار مؤشرات المشروع من مجموعة مؤشرات البرنامج.'),
      g('Fill sample data for a demo, go back a step, or cancel and return to projects.', 'تعبئة بيانات تجريبية، أو الرجوع خطوة، أو الإلغاء والعودة إلى المشاريع.')
    ])
  ] },
  { key: 'project-detail', re: /^\/(admin|app|provider|partner|government)\/projects\/[^/]+$/, title: g('Project details', 'تفاصيل المشروع'), steps: [
    g('An organisation creates the project under an approved program.', 'تنشئ الجهة المشروع ضمن برنامج معتمد.'),
    g('The platform admin reviews the project KPIs and approves each one, then approves, rejects, cancels, or disapproves the project.', 'يراجع مسؤول المنصة مؤشرات المشروع ويعتمد كل مؤشر، ثم يعتمد المشروع أو يرفضه أو يلغيه أو لا يوافق عليه.'),
    g('When all KPIs and the project are approved, the platform creates a milestone and tasks for each KPI.', 'عند اعتماد كل المؤشرات والمشروع، تنشئ المنصة معلماً ومهاماً لكل مؤشر.'),
    g('The project appears on the website with its KPIs and bidding opens.', 'يظهر المشروع في الموقع مع مؤشراته ويُفتح التقديم على المنافسة.'),
    g('Service providers bid by selecting the KPIs they can deliver. The organisation reviews the technical proposal KPI by KPI, then the financial proposal, and awards.', 'يقدّم مزودو الخدمة عروضهم باختيار المؤشرات التي يمكنهم تنفيذها. تراجع الجهة العرض الفني مؤشراً بمؤشر، ثم العرض المالي، ثم تُرسّي.'),
    g('The provider delivers milestones, submits evidence, and invoices. A milestone must be completed before its invoice is approved.', 'ينفّذ المزوّد المعالم ويرفع الأدلة ويصدر الفواتير. يجب إكمال المعلم قبل اعتماد فاتورته.')
  ], sections: [
    s(g('Who', 'من'), [
      g('Creates: organisation admin or member; the platform admin can create on behalf of an organisation.', 'الإنشاء: مسؤول الجهة أو عضو فيها، ويمكن لمسؤول المنصة الإنشاء نيابة عن جهة.'),
      g('Accepts: the platform admin approves the project and its KPIs.', 'الاعتماد: يعتمد مسؤول المنصة المشروع ومؤشراته.'),
      g('Delivers: the awarded service provider.', 'التنفيذ: مزوّد الخدمة الفائز.')
    ]),
    s(g('Tabs', 'التبويبات'), [
      g('Overview: project data and KPIs with descriptions.', 'نظرة عامة: بيانات المشروع والمؤشرات مع أوصافها.'),
      g('Indicators: record readings and track progress against the target.', 'المؤشرات: تسجيل القراءات ومتابعة التقدم مقابل المستهدف.'),
      g('Milestones and tasks: delivery plan created from the KPIs.', 'المعالم والمهام: خطة التنفيذ المُنشأة من المؤشرات.'),
      g('Evidence: photos and documents that prove delivery.', 'الأدلة: الصور والمستندات التي تثبت التنفيذ.')
    ])
  ] },
  { key: 'projects', re: /^\/(admin|app|provider|partner|government)\/projects$/, title: g('Projects', 'المشاريع'), steps: [
    g('The list shows the projects your portal can see.', 'تعرض القائمة المشاريع التي يمكن لبوابتك رؤيتها.'),
    g('On the admin Projects page, use the tabs to show pending, approved, active, completed, rejected, at-risk, verified outcomes, approved SROI, milestones, or risks.', 'في صفحة مشاريع الإدارة، استخدم التبويبات لعرض المشاريع قيد المراجعة أو المعتمدة أو النشطة أو المكتملة أو المرفوضة أو المعرّضة للخطر أو النتائج الموثّقة أو العائد الاجتماعي المعتمد أو المعالم أو المخاطر.'),
    g('End to end: program approved → project created → platform admin approves KPIs and project → milestones created → tender and bids → award and contract → delivery, evidence, and invoices.', 'من البداية للنهاية: اعتماد البرنامج ← إنشاء المشروع ← اعتماد مسؤول المنصة للمؤشرات والمشروع ← إنشاء المعالم ← المنافسة والعروض ← الترسية والعقد ← التنفيذ والأدلة والفواتير.')
  ], sections: [
    s(g('Who', 'من'), [
      g('Organisation users create projects under approved programs.', 'ينشئ مستخدمو الجهة المشاريع ضمن البرامج المعتمدة.'),
      g('The platform admin approves them. Providers see awarded projects. Partners and government see shared or read-only projects.', 'يعتمدها مسؤول المنصة. يرى المزوّدون المشاريع المُرساة. يرى الشركاء والجهات الحكومية المشاريع المشتركة أو للقراءة فقط.')
    ])
  ] },
  { key: 'tender-detail', re: /^\/(admin|app|provider)\/(tenders|opportunities)\/[^/]+$/, title: g('Tender and bids', 'المنافسة والعروض'), steps: [
    g('The tender is published with a frozen KPI checklist. Later KPI edits do not change it.', 'تُنشر المنافسة بقائمة مؤشرات ثابتة، ولا تغيّرها تعديلات المؤشرات اللاحقة.'),
    g('A verified service provider opens the checklist, reads each KPI description and values, and ticks the KPIs they can provide. At least one is required.', 'يفتح مزوّد الخدمة الموثّق القائمة، ويقرأ وصف كل مؤشر وقيمه، ويحدّد المؤشرات التي يمكنه تقديمها. يلزم مؤشر واحد على الأقل.'),
    g('The organisation reviews each offered KPI as Pass, Fail, or Needs review, and ticks the KPI titles.', 'تراجع الجهة كل مؤشر مقدَّم بتمرير أو رسوب أو يحتاج مراجعة، وتحدّد عناوين المؤشر.'),
    g('If gaps remain, the bid is returned with notes and the provider revises and resubmits.', 'إذا بقيت فجوات، يُعاد العرض مع ملاحظات ويعدّله المزوّد ويعيد تقديمه.'),
    g('When every offered KPI passes, the bid is marked Complied. Only then is the financial proposal shown and the bid can be awarded.', 'عند نجاح كل مؤشر مقدَّم يُعلَّم العرض كمستوفٍ. عندها فقط يظهر العرض المالي ويمكن ترسية العرض.'),
    g('Awarding creates the contract and declines the other bids.', 'تنشئ الترسية العقد وتستبعد العروض الأخرى.')
  ], sections: [
    s(g('Who', 'من'), [
      g('Provider: submits and revises the bid.', 'المزوّد: يقدّم العرض ويعدّله.'),
      g('Organisation: reviews, returns, marks complied, and awards.', 'الجهة: تراجع وتعيد وتعلّم الاستيفاء وترسّي.')
    ])
  ] },
  { key: 'tenders', re: /^\/(admin|app)\/tenders$|^\/provider\/opportunities$/, title: g('Tenders and opportunities', 'المنافسات والفرص'), steps: [
    g('A tender opens when an approved, active project is posted. Its KPI list is frozen at posting.', 'تُفتح المنافسة عند طرح مشروع معتمد ونشط، وتُثبَّت قائمة مؤشراتها عند الطرح.'),
    g('Providers see open opportunities and submit one bid each.', 'يرى المزوّدون الفرص المفتوحة ويقدّم كل مزوّد عرضاً واحداً.'),
    g('The tender closes when the deadline passes or a bid is awarded.', 'تُغلق المنافسة بانتهاء الموعد أو بترسية عرض.')
  ] },
  { key: 'contract-detail', re: /^\/(admin|app|provider)\/contracts\/[^/]+$/, title: g('Contract', 'العقد'), steps: [
    g('The contract is created when a bid is awarded and sent to the provider.', 'يُنشأ العقد عند ترسية العرض ويُرسل إلى المزوّد.'),
    g('The provider accepts the contract.', 'يقبل المزوّد العقد.'),
    g('The provider submits each milestone with evidence; the organisation accepts it.', 'يقدّم المزوّد كل معلم مع الأدلة، وتقبله الجهة.'),
    g('The provider issues an invoice for an accepted milestone, and the organisation records payment.', 'يصدر المزوّد فاتورة عن المعلم المقبول، وتسجّل الجهة السداد.'),
    g('Either side can raise an objection, which the platform admin mediates.', 'يمكن لأي طرف رفع اعتراض يتوسط فيه مسؤول المنصة.')
  ] },
  { key: 'contracts', re: /^\/(admin|app|provider)\/contracts$/, title: g('Contracts', 'العقود'), steps: [
    g('Contracts appear after a tender is awarded.', 'تظهر العقود بعد ترسية المنافسة.'),
    g('Open a contract to follow milestones, invoices, and objections.', 'افتح العقد لمتابعة المعالم والفواتير والاعتراضات.')
  ] },
  { key: 'organisations', re: /^\/(admin|government)\/organizations$/, title: g('Organisations', 'الجهات'), steps: [
    g('An organisation registers from the website.', 'تسجّل الجهة من الموقع.'),
    g('The platform admin reviews the request and approves or rejects it.', 'يراجع مسؤول المنصة الطلب ويعتمده أو يرفضه.'),
    g('An approved organisation can create programs and projects.', 'يمكن للجهة المعتمدة إنشاء البرامج والمشاريع.')
  ] },
  { key: 'provider-detail', re: /^\/admin\/providers\/[^/]+$/, title: g('Provider verification', 'توثيق المزوّد'), steps: [
    g('The provider registers with its commercial registration, sectors, regions, and licences.', 'يسجّل المزوّد بسجله التجاري وقطاعاته ومناطقه وتراخيصه.'),
    g('The platform admin checks the documents and verifies or rejects the provider.', 'يتحقق مسؤول المنصة من المستندات ويوثّق المزوّد أو يرفضه.'),
    g('Only verified providers can bid.', 'المزوّدون الموثّقون فقط يمكنهم تقديم العروض.')
  ] },
  { key: 'providers', re: /^\/admin\/providers$/, title: g('Providers', 'مزودو الخدمة'), steps: [
    g('New provider registrations appear as pending.', 'تظهر تسجيلات المزوّدين الجديدة كمعلّقة.'),
    g('Open a provider to verify it. Verified providers can see matching tenders and bid.', 'افتح المزوّد لتوثيقه. يرى المزوّدون الموثّقون المنافسات المطابقة ويقدّمون العروض.')
  ] },
  { key: 'volunteer-national', re: /^\/admin\/volunteers\/national$/, title: g('National volunteering', 'المنصة الوطنية للتطوع'), steps: [
    g('Verified volunteer hours are recorded here so they can be entered on the national volunteering platform.', 'تُسجَّل هنا ساعات التطوع الموثقة لإدخالها في المنصة الوطنية للعمل التطوعي.'),
    g('Only hours approved by the organisation or the platform are included.', 'تُدرج فقط الساعات التي اعتمدتها الجهة أو المنصة.')
  ] },
  { key: 'volunteers-admin', re: /^\/(admin|app)\/volunteers/, title: g('Volunteers', 'المتطوعون'), steps: [
    g('Volunteers register on the website and are approved by the platform admin.', 'يسجّل المتطوعون في الموقع ويعتمدهم مسؤول المنصة.'),
    g('Organisations post volunteer opportunities on projects; volunteers show interest.', 'تطرح الجهات فرص التطوع على المشاريع، ويبدي المتطوعون اهتمامهم.'),
    g('Logged hours are reviewed and approved.', 'تُراجع ساعات التطوع المسجّلة وتُعتمد.')
  ] },
  { key: 'finance', re: /^\/(admin|app)\/finance$/, title: g('Finance', 'المالية'), steps: [
    g('Approving a project creates its budget from the project budget.', 'ينشئ اعتماد المشروع ميزانيته من ميزانية المشروع.'),
    g('Providers invoice accepted milestones. The organisation approves and records payment.', 'يفوتر المزوّدون المعالم المقبولة. تعتمد الجهة وتسجّل السداد.'),
    g('The overview shows budgets, invoices, and payments.', 'تعرض النظرة العامة الميزانيات والفواتير والمدفوعات.'),
    g('The Cash Flow tab lists money coming in and money going out, and shows inflows, outflows, and net cash flow.', 'يعرض تبويب التدفق النقدي الأموال الداخلة والخارجة، ويعرض التدفقات الداخلة والخارجة وصافي التدفق.')
  ] },
  { key: 'cash-flow', re: /^\/(admin|app)\/finance$/, title: g('Cash flow', 'التدفق النقدي'), steps: [
    g('Cash flow is calculated from existing finance records. It is not entered on this tab.', 'يُحسب التدفق النقدي من السجلات المالية القائمة، ولا يُدخل في هذا التبويب.'),
    g('An inflow is money received. Organisation revenue, such as a grant, appears as an inflow with its reference, party, amount, and status.', 'التدفق الداخل هو مال مستلم. يظهر إيراد الجهة، مثل المنحة، كتدفق داخل مع مرجعه وطرفه ومبلغه وحالته.'),
    g('On the platform admin portal, a paid plan invoice is also an inflow.', 'في بوابة مسؤول المنصة، تُعد فاتورة الخطة المدفوعة أيضاً تدفقاً داخلاً.'),
    g('An outflow is money paid. A recorded payment appears as an outflow, with the invoice or payment reference, the provider or organisation, the amount, and the status.', 'التدفق الخارج هو مال مدفوع. يظهر السداد المسجّل كتدفق خارج، مع مرجع الفاتورة أو السداد والمزوّد أو الجهة والمبلغ والحالة.'),
    g('If no payment has been recorded, outflows are taken from expenses and from paid invoices that have no expense.', 'إذا لم يُسجَّل سداد، تُؤخذ التدفقات الخارجة من المصروفات ومن الفواتير المدفوعة التي ليس لها مصروف.'),
    g('Inflows are the total of the inflow amounts. Outflows are the total of the outflow amounts. Net cash flow is inflows minus outflows, and it can be negative.', 'التدفقات الداخلة هي مجموع مبالغ التدفق الداخل. والتدفقات الخارجة هي مجموع مبالغ التدفق الخارج. وصافي التدفق هو الداخلة ناقص الخارجة، وقد يكون سالباً.'),
    g('Open View details to see the date, kind, reference, invoice, party, amount, payment method, description, and status. If the movement is linked to an invoice, the invoice can be opened.', 'افتح عرض التفاصيل لرؤية التاريخ والنوع والمرجع والفاتورة والطرف والمبلغ وطريقة السداد والوصف والحالة. وإذا كانت الحركة مرتبطة بفاتورة، يمكن فتح الفاتورة.')
  ] },
  { key: 'users', re: /^\/admin\/users$/, title: g('Platform team', 'فريق المنصة'), steps: [
    g('The platform admin creates internal users.', 'ينشئ مسؤول المنصة المستخدمين الداخليين.'),
    g('Each user is given permissions that control which admin pages and actions they can use.', 'يُمنح كل مستخدم صلاحيات تحدد صفحات الإدارة والإجراءات المتاحة له.')
  ] },
  { key: 'cms-plans', re: /^\/admin\/cms\/plans$/, title: g('Website plans', 'باقات الموقع'), steps: [
    g('Plans are managed inside Website CMS.', 'تُدار الباقات من إدارة محتوى الموقع.'),
    g('Edit the name, price, features, and button text. The same plan is used when an organisation enrolls.', 'عدّل الاسم والسعر والمزايا ونص الزر. تُستخدم الباقة نفسها عند تسجيل المنظمة.'),
    g('The organisation record shows the plan chosen at enrollment.', 'يعرض سجل المنظمة الباقة التي اختيرت عند التسجيل.')
  ] },
  { key: 'cms-services', re: /^\/admin\/cms\/services$/, title: g('Website services', 'خدمات الموقع'), steps: [
    g('The service catalog is managed inside Website CMS.', 'يُدار كتالوج الخدمات من إدارة محتوى الموقع.'),
    g('Edit the Arabic and English name, category, summary, and price.', 'عدّل الاسم والفئة والملخص والسعر بالعربية والإنجليزية.'),
    g('Saved services appear on the public Services page.', 'تظهر الخدمات المحفوظة في صفحة الخدمات العامة.')
  ] },
  { key: 'blog-builder', re: /^\/admin\/cms\/blog\/.+$/, title: g('Blog builder', 'محرر المدونة'), steps: [
    g('Add a cover image and content blocks: heading, text, image, quote, list, button, and gallery.', 'أضف صورة الغلاف وكتل المحتوى: عنوان، نص، صورة، اقتباس، قائمة، زر، ومعرض.'),
    g('Preview the page, then publish. Published posts appear on the website at /news.', 'عاين الصفحة ثم انشرها. تظهر المقالات المنشورة في الموقع ضمن الأخبار.')
  ] },
  { key: 'blog', re: /^\/admin\/cms\/blog$/, title: g('Blog', 'المدونة'), steps: [
    g('Blog posts are managed inside Website CMS.', 'تُدار مقالات المدونة من إدارة محتوى الموقع.'),
    g('Create a post in the page builder, publish it, and it appears on the website.', 'أنشئ مقالاً في محرر الصفحات وانشره ليظهر في الموقع.'),
    g('Edit or unpublish a post at any time.', 'عدّل المقال أو ألغِ نشره في أي وقت.')
  ] },
  { key: 'gallery', re: /^\/admin\/cms\/gallery$/, title: g('Gallery', 'المعرض'), steps: [
    g('Gallery photos are managed inside Website CMS.', 'تُدار صور المعرض من إدارة محتوى الموقع.'),
    g('Define gallery categories, then upload photos with a title, description, and category.', 'حدّد فئات المعرض، ثم ارفع الصور مع العنوان والوصف والفئة.'),
    g('Set the order and published status of each photo.', 'حدّد ترتيب كل صورة وحالة نشرها.'),
    g('Published photos appear in the website gallery slider, filtered by category.', 'تظهر الصور المنشورة في شريط معرض الموقع، مع التصفية حسب الفئة.')
  ] },
  { key: 'walkthroughs', re: /^\/admin\/walkthroughs$/, title: g('Walkthrough requests', 'طلبات الجولة التعريفية'), steps: [
    g('Visitors request a walkthrough from the website.', 'يطلب الزوار جولة تعريفية من الموقع.'),
    g('The platform team reviews each request and follows up.', 'يراجع فريق المنصة كل طلب ويتابعه.')
  ] },
  { key: 'cms', re: /^\/admin\/cms$/, title: g('Website CMS', 'إدارة محتوى الموقع'), steps: [
    g('Select a website page, edit its text and images, and see the live preview.', 'اختر صفحة من الموقع، وعدّل نصوصها وصورها، وشاهد المعاينة المباشرة.'),
    g('Open Plans, Services, Blog, or Gallery from Website content to manage those records.', 'افتح الباقات أو الخدمات أو المدونة أو المعرض من محتوى الموقع لإدارة تلك السجلات.'),
    g('Save to publish the changes on the website.', 'احفظ لنشر التغييرات في الموقع.')
  ] },
  { key: 'settings', re: /^\/admin\/settings$/, title: g('Settings', 'الإعدادات'), steps: [
    g('Update platform-wide settings such as the platform name and support email.', 'حدّث إعدادات المنصة العامة مثل اسم المنصة وبريد الدعم.')
  ] },
  // ---------------- Organisation portal ----------------
  { key: 'dashboard', re: /^\/(app|provider|partner|volunteer|beneficiary|government)$/, title: g('Dashboard', 'لوحة التحكم'), steps: [
    g('The dashboard summarises your projects, tasks, bids, and notifications.', 'تلخّص لوحة التحكم مشاريعك ومهامك وعروضك وإشعاراتك.'),
    g('Open any item to continue its workflow.', 'افتح أي عنصر لمتابعة سير عمله.')
  ] },
  { key: 'planting', re: /^\/app\/planting$/, title: g('Planting', 'الزراعة'), steps: [
    g('Record planted species and quantities for a project.', 'سجّل الأنواع المزروعة وكمياتها للمشروع.'),
    g('The platform estimates carbon and water impact from the plant catalogue.', 'تقدّر المنصة أثر الكربون والمياه من كتالوج النباتات.')
  ] },
  { key: 'indicators', re: /^\/app\/indicators$/, title: g('Indicators', 'المؤشرات'), steps: [
    g('Project KPIs come from the program’s Program Type.', 'تأتي مؤشرات المشروع من نوع برنامج المشروع.'),
    g('Record readings with evidence; the platform tracks progress against each target.', 'سجّل القراءات مع الأدلة، وتتابع المنصة التقدم مقابل كل مستهدف.')
  ] },
  { key: 'impact', re: /^\/app\/impact$/, title: g('Impact', 'الأثر'), steps: [g('See the measured impact of your organisation’s projects.', 'اطّلع على الأثر المقاس لمشاريع جهتك.')] },
  { key: 'proxies', re: /^\/app\/sroi\/proxies$/, title: g('Financial proxies', 'المعاملات المالية'), steps: [
    g('Proxies give a riyal value to an outcome so impact can be valued.', 'تعطي المعاملات قيمة بالريال للنتيجة حتى يمكن تقييم الأثر.'),
    g('Approved proxies are used in SROI calculations.', 'تُستخدم المعاملات المعتمدة في حسابات العائد الاجتماعي.')
  ] },
  { key: 'sroi', re: /^\/app\/sroi$/, title: g('SROI', 'العائد الاجتماعي'), steps: [
    g('SROI compares the social value created with the money invested.', 'يقارن العائد الاجتماعي القيمة الاجتماعية المتحققة بالمال المستثمر.'),
    g('It uses approved project KPIs and financial proxies.', 'يستخدم مؤشرات المشاريع المعتمدة والمعاملات المالية.')
  ] },
  { key: 'esg', re: /^\/app\/esg$/, title: g('ESG', 'المعايير البيئية والاجتماعية والحوكمة'), steps: [g('View environmental, social, and governance results for your organisation.', 'اطّلع على النتائج البيئية والاجتماعية والحوكمة لجهتك.')] },
  { key: 'reports', re: /^\/government\/reports$/, title: g('Reports', 'التقارير'), steps: [
    g('Reports combine project progress, KPIs, and evidence.', 'تجمع التقارير تقدم المشروع والمؤشرات والأدلة.'),
    g('Government users read approved reports.', 'يقرأ مستخدمو الجهة الحكومية التقارير المعتمدة.')
  ] },
  { key: 'services', re: /^\/app\/services$/, title: g('Services', 'الخدمات'), steps: [g('Browse the service catalogue used in tenders and contracts.', 'تصفّح كتالوج الخدمات المستخدم في المنافسات والعقود.')] },
  { key: 'governance', re: /^\/app\/governance$/, title: g('Governance', 'الحوكمة'), steps: [g('Track governance requirements and compliance for your organisation.', 'تابع متطلبات الحوكمة والامتثال لجهتك.')] },
  { key: 'beneficiary-new', re: /^\/app\/beneficiaries\/new$/, title: g('New beneficiary', 'مستفيد جديد'), steps: [
    g('Record the beneficiary’s details and link them to a project.', 'سجّل بيانات المستفيد واربطه بمشروع.'),
    g('Consent must be recorded before assessments.', 'يجب تسجيل الموافقة قبل التقييمات.')
  ] },
  { key: 'consents', re: /^\/app\/beneficiaries\/consents$/, title: g('Consent forms', 'نماذج الموافقة'), steps: [g('Record and track beneficiary consent. Consent can be withdrawn.', 'سجّل موافقات المستفيدين وتابعها. يمكن سحب الموافقة.')] },
  { key: 'assessments', re: /^\/app\/beneficiaries\/assessments$/, title: g('Assessments', 'التقييمات'), steps: [g('Record baseline and follow-up assessments for beneficiaries to measure change.', 'سجّل تقييمات المستفيدين الأساسية والمتابعة لقياس التغيير.')] },
  { key: 'beneficiary-detail', re: /^\/app\/beneficiaries\/[^/]+$/, title: g('Beneficiary', 'المستفيد'), steps: [g('View the beneficiary’s projects, consent, and assessments.', 'اطّلع على مشاريع المستفيد وموافقاته وتقييماته.')] },
  { key: 'beneficiaries', re: /^\/app\/beneficiaries$/, title: g('Beneficiaries', 'المستفيدون'), steps: [
    g('Organisations register beneficiaries linked to projects.', 'تسجّل الجهات المستفيدين المرتبطين بالمشاريع.'),
    g('Consent, assessments, and outcomes are tracked for each beneficiary.', 'تُتابَع الموافقة والتقييمات والنتائج لكل مستفيد.')
  ] },
  { key: 'partner-new', re: /^\/app\/partners\/new$/, title: g('New partner', 'شريك جديد'), steps: [g('Add a partner organisation and choose the projects to share.', 'أضف جهة شريكة واختر المشاريع التي ستُشارك معها.')] },
  { key: 'partner-detail', re: /^\/app\/partners\/[^/]+$/, title: g('Partner', 'الشريك'), steps: [g('Manage the partner’s shared projects and access.', 'أدر المشاريع المشتركة مع الشريك وصلاحياته.')] },
  { key: 'partners', re: /^\/(app|partner)\/partners$/, title: g('Partners', 'الشركاء'), steps: [g('Partners are organisations given access to selected projects.', 'الشركاء جهات تُمنح صلاحية الاطّلاع على مشاريع محددة.')] },
  { key: 'references', re: /^\/app\/references$/, title: g('References', 'المراجع'), steps: [g('National strategies and standards that KPIs are linked to.', 'الاستراتيجيات والمعايير الوطنية المرتبطة بالمؤشرات.')] },
  { key: 'evidence', re: /^\/(app|provider)\/evidence$/, title: g('Evidence', 'الأدلة'), steps: [
    g('Upload photos and documents that prove work was delivered.', 'ارفع الصور والمستندات التي تثبت تنفيذ العمل.'),
    g('Evidence is linked to a project or milestone and supports KPI readings and milestone acceptance.', 'ترتبط الأدلة بمشروع أو معلم وتدعم قراءات المؤشرات وقبول المعالم.')
  ] },
  { key: 'team', re: /^\/app\/team$/, title: g('Team', 'الفريق'), steps: [
    g('The organisation admin adds team members.', 'يضيف مسؤول الجهة أعضاء الفريق.'),
    g('Each member receives permissions for the pages and actions they can use.', 'يحصل كل عضو على صلاحيات للصفحات والإجراءات المتاحة له.')
  ] },
  { key: 'org-volunteer', re: /^\/app\/volunteer-(opportunities|work|recognition)$/, title: g('Volunteering', 'التطوع'), steps: [
    g('The organisation publishes a volunteer opportunity on a project.', 'تنشر الجهة فرصة تطوع على مشروع.'),
    g('Volunteers show interest and the organisation grants places.', 'يبدي المتطوعون اهتمامهم وتمنح الجهة المقاعد.'),
    g('Volunteer work and hours are recorded and approved.', 'يُسجَّل عمل المتطوعين وساعاتهم وتُعتمد.')
  ] },
  { key: 'org-profile', re: /^\/app\/org$/, title: g('Organisation profile', 'ملف الجهة'), steps: [g('Keep the organisation’s contact details and information up to date.', 'حافظ على تحديث بيانات التواصل ومعلومات الجهة.')] },

  // ---------------- Provider portal ----------------
  { key: 'bids', re: /^\/provider\/bids$/, title: g('My bids', 'عروضي'), steps: [
    g('Each bid shows its status: submitted, returned, awarded, or declined.', 'يعرض كل عرض حالته: مقدَّم، أو معاد، أو مُرسى، أو مستبعد.'),
    g('A returned bid shows the reviewer’s notes. Open it, fix the gaps, and resubmit.', 'يعرض العرض المعاد ملاحظات المراجع. افتحه وأصلح الفجوات وأعد تقديمه.'),
    g('The financial proposal is reviewed only after the technical proposal is Complied.', 'يُراجع العرض المالي فقط بعد استيفاء العرض الفني.')
  ] },
  { key: 'invoices', re: /^\/provider\/invoices$/, title: g('Invoices', 'الفواتير'), steps: [
    g('After the organisation accepts a milestone, the provider creates an invoice for it.', 'بعد قبول الجهة للمعلم، ينشئ المزوّد فاتورة عنه.'),
    g('An invoice can be created only for a completed milestone.', 'لا يمكن إنشاء فاتورة إلا لمعلم مكتمل.'),
    g('The organisation approves the invoice and records payment.', 'تعتمد الجهة الفاتورة وتسجّل السداد.')
  ] },
  { key: 'profile', re: /^\/provider\/profile$/, title: g('Provider profile', 'ملف المزوّد'), steps: [
    g('Keep company details, sectors, regions, and licences current.', 'حافظ على تحديث بيانات الشركة والقطاعات والمناطق والتراخيص.'),
    g('The profile is attached to every bid you submit.', 'يُرفق الملف بكل عرض تقدّمه.')
  ] },

  // ---------------- Volunteer portal ----------------
  { key: 'volunteer-opps', re: /^\/volunteer\/opportunities$/, title: g('Volunteer opportunities', 'فرص التطوع'), steps: [
    g('Organisations publish opportunities on projects.', 'تنشر الجهات الفرص على المشاريع.'),
    g('Show interest; the organisation grants a place.', 'أبدِ اهتمامك، وتمنحك الجهة مقعداً.')
  ] },
  { key: 'volunteer-work', re: /^\/volunteer\/(work|hours)$/, title: g('Volunteer work and hours', 'عمل المتطوع وساعاته'), steps: [
    g('Log the hours you volunteered.', 'سجّل ساعات تطوعك.'),
    g('The organisation reviews and approves the hours.', 'تراجع الجهة الساعات وتعتمدها.')
  ] },
  { key: 'recognition', re: /^\/volunteer\/recognition$/, title: g('Recognition', 'التكريم'), steps: [g('Approved volunteer hours count toward recognition.', 'تُحتسب ساعات التطوع المعتمدة في التكريم.')] },

  // ---------------- Beneficiary portal ----------------
  { key: 'records', re: /^\/beneficiary\/records$/, title: g('My records', 'سجلاتي'), steps: [g('View your registrations, consent, and assessments shared by the organisation.', 'اطّلع على تسجيلاتك وموافقتك وتقييماتك التي تشاركها الجهة.')] }
];

const FALLBACK = {
  key: 'general',
  title: g('How this page works', 'كيف تعمل هذه الصفحة'),
  steps: [
    g('Use the page actions to create or update records.', 'استخدم إجراءات الصفحة لإنشاء السجلات أو تحديثها.'),
    g('Changes are saved on the platform and recorded in the logs.', 'تُحفظ التغييرات في المنصة وتُسجَّل في السجلات.'),
    g('Related users are notified when an action needs their attention.', 'يُخطَر المستخدمون المعنيون عندما يحتاج إجراء ما إلى انتباههم.')
  ]
};

const PORTALS = {
  admin: g('Platform admin portal', 'بوابة مسؤول المنصة'),
  app: g('Organisation portal', 'بوابة الجهة'),
  provider: g('Service provider portal', 'بوابة مزوّد الخدمة'),
  partner: g('Partner portal', 'بوابة الشريك'),
  volunteer: g('Volunteer portal', 'بوابة المتطوع'),
  beneficiary: g('Beneficiary portal', 'بوابة المستفيد'),
  government: g('Government portal', 'البوابة الحكومية')
};

const PORTAL_ROLES = {
  admin: [
    g('The platform admin approves organisations, programs, projects, and project KPIs.', 'يعتمد مسؤول المنصة الجهات والبرامج والمشاريع ومؤشرات المشاريع.'),
    g('The platform admin verifies service providers and mediates objections.', 'يوثّق مسؤول المنصة مزوّدي الخدمة ويتوسط في الاعتراضات.'),
    g('The platform admin maintains Program Types, KPIs, users, and website content.', 'يحافظ مسؤول المنصة على أنواع البرامج والمؤشرات والمستخدمين ومحتوى الموقع.')
  ],
  app: [
    g('The organisation creates programs and projects and selects the KPIs each project will cover.', 'تنشئ الجهة البرامج والمشاريع وتختار المؤشرات التي سيغطيها كل مشروع.'),
    g('The organisation reviews provider bids, awards the tender, and accepts milestones and invoices.', 'تراجع الجهة عروض المزوّدين وترسّي المنافسة وتقبل المعالم والفواتير.'),
    g('Work starts only after the platform admin approves the program, the project KPIs, and the project.', 'يبدأ العمل فقط بعد اعتماد مسؤول المنصة للبرنامج ومؤشرات المشروع والمشروع.')
  ],
  provider: [
    g('A verified provider bids on open tenders and selects the KPIs it can deliver.', 'يقدّم المزوّد الموثّق عروضاً على المنافسات المفتوحة ويختار المؤشرات التي يمكنه تنفيذها.'),
    g('If a bid is returned, the provider revises it and resubmits.', 'إذا أُعيد العرض، يعدّله المزوّد ويعيد تقديمه.'),
    g('The awarded provider accepts the contract, delivers milestones with evidence, and invoices completed work.', 'يقبل المزوّد الفائز العقد، وينفّذ المعالم مع الأدلة، ويفوتر العمل المكتمل.')
  ],
  partner: [
    g('A partner sees the projects an organisation has shared with it.', 'يرى الشريك المشاريع التي شاركتها الجهة معه.'),
    g('Project information is read-only in this portal.', 'معلومات المشروع للقراءة فقط في هذه البوابة.')
  ],
  volunteer: [
    g('A volunteer shows interest in an opportunity published by an organisation.', 'يبدي المتطوع اهتمامه بفرصة تنشرها جهة.'),
    g('After a place is granted, the volunteer submits the work and logs hours.', 'بعد منح المقعد، يقدّم المتطوع العمل ويسجّل الساعات.'),
    g('Approved hours appear in recognition.', 'تظهر الساعات المعتمدة في التكريم.')
  ],
  beneficiary: [
    g('A beneficiary sees the records, consent, and assessments the organisation has shared.', 'يرى المستفيد السجلات والموافقة والتقييمات التي شاركتها الجهة.'),
    g('Consent can be reviewed from this portal.', 'يمكن مراجعة الموافقة من هذه البوابة.')
  ],
  government: [
    g('The government portal shows approved projects, organisations, and reports.', 'تعرض البوابة الحكومية المشاريع المعتمدة والجهات والتقارير.'),
    g('Records are read-only. Approvals are made by the platform admin.', 'السجلات للقراءة فقط. الاعتمادات يقوم بها مسؤول المنصة.')
  ]
};

export function portalKey(pathname) {
  const part = String(pathname || '').split('/').filter(Boolean)[0];
  return PORTALS[part] ? part : '';
}

export function guideForPath(pathname, search = '') {
  const path = String(pathname || '').replace(/\/+$/, '') || '/';
  const tabbed = tabGuideFor(path, search);
  const guide = withGuideExtras(GUIDES.find((item) => item.re.test(path)) || FALLBACK);
  const detailed = tabbed
    ? { ...guide, title: tabbed.title, steps: tabbed.steps, sections: [...(tabbed.sections || []), ...(guide.sections || [])] }
    : guide;
  const portal = portalKey(path);
  if (!portal) return detailed;
  return {
    ...detailed,
    sections: [
      s(PORTALS[portal], PORTAL_ROLES[portal]),
      ...(detailed.sections || [])
    ]
  };
}

export const GUIDE_LABELS = {
  steps: g('How it works, end to end', 'كيف يعمل، من البداية للنهاية'),
  pageInfo: g('Page information', 'معلومات الصفحة'),
  open: g('How this page works', 'كيف تعمل هذه الصفحة')
};
