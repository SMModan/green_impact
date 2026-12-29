export const SECTOR_CATALOGUE = [
  {
    code: 'afforestation',
    icon: 'trees',
    nameAr: 'التشجير والغطاء النباتي',
    nameEn: 'Afforestation and vegetation cover',
    tagAr: 'أشجار تُحصى وأراضٍ تُستعاد',
    tagEn: 'Trees counted, land restored',
    headlines: [
      { valueAr: '10 مليارات', valueEn: '10 billion', labelAr: 'شجرة مستهدفة', labelEn: 'trees targeted' },
      { valueAr: '40 مليون', valueEn: '40 million', labelAr: 'هكتار يُعاد تأهيله', labelEn: 'hectares to rehabilitate' }
    ],
    indicators: 5,
    measuredAr: ['الأشجار المزروعة', 'نسبة بقاء الأشجار المزروعة', 'المساحة المستصلحة'],
    measuredEn: ['Trees planted', 'Planted tree survival rate', 'Land restored']
  },
  {
    code: 'water',
    icon: 'water',
    nameAr: 'المياه',
    nameEn: 'Water',
    tagAr: 'كل لتر يُقاس',
    tagEn: 'Every litre measured',
    headlines: [
      { valueAr: '70%', valueEn: '70%', labelAr: 'إعادة استخدام المياه المعالجة بحلول 2030', labelEn: 'treated wastewater reused by 2030', fromAr: 'من 17% في 2016', fromEn: 'from 17% in 2016' },
      { valueAr: '150 لتراً', valueEn: '150 L', labelAr: 'استهلاك الفرد يومياً بحلول 2030', labelEn: 'per person per day by 2030' }
    ],
    indicators: 11
  },
  {
    code: 'agriculture',
    icon: 'wheat',
    nameAr: 'الزراعة والأمن الغذائي',
    nameEn: 'Agriculture and food security',
    tagAr: 'من المزرعة إلى المائدة',
    tagEn: 'From farm to table',
    headlines: [
      { valueAr: '17%', valueEn: '17%', labelAr: 'الفاقد والهدر عبر سلسلة القيمة بحلول 2030', labelEn: 'loss and waste across the value chain by 2030', fromAr: 'من 33% في 2017', fromEn: 'from 33% in 2017' },
      { valueAr: '60 ألف', valueEn: '60,000', labelAr: 'فرصة عمل ريفية للسعوديين بحلول 2030', labelEn: 'rural jobs for Saudis by 2030' }
    ],
    indicators: 8
  },
  {
    code: 'waste',
    icon: 'recycle',
    nameAr: 'النفايات والاقتصاد الدائري',
    nameEn: 'Waste and circular economy',
    tagAr: 'أقل إلى المرادم، أكثر إلى الدورة',
    tagEn: 'Less to landfill, more back into use',
    headlines: [
      { valueAr: '50%', valueEn: '50%', labelAr: 'تحويل النفايات عن المرادم بحلول 2030', labelEn: 'waste diverted from landfill by 2030' },
      { valueAr: '94%', valueEn: '94%', labelAr: 'للنفايات البلدية الصلبة بحلول 2035', labelEn: 'for municipal solid waste by 2035' }
    ],
    indicators: 7
  },
  {
    code: 'climate',
    icon: 'climate',
    nameAr: 'الطاقة والمناخ',
    nameEn: 'Energy and climate',
    tagAr: 'انبعاثات أقل بأرقام موثقة',
    tagEn: 'Lower emissions, documented',
    headlines: [
      { valueAr: '278 مليون طن', valueEn: '278 Mt', labelAr: 'خفض الانبعاثات سنوياً بحلول 2030', labelEn: 'annual emission reduction by 2030' }
    ],
    indicators: 5
  },
  {
    code: 'community',
    icon: 'community',
    nameAr: 'المجتمع والتطوع',
    nameEn: 'Community and volunteering',
    tagAr: 'أثر يُروى بالأرقام',
    tagEn: 'Impact told in numbers',
    headlines: [
      { valueAr: 'المركز 10', valueEn: 'Rank 10', labelAr: 'في مؤشر رأس المال الاجتماعي بحلول 2030', labelEn: 'in the social capital index by 2030', fromAr: 'من المركز 26', fromEn: 'from rank 26' },
      { valueAr: 'مليون', valueEn: 'One million', labelAr: 'متطوع سنوياً بحلول 2030', labelEn: 'volunteers a year by 2030' }
    ],
    indicators: 6
  },
  {
    code: 'economy',
    icon: 'economy',
    nameAr: 'الأثر الاقتصادي',
    nameEn: 'Economic impact',
    tagAr: 'قيمة كل ريال يُنفق',
    tagEn: 'The value of every riyal spent',
    headlines: [],
    indicators: 4,
    measuredAr: ['الوفورات المحققة', 'الفرص الاقتصادية المتاحة', 'القيمة الاقتصادية المتولدة'],
    measuredEn: ['Savings achieved', 'Economic opportunities', 'Economic value generated']
  },
  {
    code: 'roads',
    icon: 'road',
    nameAr: 'الطرق والبنية التحتية',
    nameEn: 'Roads and infrastructure',
    tagAr: 'تشجير يلتزم بالكود',
    tagEn: 'Greening that meets the code',
    headlines: [
      { valueAr: '100%', valueEn: '100%', labelAr: 'من المساحة المضطربة بغطاء نباتي دائم', labelEn: 'of disturbed area under permanent cover', fromAr: 'خلال 7 أيام من الميل النهائي', fromEn: 'within 7 days of final grading' }
    ],
    indicators: 4
  },
  {
    code: 'tourism',
    icon: 'tourism',
    nameAr: 'السياحة البيئية',
    nameEn: 'Eco-tourism',
    tagAr: 'زيارة تحفظ المكان',
    tagEn: 'Visits that keep the place',
    headlines: [
      { valueAr: 'الضعف', valueEn: 'Double', labelAr: 'عدد المواقع السعودية في قائمة اليونسكو للتراث العالمي بحلول 2030', labelEn: 'Saudi sites on the UNESCO World Heritage list by 2030' }
    ],
    indicators: 4
  }
];

export const SAUDI_REGIONS = [
  { code: 'RIYADH', ar: 'الرياض', en: 'Riyadh' },
  { code: 'MAKKAH', ar: 'مكة المكرمة', en: 'Makkah' },
  { code: 'MADINAH', ar: 'المدينة المنورة', en: 'Madinah' },
  { code: 'QASSIM', ar: 'القصيم', en: 'Qassim' },
  { code: 'EASTERN', ar: 'الشرقية', en: 'Eastern Province' },
  { code: 'ASIR', ar: 'عسير', en: 'Asir' },
  { code: 'BAHA', ar: 'الباحة', en: 'Al-Baha' },
  { code: 'TABUK', ar: 'تبوك', en: 'Tabuk' },
  { code: 'HAIL', ar: 'حائل', en: 'Hail' },
  { code: 'NORTHERN', ar: 'الحدود الشمالية', en: 'Northern Borders' },
  { code: 'JOUF', ar: 'الجوف', en: 'Al-Jouf' },
  { code: 'JAZAN', ar: 'جازان', en: 'Jazan' },
  { code: 'NAJRAN', ar: 'نجران', en: 'Najran' }
];

export function indicatorsLabel(count, locale) {
  if (locale === 'en') return `${count} ${count === 1 ? 'indicator' : 'indicators'}`;
  if (count === 1) return 'مؤشر واحد';
  if (count === 2) return 'مؤشران';
  if (count >= 3 && count <= 10) return `${count} مؤشرات`;
  return `${count} مؤشراً`;
}
