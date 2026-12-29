import { audit, id, many, one, run } from './db.js';

const PLAN_DISPLAY = {
  plan_basic: {
    summary_ar: 'للمنظمات الصغيرة التي تبدأ رحلة قياس الأثر.',
    summary_en: 'For small organisations starting their impact measurement journey.',
    highlights_ar: 'المشاريع (5)\nالمستخدمون (10)',
    highlights_en: 'Projects (5)\nUsers (10)',
    cta_ar: 'ابدأ تجربة مجانية',
    cta_en: 'Start Free Trial',
    featured: false,
    sort_order: 1
  },
  plan_pro: {
    summary_ar: 'قياس الأثر وSROI وESG لمنظمة متوسطة.',
    summary_en: 'Impact measurement, SROI and ESG for a mid-size organisation.',
    highlights_ar: 'المشاريع (50)\nالمستخدمون (100)\nوحدة العائد الاجتماعي (SROI)\nوحدة ESG والاستدامة\nواجهة برمجية (API)',
    highlights_en: 'Projects (50)\nUsers (100)\nSROI module\nESG & sustainability module\nAPI access',
    cta_ar: 'ابدأ تجربة مجانية',
    cta_en: 'Start Free Trial',
    featured: true,
    sort_order: 2
  },
  plan_ent: {
    summary_ar: 'حدود موسّعة، تكاملات وSLA مخصص.',
    summary_en: 'Wider limits, integrations and a dedicated SLA.',
    highlights_ar: 'المشاريع (غير محدودة)\nواجهة برمجية (API)\nتقارير مخصصة',
    highlights_en: 'Projects (unlimited)\nAPI access\nCustom reports',
    cta_ar: 'اشترك الآن',
    cta_en: 'Subscribe',
    featured: false,
    sort_order: 3
  }
};

const SERVICE_DISPLAY = {
  svc_sroi: {
    summary_ar: 'إعداد دراسة العائد الاجتماعي على الاستثمار من التخطيط إلى التقرير المعتمد.',
    summary_en: 'Full SROI study from planning to an approved report.',
    category_ar: 'العائد الاجتماعي',
    category_en: 'SROI',
    sort_order: 1
  },
  svc_esg: {
    summary_ar: 'تقييم أولي لجاهزية المنظمة لإعداد تقرير استدامة.',
    summary_en: 'An initial assessment of the organisation readiness to prepare a sustainability report.',
    category_ar: 'ESG والاستدامة',
    category_en: 'ESG & sustainability',
    sort_order: 2
  },
  svc_train: {
    summary_ar: 'برنامج تدريبي لأساسيات قياس الأثر.',
    summary_en: 'A training programme on the fundamentals of impact measurement.',
    category_ar: 'تدريب',
    category_en: 'Training',
    sort_order: 3
  }
};

function text(value) {
  const next = String(value ?? '').trim();
  return next || null;
}

function numberOrNull(value) {
  if (value === '' || value === undefined || value === null) return null;
  const next = Number(value);
  return Number.isFinite(next) ? next : null;
}

function slug(value) {
  return String(value || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function billingOf(value) {
  return value === 'monthly' ? 'monthly' : 'yearly';
}

async function nextSort(table) {
  const row = await one(`SELECT COALESCE(MAX(sort_order), 0) AS n FROM ${table}`);
  return Number(row?.n || 0) + 1;
}

export async function ensureCatalogDisplay() {
  for (const [planId, fields] of Object.entries(PLAN_DISPLAY)) {
    const row = await one('SELECT id, summary_ar, highlights_ar FROM plans WHERE id = ?', [planId]);
    if (!row || row.summary_ar || row.highlights_ar) continue;
    await run(
      `UPDATE plans SET summary_ar = ?, summary_en = ?, highlights_ar = ?, highlights_en = ?, cta_ar = ?, cta_en = ?, featured = ?, sort_order = ?, updated_at = NOW()
       WHERE id = ?`,
      [fields.summary_ar, fields.summary_en, fields.highlights_ar, fields.highlights_en, fields.cta_ar, fields.cta_en, fields.featured, fields.sort_order, planId]
    );
  }
  for (const [serviceId, fields] of Object.entries(SERVICE_DISPLAY)) {
    const row = await one('SELECT id, category_ar, summary_en, summary_ar FROM service_catalog WHERE id = ?', [serviceId]);
    if (!row || row.category_ar) continue;
    await run(
      `UPDATE service_catalog SET
         summary_ar = COALESCE(NULLIF(summary_ar, ''), ?),
         summary_en = COALESCE(NULLIF(summary_en, ''), ?),
         category_ar = ?, category_en = ?, sort_order = ?
       WHERE id = ?`,
      [fields.summary_ar, fields.summary_en, fields.category_ar, fields.category_en, fields.sort_order, serviceId]
    );
  }
}

export function registerCatalog(app, { authRequired, requireRoles, ok, fail }) {
  const gate = [authRequired, requireRoles('super_admin')];

  app.get('/api/admin/cms/plans', ...gate, async (_req, res) => {
    ok(res, await many('SELECT * FROM plans ORDER BY sort_order, price_sar, name_en'));
  });

  app.post('/api/admin/cms/plans', ...gate, async (req, res) => {
    const b = req.body || {};
    const code = slug(b.code);
    if (!code || !text(b.name_ar)) return fail(res, 400, 'Plan code and Arabic name are required');
    if (await one('SELECT id FROM plans WHERE code = ?', [code])) return fail(res, 400, 'Plan code already exists');
    const pid = id('plan');
    if (b.featured) await run('UPDATE plans SET featured = FALSE');
    await run(
      `INSERT INTO plans (id, code, name_ar, name_en, billing, price_sar, max_projects, max_users, features_json, trial_days,
         summary_ar, summary_en, highlights_ar, highlights_en, cta_ar, cta_en, featured, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, '[]'::jsonb, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        pid, code, text(b.name_ar), text(b.name_en) || text(b.name_ar), billingOf(b.billing), Number(b.price_sar || 0),
        numberOrNull(b.max_projects), numberOrNull(b.max_users), Number(b.trial_days || 14),
        text(b.summary_ar), text(b.summary_en), text(b.highlights_ar), text(b.highlights_en),
        text(b.cta_ar) || 'ابدأ تجربة مجانية', text(b.cta_en) || 'Start Free Trial', Boolean(b.featured),
        numberOrNull(b.sort_order) ?? await nextSort('plans')
      ]
    );
    await audit({ actorId: req.user.id, action: 'plan.created', entity: 'plan', entityId: pid });
    ok(res, await one('SELECT * FROM plans WHERE id = ?', [pid]));
  });

  app.patch('/api/admin/cms/plans/:id', ...gate, async (req, res) => {
    const current = await one('SELECT * FROM plans WHERE id = ?', [req.params.id]);
    if (!current) return fail(res, 404, 'Plan not found');
    const b = req.body || {};
    if (!text(b.name_ar ?? current.name_ar)) return fail(res, 400, 'Arabic name is required');
    if (b.featured) await run('UPDATE plans SET featured = FALSE WHERE id <> ?', [current.id]);
    await run(
      `UPDATE plans SET name_ar = ?, name_en = ?, billing = ?, price_sar = ?, max_projects = ?, max_users = ?, trial_days = ?,
         summary_ar = ?, summary_en = ?, highlights_ar = ?, highlights_en = ?, cta_ar = ?, cta_en = ?, featured = ?, sort_order = ?, updated_at = NOW()
       WHERE id = ?`,
      [
        text(b.name_ar) || current.name_ar,
        text(b.name_en) || current.name_en,
        b.billing ? billingOf(b.billing) : current.billing,
        b.price_sar === undefined ? current.price_sar : Number(b.price_sar || 0),
        b.max_projects === undefined ? current.max_projects : numberOrNull(b.max_projects),
        b.max_users === undefined ? current.max_users : numberOrNull(b.max_users),
        b.trial_days === undefined ? current.trial_days : Number(b.trial_days || 0),
        b.summary_ar === undefined ? current.summary_ar : text(b.summary_ar),
        b.summary_en === undefined ? current.summary_en : text(b.summary_en),
        b.highlights_ar === undefined ? current.highlights_ar : text(b.highlights_ar),
        b.highlights_en === undefined ? current.highlights_en : text(b.highlights_en),
        b.cta_ar === undefined ? current.cta_ar : text(b.cta_ar),
        b.cta_en === undefined ? current.cta_en : text(b.cta_en),
        b.featured === undefined ? current.featured : Boolean(b.featured),
        b.sort_order === undefined ? current.sort_order : Number(b.sort_order || 0),
        current.id
      ]
    );
    await audit({ actorId: req.user.id, action: 'plan.updated', entity: 'plan', entityId: current.id });
    ok(res, await one('SELECT * FROM plans WHERE id = ?', [current.id]));
  });

  app.delete('/api/admin/cms/plans/:id', ...gate, async (req, res) => {
    const current = await one('SELECT * FROM plans WHERE id = ?', [req.params.id]);
    if (!current) return fail(res, 404, 'Plan not found');
    const used = await one(
      `SELECT
         (SELECT COUNT(*) FROM organizations WHERE plan_id = ?) +
         (SELECT COUNT(*) FROM subscriptions WHERE plan_id = ?) AS c`,
      [current.id, current.id]
    );
    if (Number(used?.c || 0) > 0) return fail(res, 400, 'This plan is used by an organisation and cannot be deleted');
    await run('DELETE FROM plans WHERE id = ?', [current.id]);
    await audit({ actorId: req.user.id, action: 'plan.deleted', entity: 'plan', entityId: current.id });
    ok(res, { id: current.id });
  });

  app.get('/api/admin/cms/services', ...gate, async (_req, res) => {
    ok(res, await many('SELECT * FROM service_catalog ORDER BY sort_order, name_en'));
  });

  app.post('/api/admin/cms/services', ...gate, async (req, res) => {
    const b = req.body || {};
    if (!text(b.name_ar) || !text(b.name_en)) return fail(res, 400, 'Arabic and English names are required');
    const sid = id('svc');
    await run(
      `INSERT INTO service_catalog (id, name_ar, name_en, summary_ar, summary_en, price_sar, category, category_ar, category_en, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        sid, text(b.name_ar), text(b.name_en), text(b.summary_ar), text(b.summary_en), numberOrNull(b.price_sar),
        text(b.category) || 'service', text(b.category_ar), text(b.category_en),
        numberOrNull(b.sort_order) ?? await nextSort('service_catalog')
      ]
    );
    await audit({ actorId: req.user.id, action: 'service.created', entity: 'service', entityId: sid });
    ok(res, await one('SELECT * FROM service_catalog WHERE id = ?', [sid]));
  });

  app.patch('/api/admin/cms/services/:id', ...gate, async (req, res) => {
    const current = await one('SELECT * FROM service_catalog WHERE id = ?', [req.params.id]);
    if (!current) return fail(res, 404, 'Service not found');
    const b = req.body || {};
    if (!text(b.name_ar ?? current.name_ar) || !text(b.name_en ?? current.name_en)) return fail(res, 400, 'Arabic and English names are required');
    await run(
      `UPDATE service_catalog SET name_ar = ?, name_en = ?, summary_ar = ?, summary_en = ?, price_sar = ?, category = ?, category_ar = ?, category_en = ?, sort_order = ?
       WHERE id = ?`,
      [
        text(b.name_ar) || current.name_ar,
        text(b.name_en) || current.name_en,
        b.summary_ar === undefined ? current.summary_ar : text(b.summary_ar),
        b.summary_en === undefined ? current.summary_en : text(b.summary_en),
        b.price_sar === undefined ? current.price_sar : numberOrNull(b.price_sar),
        text(b.category) || current.category,
        b.category_ar === undefined ? current.category_ar : text(b.category_ar),
        b.category_en === undefined ? current.category_en : text(b.category_en),
        b.sort_order === undefined ? current.sort_order : Number(b.sort_order || 0),
        current.id
      ]
    );
    await audit({ actorId: req.user.id, action: 'service.updated', entity: 'service', entityId: current.id });
    ok(res, await one('SELECT * FROM service_catalog WHERE id = ?', [current.id]));
  });

  app.delete('/api/admin/cms/services/:id', ...gate, async (req, res) => {
    const current = await one('SELECT * FROM service_catalog WHERE id = ?', [req.params.id]);
    if (!current) return fail(res, 404, 'Service not found');
    const used = await one(
      `SELECT
         (SELECT COUNT(*) FROM invoices WHERE service_id = ?) +
         (SELECT COUNT(*) FROM service_requests WHERE service_id = ?) AS c`,
      [current.id, current.id]
    );
    if (Number(used?.c || 0) > 0) return fail(res, 400, 'This service is used by an invoice or request and cannot be deleted');
    await run('DELETE FROM service_catalog WHERE id = ?', [current.id]);
    await audit({ actorId: req.user.id, action: 'service.deleted', entity: 'service', entityId: current.id });
    ok(res, { id: current.id });
  });
}
