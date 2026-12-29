const g = (en, ar) => ({ en, ar });
const s = (title, points) => ({ title, points });

export const GUIDE_EXTRAS = {
  notifications: {
    sections: [s(g('Functions', 'الوظائف'), [
      g('See which item needs action and open it from the notification.', 'اعرف العنصر الذي يحتاج إجراءً وافتحه من الإشعار.'),
      g('Notifications stay in this list until you open them.', 'تبقى الإشعارات في هذه القائمة حتى تفتحها.')
    ])]
  },
  account: {
    steps: [
      g('Sign in with your email and password. Some platform accounts must also enter a one-time code.', 'سجّل الدخول بالبريد وكلمة المرور. بعض حسابات المنصة يجب أن تدخل أيضاً رمزاً لمرة واحدة.'),
      g('Change your password here when you need to.', 'غيّر كلمة المرور من هنا عند الحاجة.')
    ],
    sections: [
      s(g('Who', 'من'), [g('Every signed-in user manages their own account. You cannot change another user’s password from this page.', 'يدير كل مستخدم مسجّل حسابه. لا يمكنك تغيير كلمة مرور مستخدم آخر من هذه الصفحة.')]),
      s(g('Functions', 'الوظائف'), [
        g('Update the password.', 'تحديث كلمة المرور.'),
        g('Review the security settings of the current sign-in.', 'مراجعة إعدادات أمان تسجيل الدخول الحالي.')
      ])
    ]
  },
  'task-detail': {
    sections: [
      s(g('Who', 'من'), [g('The assignee updates the task. The person or workflow that created it can follow the status.', 'يحدّث المكلَّف المهمة. يمكن لمن أنشأها أو لسير العمل متابعتها.')]),
      s(g('Functions', 'الوظائف'), [
        g('Read the description, due date, and related project or tender.', 'قراءة الوصف وتاريخ الاستحقاق والمشروع أو المنافسة المرتبطة.'),
        g('Mark the task in progress or done.', 'تعليم المهمة قيد التنفيذ أو منجزة.')
      ])
    ]
  },
  'my-work': {
    sections: [s(g('Functions', 'الوظائف'), [
      g('See tasks assigned to you and tasks created when a project, bid, or contract needs action.', 'رؤية المهام المسندة لك والمهام التي تُنشأ عندما يحتاج مشروع أو عرض أو عقد إلى إجراء.'),
      g('Open a task to update it.', 'فتح المهمة لتحديثها.')
    ])]
  },
  objections: {
    sections: [
      s(g('Who', 'من'), [
        g('A service provider raises the objection from a contract.', 'يرفع مزوّد الخدمة الاعتراض من العقد.'),
        g('The organisation responds. The platform admin records the ruling.', 'ترد الجهة. ويسجّل مسؤول المنصة الحكم.')
      ]),
      s(g('Functions', 'الوظائف'), [
        g('Open an objection to read the reason and the replies.', 'فتح الاعتراض لقراءة السبب والردود.'),
        g('Reply, or close it with a ruling when you are the platform admin.', 'الرد، أو إغلاقه بحكم إذا كنت مسؤول المنصة.')
      ])
    ]
  },
  logs: {
    sections: [
      s(g('Who', 'من'), [g('Platform admins see platform logs. Organisation users see their organisation logs.', 'يرى مسؤولو المنصة سجلات المنصة. ويرى مستخدمو الجهة سجلات جهتهم.')]),
      s(g('Functions', 'الوظائف'), [
        g('Filter by user, action, or date.', 'التصفية حسب المستخدم أو الإجراء أو التاريخ.'),
        g('Open a row to see what changed, who did it, and the IP address.', 'فتح السجل لرؤية ما تغيّر ومن قام به وعنوان IP.')
      ])
    ]
  },
  command: {
    sections: [
      s(g('Who', 'من'), [g('The platform admin and platform staff use the Dashboard to follow work waiting on the platform.', 'يستخدم مسؤول المنصة وموظفوها لوحة التحكم لمتابعة الأعمال المنتظرة.')]),
      s(g('Functions', 'الوظائف'), [
        g('See project, review, task, milestone, and risk figures.', 'رؤية أرقام المشاريع والمراجعات والمهام والمعالم والمخاطر.'),
        g('Open a card or chart to the matching tab and review the records behind the number.', 'فتح بطاقة أو رسم إلى التبويب المطابق ومراجعة السجلات وراء الرقم.'),
        g('Run alerts and ask the assistant to explain the figures.', 'تشغيل التنبيهات وطلب شرح الأرقام من المساعد.')
      ])
    ]
  },
  'program-type-kpis': {
    sections: [
      s(g('Who', 'من'), [g('Only the platform admin adds or edits these KPIs.', 'مسؤول المنصة فقط يضيف هذه المؤشرات أو يعدّلها.')]),
      s(g('Functions', 'الوظائف'), [
        g('Add a KPI with Arabic and English names and a description.', 'إضافة مؤشر بالاسم العربي والإنجليزي والوصف.'),
        g('Set Level, Unit, and National baseline → 2030 on every title. Use + to add another title.', 'تحديد المستوى والوحدة والقيمة الوطنية من الأساس إلى 2030 لكل عنوان. استخدم + لإضافة عنوان آخر.'),
        g('Edit a saved KPI. The form opens with the stored values.', 'تعديل مؤشر محفوظ. يفتح النموذج بالقيم المخزّنة.'),
        g('Delete a KPI that is no longer part of this Program Type.', 'حذف مؤشر لم يعد جزءاً من نوع البرنامج.')
      ])
    ]
  },
  'program-new': {
    sections: [
      s(g('Who creates', 'من ينشئ'), [
        g('An organisation admin or member creates a program for their organisation.', 'ينشئ مسؤول الجهة أو عضو فيها برنامجاً لجهته.'),
        g('The platform admin can create a program and choose the organisation.', 'يمكن لمسؤول المنصة إنشاء برنامج واختيار الجهة.')
      ]),
      s(g('Who accepts', 'من يعتمد'), [
        g('A program created by the platform admin is approved immediately.', 'البرنامج الذي ينشئه مسؤول المنصة يُعتمد فوراً.'),
        g('A program created by an organisation waits until the platform admin approves or rejects it.', 'البرنامج الذي تنشئه الجهة ينتظر حتى يعتمده مسؤول المنصة أو يرفضه.')
      ]),
      s(g('Functions', 'الوظائف'), [
        g('Enter the program names, description, dates, and organisation.', 'إدخال أسماء البرنامج والوصف والتواريخ والجهة.'),
        g('Choose the required Program Type. Its KPIs are copied into the program.', 'اختيار نوع البرنامج الإلزامي. تُنسخ مؤشراته إلى البرنامج.'),
        g('Save the program. Projects can be created only after it is approved.', 'حفظ البرنامج. لا يمكن إنشاء المشاريع إلا بعد اعتماده.')
      ])
    ]
  },
  'program-detail': {
    sections: [s(g('Functions', 'الوظائف'), [
      g('Review the program, Program Type, organisation, and dates.', 'مراجعة البرنامج ونوعه والجهة والتواريخ.'),
      g('Edit the KPI set as a draft, then publish a new version.', 'تعديل مجموعة المؤشرات كمسودة ثم نشر نسخة جديدة.'),
      g('Approve or reject the program when it is waiting for the platform admin.', 'اعتماد البرنامج أو رفضه عندما يكون بانتظار مسؤول المنصة.'),
      g('Open the projects that belong to this program.', 'فتح المشاريع التابعة لهذا البرنامج.')
    ])]
  },
  programs: {
    steps: [
      g('An organisation creates a program and selects a Program Type. The KPIs of that type become the program KPI set.', 'تنشئ الجهة برنامجاً وتختار نوع البرنامج. تصبح مؤشرات ذلك النوع مجموعة مؤشرات البرنامج.'),
      g('The platform admin approves or rejects the program.', 'يعتمد مسؤول المنصة البرنامج أو يرفضه.'),
      g('After approval, the organisation creates projects under the program. Each project inherits the Program Type and can select KPIs from the program set.', 'بعد الاعتماد تنشئ الجهة مشاريع ضمن البرنامج. يرث كل مشروع نوع البرنامج ويمكنه اختيار مؤشرات من مجموعة البرنامج.'),
      g('Open a program to manage its KPIs or to see its projects.', 'افتح البرنامج لإدارة مؤشراته أو لرؤية مشاريعه.')
    ],
    sections: [
      s(g('Who', 'من'), [
        g('Creates: the organisation, or the platform admin on its behalf.', 'الإنشاء: الجهة، أو مسؤول المنصة نيابة عنها.'),
        g('Accepts: the platform admin.', 'الاعتماد: مسؤول المنصة.')
      ])
    ]
  },
  projects: {
    steps: [
      g('A program must be approved first.', 'يجب اعتماد البرنامج أولاً.'),
      g('The organisation creates the project, selects the approved program, and ticks the KPIs the project will cover.', 'تنشئ الجهة المشروع وتختار البرنامج المعتمد وتحدّد المؤشرات التي سيغطيها.'),
      g('The platform admin approves each KPI, then approves the project. The admin can also reject, cancel, or disapprove it with a reason.', 'يعتمد مسؤول المنصة كل مؤشر ثم يعتمد المشروع. ويمكنه أيضاً رفض المشروع أو إلغاءه أو عدم الموافقة عليه مع ذكر السبب.'),
      g('Approval creates a milestone and tasks for each KPI. The project appears on the website and the tender opens.', 'ينشئ الاعتماد معلماً ومهاماً لكل مؤشر. يظهر المشروع في الموقع وتُفتح المنافسة.'),
      g('Providers bid on the KPIs they can deliver. The organisation reviews the technical proposal, then the financial proposal, and awards.', 'يقدّم المزوّدون عروضاً على المؤشرات التي يمكنهم تنفيذها. تراجع الجهة العرض الفني ثم العرض المالي ثم ترسّي.'),
      g('The provider delivers milestones with evidence and invoices completed work.', 'ينفّذ المزوّد المعالم مع الأدلة ويفوتر العمل المكتمل.')
    ],
    sections: [s(g('Functions', 'الوظائف'), [
      g('Search and filter projects, and switch between grid and list views.', 'البحث في المشاريع وتصفيتها والتبديل بين عرض الشبكة والقائمة.'),
      g('Admin tabs include Active and Completed, so those projects can be opened from this page.', 'تشمل تبويبات الإدارة النشطة والمكتملة، حتى يمكن فتح تلك المشاريع من هذه الصفحة.'),
      g('Open a project to follow approval, KPIs, milestones, and delivery.', 'فتح المشروع لمتابعة الاعتماد والمؤشرات والمعالم والتنفيذ.'),
      g('Create a project when your role allows it.', 'إنشاء مشروع عندما يسمح دورك بذلك.')
    ])]
  },
  tenders: {
    sections: [
      s(g('Who', 'من'), [
        g('The tender opens from an approved active project.', 'تُفتح المنافسة من مشروع معتمد ونشط.'),
        g('Verified providers submit bids. The organisation reviews and awards.', 'يقدّم المزوّدون الموثّقون العروض. وتراجع الجهة وترسّي.')
      ]),
      s(g('Functions', 'الوظائف'), [
        g('See open and closed tenders and the number of bids.', 'رؤية المنافسات المفتوحة والمغلقة وعدد العروض.'),
        g('Open a tender to review bids or, as a provider, to submit a bid.', 'فتح المنافسة لمراجعة العروض، أو لتقديم عرض إذا كنت مزوّداً.')
      ])
    ]
  },
  'contract-detail': {
    sections: [
      s(g('Who', 'من'), [
        g('The contract is created by the award. The provider accepts it.', 'يُنشأ العقد بالترسية. ويقبله المزوّد.'),
        g('The provider delivers. The organisation accepts milestones and pays invoices.', 'ينفّذ المزوّد. وتقبل الجهة المعالم وتسدد الفواتير.'),
        g('The platform admin mediates an objection.', 'يتوسط مسؤول المنصة في الاعتراض.')
      ]),
      s(g('Functions', 'الوظائف'), [
        g('Accept the contract, submit milestone evidence, and issue invoices.', 'قبول العقد ورفع أدلة المعلم وإصدار الفواتير.'),
        g('Accept a milestone and record payment.', 'قبول المعلم وتسجيل السداد.'),
        g('Raise or answer an objection.', 'رفع اعتراض أو الرد عليه.')
      ])
    ]
  },
  contracts: {
    sections: [
      s(g('Who', 'من'), [g('The organisation and the awarded provider both see the contract. The platform admin can open it for oversight.', 'ترى الجهة والمزوّد الفائز العقد. ويمكن لمسؤول المنصة فتحه للمتابعة.')]),
      s(g('Functions', 'الوظائف'), [
        g('See contract status: offered, accepted, in delivery, or completed.', 'رؤية حالة العقد: معروض، أو مقبول، أو قيد التنفيذ، أو مكتمل.'),
        g('Open a contract to continue milestones, invoices, and objections.', 'فتح العقد لمتابعة المعالم والفواتير والاعتراضات.')
      ])
    ]
  },
  organisations: {
    sections: [
      s(g('Who', 'من'), [
        g('The organisation submits the registration from the website.', 'تقدّم الجهة التسجيل من الموقع.'),
        g('The platform admin accepts or rejects it. Government users can view organisations.', 'يقبلها مسؤول المنصة أو يرفضها. ويمكن لمستخدمي الجهة الحكومية عرض الجهات.')
      ]),
      s(g('Functions', 'الوظائف'), [
        g('Review registration details and supporting information.', 'مراجعة بيانات التسجيل والمعلومات الداعمة.'),
        g('Approve, reject, or ask the organisation for more information.', 'الاعتماد أو الرفض أو طلب معلومات إضافية من الجهة.'),
        g('An approved organisation can sign in and create programs.', 'يمكن للجهة المعتمدة تسجيل الدخول وإنشاء البرامج.')
      ])
    ]
  },
  'provider-detail': {
    sections: [s(g('Functions', 'الوظائف'), [
      g('Check the commercial registration, sectors, regions, and licences.', 'التحقق من السجل التجاري والقطاعات والمناطق والتراخيص.'),
      g('Verify the provider or reject the registration.', 'توثيق المزوّد أو رفض التسجيل.'),
      g('Only a verified provider can bid on tenders.', 'المزوّد الموثّق فقط يمكنه تقديم العروض على المنافسات.')
    ])]
  },
  providers: {
    sections: [
      s(g('Who', 'من'), [g('Providers register from the website. The platform admin verifies them.', 'يسجّل المزوّدون من الموقع. ويوثّقهم مسؤول المنصة.')]),
      s(g('Functions', 'الوظائف'), [
        g('Filter pending and verified providers.', 'تصفية المزوّدين المعلّقين والموثّقين.'),
        g('Open a provider to complete verification.', 'فتح المزوّد لإكمال التوثيق.'),
        g('Add a provider when the platform admin creates the account directly.', 'إضافة مزوّد عندما ينشئ مسؤول المنصة الحساب مباشرة.')
      ])
    ]
  },
  'volunteer-national': {
    sections: [
      s(g('Who', 'من'), [g('The platform admin records verified hours for the national volunteering platform.', 'يسجّل مسؤول المنصة الساعات الموثقة للمنصة الوطنية للعمل التطوعي.')]),
      s(g('Functions', 'الوظائف'), [
        g('See verified volunteer hours.', 'رؤية ساعات التطوع الموثقة.'),
        g('Use these hours when entering records on the national platform.', 'استخدام هذه الساعات عند إدخال السجلات في المنصة الوطنية.')
      ])
    ]
  },
  'volunteers-admin': {
    sections: [
      s(g('Who', 'من'), [
        g('Volunteers register on the website. The platform admin approves them.', 'يسجّل المتطوعون في الموقع. ويعتمدهم مسؤول المنصة.'),
        g('Organisations publish opportunities and approve hours.', 'تنشر الجهات الفرص وتعتمد الساعات.')
      ]),
      s(g('Functions', 'الوظائف'), [
        g('Review volunteer registrations and hours.', 'مراجعة تسجيلات المتطوعين وساعاتهم.'),
        g('Open a volunteer to see opportunities, work, and approval status.', 'فتح متطوع لرؤية الفرص والعمل وحالة الاعتماد.')
      ])
    ]
  },
  finance: {
    sections: [
      s(g('Who', 'من'), [
        g('The project budget is created when the platform admin approves the project.', 'تُنشأ ميزانية المشروع عندما يعتمد مسؤول المنصة المشروع.'),
        g('The provider invoices. The organisation approves the invoice and records payment.', 'يفوتر المزوّد. وتعتمد الجهة الفاتورة وتسجّل السداد.'),
        g('The platform admin sees invoices, payments, and cash flow across organisations.', 'يرى مسؤول المنصة الفواتير والمدفوعات والتدفق النقدي عبر الجهات.')
      ]),
      s(g('Functions', 'الوظائف'), [
        g('See budgets, invoices, and payments.', 'رؤية الميزانيات والفواتير والمدفوعات.'),
        g('Approve an invoice only after the related milestone is complete.', 'اعتماد الفاتورة فقط بعد اكتمال المعلم المرتبط.'),
        g('Record a payment against an approved invoice.', 'تسجيل سداد مقابل فاتورة معتمدة.'),
        g('Open Cash Flow to see inflows, outflows, net cash flow, and each movement.', 'افتح التدفق النقدي لرؤية التدفقات الداخلة والخارجة وصافي التدفق وكل حركة.'),
        g('Filter by organisation, project, and service provider. The totals and lists follow the selected filters.', 'صفِّ حسب الجهة والمشروع ومزوّد الخدمة. تتبع الإجماليات والقوائم عوامل التصفية المحددة.')
      ])
    ]
  },
  'cash-flow': {
    sections: [
      s(g('Who', 'من'), [
        g('The organisation records revenue and payments. Those records become cash movements.', 'تسجّل الجهة الإيراد والسداد. وتصبح تلك السجلات حركات نقدية.'),
        g('The platform admin reviews cash flow across organisations. This tab does not create a cash movement.', 'يراجع مسؤول المنصة التدفق النقدي عبر الجهات. ولا ينشئ هذا التبويب حركة نقدية.')
      ]),
      s(g('What the totals mean', 'ماذا تعني الإجماليات'), [
        g('Inflows: money received, including revenue and, for the platform admin, paid plan invoices.', 'التدفقات الداخلة: المال المستلم، ويشمل الإيراد، ولمسؤول المنصة فواتير الخطط المدفوعة.'),
        g('Outflows: money paid, from recorded payments, or from expenses and paid invoices when no payment exists.', 'التدفقات الخارجة: المال المدفوع، من السداد المسجّل، أو من المصروفات والفواتير المدفوعة عند عدم وجود سداد.'),
        g('Net cash flow: inflows minus outflows. A negative amount means more money went out than came in.', 'صافي التدفق: التدفقات الداخلة ناقص الخارجة. والمبلغ السالب يعني أن الخارج أكبر من الداخل.')
      ]),
      s(g('Functions', 'الوظائف'), [
        g('Read the three totals at the top of the Cash Flow tab.', 'قراءة الإجماليات الثلاثة في أعلى تبويب التدفق النقدي.'),
        g('Search the movement list and switch between list and grid views.', 'البحث في قائمة الحركات والتبديل بين عرض القائمة والشبكة.'),
        g('Each row shows the date, inflow or outflow, reference, party, amount, and status.', 'يعرض كل صف التاريخ والتدفق الداخل أو الخارج والمرجع والطرف والمبلغ والحالة.'),
        g('Open View details for the full movement, and open the linked invoice when one exists.', 'افتح عرض التفاصيل للحركة كاملة، وافتح الفاتورة المرتبطة عند وجودها.'),
        g('Filter by organisation, project, and service provider. Inflows, outflows, net cash flow, and the movement list update together.', 'صفِّ حسب الجهة والمشروع ومزوّد الخدمة. تتحدّث التدفقات الداخلة والخارجة وصافي التدفق وقائمة الحركات معاً.')
      ])
    ]
  },
  users: {
    steps: [
      g('The platform admin creates an internal user and gives that user a role.', 'ينشئ مسؤول المنصة مستخدماً داخلياً ويمنحه دوراً.'),
      g('Permissions decide which admin pages and actions the user can open.', 'تحدد الصلاحيات صفحات الإدارة والإجراءات التي يمكن للمستخدم فتحها.'),
      g('The user signs in and sees only the pages allowed by those permissions.', 'يسجّل المستخدم الدخول ويرى فقط الصفحات التي تسمح بها تلك الصلاحيات.')
    ],
    sections: [s(g('Functions', 'الوظائف'), [
      g('Add a platform user and set their permissions.', 'إضافة مستخدم للمنصة وتحديد صلاحياته.'),
      g('Edit permissions so the user sees only the admin pages they need.', 'تعديل الصلاحيات حتى يرى المستخدم صفحات الإدارة التي يحتاجها فقط.'),
      g('Deactivate a user who should no longer sign in.', 'تعطيل مستخدم لم يعد يجب أن يسجّل الدخول.')
    ])]
  },
  'blog-builder': {
    steps: [
      g('The platform admin creates a draft post.', 'ينشئ مسؤول المنصة مسودة مقال.'),
      g('Cover image and content blocks are added in Arabic and English.', 'تُضاف صورة الغلاف وكتل المحتوى بالعربية والإنجليزية.'),
      g('The post is previewed, then published. It appears on the website news page.', 'تُعاين المقالة ثم تُنشر. وتظهر في صفحة الأخبار بالموقع.')
    ],
    sections: [
      s(g('Who', 'من'), [g('The platform admin writes and publishes blog posts.', 'يكتب مسؤول المنصة مقالات المدونة وينشرها.')]),
      s(g('Functions', 'الوظائف'), [
        g('Set the Arabic and English title, summary, and cover image.', 'تحديد العنوان والملخص وصورة الغلاف بالعربية والإنجليزية.'),
        g('Add, reorder, and edit content blocks.', 'إضافة كتل المحتوى وترتيبها وتعديلها.'),
        g('Preview, save a draft, or publish to the website.', 'المعاينة أو حفظ مسودة أو النشر في الموقع.')
      ])
    ]
  },
  blog: {
    sections: [s(g('Functions', 'الوظائف'), [
      g('Create a post and open it in the page builder.', 'إنشاء مقال وفتحه في محرر الصفحات.'),
      g('Publish a post so it appears on the website news page.', 'نشر المقال ليظهر في صفحة الأخبار بالموقع.'),
      g('Edit, unpublish, or delete a post.', 'تعديل المقال أو إلغاء نشره أو حذفه.')
    ])]
  },
  gallery: {
    sections: [
      s(g('Who', 'من'), [g('The platform admin manages the website gallery.', 'يدير مسؤول المنصة معرض الموقع.')]),
      s(g('Functions', 'الوظائف'), [
        g('Define categories, then upload photos with a title, description, and category.', 'تعريف الفئات، ثم رفع الصور مع العنوان والوصف والفئة.'),
        g('Edit or remove a photo. Published photos appear in the website gallery slider.', 'تعديل الصورة أو حذفها. تظهر الصور المنشورة في شريط معرض الموقع.')
      ])
    ]
  },
  walkthroughs: {
    sections: [s(g('Functions', 'الوظائف'), [
      g('See the visitor name, organisation, and requested time.', 'رؤية اسم الزائر والجهة والوقت المطلوب.'),
      g('Follow up and update the request status.', 'المتابعة وتحديث حالة الطلب.')
    ])]
  },
  cms: {
    steps: [
      g('The platform admin selects a website page.', 'يختار مسؤول المنصة صفحة من الموقع.'),
      g('Text and images are edited, and the live preview shows the result.', 'تُعدَّل النصوص والصور، وتعرض المعاينة المباشرة النتيجة.'),
      g('Saving publishes the change on the public website. Portal pages are not edited here.', 'ينشر الحفظ التغيير في الموقع العام. ولا تُعدَّل صفحات البوابات من هنا.')
    ],
    sections: [
      s(g('Who', 'من'), [g('The platform admin edits website pages. Portal users do not use this page for their own work.', 'يعدّل مسؤول المنصة صفحات الموقع. ولا يستخدم مستخدمو البوابات هذه الصفحة لعملهم.')]),
      s(g('Functions', 'الوظائف'), [
        g('Choose a website page and edit its Arabic and English content.', 'اختيار صفحة من الموقع وتعديل محتواها بالعربية والإنجليزية.'),
        g('Open Plans or Services to edit the subscription plans and the public service catalog.', 'فتح الباقات أو الخدمات لتعديل باقات الاشتراك وكتالوج الخدمات العامة.'),
        g('Open Blog or Gallery to manage website posts and photos.', 'فتح المدونة أو المعرض لإدارة مقالات الموقع وصوره.'),
        g('Check the live preview, then save to publish.', 'التحقق من المعاينة المباشرة ثم الحفظ للنشر.')
      ])
    ]
  },
  settings: {
    steps: [
      g('The platform admin updates settings that apply to the whole platform.', 'يحدّث مسؤول المنصة الإعدادات التي تنطبق على المنصة كاملة.'),
      g('Saved settings are used by the portals and by messages sent to users.', 'تُستخدم الإعدادات المحفوظة في البوابات وفي الرسائل المرسلة للمستخدمين.')
    ],
    sections: [s(g('Functions', 'الوظائف'), [
      g('Update the platform name and support contact.', 'تحديث اسم المنصة وبيانات التواصل للدعم.'),
      g('Save the settings after review.', 'حفظ الإعدادات بعد المراجعة.')
    ])]
  },
  dashboard: {
    steps: [
      g('After sign-in, the dashboard shows the work waiting in this portal.', 'بعد تسجيل الدخول تعرض لوحة التحكم العمل المنتظر في هذه البوابة.'),
      g('Counts and lists come from projects, tasks, bids, and notifications that belong to you.', 'تأتي الأعداد والقوائم من المشاريع والمهام والعروض والإشعارات الخاصة بك.'),
      g('Open an item or use the sidebar to continue the workflow on the right page.', 'افتح عنصراً أو استخدم القائمة الجانبية لمتابعة سير العمل في الصفحة الصحيحة.')
    ],
    sections: [
      s(g('Who', 'من'), [g('Each portal dashboard shows only the work that belongs to the signed-in user.', 'تعرض لوحة كل بوابة العمل الخاص بالمستخدم المسجّل فقط.')]),
      s(g('Functions', 'الوظائف'), [
        g('See counts for projects, tasks, bids, or other items in your portal.', 'رؤية أعداد المشاريع أو المهام أو العروض أو العناصر الأخرى في بوابتك.'),
        g('Open an item to continue the workflow.', 'فتح عنصر لمتابعة سير العمل.'),
        g('Use the sidebar to move to the page that needs action.', 'استخدام القائمة الجانبية للانتقال إلى الصفحة التي تحتاج إجراءً.')
      ])
    ]
  },
  planting: {
    sections: [
      s(g('Who', 'من'), [g('Organisation users record planting for their projects. Providers record planting they delivered when the project allows it.', 'يسجّل مستخدمو الجهة الزراعة لمشاريعهم. ويسجّل المزوّدون الزراعة التي نفّذوها عندما يسمح المشروع.')]),
      s(g('Functions', 'الوظائف'), [
        g('Choose the project, species, quantity, and site.', 'اختيار المشروع والنوع والكمية والموقع.'),
        g('Save the record so carbon and water estimates can be calculated.', 'حفظ السجل حتى يمكن حساب تقديرات الكربون والمياه.')
      ])
    ]
  },
  indicators: {
    sections: [
      s(g('Who', 'من'), [g('The organisation records KPI readings. The platform admin approves the project KPIs before measurement starts.', 'تسجّل الجهة قراءات المؤشرات. ويعتمد مسؤول المنصة مؤشرات المشروع قبل بدء القياس.')]),
      s(g('Functions', 'الوظائف'), [
        g('See each project KPI, its target, and the latest reading.', 'رؤية كل مؤشر مشروع ومستهدفه وآخر قراءة.'),
        g('Add a reading and attach evidence.', 'إضافة قراءة وإرفاق دليل.')
      ])
    ]
  },
  impact: {
    steps: [
      g('Impact is calculated from planting records, KPI readings, and approved evidence.', 'يُحسب الأثر من سجلات الزراعة وقراءات المؤشرات والأدلة المعتمدة.'),
      g('The organisation reviews the result for its own projects.', 'تراجع الجهة النتيجة لمشاريعها.'),
      g('Published project results can also appear on the website.', 'يمكن أن تظهر نتائج المشاريع المنشورة أيضاً في الموقع.')
    ],
    sections: [s(g('Functions', 'الوظائف'), [
      g('See environmental and social impact totals.', 'رؤية إجماليات الأثر البيئي والاجتماعي.'),
      g('Open a project to see the records behind the total.', 'فتح مشروع لرؤية السجلات التي بُني عليها الإجمالي.')
    ])]
  },
  proxies: {
    sections: [
      s(g('Who', 'من'), [g('Organisation users maintain proxies. A proxy must be approved before SROI uses it.', 'يحافظ مستخدمو الجهة على المعاملات. ويجب اعتماد المعامل قبل أن يستخدمه العائد الاجتماعي.')]),
      s(g('Functions', 'الوظائف'), [
        g('Add a proxy with its outcome and riyal value.', 'إضافة معامل مع نتيجته وقيمته بالريال.'),
        g('Approve a proxy so it can be used in SROI.', 'اعتماد المعامل حتى يمكن استخدامه في العائد الاجتماعي.')
      ])
    ]
  },
  sroi: {
    steps: [
      g('Approved project KPIs provide the outcomes.', 'توفر مؤشرات المشروع المعتمدة النتائج.'),
      g('Approved financial proxies give those outcomes a riyal value.', 'تعطي المعاملات المالية المعتمدة تلك النتائج قيمة بالريال.'),
      g('SROI compares that social value with the money invested.', 'يقارن العائد الاجتماعي تلك القيمة الاجتماعية بالمال المستثمر.')
    ],
    sections: [s(g('Functions', 'الوظائف'), [
      g('See the social value compared with the investment.', 'رؤية القيمة الاجتماعية مقارنة بالاستثمار.'),
      g('Open the financial proxy library to maintain the values used in the calculation.', 'فتح مكتبة المعاملات المالية لصيانة القيم المستخدمة في الحساب.')
    ])]
  },
  esg: {
    steps: [
      g('ESG results are built from approved project KPIs and evidence.', 'تُبنى نتائج المعايير من مؤشرات المشاريع المعتمدة والأدلة.'),
      g('The organisation reviews environmental, social, and governance results.', 'تراجع الجهة النتائج البيئية والاجتماعية والحوكمة.')
    ],
    sections: [s(g('Functions', 'الوظائف'), [g('Filter the results and open the related project.', 'تصفية النتائج وفتح المشروع المرتبط.')])]
  },
  reports: {
    sections: [
      s(g('Who', 'من'), [
        g('Government users read approved reports.', 'يقرأ مستخدمو الجهة الحكومية التقارير المعتمدة.')
      ]),
      s(g('Functions', 'الوظائف'), [
        g('Open an approved report and read its contents.', 'فتح تقرير معتمد وقراءة محتواه.')
      ])
    ]
  },
  services: {
    steps: [
      g('Services in the catalogue are used when a tender or contract describes the work.', 'تُستخدم خدمات الكتالوج عندما تصف المنافسة أو العقد العمل.'),
      g('The organisation reviews the catalogue for its projects.', 'تراجع الجهة الكتالوج لمشاريعها.')
    ],
    sections: [s(g('Functions', 'الوظائف'), [g('Search the catalogue and open a service to read its details.', 'البحث في الكتالوج وفتح خدمة لقراءة تفاصيلها.')])]
  },
  governance: {
    steps: [
      g('Governance items record requirements the organisation must meet.', 'تسجّل بنود الحوكمة المتطلبات التي يجب على الجهة استيفاؤها.'),
      g('The organisation updates each item as evidence is completed.', 'تحدّث الجهة كل بند عند اكتمال الدليل.')
    ],
    sections: [s(g('Functions', 'الوظائف'), [g('See open requirements and mark progress.', 'رؤية المتطلبات المفتوحة وتسجيل التقدم.')])]
  },
  'beneficiary-new': {
    sections: [
      s(g('Who', 'من'), [g('Organisation users register beneficiaries. The beneficiary can later see shared records in the beneficiary portal.', 'يسجّل مستخدمو الجهة المستفيدين. ويمكن للمستفيد لاحقاً رؤية السجلات المشتركة في بوابة المستفيد.')]),
      s(g('Functions', 'الوظائف'), [
        g('Enter the beneficiary details and link a project.', 'إدخال بيانات المستفيد وربط مشروع.'),
        g('Save the record, then record consent before any assessment.', 'حفظ السجل ثم تسجيل الموافقة قبل أي تقييم.')
      ])
    ]
  },
  consents: {
    steps: [
      g('Consent is recorded before a beneficiary is assessed.', 'تُسجَّل الموافقة قبل تقييم المستفيد.'),
      g('The organisation keeps the consent form and its status.', 'تحتفظ الجهة بنموذج الموافقة وحالته.'),
      g('The beneficiary can withdraw consent. Assessments then stop.', 'يمكن للمستفيد سحب الموافقة. وعندها تتوقف التقييمات.')
    ],
    sections: [s(g('Functions', 'الوظائف'), [g('Create a consent form, record the decision, and see withdrawn consents.', 'إنشاء نموذج موافقة وتسجيل القرار ورؤية الموافقات المسحوبة.')])]
  },
  assessments: {
    steps: [
      g('A baseline assessment is recorded after consent.', 'يُسجَّل التقييم الأساسي بعد الموافقة.'),
      g('A follow-up assessment is recorded later.', 'يُسجَّل تقييم المتابعة لاحقاً.'),
      g('The difference shows the change for the beneficiary.', 'يُظهر الفرق التغيير لدى المستفيد.')
    ],
    sections: [s(g('Functions', 'الوظائف'), [g('Create an assessment form and record baseline or follow-up answers.', 'إنشاء نموذج تقييم وتسجيل إجابات الأساس أو المتابعة.')])]
  },
  'beneficiary-detail': {
    sections: [s(g('Functions', 'الوظائف'), [
      g('See the linked projects, consent status, and assessments.', 'رؤية المشاريع المرتبطة وحالة الموافقة والتقييمات.'),
      g('Update the beneficiary record when details change.', 'تحديث سجل المستفيد عند تغيّر البيانات.')
    ])]
  },
  beneficiaries: {
    steps: [
      g('The organisation registers a beneficiary and links the person to a project.', 'تسجّل الجهة مستفيداً وتربطه بمشروع.'),
      g('Consent is recorded before assessments.', 'تُسجَّل الموافقة قبل التقييمات.'),
      g('Baseline and follow-up assessments show the change. The beneficiary can see shared records in the beneficiary portal.', 'تُظهر تقييمات الأساس والمتابعة التغيير. ويمكن للمستفيد رؤية السجلات المشتركة في بوابة المستفيد.')
    ],
    sections: [
      s(g('Who', 'من'), [g('Organisation users manage the directory. Beneficiaries see only their own shared records.', 'يدير مستخدمو الجهة الدليل. ويرى المستفيدون سجلاتهم المشتركة فقط.')]),
      s(g('Functions', 'الوظائف'), [
        g('Add a beneficiary and open an existing record.', 'إضافة مستفيد وفتح سجل قائم.'),
        g('Track consent and assessments from the related pages.', 'متابعة الموافقة والتقييمات من الصفحات المرتبطة.')
      ])
    ]
  },
  'partner-new': {
    steps: [
      g('The organisation adds a partner and chooses which projects to share.', 'تضيف الجهة شريكاً وتختار المشاريع التي ستشاركها.'),
      g('The partner signs in to the partner portal and sees those projects.', 'يسجّل الشريك الدخول إلى بوابة الشريك ويرى تلك المشاريع.'),
      g('Shared project details are read-only for the partner.', 'تفاصيل المشروع المشترك للقراءة فقط لدى الشريك.')
    ],
    sections: [s(g('Functions', 'الوظائف'), [g('Enter the partner details and select the shared projects.', 'إدخال بيانات الشريك واختيار المشاريع المشتركة.')])]
  },
  'partner-detail': {
    sections: [s(g('Functions', 'الوظائف'), [
      g('See which projects are shared with the partner.', 'رؤية المشاريع المشاركة مع الشريك.'),
      g('Update the partner details or the shared projects.', 'تحديث بيانات الشريك أو المشاريع المشتركة.')
    ])]
  },
  partners: {
    steps: [
      g('An organisation adds a partner and shares selected projects.', 'تضيف الجهة شريكاً وتشارك مشاريع محددة.'),
      g('The partner portal lists those shared projects.', 'تعرض بوابة الشريك تلك المشاريع المشتركة.'),
      g('The partner can read project progress. The partner cannot approve or edit the project.', 'يمكن للشريك قراءة تقدم المشروع. ولا يمكنه اعتماد المشروع أو تعديله.')
    ],
    sections: [s(g('Functions', 'الوظائف'), [g('Open a partner to manage sharing, or open a shared project to read it.', 'فتح شريك لإدارة المشاركة، أو فتح مشروع مشترك لقراءته.')])]
  },
  references: {
    steps: [
      g('References are the national strategies and standards linked to KPIs.', 'المراجع هي الاستراتيجيات والمعايير الوطنية المرتبطة بالمؤشرات.'),
      g('Program Type KPIs can point to these references.', 'يمكن لمؤشرات نوع البرنامج الإشارة إلى هذه المراجع.'),
      g('Organisation users read the references when they set up programs and projects.', 'يقرأ مستخدمو الجهة المراجع عند إعداد البرامج والمشاريع.')
    ],
    sections: [s(g('Functions', 'الوظائف'), [g('Search the reference list and open a reference to read it.', 'البحث في قائمة المراجع وفتح مرجع لقراءته.')])]
  },
  evidence: {
    sections: [
      s(g('Who', 'من'), [g('The organisation and the provider upload evidence for the work they deliver.', 'ترفع الجهة والمزوّد الأدلة على العمل الذي ينفذانه.')]),
      s(g('Functions', 'الوظائف'), [
        g('Upload a photo or document and link it to a project or milestone.', 'رفع صورة أو مستند وربطه بمشروع أو معلم.'),
        g('Evidence supports KPI readings and milestone acceptance.', 'تدعم الأدلة قراءات المؤشرات وقبول المعالم.')
      ])
    ]
  },
  team: {
    steps: [
      g('The organisation admin adds a team member.', 'يضيف مسؤول الجهة عضو فريق.'),
      g('Permissions are set for the pages and actions that member can use.', 'تُحدَّد الصلاحيات للصفحات والإجراءات التي يمكن للعضو استخدامها.'),
      g('The member signs in and works only within those permissions.', 'يسجّل العضو الدخول ويعمل ضمن تلك الصلاحيات فقط.')
    ],
    sections: [s(g('Functions', 'الوظائف'), [
      g('Add a team member and set permissions.', 'إضافة عضو فريق وتحديد الصلاحيات.'),
      g('Edit permissions or remove a member.', 'تعديل الصلاحيات أو إزالة عضو.'),
      g('Members see only the organisation pages their permissions allow.', 'يرى الأعضاء صفحات الجهة التي تسمح بها صلاحياتهم فقط.')
    ])]
  },
  'org-volunteer': {
    sections: [
      s(g('Who', 'من'), [
        g('The organisation publishes the opportunity and grants places.', 'تنشر الجهة الفرصة وتمنح المقاعد.'),
        g('The volunteer submits interest, delivers the work, and logs hours.', 'يقدّم المتطوع الاهتمام وينفّذ العمل ويسجّل الساعات.')
      ]),
      s(g('Functions', 'الوظائف'), [
        g('Publish an opportunity on an approved project.', 'نشر فرصة على مشروع معتمد.'),
        g('Grant a place and approve submitted work and hours.', 'منح مقعد واعتماد العمل والساعات المقدَّمة.')
      ])
    ]
  },
  'org-profile': {
    steps: [
      g('The organisation profile is created when the organisation registers and is approved.', 'يُنشأ ملف الجهة عند تسجيل الجهة واعتمادها.'),
      g('Organisation users keep the contact details current.', 'يحافظ مستخدمو الجهة على تحديث بيانات التواصل.'),
      g('The profile is used on programs, projects, and messages.', 'يُستخدم الملف في البرامج والمشاريع والرسائل.')
    ],
    sections: [s(g('Functions', 'الوظائف'), [g('Edit the organisation name, contact details, and description, then save.', 'تعديل اسم الجهة وبيانات التواصل والوصف ثم الحفظ.')])]
  },
  bids: {
    sections: [
      s(g('Who', 'من'), [
        g('The provider submits and revises the bid.', 'يقدّم المزوّد العرض ويعدّله.'),
        g('The organisation reviews the offered KPIs and awards one bid.', 'تراجع الجهة المؤشرات المقدَّمة وترسّي عرضاً واحداً.')
      ]),
      s(g('Functions', 'الوظائف'), [
        g('See bid status and the KPIs you offered.', 'رؤية حالة العرض والمؤشرات التي قدّمتها.'),
        g('Open a returned bid, update the technical proposal, and resubmit.', 'فتح عرض معاد وتحديث العرض الفني وإعادة التقديم.')
      ])
    ]
  },
  invoices: {
    sections: [
      s(g('Who', 'من'), [
        g('The provider creates the invoice after a milestone is accepted.', 'ينشئ المزوّد الفاتورة بعد قبول المعلم.'),
        g('The organisation approves the invoice and records payment.', 'تعتمد الجهة الفاتورة وتسجّل السداد.')
      ]),
      s(g('Functions', 'الوظائف'), [
        g('Create an invoice only for a completed milestone.', 'إنشاء فاتورة فقط لمعلم مكتمل.'),
        g('Open an invoice to see its status and payment.', 'فتح فاتورة لرؤية حالتها وسدادها.')
      ])
    ]
  },
  profile: {
    sections: [s(g('Functions', 'الوظائف'), [
      g('Update company details, sectors, and regions.', 'تحديث بيانات الشركة والقطاعات والمناطق.'),
      g('Add or renew a licence.', 'إضافة ترخيص أو تجديده.'),
      g('A pending profile must be verified by the platform admin before bidding.', 'يجب أن يوثّق مسؤول المنصة الملف المعلّق قبل تقديم العروض.')
    ])]
  },
  'volunteer-opps': {
    steps: [
      g('An organisation publishes a volunteer opportunity on an approved project.', 'تنشر الجهة فرصة تطوع على مشروع معتمد.'),
      g('An approved volunteer reads the opportunity and shows interest.', 'يقرأ المتطوع المعتمد الفرصة ويبدي اهتمامه.'),
      g('The organisation grants a place. The volunteer then delivers the work and logs hours.', 'تمنح الجهة مقعداً. ثم ينفّذ المتطوع العمل ويسجّل الساعات.')
    ],
    sections: [
      s(g('Who', 'من'), [g('Organisations publish opportunities. Approved volunteers show interest.', 'تنشر الجهات الفرص. ويبدي المتطوعون المعتمدون اهتمامهم.')]),
      s(g('Functions', 'الوظائف'), [
        g('Read the project, dates, and work required.', 'قراءة المشروع والتواريخ والعمل المطلوب.'),
        g('Show interest and wait for the organisation to grant a place.', 'إبداء الاهتمام وانتظار منح الجهة للمقعد.')
      ])
    ]
  },
  'volunteer-work': {
    sections: [s(g('Functions', 'الوظائف'), [
      g('Submit the work you completed, with the time.', 'تقديم العمل الذي أنجزته مع الوقت.'),
      g('Log hours for review. Approved hours count toward recognition.', 'تسجيل الساعات للمراجعة. تُحتسب الساعات المعتمدة في التكريم.')
    ])]
  },
  recognition: {
    steps: [
      g('The volunteer submits work and hours.', 'يقدّم المتطوع العمل والساعات.'),
      g('The organisation reviews the submission.', 'تراجع الجهة ما تم تقديمه.'),
      g('Approved work creates a recognition record.', 'ينشئ العمل المعتمد سجل تكريم.')
    ],
    sections: [s(g('Functions', 'الوظائف'), [g('See recognition records and the hours that were approved.', 'رؤية سجلات التكريم والساعات التي اعتُمدت.')])]
  },
  records: {
    steps: [
      g('The organisation registers the beneficiary and links a project.', 'تسجّل الجهة المستفيد وتربط مشروعاً.'),
      g('Consent is recorded before assessments.', 'تُسجَّل الموافقة قبل التقييمات.'),
      g('The beneficiary opens this page to see the shared records.', 'يفتح المستفيد هذه الصفحة لرؤية السجلات المشتركة.')
    ],
    sections: [s(g('Functions', 'الوظائف'), [
      g('See registrations, consent, and assessments.', 'رؤية التسجيلات والموافقة والتقييمات.'),
      g('Review consent. Contact the organisation if a record is wrong.', 'مراجعة الموافقة. والتواصل مع الجهة إذا كان السجل غير صحيح.')
    ])]
  },
  general: {
    sections: [s(g('Functions', 'الوظائف'), [
      g('Use the buttons on the page to create, edit, approve, or filter records.', 'استخدم أزرار الصفحة لإنشاء السجلات أو تعديلها أو اعتمادها أو تصفيتها.'),
      g('Open a record to see its full workflow.', 'افتح سجلاً لرؤية سير عمله كاملاً.')
    ])]
  }
};

export function withGuideExtras(guide) {
  const extra = GUIDE_EXTRAS[guide.key];
  if (!extra) return guide;
  return {
    ...guide,
    steps: extra.steps || guide.steps,
    sections: [...(guide.sections || []), ...(extra.sections || [])]
  };
}
