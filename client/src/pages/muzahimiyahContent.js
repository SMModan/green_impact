// English is an editorial translation of the supplied 2026 Arabic profile.
export const bi = (ar, en) => ({ ar, en });

export const GREEN_TRACKS = [
  {
    key: 'environment',
    code: 'ER',
    name: bi('المسؤولية البيئية', 'Environmental responsibility'),
    description: bi(
      'حماية الموارد واستعادة التوازن البيئي وتنمية الغطاء النباتي.',
      'Protecting resources, restoring ecological balance and growing vegetation.'
    ),
    subtracks: [
      bi(
        'التوازن والإصحاح البيئي والحد من التلوث',
        'Ecological balance, environmental restoration and pollution reduction'
      ),
      bi('التشجير وتنمية الغطاء النباتي', 'Afforestation and vegetation development'),
      bi('المياه والتربة والاقتصاد الدائري', 'Water, soil and the circular economy'),
      bi('الطاقة المستدامة وخفض الانبعاثات', 'Sustainable energy and emissions reduction'),
      bi('كفاءة الموارد', 'Resource efficiency'),
      bi('الزراعة المستدامة', 'Sustainable agriculture'),
      bi('السياحة البيئية المستدامة', 'Sustainable ecotourism'),
      bi('سلاسل الإمداد والمشتريات المستدامة', 'Sustainable supply chains and procurement'),
      bi('تحسين المشهد الحضري', 'Urban landscape improvement'),
      bi(
        'الممارسات البيئية المستدامة للمنشآت',
        'Sustainable environmental practices for facilities'
      ),
    ],
    projects: [
      bi('واحة الاستدامة', 'Sustainability Oasis'),
      bi('غصن الاستدامة', 'Sustainability Branch'),
      bi('بذرة الاستدامة', 'Sustainability Seed'),
      bi('الغصن الأخضر', 'Green Branch'),
      bi('الطريق الأخضر', 'Green Road'),
      bi('السياحة البيئية الذكية', 'Smart Ecotourism'),
      bi('البيت المحمي', 'Greenhouse'),
      bi('المشتل المتنقل', 'Mobile Nursery'),
      bi('بنك البذور', 'Seed Bank'),
      bi('المنحل البيئي', 'Environmental Apiary'),
    ],
  },
  {
    key: 'community',
    code: 'SR',
    name: bi('المسؤولية الاجتماعية', 'Social responsibility'),
    description: bi(
      'تمكين المجتمع والتطوع والتعليم وبناء القدرات.',
      'Empowering communities through volunteering, education and capacity building.'
    ),
    subtracks: [
      bi('المسؤولية الفردية والأسرية', 'Individual and family responsibility'),
      bi(
        'المسؤولية الاجتماعية للشركات والمنشآت',
        'Corporate and organizational social responsibility'
      ),
      bi('المشاركة المجتمعية', 'Community participation'),
      bi('العمل التطوعي', 'Volunteering'),
      bi('التعليم والتربية البيئية', 'Environmental education'),
      bi('الوعي والثقافة والقيم البيئية', 'Environmental awareness, culture and values'),
      bi('الإعلام والاتصال المجتمعي', 'Media and community communication'),
      bi('الفنون والإبداع', 'Arts and creativity'),
      bi('الاندماج الاجتماعي', 'Social inclusion'),
      bi(
        'التمكين الاجتماعي والمهني وريادة الأعمال',
        'Social and vocational empowerment and entrepreneurship'
      ),
    ],
    projects: [
      bi('مدرستي الخضراء', 'My Green School'),
      bi('الجامعة الخضراء', 'Green University'),
      bi('الأحياء الخضراء', 'Green Neighborhoods'),
      bi('المنشآت الخضراء', 'Green Facilities'),
      bi('الأثر الأخضر', 'Green Impact'),
      bi('مركز الإعلام البيئي', 'Environmental Media Center'),
      bi('مركز التدريب والتأهيل الأخضر', 'Green Training and Skills Center'),
      bi('فريق المسؤولية البيئية التطوعي', 'Environmental Responsibility Volunteer Team'),
      bi('جودة الحياة (زدها جمالًا)', 'Quality of Life — Make It More Beautiful'),
    ],
  },
  {
    key: 'smart',
    code: 'SM',
    name: bi('الأثر الأخضر', 'GreenImpact'),
    description: bi(
      'الحوكمة والبيانات والابتكار وإدارة المشاريع وقياس الأثر.',
      'Connecting governance, data, innovation, project management and impact measurement.'
    ),
    subtracks: [
      bi('الحوكمة والامتثال', 'Governance and compliance'),
      bi('القيادة والتخطيط والمواءمة الاستراتيجية', 'Leadership, planning and strategic alignment'),
      bi('الشراكات والتكامل المؤسسي', 'Partnerships and institutional integration'),
      bi('إدارة المشاريع والبرامج والمبادرات', 'Project, program and initiative management'),
      bi(
        'إدارة الموارد والتمويل والاستدامة المالية',
        'Resource management, financing and financial sustainability'
      ),
      bi(
        'الاقتصاد الأخضر والاستثمار وإدارة الفرص',
        'Green economy, investment and opportunity management'
      ),
      bi('البحث والابتكار وإدارة المعرفة', 'Research, innovation and knowledge management'),
      bi('التحول الرقمي والذكاء الاصطناعي', 'Digital transformation and artificial intelligence'),
      bi('البيانات والرصد وإدارة المؤشرات', 'Data, monitoring and indicator management'),
      bi('المخاطر واستمرارية الأعمال', 'Risk management and business continuity'),
      bi('التميز المؤسسي والجودة والأداء', 'Institutional excellence, quality and performance'),
      bi('إدارة القيمة والأثر والاستدامة', 'Value, impact and sustainability management'),
      bi('إدارة التغيير والنضج المؤسسي', 'Change management and institutional maturity'),
    ],
    projects: [
      bi('البحث والدراسات البيئية', 'Environmental Research and Studies'),
      bi('الواحة الخضراء', 'Green Oasis'),
      bi('منصة الأثر الأخضر', 'GreenImpact Platform'),
      bi('مركز الابتكار البيئي والتنموي', 'Environmental and Development Innovation Center'),
    ],
  },
];

export const GREEN_GOALS = [
  [
    bi('حماية البيئة', 'Protect the environment'),
    bi(
      'استعادة التوازن والغطاء النباتي وحماية الموارد.',
      'Restore ecological balance and vegetation, and protect resources.'
    ),
  ],
  [
    bi('تمكين المجتمع', 'Empower communities'),
    bi(
      'الوعي والتطوع والمسؤولية الاجتماعية للشركات.',
      'Develop awareness, volunteering and corporate social responsibility.'
    ),
  ],
  [
    bi('تنمية الفرص', 'Create opportunities'),
    bi(
      'السياحة البيئية والمهارات والفرص الخضراء.',
      'Develop ecotourism, skills and green opportunities.'
    ),
  ],
  [
    bi('تعظيم الأثر', 'Strengthen impact'),
    bi(
      'التكامل والابتكار وكفاءة الإدارة والقياس.',
      'Connect delivery, innovation, efficient management and measurement.'
    ),
  ],
];

export const GREEN_PARTNERS = [
  [
    bi('محافظة المزاحمية', 'Al-Muzahimiyah Governorate'),
    bi(
      'الرعاية والدعم والتمكين، وتوفير التوجيه والتنسيق.',
      'Sponsorship, support, enablement, guidance and coordination.'
    ),
  ],
  [
    bi('جمعية المسؤولية البيئية', 'Environmental Responsibility Association'),
    bi(
      'تصميم المبادرة وإدارة المشاريع والتنفيذ وقياس الأثر.',
      'Initiative design, project management, delivery and impact measurement.'
    ),
  ],
  [
    bi('الجهات الحكومية المختصة', 'Relevant government entities'),
    bi(
      'المواءمة الفنية والموافقات والتكامل مع البرامج القائمة.',
      'Technical alignment, approvals and integration with existing programs.'
    ),
  ],
  [
    bi('القطاع الخاص', 'Private sector'),
    bi(
      'الرعاية الاجتماعية والبيئية والتجارب والخبرات والفرص الاستثمارية.',
      'Social and environmental sponsorship, experience, expertise and investment opportunities.'
    ),
  ],
  [
    bi('القطاع غير الربحي والتعليم', 'Nonprofit and education sectors'),
    bi(
      'تنفيذ البرامج وبناء القدرات وتبادل المعرفة.',
      'Program delivery, capacity building and knowledge exchange.'
    ),
  ],
  [
    bi('المجتمع المحلي', 'Local community'),
    bi(
      'المشاركة والتطوع والمبادرات والسلوك المستدام.',
      'Participation, volunteering, local initiatives and sustainable behavior.'
    ),
  ],
];

export const GREEN_STEPS = [
  [
    bi('التأسيس والتشخيص', 'Establish & assess'),
    bi(
      'حصر المقومات والاحتياجات وبناء خط الأساس.',
      'Map local assets and needs, and establish a baseline.'
    ),
  ],
  [
    bi('التصميم والتجريب', 'Design & pilot'),
    bi(
      'اختيار الأولويات وتصميم الحلول واختبارها.',
      'Select priorities, design solutions and test them.'
    ),
  ],
  [
    bi('التنفيذ والمتابعة', 'Deliver & monitor'),
    bi(
      'تفعيل المشاريع والشراكات والموارد والبرامج.',
      'Activate projects, partnerships, resources and programs.'
    ),
  ],
  [
    bi('التقييم والتوسع', 'Evaluate & scale'),
    bi(
      'قياس النتائج والتحسين واستدامة المنافع.',
      'Measure results, improve delivery and sustain benefits.'
    ),
  ],
];

export const GREEN_IMPACTS = [
  [
    bi('بيئي', 'Environmental'),
    bi(
      'الغطاء النباتي ونسب البقاء وكفاءة الموارد والحد من النفايات.',
      'Vegetation, plant survival rates, resource efficiency and waste reduction.'
    ),
  ],
  [
    bi('اجتماعي', 'Social'),
    bi(
      'المشاركة والتطوع والوعي والرضا وبناء القدرات.',
      'Participation, volunteering, awareness, satisfaction and capacity building.'
    ),
  ],
  [
    bi('اقتصادي', 'Economic'),
    bi(
      'الفرص الخضراء وكفاءة الإنفاق وتنمية الشراكات.',
      'Green opportunities, spending efficiency and partnership development.'
    ),
  ],
  [
    bi('سياحي', 'Tourism'),
    bi(
      'تطوير التجارب البيئية والمشاركة في الرحلات.',
      'Environmental experiences and participation in excursions.'
    ),
  ],
  [
    bi('تقني ومؤسسي', 'Technology & institutions'),
    bi(
      'جودة البيانات وكفاءة الإدارة والحوكمة وقياس النتائج.',
      'Data quality, management efficiency, governance and outcome measurement.'
    ),
  ],
];
