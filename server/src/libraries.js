export const sectors = [
  { id: 'sec_aff', code: 'afforestation', name_ar: 'التشجير والغطاء النباتي', name_en: 'Afforestation & vegetation', summary_ar: 'مشاريع التشجير وإعادة تأهيل الأراضي المتدهورة ورصدها.', summary_en: 'Planting, land restoration and monitoring.', national_target_ar: '10 مليارات شجرة و40 مليون هكتار يُعاد تأهيله', national_target_en: '10 billion trees and 40 million restored hectares', sort_order: 1 },
  { id: 'sec_wat', code: 'water', name_ar: 'المياه', name_en: 'Water', summary_ar: 'ترشيد الاستهلاك وإعادة استخدام المياه المعالجة وكفاءة الري.', summary_en: 'Conservation, reuse and irrigation efficiency.', national_target_ar: '70% إعادة استخدام المياه المعالجة و150 لتراً للفرد يومياً', national_target_en: '70% treated wastewater reuse and 150 litres per person per day', sort_order: 2 },
  { id: 'sec_agr', code: 'agriculture', name_ar: 'الزراعة والأمن الغذائي', name_en: 'Agriculture & food security', summary_ar: 'خفض الفاقد والهدر وتمكين صغار المزارعين.', summary_en: 'Food-loss reduction and smallholder enablement.', national_target_ar: '17% فاقد وهدر و60 ألف فرصة عمل ريفية', national_target_en: '17% food loss and 60,000 rural jobs', sort_order: 3 },
  { id: 'sec_was', code: 'waste', name_ar: 'النفايات والاقتصاد الدائري', name_en: 'Waste & circular economy', summary_ar: 'الفرز من المصدر والتدوير وتحويل النفايات عن المرادم.', summary_en: 'Source sorting, recycling and landfill diversion.', national_target_ar: '50% تحويل عن المرادم بحلول 2030', national_target_en: '50% landfill diversion by 2030', sort_order: 4 },
  { id: 'sec_cli', code: 'climate', name_ar: 'الطاقة والمناخ', name_en: 'Energy & climate', summary_ar: 'كفاءة الطاقة والطاقة المتجددة وخفض الانبعاثات.', summary_en: 'Efficiency, renewables and emissions reduction.', national_target_ar: '278 مليون طن خفض سنوي بحلول 2030', national_target_en: '278 million tonnes annual reduction by 2030', sort_order: 5 },
  { id: 'sec_com', code: 'community', name_ar: 'المجتمع والتطوع', name_en: 'Community & volunteering', summary_ar: 'المستفيدون والتدريب والتطوع وجودة الحياة.', summary_en: 'Beneficiaries, training, volunteering and quality of life.', national_target_ar: 'مليون متطوع سنوياً والمركز 10 في رأس المال الاجتماعي', national_target_en: 'One million volunteers a year and social-capital rank 10', sort_order: 6 },
  { id: 'sec_eco', code: 'economy', name_ar: 'الأثر الاقتصادي', name_en: 'Economic impact', summary_ar: 'الوفورات والفرص والقيمة المتولدة ودراسات SROI.', summary_en: 'Savings, opportunities, value created and SROI.', national_target_ar: 'قيمة كل ريال يُنفق', national_target_en: 'Value of every riyal spent', sort_order: 7 },
  { id: 'sec_roa', code: 'roads', name_ar: 'الطرق والبنية التحتية', name_en: 'Roads & infrastructure', summary_ar: 'تشجير جوانب الطرق وتثبيت الميول وفق كود الطرق.', summary_en: 'Roadside planting aligned with the Saudi Highway Code.', national_target_ar: '100% من المساحة المضطربة بغطاء دائم خلال 7 أيام', national_target_en: '100% of disturbed area under permanent cover within 7 days', sort_order: 8 },
  { id: 'sec_tou', code: 'tourism', name_ar: 'السياحة البيئية', name_en: 'Ecotourism', summary_ar: 'رحلات ومواقع طبيعية وتراثية تُدار باستدامة.', summary_en: 'Sustainably managed nature and heritage visits.', national_target_ar: 'مضاعفة المواقع السعودية في قائمة اليونسكو', national_target_en: 'Double Saudi UNESCO World Heritage sites', sort_order: 9 }
];

export const regions = [
  ['reg_ruh', 'الرياض', 'Riyadh'],
  ['reg_mak', 'مكة المكرمة', 'Makkah'],
  ['reg_mad', 'المدينة المنورة', 'Madinah'],
  ['reg_eas', 'الشرقية', 'Eastern Province'],
  ['reg_asr', 'عسير', 'Asir'],
  ['reg_qas', 'القصيم', 'Qassim'],
  ['reg_tab', 'تبوك', 'Tabuk'],
  ['reg_hai', 'حائل', 'Hail'],
  ['reg_shu', 'الحدود الشمالية', 'Northern Borders'],
  ['reg_jaz', 'جازان', 'Jazan'],
  ['reg_naj', 'نجران', 'Najran'],
  ['reg_bah', 'الباحة', 'Al Bahah'],
  ['reg_jaw', 'الجوف', 'Al Jawf']
];

export const plans = [
  { id: 'plan_basic', code: 'basic', name_ar: 'الباقة الأساسية', name_en: 'Starter', billing: 'monthly', price_sar: 990, max_projects: 5, max_users: 10, features_json: JSON.stringify(['projects', 'impact', 'team']), trial_days: 14 },
  { id: 'plan_pro', code: 'professional', name_ar: 'الباقة الاحترافية', name_en: 'Professional', billing: 'yearly', price_sar: 36000, max_projects: 50, max_users: 100, features_json: JSON.stringify(['projects', 'sroi', 'esg', 'api']), trial_days: 14 },
  { id: 'plan_ent', code: 'enterprise', name_ar: 'باقة المؤسسات', name_en: 'Enterprise', billing: 'yearly', price_sar: 120000, max_projects: null, max_users: null, features_json: JSON.stringify(['unlimited', 'api', 'custom_reports', 'sla']), trial_days: 30 }
];

export const references = [
  ['ref_v2030', 'V2030', 'رؤية المملكة 2030', 'Saudi Vision 2030', 'مجلس الشؤون الاقتصادية والتنمية', '2016', 'الإطار الوطني الأعلى للمواءمة.', 'Highest national alignment framework.'],
  ['ref_sgi', 'SGI', 'المبادرة السعودية الخضراء', 'Saudi Green Initiative', 'المبادرة السعودية الخضراء', '2021', 'خفض الانبعاثات وزراعة 10 مليارات شجرة.', 'Emissions reduction and 10 billion trees.'],
  ['ref_nes', 'NES', 'الاستراتيجية الوطنية للبيئة', 'National Environment Strategy', 'وزارة البيئة والمياه والزراعة', '2018', 'المحاور البيئية الخمسة.', 'Five environmental pillars.'],
  ['ref_nws', 'NWS2030', 'الاستراتيجية الوطنية للمياه 2030', 'National Water Strategy 2030', 'وزارة البيئة والمياه والزراعة', '2018', 'مستهدفات الاستهلاك وإعادة الاستخدام.', 'Consumption and reuse targets.'],
  ['ref_nas', 'NAS2030', 'الاستراتيجية الوطنية للزراعة 2030', 'National Agriculture Strategy 2030', 'وزارة البيئة والمياه والزراعة', '2018', 'الأمن الغذائي والتنمية الريفية.', 'Food security and rural development.'],
  ['ref_eir', 'EIR2024', 'خارطة طريق الابتكار البيئي', 'Environmental Innovation Roadmap', 'وزارة البيئة والمياه والزراعة', '2024', 'مستهدفات الأراضي والنفايات والمياه.', 'Land, waste and water innovation targets.'],
  ['ref_csr', 'CSR2018', 'استراتيجية المسؤولية الاجتماعية للشركات', 'Corporate Social Responsibility Strategy', 'وزارة الموارد البشرية والتنمية الاجتماعية', '2018', 'مساهمة القطاع غير الربحي والتطوع.', 'Nonprofit contribution and volunteering.'],
  ['ref_ncnp', 'NCNP', 'المركز الوطني لتنمية القطاع غير الربحي', 'National Center for Non-Profit Sector', 'المركز الوطني لتنمية القطاع غير الربحي', '2019', 'حوكمة الجمعيات والمؤسسات الأهلية.', 'Nonprofit governance rules.'],
  ['ref_sdg', 'SDG', 'أهداف التنمية المستدامة', 'Sustainable Development Goals', 'الأمم المتحدة', '2015', 'الأهداف 2 و4 و6 و7 و11 و12 و13 و15 و17.', 'Goals 2, 4, 6, 7, 11, 12, 13, 15 and 17.'],
  ['ref_shc', 'SHC', 'كود الطرق السعودي', 'Saudi Highway Code', 'الهيئة العامة للطرق', '2023', 'تثبيت الميول والغطاء النباتي ومثلثات الرؤية.', 'Slope cover, vegetation and sight triangles.'],
  ['ref_ipcc', 'IPCC', 'منهجية IPCC المبسطة للكربون', 'Simplified IPCC carbon method', 'IPCC', '2006', 'معاملات احتجاز الكربون حسب فئة النمو.', 'Growth-class carbon sequestration factors.'],
  ['ref_tgwm', 'TG-WM-18', 'ضوابط المبادرات التطوعية في إدارة النفايات', 'Volunteer waste initiative controls', 'المركز الوطني لإدارة النفايات', '2023', 'نموذج قياس الأثر 6.2.', 'Impact measurement model 6.2.'],
  ['ref_ndmo', 'NDMO', 'مستويات تصنيف البيانات', 'National data classification levels', 'مكتب إدارة البيانات الوطنية', '2020', 'تصنيف بيانات المستفيدين والمتطوعين.', 'Classification of beneficiary and volunteer data.'],
  ['ref_pdpl', 'PDPL', 'نظام حماية البيانات الشخصية', 'Personal Data Protection Law', 'سدايا', '2021', 'حقوق أصحاب البيانات والاحتفاظ.', 'Data-subject rights and retention.'],
  ['ref_qol', 'QOL', 'برنامج جودة الحياة', 'Quality of Life Program', 'برامج تحقيق الرؤية', '2018', 'المشاركة المجتمعية والتجارب البيئية.', 'Community participation and environmental experiences.']
];

export const indicators = [
  ['ind_01', 'ENV-TREES-01', 'sec_aff', 'الأشجار المزروعة', 'Trees planted', 'output', 'tree', null, null, 'Platform standard'],
  ['ind_02', 'ENV-TREES-SURV-01', 'sec_aff', 'نسبة بقاء الأشجار المزروعة', 'Tree survival rate', 'outcome', '%', null, null, 'Platform standard'],
  ['ind_03', 'ENV-LAND-01', 'sec_aff', 'المساحة المستصلحة', 'Restored area', 'outcome', 'hectare', null, null, 'Platform standard'],
  ['ind_04', 'EIR-LAND-01', 'sec_aff', 'مساحة الأراضي المتدهورة المعاد تأهيلها', 'Degraded land rehabilitated', 'output', 'hectare', 'unspecified', '40 million ha', 'EIR 2024'],
  ['ind_05', 'EIR-MON-01', 'sec_aff', 'نسبة المواقع المغطاة برصد بيئي', 'Sites under environmental monitoring', 'output', '%', 'unspecified', 'project plan', 'EIR 2024'],
  ['ind_06', 'NWS-WATER-01', 'sec_wat', 'استهلاك الفرد من المياه', 'Per-capita water consumption', 'outcome', 'litre', '263', '150', 'NWS 2030'],
  ['ind_07', 'NWS-WATER-02', 'sec_wat', 'نسبة إعادة استخدام المياه المعالجة', 'Treated wastewater reuse', 'outcome', '%', '17', '70', 'NWS 2030'],
  ['ind_08', 'NWS-WATER-03', 'sec_wat', 'نسبة التسرب داخل المباني', 'Building leakage rate', 'output', '%', 'unspecified', '<10', 'NWS 2030'],
  ['ind_09', 'NAS-WATER-01', 'sec_wat', 'كفاءة الري', 'Irrigation efficiency', 'outcome', '%', '53', '75', 'NAS 2030'],
  ['ind_10', 'ENV-IRR-WATER-01', 'sec_wat', 'حجم مياه الري المستهلكة', 'Irrigation water consumed', 'operational', 'm3', null, null, 'Platform standard'],
  ['ind_11', 'NAS-FOOD-01', 'sec_agr', 'نسبة الفاقد والهدر', 'Food loss and waste', 'outcome', '%', '33', '17', 'NAS 2030'],
  ['ind_12', 'NAS-RURAL-01', 'sec_agr', 'فرص العمل الريفية الجديدة', 'New rural jobs', 'outcome', 'person', 'n/a', '60000', 'NAS 2030'],
  ['ind_13', 'NWMS-WASTE-01', 'sec_was', 'النفايات المستبعدة عن المرادم', 'Waste diverted from landfill', 'outcome', 'tonne', 'n/a', '50% national', 'TG-WM-18'],
  ['ind_14', 'NWMS-WASTE-02', 'sec_was', 'نسبة النفايات المعاد تدويرها', 'Recycling rate', 'outcome', '%', 'n/a', 'MWAN controls', 'TG-WM-18'],
  ['ind_15', 'ENV-CO2-01', 'sec_cli', 'الانبعاثات المخفّضة', 'Emissions reduced', 'impact', 'tCO2e', null, '278 Mt/year national', 'SGI'],
  ['ind_16', 'ENV-CO2-SEQ-01', 'sec_cli', 'الكربون المحتجز من التشجير', 'Carbon sequestered by planting', 'outcome', 'tCO2e', null, null, 'Platform standard'],
  ['ind_17', 'ENV-SOLAR-KWH-01', 'sec_cli', 'الطاقة المولدة من الإنارة الشمسية', 'Solar lighting generation', 'output', 'kWh', null, null, 'Platform standard'],
  ['ind_18', 'SOC-BEN-UNIQUE', 'sec_com', 'المستفيدون الفريدون', 'Unique beneficiaries', 'output', 'person', null, null, 'Platform standard'],
  ['ind_19', 'SOC-TRAIN-COMPLETE', 'sec_com', 'نسبة إتمام التدريب', 'Training completion', 'output', '%', null, null, 'Platform standard'],
  ['ind_20', 'SOC-SATISFACTION', 'sec_com', 'رضا المستفيدين', 'Beneficiary satisfaction', 'outcome', 'score', null, null, 'Platform standard'],
  ['ind_21', 'SOC-VOL-HOURS', 'sec_com', 'الساعات التطوعية الموثقة', 'Verified volunteer hours', 'input', 'hour', null, '1 million volunteers', 'Vision 2030'],
  ['ind_22', 'SOC-QOL-INDEX', 'sec_com', 'مؤشر جودة الحياة', 'Quality of life index', 'impact', 'score', null, null, 'Platform standard'],
  ['ind_23', 'ECO-SAVINGS', 'sec_eco', 'الوفورات المحققة', 'Savings achieved', 'outcome', 'SAR', null, null, 'Platform standard'],
  ['ind_24', 'ECO-VALUE', 'sec_eco', 'القيمة الاقتصادية المتولدة', 'Economic value created', 'impact', 'SAR', null, null, 'Platform standard'],
  ['ind_25', 'SHC-302-01', 'sec_roa', 'تغطية المساحة المضطربة بغطاء دائم', 'Disturbed area with permanent cover', 'output', '%', 'n/a', '100', 'SHC 302'],
  ['ind_26', 'SHC-603-01', 'sec_roa', 'عوائق الرؤية النباتية', 'Vegetation sight obstructions', 'operational', 'count', 'n/a', '0', 'SHC 603'],
  ['ind_27', 'TOU-VISITORS', 'sec_tou', 'الزوار', 'Visitors', 'output', 'visit', null, null, 'Platform standard'],
  ['ind_28', 'TOU-SATISFACTION', 'sec_tou', 'رضا الزوار', 'Visitor satisfaction', 'outcome', '%', null, null, 'Platform standard']
];

export const compliance = Array.from({ length: 51 }, (_, i) => {
  const n = String(i + 1).padStart(2, '0');
  const cats = ['حوكمة', 'خصوصية', 'تشجير', 'مالية', 'شركاء', 'قياس'];
  const catsEn = ['Governance', 'Privacy', 'Afforestation', 'Finance', 'Partners', 'Measurement'];
  const c = i % 6;
  return {
    id: `cmp_${n}`,
    code: `GI-CMP-${n}`,
    category: catsEn[c],
    title_ar: `متطلب امتثال ${n}: ${cats[c]}`,
    title_en: `Compliance requirement ${n}: ${catsEn[c]}`,
    source: i < 15 ? 'NCNP / PDPL / Platform policy' : 'GreenImpact V1 library'
  };
});

export const plants = [
  ['plt_01', 'القُرم (الشورى)', 'Grey mangrove', 'Avicennia marina', 'native', 'tree', ['coastal', 'sabkha'], 'أحزمة ساحلية ومعالجة مياه', 45000, 22, 30, 'fast', 'tolerant', 'low', 'December', 22, 1.8, 0.82, 'دليل النباتات المحلية ص28'],
  ['plt_02', 'الغضى', 'White saxaul', 'Haloxylon persicum', 'native', 'shrub', ['sand'], 'تثبيت الكثبان', 8000, null, null, 'medium', 'tolerant', 'low', null, 8, 0.4, 0.78, 'دليل النباتات المحلية ص250'],
  ['plt_03', 'السدر', 'Sidr', 'Ziziphus spina-christi', 'native', 'tree', ['urban', 'wadi'], 'ثمار وعسل وظل', 6000, null, null, 'medium', 'tolerant', 'low', null, 18, 1.1, 0.86, 'دليل النباتات المحلية ص184'],
  ['plt_04', 'الأثل', 'Athel tamarisk', 'Tamarix aphylla', 'native', 'tree', ['greenbelt', 'sand', 'wadi', 'urban'], 'مصدات رياح', 15000, null, null, 'fast', 'tolerant', 'low', null, 16, 1.4, 0.84, 'دليل النباتات المحلية ص214'],
  ['plt_05', 'السمر', 'Umbrella thorn', 'Vachellia tortilis', 'native', 'tree', ['rangeland'], 'ظل ورعي', 6000, 18, 28, 'fast', 'tolerant', 'low', 'March', 14, 0.9, 0.8, 'دليل النباتات المحلية ص138'],
  ['plt_06', 'العرعر', 'African juniper', 'Juniperus procera', 'native', 'tree', ['mountain'], 'غابات جبلية', 3000, null, null, 'slow', 'medium', 'medium', null, 10, 1.2, 0.74, 'دليل النباتات المحلية ص94'],
  ['plt_07', 'الأراك', 'Arak', 'Salvadora persica', 'native', 'tree', ['coastal', 'wadi', 'sabkha'], 'سواك وتحمّل ملوحة', 48000, null, null, 'slow', 'tolerant', 'low', 'February', 9, 0.7, 0.83, 'دليل النباتات المحلية ص468'],
  ['plt_08', 'العصل', 'Saltbush', 'Suaeda monoica', 'native', 'shrub', ['sabkha', 'coastal'], 'استصلاح الأراضي المالحة', 32000, 15, 45, 'fast', 'tolerant', 'low', 'July', 4, 0.3, 0.8, 'دليل النباتات المحلية ص260'],
  ['plt_09', 'البان', 'Moringa', 'Moringa peregrina', 'native', 'tree', ['wadi', 'mountain'], 'غذاء ودواء', 4096, 28, 45, 'fast', 'tolerant', 'low', 'March', 12, 0.8, 0.77, 'دليل النباتات المحلية ص164'],
  ['plt_10', 'الغاف الرمادي', 'Ghaf', 'Prosopis cineraria', 'native', 'tree', ['sand', 'urban'], 'تثبيت كثبان وحدائق', 6000, null, null, 'fast', 'tolerant', 'low', 'March', 15, 0.8, 0.81, 'دليل النباتات المحلية ص110'],
  ['plt_11', 'الأرطى', 'Arta', 'Calligonum comosum', 'native', 'shrub', ['sand'], 'تثبيت كثبان', 3000, 30, 47, 'fast', 'tolerant', 'low', 'April', 6, 0.35, 0.79, 'دليل النباتات المحلية ص430'],
  ['plt_12', 'النيم', 'Neem', 'Azadirachta indica', 'imported', 'tree', ['urban'], 'ظل وتشجير حضري', 4000, 6, 45, 'fast', 'low', 'medium', 'March', 20, 1.6, 0.8, 'دليل النباتات المستوردة ص92'],
  ['plt_13', 'البورتيا', 'Portia tree', 'Thespesia populnea', 'imported', 'tree', ['coastal', 'urban'], 'تثبيت سواحل', 20000, null, null, 'medium', 'medium', 'medium', null, 14, 1.3, 0.76, 'دليل النباتات المستوردة ص90'],
  ['plt_14', 'البونسيانا', 'Royal poinciana', 'Delonix regia', 'imported', 'tree', ['urban'], 'زينة وظل', 2000, 18, 26, 'fast', 'tolerant', 'medium', 'May-September', 17, 1.7, 0.75, 'دليل النباتات المستوردة ص60'],
  ['plt_15', 'التين النبيل', 'Council tree', 'Ficus altissima', 'imported', 'tree', ['urban', 'mountain'], 'ظل وإعادة تحريج', 5000, 15, 45, 'fast', 'tolerant', 'high', 'March-April', 19, 2.1, 0.73, 'دليل النباتات المستوردة ص96']
];
