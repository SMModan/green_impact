const g = (en, ar) => ({ en, ar });
const s = (title, points) => ({ title, points });

const EVERY_TAB = g('Every tab on this page', 'كل تبويب في هذه الصفحة');

function tab(title, steps) {
  return { title, steps };
}

function line(title, en, ar) {
  return g(`${title.en}: ${en}`, `${title.ar}: ${ar}`);
}

const FINANCE_ORG = {
  overview: tab(g('Finance overview', 'نظرة المالية العامة'), [
    g('This tab is the finance summary for the selected project and service provider. It does not create a record.', 'هذا التبويب ملخص مالي للمشروع ومزوّد الخدمة المحددين. ولا ينشئ سجلاً.'),
    g('Approved Budget is the approved budget total. If no budget row exists, it uses the project budgets.', 'الميزانية المعتمدة هي مجموع الميزانيات المعتمدة. وإذا لم يوجد سجل ميزانية، تُستخدم ميزانيات المشاريع.'),
    g('Actual Expenses is recorded expenses plus paid invoices that have no matching expense. Utilization is actual expenses divided by the approved budget.', 'المصروفات الفعلية هي المصروفات المسجّلة مع الفواتير المدفوعة التي ليس لها مصروف مطابق. ونسبة الاستخدام هي المصروفات الفعلية مقسومة على الميزانية المعتمدة.'),
    g('Confirmed Revenue is revenue marked confirmed. Outstanding invoices is the unpaid invoice total, with the invoice count and the overdue amount.', 'الإيراد المؤكد هو الإيراد المعلَّم كمؤكد. والفواتير المستحقة هي مجموع الفواتير غير المدفوعة، مع عدد الفواتير والمبلغ المتأخر.'),
    g('Expenses Awaiting Approval and Purchase Requests Awaiting Approval count records still pending. Remaining budget is approved budget minus actual expenses. Net position is confirmed revenue minus actual expenses.', 'المصروفات بانتظار الاعتماد وطلبات الشراء بانتظار الاعتماد تعدّ السجلات المعلّقة. والميزانية المتبقية هي المعتمدة ناقص المصروفات الفعلية. وصافي المركز هو الإيراد المؤكد ناقص المصروفات الفعلية.'),
    g('Change Project or Provider to recalculate every figure on this tab.', 'غيّر المشروع أو المزوّد لإعادة احتساب كل رقم في هذا التبويب.')
  ]),
  budgets: tab(g('Budgets', 'الميزانيات'), [
    g('Budgets lists the approved budget records: name, fiscal year, approved amount, and status.', 'تعرض الميزانيات سجلات الميزانية المعتمدة: الاسم والسنة المالية والمبلغ المعتمد والحالة.'),
    g('A project budget is created when the platform admin approves the project. Use Create to add another budget with a name and amount.', 'تُنشأ ميزانية المشروع عندما يعتمد مسؤول المنصة المشروع. استخدم إنشاء لإضافة ميزانية أخرى بالاسم والمبلغ.'),
    g('Open a row to see the full budget record. The Project and Provider filters limit which budgets appear.', 'افتح صفاً لرؤية سجل الميزانية كاملاً. ويحدّ عاملا تصفية المشروع والمزوّد الميزانيات الظاهرة.'),
    g('The approved amounts on this tab are the source of Approved Budget on the Overview tab.', 'المبالغ المعتمدة في هذا التبويب هي مصدر الميزانية المعتمدة في تبويب النظرة العامة.')
  ]),
  expenses: tab(g('Expenses', 'المصروفات'), [
    g('Expenses lists spending records: number, vendor, description, date, amount, and status.', 'تعرض المصروفات سجلات الإنفاق: الرقم والمورّد والوصف والتاريخ والمبلغ والحالة.'),
    g('Create adds an expense with an amount and a vendor name. A pending expense is counted in Expenses Awaiting Approval.', 'يضيف إنشاء مصروفاً بالمبلغ واسم المورّد. ويُحتسب المصروف المعلّق ضمن المصروفات بانتظار الاعتماد.'),
    g('Recorded expenses increase Actual Expenses and reduce Remaining budget on the Overview tab.', 'تزيد المصروفات المسجّلة المصروفات الفعلية وتخفض الميزانية المتبقية في تبويب النظرة العامة.'),
    g('Open a row for the full expense. Filter by project or provider to see only matching expenses.', 'افتح صفاً للمصروف كاملاً. وصفِّ حسب المشروع أو المزوّد لرؤية المصروفات المطابقة فقط.')
  ]),
  revenue: tab(g('Revenue', 'الإيراد'), [
    g('Revenue lists money received by the organisation, such as a grant: type, description, amount, date, and status.', 'يعرض الإيراد المال الذي استلمته الجهة، مثل المنحة: النوع والوصف والمبلغ والتاريخ والحالة.'),
    g('Create adds a revenue record with an amount and a type. The default type is grant.', 'يضيف إنشاء سجل إيراد بالمبلغ والنوع. والنوع الافتراضي هو منحة.'),
    g('Only revenue with status confirmed is included in Confirmed Revenue. Every revenue record is an inflow on the Cash Flow tab.', 'يُدرج فقط الإيراد ذو الحالة مؤكد في الإيراد المؤكد. وكل سجل إيراد هو تدفق داخل في تبويب التدفق النقدي.'),
    g('Open a row for the full revenue record. Filters limit the list to the selected project or provider.', 'افتح صفاً لسجل الإيراد كاملاً. وتحدّ عوامل التصفية القائمة بالمشروع أو المزوّد المحدد.')
  ]),
  invoices: tab(g('Invoices', 'الفواتير'), [
    g('Invoices lists service invoices raised against contracts and milestones: number, party, amount, due date, and status.', 'تعرض الفواتير فواتير الخدمة الصادرة على العقود والمعالم: الرقم والطرف والمبلغ وتاريخ الاستحقاق والحالة.'),
    g('A provider creates an invoice for an accepted milestone. The organisation reviews it and records payment when it is issued or overdue.', 'ينشئ المزوّد فاتورة لمعلم مقبول. وتراجعها الجهة وتسجّل السداد عندما تكون صادرة أو متأخرة.'),
    g('Open an invoice to read the invoice document. Pay records the payment reference and the payment date, and the invoice becomes paid.', 'افتح فاتورة لقراءة مستندها. ويسجّل سداد مرجع السداد وتاريخه، وتصبح الفاتورة مدفوعة.'),
    g('Unpaid invoices feed Outstanding invoices. A paid invoice with no matching expense is included in Actual Expenses.', 'تغذي الفواتير غير المدفوعة الفواتير المستحقة. وتُدرج الفاتورة المدفوعة التي ليس لها مصروف مطابق في المصروفات الفعلية.'),
    g('Filter the list by status, project, or provider. This tab does not use the Create button used on the other finance tabs.', 'صفِّ القائمة حسب الحالة أو المشروع أو المزوّد. ولا يستخدم هذا التبويب زر الإنشاء المستخدم في تبويبات المالية الأخرى.')
  ]),
  payments: tab(g('Payments', 'المدفوعات'), [
    g('Payments lists money paid against invoices: invoice, payment reference, provider, amount, method, payment date, and invoice status.', 'تعرض المدفوعات المال المسدد مقابل الفواتير: الفاتورة ومرجع السداد والمزوّد والمبلغ والطريقة وتاريخ السداد وحالة الفاتورة.'),
    g('A payment is created when an issued or overdue invoice is paid. Create can also add a payment with a reference and an amount.', 'يُنشأ السداد عند دفع فاتورة صادرة أو متأخرة. ويمكن لإنشاء أيضاً إضافة سداد بمرجع ومبلغ.'),
    g('Each recorded payment is an outflow on the Cash Flow tab. Open a row to see the payment and its linked invoice.', 'كل سداد مسجّل هو تدفق خارج في تبويب التدفق النقدي. افتح صفاً لرؤية السداد والفاتورة المرتبطة.'),
    g('Filter by project or provider to see only the matching payments.', 'صفِّ حسب المشروع أو المزوّد لرؤية المدفوعات المطابقة فقط.')
  ]),
  procurement: tab(g('Procurement', 'المشتريات'), [
    g('Procurement lists purchase requests: description, project, amount, status, and created date.', 'تعرض المشتريات طلبات الشراء: الوصف والمشروع والمبلغ والحالة وتاريخ الإنشاء.'),
    g('Create adds a purchase request. Choose the project, write the description, and enter the amount.', 'يضيف إنشاء طلب شراء. اختر المشروع، واكتب الوصف، وأدخل المبلغ.'),
    g('A pending purchase request is counted in Purchase Requests Awaiting Approval on the Overview tab.', 'يُحتسب طلب الشراء المعلّق ضمن طلبات الشراء بانتظار الاعتماد في تبويب النظرة العامة.'),
    g('Open a row for the full request. The project filter shows purchase requests for one project.', 'افتح صفاً للطلب كاملاً. ويعرض عامل تصفية المشروع طلبات الشراء لمشروع واحد.')
  ]),
  assets: tab(g('Assets', 'الأصول'), [
    g('Assets lists items the organisation holds: code, name, category, location, project, acquisition date, and cost.', 'تعرض الأصول ما تملكه الجهة: الرمز والاسم والفئة والموقع والمشروع وتاريخ الاقتناء والتكلفة.'),
    g('Create adds an asset. Name is required. You can also enter the code, category, project, acquisition date, cost, and location.', 'يضيف إنشاء أصلاً. الاسم مطلوب. ويمكن أيضاً إدخال الرمز والفئة والمشروع وتاريخ الاقتناء والتكلفة والموقع.'),
    g('Open a row to read the full asset record. Filter by project to see assets linked to that project.', 'افتح صفاً لقراءة سجل الأصل كاملاً. وصفِّ حسب المشروع لرؤية الأصول المرتبطة به.'),
    g('Assets are a register. They are not added into Actual Expenses or Cash Flow.', 'الأصول سجل. ولا تُضاف إلى المصروفات الفعلية أو التدفق النقدي.')
  ]),
  inventory: tab(g('Inventory', 'المخزون'), [
    g('Inventory lists stock items: code, name, unit, quantity, and reorder level.', 'يعرض المخزون أصناف المخزون: الرمز والاسم والوحدة والكمية ومستوى إعادة الطلب.'),
    g('Create adds an item. Name is required. Enter the unit, the quantity on hand, and the reorder level.', 'يضيف إنشاء صنفاً. الاسم مطلوب. أدخل الوحدة والكمية المتوفرة ومستوى إعادة الطلب.'),
    g('The reorder level is the quantity at which the item should be replenished. Open a row to read the full item.', 'مستوى إعادة الطلب هو الكمية التي ينبغي عندها تجديد الصنف. افتح صفاً لقراءة الصنف كاملاً.'),
    g('Inventory is a stock register. Quantity changes are recorded here and are not cash movements.', 'المخزون سجل للكميات. وتُسجَّل تغيّرات الكمية هنا وليست حركات نقدية.')
  ]),
  cash: tab(g('Cash flow', 'التدفق النقدي'), [
    g('Cash flow is calculated from existing finance records. Nothing is entered on this tab.', 'يُحسب التدفق النقدي من السجلات المالية القائمة. ولا يُدخل شيء في هذا التبويب.'),
    g('An inflow is money received. Organisation revenue appears as an inflow with its reference, party, amount, and status.', 'التدفق الداخل هو مال مستلم. يظهر إيراد الجهة كتدفق داخل مع مرجعه وطرفه ومبلغه وحالته.'),
    g('An outflow is money paid. A recorded payment appears as an outflow. If no payment exists, outflows come from expenses and from paid invoices that have no expense.', 'التدفق الخارج هو مال مدفوع. يظهر السداد المسجّل كتدفق خارج. وإذا لم يوجد سداد، تأتي التدفقات الخارجة من المصروفات ومن الفواتير المدفوعة التي ليس لها مصروف.'),
    g('Inflows are the total received. Outflows are the total paid. Net cash flow is inflows minus outflows, and it can be negative.', 'التدفقات الداخلة هي مجموع المستلم. والتدفقات الخارجة هي مجموع المدفوع. وصافي التدفق هو الداخلة ناقص الخارجة، وقد يكون سالباً.'),
    g('Open View details for the date, kind, reference, invoice, party, amount, payment method, description, and status. A linked invoice can be opened from that detail.', 'افتح عرض التفاصيل للتاريخ والنوع والمرجع والفاتورة والطرف والمبلغ وطريقة السداد والوصف والحالة. ويمكن فتح الفاتورة المرتبطة من ذلك التفصيل.')
  ])
};

const FINANCE_ADMIN = {
  overview: tab(g('Finance overview', 'نظرة المالية العامة'), [
    g('This tab summarises finance across organisations. The platform admin does not enter budgets, expenses, or revenue here.', 'يلخّص هذا التبويب المالية عبر الجهات. ولا يدخل مسؤول المنصة الميزانيات أو المصروفات أو الإيراد هنا.'),
    g('Approved Budget, Actual Expenses, Utilization, and Remaining budget follow the same rules as the organisation overview, across the selected organisation, project, and provider.', 'تتبع الميزانية المعتمدة والمصروفات الفعلية ونسبة الاستخدام والميزانية المتبقية القواعد نفسها في نظرة الجهة، عبر الجهة والمشروع والمزوّد المحددين.'),
    g('Confirmed Revenue includes confirmed organisation revenue and paid plan invoices.', 'يشمل الإيراد المؤكد إيراد الجهة المؤكد وفواتير الخطط المدفوعة.'),
    g('Outstanding invoices shows unpaid invoices, the invoice count, and the overdue amount. Expenses and purchase requests awaiting approval count pending records.', 'تعرض الفواتير المستحقة الفواتير غير المدفوعة وعددها والمبلغ المتأخر. وتعدّ المصروفات وطلبات الشراء بانتظار الاعتماد السجلات المعلّقة.'),
    g('Filter by organisation, project, and provider. Every card recalculates for that selection.', 'صفِّ حسب الجهة والمشروع والمزوّد. ويُعاد احتساب كل بطاقة لذلك الاختيار.')
  ]),
  invoices: FINANCE_ORG.invoices,
  payments: FINANCE_ORG.payments,
  cash: tab(g('Cash flow', 'التدفق النقدي'), [
    ...FINANCE_ORG.cash.steps.slice(0, 1),
    g('An inflow is money received. Organisation revenue and a paid plan invoice both appear as inflows.', 'التدفق الداخل هو مال مستلم. يظهر إيراد الجهة وفاتورة الخطة المدفوعة كتدفّقين داخلين.'),
    ...FINANCE_ORG.cash.steps.slice(2)
  ])
};

const PROGRAM_TABS = {
  all: tab(g('All programs', 'كل البرامج'), [
    g('All shows every program this portal can see, whatever the approval status.', 'يعرض الكل كل برنامج يمكن لهذه البوابة رؤيته، مهما كانت حالة الاعتماد.'),
    g('Each row or card shows the code, name, Program Type, status, approval, project count, and dates.', 'يعرض كل صف أو بطاقة الرمز والاسم ونوع البرنامج والحالة والاعتماد وعدد المشاريع والتواريخ.'),
    g('Open a program to manage its KPIs and see its projects. Search and the organisation filter narrow the list.', 'افتح برنامجاً لإدارة مؤشراته ورؤية مشاريعه. ويضيّق البحث وعامل تصفية الجهة القائمة.')
  ]),
  pending: tab(g('Pending programs', 'البرامج المعلّقة'), [
    g('Pending shows programs submitted by an organisation and waiting for the platform admin.', 'يعرض قيد الانتظار البرامج التي قدّمتها جهة وتنتظر مسؤول المنصة.'),
    g('The platform admin opens the program, then approves it or rejects it with a reason.', 'يفتح مسؤول المنصة البرنامج، ثم يعتمده أو يرفضه مع ذكر السبب.'),
    g('A pending program cannot be used to create a project.', 'لا يمكن استخدام برنامج معلّق لإنشاء مشروع.')
  ]),
  approved: tab(g('Approved programs', 'البرامج المعتمدة'), [
    g('Approved shows programs the platform admin has accepted.', 'يعرض المعتمد البرامج التي قبلها مسؤول المنصة.'),
    g('Only an approved program can be selected when a project is created. The project inherits that program’s Program Type and KPIs.', 'يمكن اختيار برنامج معتمد فقط عند إنشاء مشروع. ويرث المشروع نوع ذلك البرنامج ومؤشراته.'),
    g('Open the program to review or publish its KPI set.', 'افتح البرنامج لمراجعة مجموعة مؤشراته أو نشرها.')
  ]),
  rejected: tab(g('Rejected programs', 'البرامج المرفوضة'), [
    g('Rejected shows programs the platform admin declined, with the rejection kept on the record.', 'يعرض المرفوض البرامج التي رفضها مسؤول المنصة، مع بقاء الرفض في السجل.'),
    g('A rejected program stays out of project creation. Open it to read the reason.', 'يبقى البرنامج المرفوض خارج إنشاء المشاريع. افتحه لقراءة السبب.')
  ])
};

const PROJECT_TABS = {
  all: tab(g('All projects', 'كل المشاريع'), [
    g('All shows every project, including drafts, active projects, and completed projects.', 'يعرض الكل كل مشروع، بما فيه المسودات والمشاريع النشطة والمكتملة.'),
    g('Each row shows the name, code, program, organisation, status, health, approval, and budget. Open a project to see its workflow.', 'يعرض كل صف الاسم والرمز والبرنامج والجهة والحالة والصحة والاعتماد والميزانية. افتح مشروعاً لرؤية سير عمله.')
  ]),
  pending: tab(g('Pending projects', 'المشاريع المعلّقة'), [
    g('Pending shows projects waiting for platform admin approval.', 'يعرض قيد الانتظار المشاريع التي تنتظر اعتماد مسؤول المنصة.'),
    g('Open the project, check KPI coverage, then approve it, reject it, cancel it, or mark it not approved.', 'افتح المشروع، وتحقق من تغطية المؤشرات، ثم اعتمده أو ارفضه أو ألغه أو علّمه غير معتمد.'),
    g('Approval creates the project budget and allows the delivery workflow to continue.', 'ينشئ الاعتماد ميزانية المشروع ويسمح باستمرار سير التنفيذ.')
  ]),
  approved: tab(g('Approved projects', 'المشاريع المعتمدة'), [
    g('Approved shows projects whose approval status is approved, including projects that are not yet active.', 'يعرض المعتمد المشاريع التي حالة اعتمادها معتمدة، بما فيها المشاريع التي لم تصبح نشطة بعد.'),
    g('An approved project can move into delivery: milestones, tender, contract, evidence, and invoices.', 'يمكن للمشروع المعتمد الانتقال إلى التنفيذ: المعالم والمنافسة والعقد والأدلة والفواتير.')
  ]),
  active: tab(g('Active projects', 'المشاريع النشطة'), [
    g('Active shows projects whose status is active. These are the projects currently in delivery.', 'يعرض النشط المشاريع التي حالتها نشطة. وهي المشاريع الجاري تنفيذها.'),
    g('Open an active project to review tasks, milestones, evidence, and completion.', 'افتح مشروعاً نشطاً لمراجعة المهام والمعالم والأدلة والإكمال.')
  ]),
  completed: tab(g('Completed projects', 'المشاريع المكتملة'), [
    g('Completed shows projects whose status is completed.', 'يعرض المكتمل المشاريع التي حالتها مكتملة.'),
    g('A completed project is closed for new delivery. Open it to review the finished record.', 'المشروع المكتمل مغلق أمام تنفيذ جديد. افتحه لمراجعة السجل المنتهي.')
  ]),
  rejected: tab(g('Rejected projects', 'المشاريع المرفوضة'), [
    g('Rejected shows projects the platform admin declined. Open the project to read the rejection reason.', 'يعرض المرفوض المشاريع التي رفضها مسؤول المنصة. افتح المشروع لقراءة سبب الرفض.')
  ]),
  draft: tab(g('Draft projects', 'مسودات المشاريع'), [
    g('Draft shows projects that are still drafts and have not entered delivery.', 'يعرض المسودة المشاريع التي ما زالت مسودات ولم تدخل التنفيذ.')
  ]),
  risk: tab(g('Projects at risk', 'المشاريع المعرّضة للخطر'), [
    g('This tab shows projects whose health is at risk or critical.', 'يعرض هذا التبويب المشاريع التي صحتها معرّضة للخطر أو حرجة.'),
    g('Health is an operational signal from overdue tasks, missed milestones, and open high or critical risks. It is not an impact score.', 'الصحة إشارة تشغيلية من المهام المتأخرة والمعالم الفائتة والمخاطر المرتفعة أو الحرجة المفتوحة. وليست درجة أثر.'),
    g('Open the project to see the tasks, milestones, and risks behind that health.', 'افتح المشروع لرؤية المهام والمعالم والمخاطر وراء تلك الصحة.')
  ]),
  healthy: tab(g('Healthy projects', 'المشاريع السليمة'), [
    g('Healthy shows projects with no current operational health warning.', 'يعرض السليم المشاريع التي ليس عليها تحذير صحة تشغيلي حالي.')
  ]),
  watch: tab(g('Watch projects', 'المشاريع تحت المراقبة'), [
    g('Watch shows projects that need attention but are not yet at risk or critical.', 'يعرض تحت المراقبة المشاريع التي تحتاج انتباهاً ولم تصبح بعد معرّضة للخطر أو حرجة.')
  ]),
  at_risk: tab(g('At-risk projects', 'المشاريع المعرّضة للخطر'), [
    g('At risk shows projects whose health is at risk because of overdue work, missed milestones, or open risks.', 'يعرض معرّض للخطر المشاريع التي صحتها كذلك بسبب عمل متأخر أو معالم فائتة أو مخاطر مفتوحة.')
  ]),
  critical: tab(g('Critical projects', 'المشاريع الحرجة'), [
    g('Critical shows projects whose health is critical, including an open critical risk.', 'يعرض الحرج المشاريع التي صحتها حرجة، بما فيها خطر حرج مفتوح.')
  ]),
  outcomes: tab(g('Verified outcomes', 'النتائج الموثّقة'), [
    g('This tab lists accepted milestones. Each row is one verified outcome, with the project, organisation, status, and due date.', 'يسرد هذا التبويب المعالم المقبولة. وكل صف نتيجة موثّقة واحدة، مع المشروع والجهة والحالة وتاريخ الاستحقاق.'),
    g('Open a row to go to the project that owns the milestone.', 'افتح صفاً للانتقال إلى المشروع صاحب المعلم.')
  ]),
  sroi: tab(g('Approved SROI', 'العائد الاجتماعي المعتمد'), [
    g('This tab lists approved social-return reports. Each row shows the report, project, organisation, approval status, and approval date.', 'يسرد هذا التبويب تقارير العائد الاجتماعي المعتمدة. ويعرض كل صف التقرير والمشروع والجهة وحالة الاعتماد وتاريخ الاعتماد.'),
    g('The official ratio is used only after the report is approved. Open a row to go to the project.', 'تُستخدم النسبة الرسمية فقط بعد اعتماد التقرير. افتح صفاً للانتقال إلى المشروع.')
  ]),
  milestones: tab(g('Upcoming milestones', 'المعالم القادمة'), [
    g('This tab lists milestones that are pending, submitted, or returned, and whose due date is today or later, or has no due date.', 'يسرد هذا التبويب المعالم المعلّقة أو المقدَّمة أو المعادة، والتي تاريخ استحقاقها اليوم أو بعده، أو ليس لها تاريخ استحقاق.'),
    g('Open a row to go to the project and review the milestone.', 'افتح صفاً للانتقال إلى المشروع ومراجعة المعلم.')
  ]),
  missed: tab(g('Missed milestones', 'المعالم الفائتة'), [
    g('This tab lists milestones that are not accepted and whose due date has passed.', 'يسرد هذا التبويب المعالم غير المقبولة التي فات تاريخ استحقاقها.'),
    g('Open a row to go to the project and follow up the missed milestone.', 'افتح صفاً للانتقال إلى المشروع ومتابعة المعلم الفائت.')
  ]),
  risks: tab(g('Critical and high risks', 'المخاطر الحرجة والمرتفعة'), [
    g('This tab lists open risks with severity critical or high. Critical risks appear first.', 'يسرد هذا التبويب المخاطر المفتوحة ذات الشدة حرجة أو مرتفعة. وتظهر المخاطر الحرجة أولاً.'),
    g('Open a row to go to the project that owns the risk.', 'افتح صفاً للانتقال إلى المشروع صاحب الخطر.')
  ])
};

const ORG_TABS = {
  all: tab(g('All organisations', 'كل الجهات'), [
    g('All shows every organisation registration, whatever the status. Open a row to review the organisation, its plan, and its users.', 'يعرض الكل كل تسجيل جهة، مهما كانت الحالة. افتح صفاً لمراجعة الجهة وباقتها ومستخدميها.')
  ]),
  pending: tab(g('Pending organisations', 'الجهات المعلّقة'), [
    g('Pending shows organisations that registered and are waiting for review. Open the organisation to approve it, request information, or reject it.', 'يعرض قيد الانتظار الجهات التي سجّلت وتنتظر المراجعة. افتح الجهة لاعتمادها أو طلب معلومات أو رفضها.')
  ]),
  info_requested: tab(g('Information requested', 'بانتظار معلومات'), [
    g('This tab shows organisations asked to send more information. The organisation stays here until it responds and the request is reviewed again.', 'يعرض هذا التبويب الجهات التي طُلب منها إرسال معلومات إضافية. وتبقى الجهة هنا حتى ترد وتُراجع الطلب مرة أخرى.')
  ]),
  active: tab(g('Active organisations', 'الجهات النشطة'), [
    g('Active shows approved organisations that can sign in and create programs and projects.', 'يعرض النشط الجهات المعتمدة التي يمكنها تسجيل الدخول وإنشاء البرامج والمشاريع.')
  ]),
  suspended: tab(g('Suspended organisations', 'الجهات الموقوفة'), [
    g('Suspended shows organisations whose access is paused. Open the organisation to review it or restore access.', 'يعرض الموقوف الجهات التي أُوقف وصولها. افتح الجهة لمراجعتها أو إعادة الوصول.')
  ]),
  rejected: tab(g('Rejected organisations', 'الجهات المرفوضة'), [
    g('Rejected shows organisation requests that were declined. Open the record to read the reason.', 'يعرض المرفوض طلبات الجهات التي رُفضت. افتح السجل لقراءة السبب.')
  ])
};

const PROVIDER_TABS = {
  all: tab(g('All providers', 'كل المزوّدين'), [
    g('All shows every service provider. Open a provider to review sectors, regions, licences, and verification.', 'يعرض الكل كل مزوّد خدمة. افتح مزوّداً لمراجعة القطاعات والمناطق والتراخيص والتوثيق.')
  ]),
  pending: tab(g('Pending providers', 'المزوّدون المعلّقون'), [
    g('Pending shows providers waiting for verification. Open the provider, check the licences, then verify, request information, or reject.', 'يعرض قيد الانتظار المزوّدين الذين ينتظرون التوثيق. افتح المزوّد، وراجع التراخيص، ثم وثّق أو اطلب معلومات أو ارفض.'),
    g('A provider that is not verified cannot bid.', 'المزوّد غير الموثّق لا يمكنه تقديم عرض.')
  ]),
  info_requested: tab(g('Provider information requested', 'معلومات المزوّد مطلوبة'), [
    g('This tab shows providers asked to send more documents or details. They stay here until the new information is reviewed.', 'يعرض هذا التبويب المزوّدين الذين طُلب منهم إرسال مستندات أو تفاصيل إضافية. ويبقون هنا حتى تُراجع المعلومات الجديدة.')
  ]),
  verified: tab(g('Verified providers', 'المزوّدون الموثّقون'), [
    g('Verified shows providers approved to see matching tenders and submit bids.', 'يعرض الموثّق المزوّدين المعتمدين لرؤية المنافسات المطابقة وتقديم العروض.')
  ]),
  suspended: tab(g('Suspended providers', 'المزوّدون الموقوفون'), [
    g('Suspended shows providers whose access is paused. They cannot continue normal bidding while suspended.', 'يعرض الموقوف المزوّدين الذين أُوقف وصولهم. ولا يمكنهم متابعة التقديم المعتاد أثناء الإيقاف.')
  ]),
  rejected: tab(g('Rejected providers', 'المزوّدون المرفوضون'), [
    g('Rejected shows provider registrations that were declined. Open the record to read the reason.', 'يعرض المرفوض تسجيلات المزوّدين التي رُفضت. افتح السجل لقراءة السبب.')
  ])
};

const VOLUNTEER_TABS = {
  all: tab(g('All volunteers', 'كل المتطوعين'), [
    g('All shows every volunteer registration. Open a volunteer to see the profile, skills, and approval status.', 'يعرض الكل كل تسجيل متطوع. افتح متطوعاً لرؤية الملف والمهارات وحالة الاعتماد.')
  ]),
  pending: tab(g('Pending volunteers', 'المتطوعون المعلّقون'), [
    g('Pending shows volunteer sign-ups waiting for review. Open the volunteer to approve, request information, or reject with a reason.', 'يعرض قيد الانتظار تسجيلات المتطوعين التي تنتظر المراجعة. افتح المتطوع للاعتماد أو طلب معلومات أو الرفض مع السبب.')
  ]),
  info_requested: tab(g('Volunteer information requested', 'معلومات المتطوع مطلوبة'), [
    g('This tab shows volunteers asked to send more information before approval.', 'يعرض هذا التبويب المتطوعين الذين طُلب منهم إرسال معلومات إضافية قبل الاعتماد.')
  ]),
  active: tab(g('Active volunteers', 'المتطوعون النشطون'), [
    g('Active shows approved volunteers who can join opportunities, record work, and log hours.', 'يعرض النشط المتطوعين المعتمدين الذين يمكنهم الانضمام إلى الفرص وتسجيل العمل والساعات.')
  ]),
  suspended: tab(g('Suspended volunteers', 'المتطوعون الموقوفون'), [
    g('Suspended shows volunteers whose access is paused.', 'يعرض الموقوف المتطوعين الذين أُوقف وصولهم.')
  ]),
  rejected: tab(g('Rejected volunteers', 'المتطوعون المرفوضون'), [
    g('Rejected shows volunteer sign-ups that were declined. Open the record to read the reason.', 'يعرض المرفوض تسجيلات المتطوعين التي رُفضت. افتح السجل لقراءة السبب.')
  ]),
  interests: tab(g('Interest requests', 'طلبات الاهتمام'), [
    g('Interest requests shows volunteers who asked to join a published opportunity. Review each request and accept or decline it.', 'تعرض طلبات الاهتمام المتطوعين الذين طلبوا الانضمام إلى فرصة منشورة. راجع كل طلب واقبله أو ارفضه.')
  ]),
  submissions: tab(g('Work submissions', 'تسليم العمل'), [
    g('Work submissions shows volunteer work sent for review. Open a submission to approve it or return it.', 'يعرض تسليم العمل عمل المتطوع المرسل للمراجعة. افتح التسليم لاعتماده أو إعادته.')
  ]),
  recognitions: tab(g('Recognitions', 'التكريم'), [
    g('Recognitions shows recognition records created from approved volunteer hours.', 'يعرض التكريم سجلات التكريم المنشأة من ساعات التطوع المعتمدة.')
  ])
};

const PROJECT_DETAIL_TABS = {
  overview: tab(g('Project overview', 'نظرة المشروع'), [
    g('Overview shows the project’s basic information, program, organisation, dates, budget, manager, and approval status.', 'تعرض النظرة العامة المعلومات الأساسية للمشروع والبرنامج والجهة والتواريخ والميزانية والمدير وحالة الاعتماد.'),
    g('If the project is waiting for approval, the platform admin approves or rejects it from this page after checking KPI coverage.', 'إذا كان المشروع بانتظار الاعتماد، يعتمده مسؤول المنصة أو يرفضه من هذه الصفحة بعد التحقق من تغطية المؤشرات.')
  ]),
  tasks: tab(g('Project tasks', 'مهام المشروع'), [
    g('Tasks lists the work on this project, with the assignee, dates, and status. Filter the board, open a task, and mark it done when the work is finished.', 'تسرد المهام العمل على هذا المشروع، مع المكلَّف والتواريخ والحالة. صفِّ اللوحة، وافتح مهمة، وعلّمها منجزة عند انتهاء العمل.')
  ]),
  milestones: tab(g('Project milestones', 'معالم المشروع'), [
    g('Milestones are the delivery gates of the project. A provider submits evidence, and the organisation accepts or returns the milestone.', 'المعالم بوابات تسليم المشروع. يقدّم المزوّد الدليل، وتقبل الجهة المعلم أو تعيده.'),
    g('An accepted milestone can be invoiced. A returned milestone needs a new submission.', 'يمكن فوترة المعلم المقبول. والمعلم المعاد يحتاج تقديماً جديداً.')
  ]),
  planting: tab(g('Project planting', 'زراعة المشروع'), [
    g('Planting compares planned quantities with planted quantities for each planting line, so progress can be checked against the plan.', 'تقارن الزراعة الكميات المخططة بالكميات المزروعة لكل بند زراعة، حتى يُراجع التقدم مقابل الخطة.')
  ]),
  indicators: tab(g('Project indicators', 'مؤشرات المشروع'), [
    g('Indicators shows the KPIs selected for this project, with readings and approval. The project follows the KPI set of its program.', 'تعرض المؤشرات مؤشرات الأداء المختارة لهذا المشروع، مع القراءات والاعتماد. ويتبع المشروع مجموعة مؤشرات برنامجه.')
  ]),
  evidence: tab(g('Project evidence', 'أدلة المشروع'), [
    g('Evidence stores the files and notes that support milestones and delivery. Open an item to review what was submitted.', 'تحفظ الأدلة الملفات والملاحظات التي تدعم المعالم والتسليم. افتح عنصراً لمراجعة ما قُدّم.')
  ])
};

const WORK_TABS = {
  today: tab(g('Tasks due today', 'مهام اليوم'), [
    g('Today shows open tasks whose due date is today. Open a task to review it or mark it done.', 'يعرض اليوم المهام المفتوحة التي تاريخ استحقاقها اليوم. افتح مهمة لمراجعتها أو تعليمها منجزة.')
  ]),
  week: tab(g('Tasks due this week', 'مهام هذا الأسبوع'), [
    g('This week shows open tasks due from today through the next six days.', 'يعرض هذا الأسبوع المهام المفتوحة المستحقة من اليوم حتى الأيام الستة التالية.')
  ]),
  overdue: tab(g('Overdue tasks', 'المهام المتأخرة'), [
    g('Overdue shows open tasks whose due date is before today. These are the tasks that need follow-up first.', 'يعرض المتأخر المهام المفتوحة التي فات تاريخ استحقاقها. وهذه المهام التي تحتاج متابعة أولاً.')
  ]),
  all: tab(g('All open tasks', 'كل المهام المفتوحة'), [
    g('All shows every open task, including tasks with no due date. Completed tasks are not in this list.', 'يعرض الكل كل مهمة مفتوحة، بما فيها المهام بلا تاريخ استحقاق. ولا تظهر المهام المكتملة في هذه القائمة.')
  ]),
  completed: tab(g('Completed tasks', 'المهام المكتملة'), [
    g('Completed shows tasks already marked done.', 'يعرض المكتمل المهام المعلَّمة منجزة.')
  ])
};

function catalog(map) {
  return Object.values(map).flatMap((item) => item.steps.map((step) => line(item.title, step.en, step.ar)));
}

function resolve(map, key, fallback) {
  const current = map[key] || map[fallback];
  if (!current) return null;
  return {
    title: current.title,
    steps: current.steps,
    sections: [s(EVERY_TAB, catalog(map))]
  };
}

export function tabGuideFor(pathname, search = '') {
  const path = String(pathname || '').replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(String(search || '').replace(/^\?/, ''));
  const tabKey = params.get('tab') || '';
  const filter = params.get('filter') || '';

  if (/^\/app\/finance$/.test(path)) return resolve(FINANCE_ORG, tabKey || 'overview', 'overview');
  if (/^\/admin\/finance$/.test(path)) return resolve(FINANCE_ADMIN, tabKey || 'overview', 'overview');
  if (/^\/(admin|app)\/programs$/.test(path)) return resolve(PROGRAM_TABS, tabKey || 'all', 'all');
  if (/^\/admin\/projects$/.test(path)) return resolve(PROJECT_TABS, tabKey || 'all', 'all');
  if (/^\/admin\/organizations$/.test(path)) return resolve(ORG_TABS, tabKey || 'all', 'all');
  if (/^\/admin\/providers$/.test(path)) return resolve(PROVIDER_TABS, tabKey || 'all', 'all');
  if (/^\/admin\/volunteers$/.test(path)) return resolve(VOLUNTEER_TABS, tabKey || 'all', 'all');
  if (/^\/(admin|app|provider|partner|government)\/projects\/[^/]+$/.test(path)) {
    return {
      title: g('Project tabs', 'تبويبات المشروع'),
      steps: PROJECT_DETAIL_TABS.overview.steps,
      sections: [s(EVERY_TAB, Object.values(PROJECT_DETAIL_TABS).flatMap((item) => item.steps.map((step) => line(item.title, step.en, step.ar))))]
    };
  }
  if (/^\/admin\/my-work$/.test(path) && params.get('view') !== 'review') {
    return resolve(WORK_TABS, filter || 'all', 'all');
  }
  return null;
}
