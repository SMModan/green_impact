import { applySchema, run, one, many, now, id, exec } from './db.js';
import { hashPassword } from './auth.js';
import { sectors, regions, plans, references, indicators, compliance, plants } from './libraries.js';

const force = process.argv.includes('--force');

async function reset() {
  const tables = [
    'password_resets', 'settings', 'service_catalog', 'news_items', 'inbox_items', 'audit_logs',
    'notifications', 'esg_assessments', 'sroi_studies', 'reports', 'partners',
    'beneficiary_follow_ups', 'beneficiary_attendance', 'survey_responses', 'survey_definitions',
    'assessment_responses', 'assessment_definitions',
    'consent_records', 'consent_definitions', 'beneficiary_projects', 'beneficiaries',
    'partner_projects', 'partner_agreements', 'volunteer_recognitions', 'volunteer_submissions', 'volunteer_assignments', 'volunteer_interests', 'volunteer_events', 'volunteer_opportunities', 'volunteer_logs', 'volunteers', 'provider_events', 'invoices', 'objections', 'evidence', 'contracts', 'bids',
    'tender_interests', 'tender_invites', 'tenders', 'compliance_items', 'ref_library',
    'indicator_readings', 'project_indicators', 'project_type_kpis', 'project_types', 'indicators', 'planting_lines', 'plants',
    'milestones', 'tasks', 'activities', 'project_sectors', 'projects', 'provider_licenses',
    'provider_regions', 'provider_sectors', 'providers', 'subscriptions', 'memberships',
    'users', 'organizations', 'regions', 'sectors', 'plans',
    'programs', 'financial_proxies', 'budgets', 'expenses', 'revenues', 'payments',
    'purchase_requests', 'assets', 'inventory_items', 'committees', 'governance_meetings',
    'governance_decisions', 'policies', 'corrective_actions', 'privacy_breaches',
    'data_subject_requests', 'retention_policies', 'transfer_assessments', 'data_locations',
    'feature_flags', 'backups', 'restore_tests', 'jobs', 'break_glass', 'pilots', 'releases',
    'import_batches', 'support_tickets', 'service_requests', 'integrations', 'risks',
    'cms_media', 'cms_site', 'gallery_items'
  ];
  await exec(`TRUNCATE TABLE ${tables.join(', ')} RESTART IDENTITY CASCADE`);
}

export async function seedIfNeeded() {
  await applySchema();
  const existing = await one('SELECT id FROM users LIMIT 1');
  if (existing && !force) {
    await ensureDemoExtras();
    await ensureSampleData();
    return false;
  }
  if (force || existing) await reset();
  await seed();
  return true;
}

async function seed() {
  await applySchema();
  const t = now();

  for (const p of plans) {
    await run(`INSERT INTO plans (id, code, name_ar, name_en, billing, price_sar, max_projects, max_users, features_json, trial_days)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [p.id, p.code, p.name_ar, p.name_en, p.billing, p.price_sar, p.max_projects, p.max_users, p.features_json, p.trial_days]);
  }
  for (const s of sectors) {
    await run(`INSERT INTO sectors (id, code, name_ar, name_en, summary_ar, summary_en, national_target_ar, national_target_en, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [s.id, s.code, s.name_ar, s.name_en, s.summary_ar, s.summary_en, s.national_target_ar, s.national_target_en, s.sort_order]);
  }
  for (const [rid, ar, en] of regions) {
    await run('INSERT INTO regions (id, name_ar, name_en) VALUES (?, ?, ?)', [rid, ar, en]);
  }
  for (const r of references) {
    await run(`INSERT INTO ref_library (id, code, name_ar, name_en, issuer, year, summary_ar, summary_en) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, r);
  }
  for (const i of indicators) {
    await run(`INSERT INTO indicators (id, code, sector_id, name_ar, name_en, level, unit, baseline, target_2030, source, standard)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, TRUE)`, i);
  }
  for (const c of compliance) {
    await run(`INSERT INTO compliance_items (id, code, category, title_ar, title_en, source) VALUES (?, ?, ?, ?, ?, ?)`,
      [c.id, c.code, c.category, c.title_ar, c.title_en, c.source]);
  }
  for (const p of plants) {
    await run(`INSERT INTO plants (id, name_ar, name_en, scientific, origin, form, habitats_json, uses_ar, salinity_ppm, temp_min, temp_max, growth, drought, irrigation, flowering, carbon_kg_year, water_m3_year, survival_rate, source)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [p[0], p[1], p[2], p[3], p[4], p[5], JSON.stringify(p[6]), p[7], p[8], p[9], p[10], p[11], p[12], p[13], p[14], p[15], p[16], p[17], p[18]]);
  }

  const orgs = [
    ['org_platform', 'الأثر الأخضر', 'GreenImpact', 'public', '1010000001', 'الرياض', 'reg_ruh', 'ops@greenimpact.sa', 'plan_ent'],
    ['org_client', 'جمعية المسؤولية البيئية', 'Environmental Responsibility Association', 'nonprofit', '4030001122', 'المزاحمية', 'reg_ruh', 'client@greenimpact.sa', 'plan_pro'],
    ['org_gov', 'محافظة المزاحمية', 'Al-Muzahimiyah Governorate', 'public', '1010003344', 'المزاحمية', 'reg_ruh', 'gov@greenimpact.sa', 'plan_ent'],
    ['org_partner', 'جامعة شقراء', 'Shaqra University', 'partner', '1010005566', 'شقراء', 'reg_ruh', 'partner@greenimpact.sa', 'plan_basic']
  ];
  for (const o of orgs) {
    await run(`INSERT INTO organizations (id, name_ar, name_en, type, cr_number, city, region_id, email, status, plan_id, trial_ends_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?)`,
      [...o, '2027-01-31T00:00:00.000Z', t]);
    await run(`INSERT INTO subscriptions (id, organization_id, plan_id, status, starts_at, ends_at) VALUES (?, ?, ?, 'active', ?, ?)`,
      [id('sub'), o[0], o[8], t, '2027-12-31T00:00:00.000Z']);
  }

  const providers = [
    ['prv_nursery', 'org_client', 'مشاتل نجد الوطنية', 'Najd Native Nurseries', '1010555001', 'الرياض', 'provider@greenimpact.sa', '0551112233', 'verified'],
    ['prv_land', 'org_client', 'مقاولات الغطاء الأخضر', 'Green Cover Contracting', '1010555002', 'المزاحمية', 'landscape@greenimpact.sa', '0551112244', 'verified'],
    ['prv_pending', null, 'محطة الري الشمسية', 'Solar Irrigation Station', '1010555003', 'الرياض', 'nursery@greenimpact.sa', '0551112255', 'pending']
  ];
  for (const p of providers) {
    await run(`INSERT INTO providers (id, organization_id, name_ar, name_en, cr_number, city, email, phone, bio_ar, bio_en, verification_status, verified_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [p[0], p[1], p[2], p[3], p[4], p[5], p[6], p[7], 'مزوّد خدمات بيئية موثّق.', 'Verified environmental service provider.', p[8], p[8] === 'verified' ? t : null, t]);
    await run('INSERT INTO provider_sectors (provider_id, sector_id) VALUES (?, ?)', [p[0], 'sec_aff']);
    await run('INSERT INTO provider_sectors (provider_id, sector_id) VALUES (?, ?)', [p[0], 'sec_roa']);
    await run('INSERT INTO provider_regions (provider_id, region_id) VALUES (?, ?)', [p[0], 'reg_ruh']);
    await run(`INSERT INTO provider_licenses (id, provider_id, title, license_no, expires_at, status) VALUES (?, ?, ?, ?, ?, ?)`,
      [id('lic'), p[0], 'سجل تجاري', p[4], '2028-12-31', p[8] === 'verified' ? 'verified' : 'submitted']);
  }

  const users = [
    ['usr_super', 'alsubaie1419@gmail.com', 'Subaie@2030', 'Abdullah', 'Alsubaie', 'super_admin', 'org_platform', null],
    ['usr_client', 'client@greenimpact.sa', 'Client@2030', 'نورة', 'العتيبي', 'org_admin', 'org_client', null],
    ['usr_pm', 'manager@greenimpact.sa', 'Manager@2030', 'فهد', 'الدوسري', 'org_member', 'org_client', null],
    ['usr_provider', 'provider@greenimpact.sa', 'Provider@2030', 'سعد', 'القحطاني', 'provider', 'org_client', 'prv_nursery'],
    ['usr_pending', 'nursery@greenimpact.sa', 'Nursery@2030', 'ماجد', 'الشمري', 'provider', null, 'prv_pending', 'pending'],
    ['usr_partner', 'partner@greenimpact.sa', 'Partner@2030', 'ريم', 'الحربي', 'partner', 'org_partner', null],
    ['usr_vol', 'volunteer@greenimpact.sa', 'Volunteer@2030', 'لينا', 'السبيعي', 'volunteer', 'org_client', null],
    ['usr_ben', 'beneficiary@greenimpact.sa', 'Beneficiary@2030', 'خالد', 'المطيري', 'beneficiary', 'org_client', null],
    ['usr_gov', 'gov@greenimpact.sa', 'Gov@2030', 'سلطان', 'المالكي', 'government', 'org_gov', null]
  ];
  for (const u of users) {
    await run(`INSERT INTO users (id, email, password_hash, first_name, last_name, phone, role, organization_id, provider_id, locale, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'ar', ?, ?)`,
      [u[0], u[1], hashPassword(u[2]), u[3], u[4], '+966501099901', u[5], u[6], u[7], u[8] || 'active', t]);
    if (u[6]) {
      await run(`INSERT INTO memberships (id, user_id, organization_id, role, permissions_json, status) VALUES (?, ?, ?, ?, ?, 'active')`,
        [id('mem'), u[0], u[6], u[5], JSON.stringify(['*'])]);
    }
  }

  await run(`INSERT INTO projects (id, organization_id, code, name_ar, name_en, summary_ar, summary_en, status, budget_sar, start_date, end_date, region_id, city, goals_json, created_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?, ?, ?, ?, ?)`,
    ['prj_roads', 'org_client', 'GR-S1', 'الطرق الخضراء — القطاع الأول', 'Green Roads — Sector One',
      'تشجير 20 كم وزراعة 10,000 شجرة في المزاحمية.', 'Plant 10,000 trees along 20 km in Al-Muzahimiyah.',
      4200000, '2026-01-01', '2029-01-01', 'reg_ruh', 'المزاحمية',
      JSON.stringify(['10,000 trees', '85% survival at month 36', 'Road code compliance']), 'usr_client', t]);
  await run('INSERT INTO project_sectors (project_id, sector_id) VALUES (?, ?)', ['prj_roads', 'sec_aff']);
  await run('INSERT INTO project_sectors (project_id, sector_id) VALUES (?, ?)', ['prj_roads', 'sec_roa']);

  const activities = [
    ['act_seed', 'توريد الشتلات', 'Seedling supply'],
    ['act_plant', 'الحفر والزراعة', 'Digging and planting'],
    ['act_irr', 'محطات الري', 'Irrigation stations'],
    ['act_water', 'المياه المعالجة', 'Treated water'],
    ['act_audit', 'عدّ البقاء', 'Survival count']
  ];
  for (const a of activities) {
    await run(`INSERT INTO activities (id, project_id, name_ar, name_en, status, start_date, end_date, owner_id) VALUES (?, 'prj_roads', ?, ?, 'in_progress', '2026-02-01', '2026-12-31', 'usr_pm')`, a);
  }

  const gates = [
    ['ms_01', 'استلام الموقع — الشهر 2', 'Site takeover — month 2', '2026-03-01', 200000, 'accepted', 'month-2'],
    ['ms_02', 'الزراعة التجريبية — الشهر 3', 'Pilot planting — month 3', '2026-04-01', 350000, 'submitted', 'month-3'],
    ['ms_03', 'قرار الاستمرار — الشهر 14', 'Go / no-go — month 14', '2027-03-01', 0, 'pending', 'month-14'],
    ['ms_04', 'الاستلام الابتدائي — الشهر 18', 'Preliminary acceptance — month 18', '2027-07-01', 800000, 'pending', 'month-18'],
    ['ms_05', 'الاستلام النهائي — الشهر 36', 'Final acceptance — month 36', '2029-01-01', 1200000, 'pending', 'month-36']
  ];
  for (const [idx, g] of gates.entries()) {
    await run(`INSERT INTO milestones (id, project_id, title_ar, title_en, due_date, amount_sar, status, gate, sort_order) VALUES (?, 'prj_roads', ?, ?, ?, ?, ?, ?, ?)`,
      [g[0], g[1], g[2], g[3], g[4], g[5], g[6], idx + 1]);
  }

  await run(`INSERT INTO tasks (id, project_id, activity_id, title, status, assignee_id, due_date, created_at) VALUES (?, 'prj_roads', 'act_plant', 'تجهيز مواقع الحفر في القطاع الأول', 'open', 'usr_pm', '2026-12-28', ?)`, [id('tsk'), t]);
  await run(`INSERT INTO tasks (id, project_id, activity_id, title, status, assignee_id, due_date, created_at) VALUES (?, 'prj_roads', 'act_audit', 'رفع صور الإحداثيات للدفعة الأولى', 'in_progress', 'usr_provider', '2026-12-22', ?)`, [id('tsk'), t]);

  await run(`INSERT INTO planting_lines (id, project_id, plant_id, planned_qty, planted_qty, surviving_qty, habitat, notes) VALUES (?, 'prj_roads', 'plt_04', 4000, 1800, 1620, 'greenbelt', 'الأثل لمصدات الرياح')`, [id('pln')]);
  await run(`INSERT INTO planting_lines (id, project_id, plant_id, planned_qty, planted_qty, surviving_qty, habitat, notes) VALUES (?, 'prj_roads', 'plt_03', 3500, 1200, 1110, 'urban', 'السدر للظل')`, [id('pln')]);
  await run(`INSERT INTO planting_lines (id, project_id, plant_id, planned_qty, planted_qty, surviving_qty, habitat, notes) VALUES (?, 'prj_roads', 'plt_05', 2500, 900, 810, 'rangeland', 'السمر')`, [id('pln')]);

  const linked = ['ind_01', 'ind_02', 'ind_16', 'ind_25', 'ind_21'];
  const values = [[10000, 3900], [85, 90], [180, 62], [100, 45], [5000, 860]];
  for (const [i, ind] of linked.entries()) {
    const pid = `pi_${i + 1}`;
    await run(`INSERT INTO project_indicators (id, project_id, indicator_id, baseline, target, current_value) VALUES (?, 'prj_roads', ?, 0, ?, ?)`,
      [pid, ind, values[i][0], values[i][1]]);
  }

  const snapshot = {
    project: 'Green Roads — Sector One',
    scope: 'Supply native seedlings for 10,000 trees',
    budget: 420000,
    city: 'Al-Muzahimiyah',
    frozen_at: t
  };
  await run(`INSERT INTO tenders (id, project_id, organization_id, title_ar, title_en, sector_id, region_id, budget_sar, deadline, visibility, status, snapshot_json, created_by, created_at, posted_at)
       VALUES (?, 'prj_roads', 'org_client', ?, ?, 'sec_aff', 'reg_ruh', 420000, '2027-01-20', 'both', 'open', ?, 'usr_client', ?, ?)`,
    ['tnd_seed', 'توريد شتلات وطنية', 'Native seedling supply', JSON.stringify(snapshot), t, t]);
  await run(`INSERT INTO tenders (id, project_id, organization_id, title_ar, title_en, sector_id, region_id, budget_sar, deadline, visibility, status, snapshot_json, created_by, created_at, posted_at)
       VALUES (?, 'prj_roads', 'org_client', ?, ?, 'sec_aff', 'reg_ruh', 980000, '2027-01-25', 'public', 'open', ?, 'usr_client', ?, ?)`,
    ['tnd_plant', 'الحفر والزراعة', 'Digging and planting', JSON.stringify({ ...snapshot, scope: 'Dig and plant 10,000 trees', budget: 980000 }), t, t]);
  await run(`INSERT INTO tenders (id, project_id, organization_id, title_ar, title_en, sector_id, region_id, budget_sar, deadline, visibility, status, snapshot_json, awarded_bid_id, created_by, created_at, posted_at)
       VALUES (?, 'prj_roads', 'org_client', ?, ?, 'sec_aff', 'reg_ruh', 610000, '2026-11-30', 'private', 'awarded', ?, 'bid_win', 'usr_client', ?, ?)`,
    ['tnd_irr', 'محطات الري بالطاقة الشمسية', 'Solar irrigation stations', JSON.stringify({ ...snapshot, scope: 'Install solar irrigation', budget: 610000 }), t, t]);

  await run(`INSERT INTO tender_invites (id, tender_id, provider_id, email, token, status, expires_at, created_at) VALUES (?, 'tnd_seed', 'prv_nursery', 'provider@greenimpact.sa', 'invite-seed-demo-token', 'opened', '2027-01-20', ?)`, [id('inv'), t]);
  await run(`INSERT INTO bids (id, tender_id, provider_id, amount_sar, duration_days, methodology, status, submitted_at) VALUES ('bid_seed_1', 'tnd_seed', 'prv_nursery', 398000, 45, 'توريد شتلات محلية مع ضمان استبدال 10%.', 'submitted', ?)`, [t]);
  await run(`INSERT INTO bids (id, tender_id, provider_id, amount_sar, duration_days, methodology, status, submitted_at) VALUES ('bid_win', 'tnd_irr', 'prv_land', 575000, 60, 'تركيب محطات ري شمسية مع مراقبة عن بعد.', 'awarded', ?)`, [t]);

  await run(`INSERT INTO contracts (id, tender_id, project_id, organization_id, provider_id, title, value_sar, status, agreement_text, starts_at, ends_at, created_at)
       VALUES ('ctr_irr', 'tnd_irr', 'prj_roads', 'org_client', 'prv_land', 'اتفاقية محطات الري الشمسية', 575000, 'active',
       'مسودة اتفاقية خدمة تُحفظ في سجل الشركاء. المنصة ليست طرفاً في التعاقد.', '2026-12-01', '2027-06-01', ?)`, [t]);
  await run(`UPDATE milestones SET contract_id = 'ctr_irr' WHERE id IN ('ms_01','ms_02')`);

  await run(`INSERT INTO evidence (id, organization_id, project_id, contract_id, milestone_id, title, kind, notes, lat, lng, submitted_by, created_at)
       VALUES (?, 'org_client', 'prj_roads', 'ctr_irr', 'ms_02', 'صور الزراعة التجريبية', 'photo', 'دفعة تجريبية مع إحداثيات.', 24.468, 46.268, 'usr_provider', ?)`, [id('evd'), t]);

  await run(`INSERT INTO invoices (id, organization_id, provider_id, contract_id, milestone_id, number, kind, amount_sar, status, issued_at, paid_at)
       VALUES (?, 'org_client', 'prv_land', 'ctr_irr', 'ms_01', 'INV-2026-001', 'milestone', 200000, 'paid', ?, ?)`, [id('invc'), t, t]);
  await run(`INSERT INTO invoices (id, organization_id, subscription_id, number, kind, amount_sar, status, issued_at)
       VALUES (?, 'org_client', NULL, 'INV-PLAN-001', 'plan', 36000, 'issued', ?)`, [id('invc'), t]);

  await run(`INSERT INTO volunteers (id, organization_id, user_id, name, email, phone, skills, status, hours_total) VALUES ('vol_01', 'org_client', 'usr_vol', 'لينا السبيعي', 'volunteer@greenimpact.sa', '0550001111', 'زراعة وتوعية', 'active', 24)`, []);
  await run(`INSERT INTO volunteer_logs (id, volunteer_id, project_id, hours, activity, logged_at, verified) VALUES (?, 'vol_01', 'prj_roads', 8, 'يوم زراعة مجتمعي', ?, TRUE)`, [id('vl'), t]);
  await run(`INSERT INTO beneficiaries (id, organization_id, beneficiary_code, name, first_name, last_name, category, region, city, phone, notes, consent, status, created_at, updated_at)
       VALUES ('ben_01', 'org_client', 'BEN-2026-00001', 'محمد حنيف', 'محمد', 'حنيف', 'فرد', 'منطقة الرياض', 'الرياض', '0550002222', 'مستفيد من التشجير الحضري', TRUE, 'active', ?, ?)`, [t, t]);
  await run(`INSERT INTO partners (id, organization_id, partner_org_id, name, type, status, notes) VALUES ('prt_01', 'org_client', 'org_partner', 'جامعة شقراء', 'education', 'active', 'دعم بحثي وتطوع طلابي')`, []);

  await run(`INSERT INTO reports (id, organization_id, project_id, kind, title, status, body_json, created_by, created_at)
       VALUES ('rpt_01', 'org_client', 'prj_roads', 'impact', 'تقرير أثر أولي — الطرق الخضراء', 'in_review', ?, 'usr_pm', ?)`,
    [JSON.stringify({ trees: 3900, survival: 90, carbon_t: 62 }), t]);
  await run(`INSERT INTO sroi_studies (id, organization_id, project_id, investment_sar, social_value_sar, ratio, assumptions, status)
       VALUES ('sroi_01', 'org_client', 'prj_roads', 4200000, 9660000, 2.3, 'قيمة الظل وجودة الهواء وساعات التطوع بمعاملات معلنة.', 'draft')`);
  await run(`INSERT INTO esg_assessments (id, organization_id, environment_score, social_score, governance_score, notes, status, created_at)
       VALUES ('esg_01', 'org_client', 78, 74, 81, 'تقييم جاهزية أولي.', 'draft', ?)`, [t]);

  const news = [
    ['news_1', 'first-initiative', 'ابدأ مبادرتك الأولى', 'Start your first initiative', 'دليل إعداد المؤسسة والمشاريع والتقارير.', 'A practical guide to organisation setup, projects and reports.'],
    ['news_2', 'greener-future', 'خطّط لمستقبل أكثر خضرة', 'Plan a greener future', 'مكتبة النباتات ومرشح الأنواع وحاسبة التشجير.', 'Plant library, species selector and planting calculator.'],
    ['news_3', 'data-access', 'ضوابط الوصول للبيانات', 'Data access controls', 'عضوية المؤسسة وصلاحيات الأدوار وإدارة الجلسات.', 'Organisation membership, role permissions and session control.']
  ];
  for (const n of news) {
    await run(`INSERT INTO news_items (id, slug, title_ar, title_en, body_ar, body_en, published_at) VALUES (?, ?, ?, ?, ?, ?, ?)`, [...n, t]);
  }
  const services = [
    ['svc_sroi', 'دراسة SROI متكاملة', 'End-to-end SROI Study', 'إعداد دراسة العائد الاجتماعي على الاستثمار من التخطيط إلى التقرير المعتمد.', 'Full SROI study from planning to an approved report.', 45000, 'sroi'],
    ['svc_esg', 'تقييم جاهزية ESG', 'ESG Readiness Assessment', 'تقييم أولي لجاهزية المنظمة لإعداد تقرير استدامة.', '', 20000, 'esg'],
    ['svc_train', 'برنامج تدريبي: أساسيات قياس الأثر', 'Training: Impact Measurement Fundamentals', '', '', 3500, 'training']
  ];
  for (const s of services) {
    await run(`INSERT INTO service_catalog (id, name_ar, name_en, summary_ar, summary_en, price_sar, category) VALUES (?, ?, ?, ?, ?, ?, ?)`, s);
  }

  await run(`INSERT INTO notifications (id, user_id, title, body, link, created_at) VALUES (?, 'usr_client', 'عرض جديد على منافسة الشتلات', 'قدّمت مشاتل نجد عرضاً بقيمة 398,000 ر.س', '/app/tenders/tnd_seed', ?)`, [id('ntf'), t]);
  await run(`INSERT INTO notifications (id, user_id, title, body, link, created_at) VALUES (?, 'usr_super', 'مزوّد بانتظار التحقق', 'محطة الري الشمسية بانتظار مراجعة السجل التجاري', '/admin/providers', ?)`, [id('ntf'), t]);
  await run(`INSERT INTO audit_logs (id, actor_id, organization_id, action, entity, entity_id, details_json, created_at) VALUES (?, 'usr_client', 'org_client', 'tender.posted', 'tender', 'tnd_seed', '{}', ?)`, [id('aud'), t]);
  await run(`INSERT INTO settings (key, value) VALUES ('platform_name', 'GreenImpact'), ('support_email', 'info@greenimpact.sa'), ('mfa_required_for_admin', '0')`);

  await ensureDemoExtras();
  await ensureSampleData();
  console.log('Seed complete.');
  console.log('Super admin: alsubaie1419@gmail.com / Subaie@2030');
}

export async function ensureDemoExtras() {
  const t = now();
  if (!await one(`SELECT id FROM contracts WHERE id = 'ctr_seed'`)) {
    await run(`INSERT INTO contracts (id, tender_id, project_id, organization_id, provider_id, title, value_sar, status, agreement_text, starts_at, ends_at, created_at)
         VALUES ('ctr_seed', 'tnd_seed', 'prj_roads', 'org_client', 'prv_nursery', 'اتفاقية توريد الشتلات الوطنية', 398000, 'active',
         'مسودة اتفاقية خدمة. المنصة ليست طرفاً في التعاقد بين الجهة والمزوّد.', '2026-12-01', '2027-04-01', ?)`, [t]);
    await run(`UPDATE tenders SET status = 'awarded', awarded_bid_id = 'bid_seed_1' WHERE id = 'tnd_seed'`);
    await run(`UPDATE bids SET status = 'awarded' WHERE id = 'bid_seed_1'`);
  }
  if (!await one(`SELECT id FROM milestones WHERE id = 'ms_n1'`)) {
    await run(`INSERT INTO milestones (id, project_id, contract_id, title_ar, title_en, due_date, amount_sar, status, gate, sort_order)
         VALUES ('ms_n1', 'prj_roads', 'ctr_seed', 'توريد الدفعة الأولى من الشتلات', 'First seedling batch', '2026-12-20', 180000, 'submitted', 'batch-1', 11)`);
    await run(`INSERT INTO milestones (id, project_id, contract_id, title_ar, title_en, due_date, amount_sar, status, gate, sort_order)
         VALUES ('ms_n2', 'prj_roads', 'ctr_seed', 'استبدال الشتلات التالفة', 'Replace failed seedlings', '2027-02-15', 218000, 'pending', 'batch-2', 12)`);
  }
  if (!await one(`SELECT id FROM invoices WHERE number = 'INV-2026-002'`)) {
    await run(`INSERT INTO invoices (id, organization_id, provider_id, contract_id, milestone_id, number, kind, amount_sar, status, issued_at)
         VALUES ('inv_seed_2', 'org_client', 'prv_nursery', 'ctr_seed', 'ms_n1', 'INV-2026-002', 'milestone', 180000, 'issued', ?)`, [t]);
  }
  if (!await one(`SELECT id FROM objections WHERE id = 'obj_01'`)) {
    await run(`INSERT INTO objections (id, contract_id, milestone_id, raised_by, reason, status, created_at)
         VALUES ('obj_01', 'ctr_seed', 'ms_n1', 'usr_client', 'نسبة الشتلات غير المطابقة للمواصفات أعلى من الحد المتفق عليه.', 'open', ?)`, [t]);
  }
  if (!await one(`SELECT id FROM notifications WHERE user_id = 'usr_provider' LIMIT 1`)) {
    await run(`INSERT INTO notifications (id, user_id, title, body, link, created_at) VALUES (?, 'usr_provider', 'معلم بانتظار المراجعة', 'سُلّمت الدفعة الأولى من الشتلات وبانتظار قبول الجهة.', '/provider/contracts/ctr_seed', ?)`, [id('ntf'), t]);
  }
  if (!await one(`SELECT id FROM notifications WHERE user_id = 'usr_vol' LIMIT 1`)) {
    await run(`INSERT INTO notifications (id, user_id, title, body, link, created_at) VALUES (?, 'usr_vol', 'ساعات بانتظار الاعتماد', 'سُجّلت 8 ساعات في يوم الزراعة المجتمعي.', '/volunteer/hours', ?)`, [id('ntf'), t]);
  }
  if (!await one(`SELECT id FROM reports WHERE id = 'rpt_02'`)) {
    await run(`INSERT INTO reports (id, organization_id, project_id, kind, title, status, body_json, created_by, created_at, approved_at)
         VALUES ('rpt_02', 'org_client', 'prj_roads', 'impact', 'تقرير أثر معتمد — الطرق الخضراء', 'approved', ?, 'usr_client', ?, ?)`,
      [JSON.stringify({ trees: 3900, survival: 90, carbon_t: 62, water_m3: 1840 }), t, t]);
  }
}

export async function ensureSampleData() {
  const t = now();
  const insertOrg = async (row) => {
    if (await one('SELECT id FROM organizations WHERE id = ?', [row[0]])) return;
    await run(`INSERT INTO organizations (id, name_ar, name_en, type, cr_number, city, region_id, email, status, plan_id, trial_ends_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?)`, [...row, '2027-01-31T00:00:00.000Z', t]);
    await run(`INSERT INTO subscriptions (id, organization_id, plan_id, status, starts_at, ends_at) VALUES (?, ?, ?, 'active', ?, ?)`,
      [id('sub'), row[0], row[8], t, '2027-12-31T00:00:00.000Z']);
  };
  await insertOrg(['org_riyadh', 'جمعية الرياض الخضراء', 'Riyadh Green Society', 'nonprofit', '1010007788', 'الرياض', 'reg_ruh', 'riyadh@greenimpact.sa', 'plan_pro']);
  await insertOrg(['org_water', 'شركة مياه الواحة', 'Oasis Water Company', 'company', '2050008899', 'الدمام', 'reg_eas', 'oasis@greenimpact.sa', 'plan_basic']);
  await insertOrg(['org_school', 'مدارس الأفق', 'Horizon Schools', 'partner', '1010009900', 'المزاحمية', 'reg_ruh', 'school@greenimpact.sa', 'plan_basic']);

  const insertProvider = async (p, sectors, region) => {
    if (await one('SELECT id FROM providers WHERE id = ?', [p[0]])) return;
    await run(`INSERT INTO providers (id, organization_id, name_ar, name_en, cr_number, city, email, phone, bio_ar, bio_en, verification_status, verified_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [p[0], p[1], p[2], p[3], p[4], p[5], p[6], p[7], p[9], p[10], p[8], p[8] === 'verified' ? t : null, t]);
    for (const sid of sectors) await run('INSERT OR IGNORE INTO provider_sectors (provider_id, sector_id) VALUES (?, ?)', [p[0], sid]);
    await run('INSERT OR IGNORE INTO provider_regions (provider_id, region_id) VALUES (?, ?)', [p[0], region]);
    await run(`INSERT INTO provider_licenses (id, provider_id, title, license_no, expires_at, status) VALUES (?, ?, ?, ?, ?, ?)`,
      [id('lic'), p[0], 'سجل تجاري', p[4], '2028-12-31', p[8] === 'verified' ? 'verified' : 'submitted']);
  };
  await insertProvider(
    ['prv_water', 'org_water', 'تقنيات الري الذكي', 'Smart Irrigation Tech', '2050555011', 'الدمام', 'water@greenimpact.sa', '0551112266', 'verified', 'حلول ري ومعالجة مياه للمواقع الحضرية.', 'Irrigation and water-reuse systems for urban sites.'],
    ['sec_wat', 'sec_cli'], 'reg_eas'
  );
  await insertProvider(
    ['prv_waste', 'org_client', 'تدوير نجد', 'Najd Recycling', '1010555012', 'الرياض', 'recycle@greenimpact.sa', '0551112277', 'verified', 'فرز وتدوير وتشغيل حملات نظافة.', 'Sorting, recycling and cleanup campaigns.'],
    ['sec_was', 'sec_com'], 'reg_ruh'
  );
  await insertProvider(
    ['prv_survey', null, 'مساحة الواحة', 'Oasis Surveying', '1010555013', 'الرياض', 'survey@greenimpact.sa', '0551112288', 'pending', 'رفع مساحي ومتابعة ميدانية.', 'Site survey and field monitoring.'],
    ['sec_roa', 'sec_aff'], 'reg_ruh'
  );

  const insertUser = async (u) => {
    if (await one('SELECT id FROM users WHERE id = ? OR email = ?', [u[0], u[1]])) return;
    await run(`INSERT INTO users (id, email, password_hash, first_name, last_name, phone, role, organization_id, provider_id, locale, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'ar', 'active', ?)`,
      [u[0], u[1], hashPassword(u[2]), u[3], u[4], '+966501099902', u[5], u[6], u[7], t]);
    if (u[6]) {
      await run(`INSERT INTO memberships (id, user_id, organization_id, role, permissions_json, status) VALUES (?, ?, ?, ?, ?, 'active')`,
        [id('mem'), u[0], u[6], u[5], JSON.stringify(['*'])]);
    }
  };
  await insertUser(['usr_riyadh', 'riyadh@greenimpact.sa', 'Riyadh@2030', 'هند', 'القحطاني', 'org_admin', 'org_riyadh', null]);
  await insertUser(['usr_water', 'oasis@greenimpact.sa', 'Oasis@2030', 'مازن', 'الغامدي', 'org_admin', 'org_water', null]);
  await insertUser(['usr_land', 'landscape@greenimpact.sa', 'Landscape@2030', 'بندر', 'العتيبي', 'provider', 'org_client', 'prv_land']);
  await insertUser(['usr_irrig', 'water@greenimpact.sa', 'Water@2030', 'ياسر', 'الشهري', 'provider', 'org_water', 'prv_water']);
  await insertUser(['usr_recycle', 'recycle@greenimpact.sa', 'Recycle@2030', 'لمى', 'الزهراني', 'provider', 'org_client', 'prv_waste']);

  const insertProject = async (p, sectors) => {
    if (await one('SELECT id FROM projects WHERE id = ?', [p.id])) return;
    await run(`INSERT INTO projects (id, organization_id, code, name_ar, name_en, summary_ar, summary_en, status, budget_sar, start_date, end_date, region_id, city, goals_json, created_by, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [p.id, p.org, p.code, p.ar, p.en, p.sar, p.sen, p.status, p.budget, p.start, p.end, p.region, p.city, JSON.stringify(p.goals), p.by, t]);
    for (const sid of sectors) await run('INSERT OR IGNORE INTO project_sectors (project_id, sector_id) VALUES (?, ?)', [p.id, sid]);
  };
  await insertProject({
    id: 'prj_park', org: 'org_client', code: 'MZ-PARK', ar: 'حديقة المزاحمية المجتمعية', en: 'Al-Muzahimiyah Community Park',
    sar: 'تشجير حديقة حي وحدائق ظل وممرات مشاة.', sen: 'Shade trees, walking paths and a neighbourhood park.',
    status: 'active', budget: 860000, start: '2026-03-01', end: '2027-09-01', region: 'reg_ruh', city: 'المزاحمية',
    goals: ['1,200 trees', 'Community volunteer days', 'Shade coverage'], by: 'usr_client'
  }, ['sec_aff', 'sec_com']);
  await insertProject({
    id: 'prj_oasis', org: 'org_riyadh', code: 'RY-OAS', ar: 'واحة الأحياء — شمال الرياض', en: 'Neighbourhood Oasis — North Riyadh',
    sar: 'زراعة 4,500 شجرة ظل في ثلاثة أحياء سكنية.', sen: 'Plant 4,500 shade trees across three residential districts.',
    status: 'active', budget: 1750000, start: '2026-02-01', end: '2028-02-01', region: 'reg_ruh', city: 'الرياض',
    goals: ['4,500 trees', '80% survival', 'School partnerships'], by: 'usr_riyadh'
  }, ['sec_aff', 'sec_com']);
  await insertProject({
    id: 'prj_reuse', org: 'org_water', code: 'EA-WAT', ar: 'إعادة استخدام المياه المعالجة', en: 'Treated water reuse',
    sar: 'شبكة ري بالمياه المعالجة لأحزمة التشجير في الدمام.', sen: 'Treated-water irrigation for Dammam planting belts.',
    status: 'active', budget: 2400000, start: '2026-04-01', end: '2027-12-01', region: 'reg_eas', city: 'الدمام',
    goals: ['70% reuse', 'Irrigation efficiency 75%'], by: 'usr_water'
  }, ['sec_wat', 'sec_cli']);
  await insertProject({
    id: 'prj_campus', org: 'org_client', code: 'SH-CAM', ar: 'الحرم الأخضر — جامعة شقراء', en: 'Green Campus — Shaqra University',
    sar: 'تشجير الحرم وتدريب طلابي على قياس الأثر.', sen: 'Campus planting and student training on impact measurement.',
    status: 'active', budget: 540000, start: '2026-09-01', end: '2027-06-01', region: 'reg_ruh', city: 'شقراء',
    goals: ['800 trees', '120 student volunteers'], by: 'usr_pm'
  }, ['sec_aff', 'sec_com']);

  const addActivity = async (idValue, projectId, ar, en, status = 'in_progress') => {
    if (await one('SELECT id FROM activities WHERE id = ?', [idValue])) return;
    await run(`INSERT INTO activities (id, project_id, name_ar, name_en, status, start_date, end_date, owner_id) VALUES (?, ?, ?, ?, ?, '2026-03-01', '2027-03-01', 'usr_pm')`,
      [idValue, projectId, ar, en, status]);
  };
  await addActivity('act_park_1', 'prj_park', 'تجهيز الموقع', 'Site preparation');
  await addActivity('act_park_2', 'prj_park', 'زراعة الظل', 'Shade planting', 'planned');
  await addActivity('act_oas_1', 'prj_oasis', 'مسح الأحياء', 'District survey', 'completed');
  await addActivity('act_oas_2', 'prj_oasis', 'زراعة الرصيف', 'Street planting');
  await addActivity('act_wat_1', 'prj_reuse', 'تمديد الشبكة', 'Network installation');
  await addActivity('act_cam_1', 'prj_campus', 'تدريب الطلاب', 'Student training', 'planned');

  const addTask = async (idValue, projectId, activityId, title, status, assignee, due) => {
    if (await one('SELECT id FROM tasks WHERE id = ?', [idValue])) return;
    await run(`INSERT INTO tasks (id, project_id, activity_id, title, status, assignee_id, due_date, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [idValue, projectId, activityId, title, status, assignee, due, t]);
  };
  await addTask('tsk_park_1', 'prj_park', 'act_park_1', 'اعتماد مخطط الممرات', 'open', 'usr_pm', '2026-12-30');
  await addTask('tsk_park_2', 'prj_park', 'act_park_2', 'تأكيد جدول يوم الزراعة المجتمعي', 'in_progress', 'usr_client', '2027-01-08');
  await addTask('tsk_oas_1', 'prj_oasis', 'act_oas_2', 'توريد شتلات السدر للحي الأول', 'open', 'usr_riyadh', '2027-01-12');
  await addTask('tsk_wat_1', 'prj_reuse', 'act_wat_1', 'فحص ضغط خط المياه المعالجة', 'open', 'usr_water', '2027-01-05');
  await addTask('tsk_cam_1', 'prj_campus', 'act_cam_1', 'إعداد قائمة المتطوعين الطلاب', 'open', 'usr_pm', '2027-01-18');

  const addPlanting = async (idValue, projectId, plantId, planned, planted, surviving, habitat, notes) => {
    if (await one('SELECT id FROM planting_lines WHERE id = ?', [idValue])) return;
    await run(`INSERT INTO planting_lines (id, project_id, plant_id, planned_qty, planted_qty, surviving_qty, habitat, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [idValue, projectId, plantId, planned, planted, surviving, habitat, notes]);
  };
  await addPlanting('pln_park_1', 'prj_park', 'plt_03', 500, 220, 205, 'urban', 'سدر للظل');
  await addPlanting('pln_park_2', 'prj_park', 'plt_10', 400, 160, 148, 'urban', 'غاف للحديقة');
  await addPlanting('pln_park_3', 'prj_park', 'plt_12', 300, 90, 82, 'urban', 'نيم للممرات');
  await addPlanting('pln_oas_1', 'prj_oasis', 'plt_03', 2000, 740, 690, 'urban', 'سدر الأحياء');
  await addPlanting('pln_oas_2', 'prj_oasis', 'plt_04', 1500, 510, 470, 'greenbelt', 'أثل للمصدات');
  await addPlanting('pln_oas_3', 'prj_oasis', 'plt_10', 1000, 280, 255, 'urban', 'غاف');
  await addPlanting('pln_wat_1', 'prj_reuse', 'plt_04', 1800, 400, 372, 'greenbelt', 'أحزمة ري بالمياه المعالجة');
  await addPlanting('pln_cam_1', 'prj_campus', 'plt_03', 400, 120, 112, 'urban', 'سدر الحرم');
  await addPlanting('pln_cam_2', 'prj_campus', 'plt_09', 400, 80, 74, 'wadi', 'بان تعليمي');

  const addIndicator = async (idValue, projectId, indicatorId, target, current) => {
    if (await one('SELECT id FROM project_indicators WHERE id = ?', [idValue])) return;
    await run(`INSERT INTO project_indicators (id, project_id, indicator_id, baseline, target, current_value) VALUES (?, ?, ?, 0, ?, ?)`,
      [idValue, projectId, indicatorId, target, current]);
  };
  await addIndicator('pi_park_1', 'prj_park', 'ind_01', 1200, 470);
  await addIndicator('pi_park_2', 'prj_park', 'ind_21', 800, 146);
  await addIndicator('pi_oas_1', 'prj_oasis', 'ind_01', 4500, 1530);
  await addIndicator('pi_oas_2', 'prj_oasis', 'ind_02', 80, 92);
  await addIndicator('pi_wat_1', 'prj_reuse', 'ind_07', 70, 28);
  await addIndicator('pi_wat_2', 'prj_reuse', 'ind_09', 75, 61);
  await addIndicator('pi_cam_1', 'prj_campus', 'ind_01', 800, 200);
  await addIndicator('pi_cam_2', 'prj_campus', 'ind_19', 100, 42);

  const addReading = async (idValue, pi, value, notes) => {
    if (await one('SELECT id FROM indicator_readings WHERE id = ?', [idValue])) return;
    await run(`INSERT INTO indicator_readings (id, project_indicator_id, value, recorded_at, notes, recorded_by) VALUES (?, ?, ?, ?, ?, ?)`,
      [idValue, pi, value, t, notes, 'usr_pm']);
  };
  await addReading('rd_01', 'pi_1', 3200, 'قراءة الربع الثالث');
  await addReading('rd_02', 'pi_1', 3900, 'قراءة نهاية العام');
  await addReading('rd_03', 'pi_park_1', 470, 'بعد يوم الزراعة المجتمعي');
  await addReading('rd_04', 'pi_oas_1', 1530, 'مسح الأحياء الشمالية');

  const snapshot = (name, scope, budget, city) => JSON.stringify({ project: name, scope, budget, city, frozen_at: t });
  const addTender = async (row) => {
    if (await one('SELECT id FROM tenders WHERE id = ?', [row.id])) return;
    await run(`INSERT INTO tenders (id, project_id, organization_id, title_ar, title_en, sector_id, region_id, budget_sar, deadline, visibility, status, snapshot_json, awarded_bid_id, created_by, created_at, posted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [row.id, row.project, row.org, row.ar, row.en, row.sector, row.region, row.budget, row.deadline, row.visibility, row.status, snapshot(row.en, row.scope, row.budget, row.city), row.award || null, row.by, t, t]);
  };
  await addTender({ id: 'tnd_park', project: 'prj_park', org: 'org_client', ar: 'زراعة حديقة المزاحمية', en: 'Community park planting', sector: 'sec_aff', region: 'reg_ruh', budget: 310000, deadline: '2027-02-10', visibility: 'public', status: 'open', scope: 'Plant 1,200 shade trees and irrigation points', city: 'Al-Muzahimiyah', by: 'usr_client' });
  await addTender({ id: 'tnd_oasis', project: 'prj_oasis', org: 'org_riyadh', ar: 'تشجير أحياء شمال الرياض', en: 'North Riyadh street planting', sector: 'sec_aff', region: 'reg_ruh', budget: 920000, deadline: '2027-02-18', visibility: 'public', status: 'open', scope: 'Supply and plant 4,500 shade trees', city: 'Riyadh', by: 'usr_riyadh' });
  await addTender({ id: 'tnd_reuse', project: 'prj_reuse', org: 'org_water', ar: 'شبكة ري بالمياه المعالجة', en: 'Treated-water irrigation network', sector: 'sec_wat', region: 'reg_eas', budget: 1280000, deadline: '2027-02-22', visibility: 'both', status: 'open', scope: 'Install treated-water irrigation for planting belts', city: 'Dammam', by: 'usr_water' });
  await addTender({ id: 'tnd_campus', project: 'prj_campus', org: 'org_client', ar: 'تشجير حرم جامعة شقراء', en: 'Shaqra campus planting', sector: 'sec_aff', region: 'reg_ruh', budget: 240000, deadline: '2027-01-28', visibility: 'public', status: 'open', scope: 'Plant 800 trees and deliver student training', city: 'Shaqra', by: 'usr_pm' });
  await addTender({ id: 'tnd_waste', project: 'prj_campus', org: 'org_client', ar: 'فرز النفايات في الحرم', en: 'Campus waste sorting', sector: 'sec_was', region: 'reg_ruh', budget: 95000, deadline: '2027-01-30', visibility: 'public', status: 'open', scope: 'Install sorting stations and a student campaign', city: 'Shaqra', by: 'usr_client' });

  const addBid = async (idValue, tenderId, providerId, amount, days, method, status = 'submitted') => {
    if (await one('SELECT id FROM bids WHERE id = ?', [idValue])) return;
    await run(`INSERT INTO bids (id, tender_id, provider_id, amount_sar, duration_days, methodology, status, submitted_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [idValue, tenderId, providerId, amount, days, method, status, t]);
  };
  await addBid('bid_plant_1', 'tnd_plant', 'prv_land', 945000, 75, 'حفر وزراعة مع ضمان بقاء 85% حتى الشهر 18.');
  await addBid('bid_plant_2', 'tnd_plant', 'prv_nursery', 968000, 80, 'زراعة على دفعات مع ري مؤقت حتى استقرار الجذور.');
  await addBid('bid_park_1', 'tnd_park', 'prv_land', 298000, 40, 'زراعة الحديقة مع ممرات وتغطية تربة.');
  await addBid('bid_park_2', 'tnd_park', 'prv_nursery', 305000, 35, 'توريد وزراعة السدر والغاف.');
  await addBid('bid_oas_1', 'tnd_oasis', 'prv_nursery', 888000, 90, 'زراعة الأحياء على ثلاث مراحل.');
  await addBid('bid_reuse_1', 'tnd_reuse', 'prv_water', 1210000, 70, 'شبكة ري بالمياه المعالجة مع عدادات.');
  await addBid('bid_cam_1', 'tnd_campus', 'prv_nursery', 228000, 30, 'زراعة الحرم مع ورشة طلابية.');
  await addBid('bid_waste_1', 'tnd_waste', 'prv_waste', 89000, 25, 'محطات فرز وحملة توعية لمدة فصل دراسي.');

  if (!await one(`SELECT id FROM tender_interests WHERE id = 'int_01'`)) {
    await run(`INSERT INTO tender_interests (id, tender_id, org_name, contact_name, email, phone, experience, status, created_at)
         VALUES ('int_01', 'tnd_plant', 'مؤسسة الواحة للمقاولات', 'ناصر الدوسري', 'nasser@wahacontract.sa', '0553332211', 'تنفيذ ثلاثة مشاريع تشجير طرق.', 'new', ?)`, [t]);
    await run(`INSERT INTO tender_interests (id, tender_id, org_name, contact_name, email, phone, experience, status, created_at)
         VALUES ('int_02', 'tnd_oasis', 'حدائق العاصمة', 'سارة المطيري', 'sara@capitalgardens.sa', '0553332222', 'تشجير أحياء شمال الرياض.', 'new', ?)`, [t]);
    await run(`INSERT INTO tender_interests (id, tender_id, org_name, contact_name, email, phone, experience, status, created_at)
         VALUES ('int_03', 'tnd_reuse', 'تقنيات الري الذكي', 'ياسر الشهري', 'water@greenimpact.sa', '0551112266', 'شبكات ري بالمياه المعالجة.', 'invited', ?)`, [t]);
  }

  if (!await one(`SELECT id FROM contracts WHERE id = 'ctr_park'`)) {
    await run(`INSERT INTO contracts (id, tender_id, project_id, organization_id, provider_id, title, value_sar, status, agreement_text, starts_at, ends_at, created_at)
         VALUES ('ctr_park', 'tnd_park', 'prj_park', 'org_client', 'prv_land', 'مسودة اتفاقية حديقة المزاحمية', 298000, 'draft',
         'مسودة اتفاقية خدمة. المنصة ليست طرفاً في التعاقد.', '2027-02-15', '2027-06-15', ?)`, [t]);
  }

  const addEvidence = async (idValue, org, project, contract, milestone, title, kind, notes, lat, lng, by) => {
    if (await one('SELECT id FROM evidence WHERE id = ?', [idValue])) return;
    await run(`INSERT INTO evidence (id, organization_id, project_id, contract_id, milestone_id, title, kind, notes, lat, lng, submitted_by, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [idValue, org, project, contract, milestone, title, kind, notes, lat, lng, by, t]);
  };
  await addEvidence('evd_02', 'org_client', 'prj_roads', 'ctr_seed', 'ms_n1', 'محضر استلام الدفعة الأولى', 'report', 'فحص عينة 200 شتلة.', 24.471, 46.272, 'usr_provider');
  await addEvidence('evd_03', 'org_client', 'prj_park', null, null, 'صور موقع الحديقة قبل الزراعة', 'photo', 'الموقع جاهز للممرات.', 24.482, 46.291, 'usr_pm');
  await addEvidence('evd_04', 'org_riyadh', 'prj_oasis', null, null, 'إحداثيات الحي الأول', 'coordinate', 'نقاط الزراعة المعتمدة.', 24.812, 46.641, 'usr_riyadh');
  await addEvidence('evd_05', 'org_water', 'prj_reuse', null, null, 'تقرير جودة المياه المعالجة', 'test', 'العينة ضمن حدود الري.', 26.421, 50.088, 'usr_water');

  if (!await one(`SELECT id FROM objections WHERE id = 'obj_02'`)) {
    await run(`INSERT INTO objections (id, contract_id, milestone_id, raised_by, reason, status, ruling, created_at)
         VALUES ('obj_02', 'ctr_irr', 'ms_02', 'usr_land', 'تأخر توصيل نقاط الكهرباء لمحطات الري.', 'mediated', 'يُمدد الجدول عشرة أيام دون أثر مالي، والقرار غير ملزم.', ?)`, [t]);
  }

  const addInvoice = async (idValue, org, provider, contract, milestone, number, kind, amount, status, paid) => {
    if (await one('SELECT id FROM invoices WHERE id = ? OR number = ?', [idValue, number])) return;
    await run(`INSERT INTO invoices (id, organization_id, provider_id, contract_id, milestone_id, number, kind, amount_sar, status, issued_at, paid_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [idValue, org, provider, contract, milestone, number, kind, amount, status, t, paid ? t : null]);
  };
  await addInvoice('inv_003', 'org_client', 'prv_land', 'ctr_irr', 'ms_02', 'INV-2026-003', 'milestone', 350000, 'issued', false);
  await addInvoice('inv_004', 'org_riyadh', null, null, null, 'INV-PLAN-RY-001', 'plan', 36000, 'paid', true);
  await addInvoice('inv_005', 'org_water', 'prv_water', null, null, 'INV-2026-014', 'service', 18000, 'issued', false);
  await addInvoice('inv_006', 'org_client', 'prv_nursery', 'ctr_seed', 'ms_n2', 'INV-2026-004', 'milestone', 218000, 'issued', false);

  const addVolunteer = async (idValue, org, userId, name, email, phone, skills, hours) => {
    if (await one('SELECT id FROM volunteers WHERE id = ?', [idValue])) return;
    await run(`INSERT INTO volunteers (id, organization_id, user_id, name, email, phone, skills, status, hours_total) VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?)`,
      [idValue, org, userId, name, email, phone, skills, hours]);
  };
  await addVolunteer('vol_02', 'org_client', null, 'عبدالله الشمري', 'abdullah.v@example.sa', '0550001112', 'ري وصيانة', 16);
  await addVolunteer('vol_03', 'org_client', null, 'نوف الحربي', 'nouf.v@example.sa', '0550001113', 'توعية مدرسية', 12);
  await addVolunteer('vol_04', 'org_client', null, 'سلمان الدوسري', 'salman.v@example.sa', '0550001114', 'زراعة ميدانية', 20);
  await addVolunteer('vol_05', 'org_riyadh', null, 'مها العتيبي', 'maha.v@example.sa', '0550001115', 'تنسيق متطوعين', 9);
  await addVolunteer('vol_06', 'org_client', null, 'فيصل القحطاني', 'faisal.v@example.sa', '0550001116', 'توثيق ميداني', 6);

  const addLog = async (idValue, volunteerId, projectId, hours, activity, verified) => {
    if (await one('SELECT id FROM volunteer_logs WHERE id = ?', [idValue])) return;
    await run(`INSERT INTO volunteer_logs (id, volunteer_id, project_id, hours, activity, logged_at, verified) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [idValue, volunteerId, projectId, hours, activity, t, Boolean(verified)]);
  };
  await addLog('vl_02', 'vol_01', 'prj_park', 4, 'توعية أسر الحي', 0);
  await addLog('vl_03', 'vol_01', 'prj_campus', 6, 'مرافقة طلاب الجامعة', 1);
  await addLog('vl_04', 'vol_02', 'prj_roads', 8, 'متابعة نقاط الري', 1);
  await addLog('vl_05', 'vol_03', 'prj_park', 5, 'ورشة مدرسية', 0);
  await addLog('vl_06', 'vol_04', 'prj_roads', 10, 'زراعة الدفعة الثانية', 1);
  await addLog('vl_07', 'vol_05', 'prj_oasis', 9, 'تنظيم يوم الحي', 1);
  await addLog('vl_08', 'vol_06', 'prj_campus', 6, 'تصوير مواقع الزراعة', 0);
  await run(`UPDATE volunteers SET hours_total = 34 WHERE id = 'vol_01' AND hours_total < 34`);

  const addBen = async (idValue, org, name, category, city, phone, notes, consent) => {
    if (await one('SELECT id FROM beneficiaries WHERE id = ?', [idValue])) return;
    await run(`INSERT INTO beneficiaries (id, organization_id, name, category, city, phone, notes, consent, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [idValue, org, name, category, city, phone, notes, Boolean(consent), t]);
  };
  await addBen('ben_02', 'org_client', 'طلاب مجمع النهضة', 'طلاب', 'المزاحمية', '0550002223', 'مستفيدون من الظل والممرات الآمنة', 1);
  await addBen('ben_03', 'org_client', 'رواد حديقة الحي', 'مجتمع', 'المزاحمية', '0550002224', 'مستخدمو الحديقة بعد الزراعة', 1);
  await addBen('ben_04', 'org_client', 'أسر مخطط الياسمين', 'أسرة', 'المزاحمية', '0550002225', 'بانتظار استكمال الموافقة', 0);
  await addBen('ben_05', 'org_client', 'متدربو جامعة شقراء', 'متدربون', 'شقراء', '0550002226', 'طلاب قياس الأثر', 1);
  await addBen('ben_06', 'org_riyadh', 'سكان حي الياسمين', 'أسرة', 'الرياض', '0550002227', 'مستفيدون من تشجير الرصيف', 1);
  await addBen('ben_07', 'org_water', 'مزارعو الحزام الشرقي', 'مزارعون', 'الدمام', '0550002228', 'مستفيدون من المياه المعالجة', 1);

  const addPartner = async (idValue, org, partnerOrg, name, type, notes) => {
    if (await one('SELECT id FROM partners WHERE id = ?', [idValue])) return;
    await run(`INSERT INTO partners (id, organization_id, partner_org_id, name, type, status, notes) VALUES (?, ?, ?, ?, ?, 'active', ?)`,
      [idValue, org, partnerOrg, name, type, notes]);
  };
  await addPartner('prt_02', 'org_client', 'org_school', 'مدارس الأفق', 'education', 'حملات توعية وزراعة طلابية');
  await addPartner('prt_03', 'org_client', 'org_gov', 'محافظة المزاحمية', 'government', 'تسهيل المواقع والتصاريح');
  await addPartner('prt_04', 'org_riyadh', 'org_partner', 'جامعة شقراء', 'education', 'بحث ميداني وتطوع');
  await addPartner('prt_05', 'org_water', null, 'أمانة المنطقة الشرقية', 'government', 'تشغيل شبكة المياه المعالجة');

  const addReport = async (idValue, org, project, kind, title, status, body, by, approved) => {
    if (await one('SELECT id FROM reports WHERE id = ?', [idValue])) return;
    await run(`INSERT INTO reports (id, organization_id, project_id, kind, title, status, body_json, created_by, created_at, approved_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [idValue, org, project, kind, title, status, JSON.stringify(body), by, t, approved ? t : null]);
  };
  await addReport('rpt_03', 'org_client', 'prj_park', 'impact', 'مسودة أثر حديقة المزاحمية', 'draft', { trees: 470, volunteers: 146 }, 'usr_pm', false);
  await addReport('rpt_04', 'org_client', 'prj_roads', 'sroi', 'تقرير العائد الاجتماعي — الطرق الخضراء', 'approved', { ratio: 2.3, social_value_sar: 9660000 }, 'usr_client', true);
  await addReport('rpt_05', 'org_riyadh', 'prj_oasis', 'impact', 'تقرير أثر واحة الأحياء', 'approved', { trees: 1530, survival: 92 }, 'usr_riyadh', true);
  await addReport('rpt_06', 'org_water', 'prj_reuse', 'esg', 'جاهزية ESG لشركة مياه الواحة', 'in_review', { environment: 81, social: 70, governance: 76 }, 'usr_water', false);
  await addReport('rpt_07', 'org_client', 'prj_campus', 'impact', 'تقرير الحرم الأخضر', 'draft', { trees: 200, students: 48 }, 'usr_pm', false);

  if (!await one(`SELECT id FROM sroi_studies WHERE id = 'sroi_02'`)) {
    await run(`INSERT INTO sroi_studies (id, organization_id, project_id, investment_sar, social_value_sar, ratio, assumptions, status)
         VALUES ('sroi_02', 'org_riyadh', 'prj_oasis', 1750000, 3675000, 2.1, 'قيمة الظل وجودة الهواء والمشاركة المجتمعية.', 'draft')`);
    await run(`INSERT INTO sroi_studies (id, organization_id, project_id, investment_sar, social_value_sar, ratio, assumptions, status)
         VALUES ('sroi_03', 'org_client', 'prj_park', 860000, 1548000, 1.8, 'استخدام الحديقة وساعات التطوع.', 'draft')`);
  }
  if (!await one(`SELECT id FROM esg_assessments WHERE id = 'esg_02'`)) {
    await run(`INSERT INTO esg_assessments (id, organization_id, environment_score, social_score, governance_score, notes, status, created_at)
         VALUES ('esg_02', 'org_riyadh', 80, 77, 74, 'تقييم واحة الأحياء.', 'draft', ?)`, [t]);
    await run(`INSERT INTO esg_assessments (id, organization_id, environment_score, social_score, governance_score, notes, status, created_at)
         VALUES ('esg_03', 'org_water', 84, 71, 79, 'تقييم إعادة استخدام المياه.', 'in_review', ?)`, [t]);
  }

  const addInbox = async (idValue, kind, name, org, email, phone, subject, message, status) => {
    if (await one('SELECT id FROM inbox_items WHERE id = ?', [idValue])) return;
    await run(`INSERT INTO inbox_items (id, kind, name, organization, email, phone, subject, message, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [idValue, kind, name, org, email, phone, subject, message, status, t]);
  };
  await addInbox('inb_01', 'demo', 'خالد المنصور', 'جمعية البر بالدرعية', 'khalid@example.sa', '0554441001', 'طلب عرض توضيحي', 'نرغب بعرض للمنصة قبل إطلاق مشروع تشجير وادٍ.', 'new');
  await addInbox('inb_02', 'contact', 'منى السالم', 'مدارس الأفق', 'mona@example.sa', '0554441002', 'استفسار عن الباقات', 'هل تشمل الباقة الاحترافية تدريب الفريق؟', 'new');
  await addInbox('inb_03', 'complaint', 'فهد العتيبي', 'مقاول فرد', 'fahad@example.sa', '0554441003', 'تأخر دعوة منافسة', 'لم يصل رابط الدعوة الخاصة خلال يومين.', 'new');
  await addInbox('inb_04', 'participation', 'ريم الحربي', 'جامعة شقراء', 'reem@example.sa', '0554441004', 'مشاركة طلابية', 'نقترح يوماً تطوعياً في الحرم الأخضر.', 'closed');
  await addInbox('inb_05', 'contact', 'ياسر الشهري', 'تقنيات الري الذكي', 'yaser@example.sa', '0554441005', 'توثيق مزوّد', 'نرغب بإضافة ترخيص تشغيل محطات ري.', 'new');
  await addInbox('inb_06', 'demo', 'سلطان المالكي', 'محافظة المزاحمية', 'sultan@example.sa', '0554441006', 'لوحة الجهة الحكومية', 'نحتاج عرضاً لمؤشرات المشاريع المعتمدة.', 'closed');

  const addNews = async (idValue, slug, ar, en, bar, ben) => {
    if (await one('SELECT id FROM news_items WHERE id = ?', [idValue])) return;
    await run(`INSERT INTO news_items (id, slug, title_ar, title_en, body_ar, body_en, published_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [idValue, slug, ar, en, bar, ben, t]);
  };
  await addNews('news_4', 'volunteer-days', 'أيام الزراعة المجتمعية', 'Community planting days', 'سجّل ساعات التطوع واربطها بالمشروع والمستفيدين.', 'Log volunteer hours and link them to projects and beneficiaries.');
  await addNews('news_5', 'tender-trust', 'ضوابط المنافسة العادلة', 'Fair tender controls', 'لقطة نطاق مجمّدة وعرض واحد لكل رابط دعوة خاص.', 'A frozen scope snapshot and one bid per private invite link.');
  await addNews('news_6', 'water-reuse', 'الري بالمياه المعالجة', 'Irrigation with treated water', 'نماذج مشاريع تربط كفاءة الري بإعادة الاستخدام.', 'Project models that link irrigation efficiency with reuse.');

  const addNotice = async (idValue, userId, title, body, link, type = null, priority = 'NORMAL') => {
    const existing = await one('SELECT id FROM notifications WHERE id = ?', [idValue]);
    if (!existing) {
      await run(`INSERT INTO notifications (id, user_id, title, body, link, type, priority, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [idValue, userId, title, body, link, type, priority, t]);
      return;
    }
    await run(`UPDATE notifications SET type = COALESCE(type, ?), priority = COALESCE(NULLIF(priority, ''), ?) WHERE id = ?`,
      [type, priority, idValue]);
  };
  await addNotice('ntf_cli_2', 'usr_client', 'طلب اهتمام جديد', 'مؤسسة الواحة سجّلت اهتماماً بمنافسة الحفر والزراعة.', '/app/tenders/tnd_plant', 'TENDER_INTEREST');
  await addNotice('ntf_cli_3', 'usr_client', 'ساعات تطوع بانتظار الاعتماد', 'نوف الحربي سجّلت 5 ساعات في الورشة المدرسية.', '/app/volunteers', 'VOLUNTEER_HOURS');
  await addNotice('ntf_cli_4', 'usr_client', 'TND-2026-0001 أُغلق باب العروض في', 'قدّم إقرار تعارض المصالح إن كنت عضوًا في لجنة التقييم.', '/app/tenders/tnd_seed', 'TENDER_CLOSED', 'HIGH');
  await addNotice('ntf_cli_5', 'usr_client', 'EVD-2026-00004', 'قراءات عداد الري — ديسمبر 2026', '/app/evidence', 'EVIDENCE_SUBMITTED');
  await addNotice('ntf_cli_6', 'usr_client', 'EVD-2026-00003', 'إعادة تأهيل مضلع GIS — ديسمبر 2026', '/app/evidence', 'EVIDENCE_SUBMITTED');
  await addNotice('ntf_cli_7', 'usr_client', 'TND-2026-0002 أُغلق باب العروض في', 'راجع العروض وقدّم إقرار تعارض المصالح قبل التقييم.', '/app/tenders/tnd_plant', 'TENDER_CLOSED', 'HIGH');
  await addNotice('ntf_pm_1', 'usr_pm', 'مهمة مستحقة', 'اعتماد مخطط ممرات حديقة المزاحمية.', '/app/my-work');
  await addNotice('ntf_prv_2', 'usr_provider', 'منافسة مفتوحة', 'طُرحت منافسة زراعة حديقة المزاحمية.', '/provider/opportunities/tnd_park');
  await addNotice('ntf_land_1', 'usr_land', 'عرض قيد المقارنة', 'عرضكم على منافسة الحفر والزراعة قيد المراجعة.', '/provider/opportunities/tnd_plant');
  await addNotice('ntf_par_1', 'usr_partner', 'مشروع مشترك', 'أُضيف مشروع الحرم الأخضر إلى الشراكة.', '/partner/projects/prj_campus');
  await addNotice('ntf_ben_1', 'usr_ben', 'تحديث سجل المستفيد', 'تم توثيق الموافقة لسجل أسر حي النهضة.', '/beneficiary/records');
  await addNotice('ntf_gov_1', 'usr_gov', 'تقرير معتمد جديد', 'اعتُمد تقرير العائد الاجتماعي للطرق الخضراء.', '/government/reports');
  await addNotice('ntf_adm_2', 'usr_super', 'وارد جديد', 'وصل طلب عرض توضيحي من جمعية البر بالدرعية.', '/admin/walkthroughs');
  await addNotice('ntf_adm_3', 'usr_super', 'مزوّد بانتظار التحقق', 'مساحة الواحة بانتظار مراجعة السجل التجاري.', '/admin/providers');
  await addNotice('ntf_riy_1', 'usr_riyadh', 'عرض جديد', 'قدّمت مشاتل نجد عرضاً على منافسة شمال الرياض.', '/app/tenders/tnd_oasis');

  const addAudit = async (idValue, actor, org, action, entity, entityId) => {
    if (await one('SELECT id FROM audit_logs WHERE id = ?', [idValue])) return;
    await run(`INSERT INTO audit_logs (id, actor_id, organization_id, action, entity, entity_id, details_json, created_at) VALUES (?, ?, ?, ?, ?, ?, '{}', ?)`,
      [idValue, actor, org, action, entity, entityId, t]);
  };
  await addAudit('aud_02', 'usr_client', 'org_client', 'project.created', 'project', 'prj_park');
  await addAudit('aud_03', 'usr_riyadh', 'org_riyadh', 'tender.posted', 'tender', 'tnd_oasis');
  await addAudit('aud_04', 'usr_land', 'org_client', 'bid.submitted', 'bid', 'bid_plant_1');
  await addAudit('aud_05', 'usr_water', 'org_water', 'tender.posted', 'tender', 'tnd_reuse');
  await addAudit('aud_06', 'usr_super', 'org_platform', 'provider.pending', 'provider', 'prv_survey');
  await addAudit('aud_07', 'usr_pm', 'org_client', 'volunteer.hours', 'volunteer', 'vol_03');
  await addAudit('aud_08', 'usr_client', 'org_client', 'report.approved', 'report', 'rpt_04');
}

function inferNotificationType(link = '') {
  if (link.includes('evidence')) return 'EVIDENCE_SUBMITTED';
  if (link.includes('tender')) return 'TENDER_UPDATE';
  if (link.includes('volunteer')) return 'VOLUNTEER_HOURS';
  if (link.includes('provider')) return 'PROVIDER_REVIEW';
  if (link.includes('inbox')) return 'INBOX_ITEM';
  if (link.includes('my-work')) return 'TASK_ASSIGNED';
  if (link.includes('report')) return 'IMPACT_REPORT_APPROVED';
  return 'GENERAL';
}

export async function ensureNotificationData() {
  const rows = await many(`SELECT id, link, type, priority FROM notifications`);
  for (const row of rows) {
    if (row.type && row.priority) continue;
    await run(
      `UPDATE notifications SET type = COALESCE(NULLIF(type, ''), ?), priority = COALESCE(NULLIF(priority, ''), 'NORMAL') WHERE id = ?`,
      [inferNotificationType(row.link), row.id]
    );
  }
}

if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  await seedIfNeeded();
}
