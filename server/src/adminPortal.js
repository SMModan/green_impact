import { many, one, run, now, id, audit, exec, notify } from './db.js';
import { buildFinanceOverview, recordInvoicePayment } from './finance.js';
import { sendInvoicePaidNotice } from './invoices.js';
import { adminMailLocale, adminNotifyRecipients, appUrl, organisationLocale, sendMail } from './mail.js';
import { reviewNoticeEmail } from './mailTemplates.js';
import { findProjectType } from './projectTypes.js';
import { seedProgramKpiSet } from './kpiSets.js';

function ok(res, data) {
  res.json({ ok: true, data });
}
function fail(res, status, error) {
  res.status(status).json({ ok: false, error });
}

function parseCsv(text) {
  const lines = String(text || '').replace(/^\uFEFF/, '').split(/\r?\n/).filter((line) => line.trim());
  if (!lines.length) return [];
  const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
  return lines.slice(1).map((line) => {
    const cells = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    return Object.fromEntries(headers.map((header, i) => [header, cells[i] || '']));
  });
}

export async function ensureAdminPortalData() {
  const t = now();
  if (!await one(`SELECT id FROM programs WHERE id = 'prg_green'`)) {
    await run(`INSERT INTO programs (id, organization_id, code, name_ar, name_en, description_ar, description_en, strategic_objective, impact_dimension, manager_id, start_date, end_date, status, created_at)
         VALUES ('prg_green', 'org_client', 'GR-PRG', 'برنامج الطرق الخضراء', 'Green Roads Program', 'محفظة تشجير الطرق في المزاحمية.', 'Roadside greening portfolio in Al-Muzahimiyah.', 'Increase urban green cover', 'Environment', 'usr_client', '2026-01-01', '2029-01-01', 'active', ?)`, [t]);
    await run(`INSERT INTO programs (id, organization_id, code, name_ar, name_en, description_ar, description_en, strategic_objective, impact_dimension, manager_id, start_date, end_date, status, created_at)
         VALUES ('prg_riyadh', 'org_riyadh', 'RD-PRG', 'برنامج الرياض الأخضر', 'Riyadh Green Program', 'مبادرات التشجير الحضري.', 'Urban planting initiatives.', 'Livability', 'Social', NULL, '2026-03-01', '2028-12-31', 'active', ?)`, [t]);

    await run(`UPDATE projects SET program_id = 'prg_green' WHERE id = 'prj_roads'`);
  }
  if (!await one(`SELECT id FROM budgets WHERE id = 'bdg_01'`)) {
    await run(`INSERT INTO budgets (id, organization_id, project_id, name, fiscal_year, currency, total_approved, status, created_at)
         VALUES ('bdg_01', 'org_client', 'prj_roads', 'ميزانية الطرق الخضراء 2026', '2026', 'SAR', 4200000, 'approved', ?)`, [t]);
  }
  if (!await one(`SELECT id FROM feature_flags WHERE code = 'BULK_EXPORTS'`)) {
    const flags = [
      ['flg_export', 'BULK_EXPORTS', 'تصدير البيانات دفعة واحدة', 1, 1],
      ['flg_mail', 'OUTBOUND_EMAIL', 'البريد الصادر', 1, 1],
      ['flg_hook', 'OUTBOUND_WEBHOOKS', 'الخطافات الصادرة', 1, 1],
      ['flg_pay', 'PAYMENTS', 'المدفوعات', 1, 1],
      ['flg_ai', 'RUQI_AI', 'المساعد الذكي', 1, 1]
    ];
    for (const f of flags) {
      await run(`INSERT INTO feature_flags (id, code, description, scope, environment, enabled, kill_switch, created_at) VALUES (?, ?, ?, 'platform', 'production', ?, ?, ?)`, [f[0], f[1], f[2], Boolean(f[3]), Boolean(f[4]), t]);
    }
  }
  if (!await one(`SELECT id FROM jobs WHERE id = 'job_reset'`)) {
    await run(`INSERT INTO jobs (id, type, status, attempts, max_attempts, scheduled_at, created_at) VALUES ('job_reset', 'PASSWORD_RESET_REQUEST', 'succeeded', 1, 3, ?, ?)`, [t, t]);
  }
  if (!await one(`SELECT id FROM data_locations WHERE id = 'loc_db'`)) {
    const rows = [
      ['loc_db', 'قاعدة البيانات', 'كل بيانات المستفيدين والمتطوعين والمشاريع', 'الرياض، المملكة العربية السعودية', 'نسخ داخل المملكة', 'GreenImpact', 0, 'إقامة البيانات داخل المملكة'],
      ['loc_files', 'تخزين الملفات', 'الأدلة والصور والمرفقات', 'الرياض، المملكة العربية السعودية', 'نسخ داخل المملكة', 'GreenImpact', 0, 'إقامة البيانات داخل المملكة'],
      ['loc_map', 'خرائط OpenStreetMap', 'بلاطات الخريطة', 'خوادم OpenStreetMap', null, 'OpenStreetMap Foundation', 1, 'مزود خارجي لعرض الخرائط'],
      ['loc_mail', 'البريد', 'رسائل الحساب والإشعارات', 'مزود البريد', null, 'SMTP', 1, 'إرسال تشغيلي']
    ];
    for (const r of rows) {
      await run(`INSERT INTO data_locations (id, component, data_summary, stored_at, backup, processor, leaves_kingdom, basis, status, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'under_review', ?)`, [r[0], r[1], r[2], r[3], r[4], r[5], Boolean(r[6]), r[7], t]);
    }
  }
  if (!await one(`SELECT id FROM integrations WHERE code = 'CSR_PARTNER_SANDBOX'`)) {
    await run(`INSERT INTO integrations (id, code, name_ar, name_en, status) VALUES ('int_csr', 'CSR_PARTNER_SANDBOX', 'بيئة الشركاء التجريبية', 'CSR partner sandbox', 'available')`);
    await run(`INSERT INTO integrations (id, code, name_ar, name_en, status) VALUES ('int_vol', 'SA_NATIONAL_VOLUNTEERING', 'منصة التطوع الوطنية', 'National volunteering platform', 'coming_soon')`);
  }
  if (!await one(`SELECT id FROM retention_policies WHERE id = 'ret_vol'`)) {
    await run(`INSERT INTO retention_policies (id, data_category, retention_days, period_starts, action_at_expiry, legal_basis, created_at)
         VALUES ('ret_vol', 'volunteer_hours', 1825, 'record_creation', 'review', 'نظام حماية البيانات الشخصية', ?)`, [t]);
  }
  if (!await one(`SELECT id FROM financial_proxies WHERE id = 'prx_tree'`)) {
    await run(`INSERT INTO financial_proxies (id, code, name_ar, name_en, impact_domain, proxy_value, currency, price_year, country, region, source_type, source_title, source_org, rationale, status, created_at)
         VALUES ('prx_tree', 'SOC-TREE-VALUE-01', 'قيمة الشجرة الاجتماعية', 'Social value of a tree', 'Environment', 240, 'SAR', 2026, 'SA', 'Riyadh', 'government', 'معامل وطني معلن', 'GreenImpact', 'قيمة ظل للكربون وجودة الهواء.', 'approved', ?)`, [t]);
  }
}

export function registerAdminPortal(app, { authRequired, requireRoles, upload }) {
  app.get('/api/programs', authRequired, async (req, res) => {
    const rows = req.user.role === 'super_admin'
      ? await many(`SELECT p.*, o.name_ar AS org_name_ar, o.name_en AS org_name_en, u.first_name, u.last_name,
                pt.name_ar AS program_type_ar, pt.name_en AS program_type_en,
                (SELECT COUNT(*) FROM projects pr WHERE pr.program_id = p.id) AS project_count
              FROM programs p
              LEFT JOIN organizations o ON o.id = p.organization_id
              LEFT JOIN users u ON u.id = p.manager_id
              LEFT JOIN project_types pt ON pt.code = p.program_type
              ORDER BY p.created_at DESC`)
      : await many(`SELECT p.*, u.first_name, u.last_name,
                pt.name_ar AS program_type_ar, pt.name_en AS program_type_en,
                (SELECT COUNT(*) FROM projects pr WHERE pr.program_id = p.id) AS project_count
              FROM programs p LEFT JOIN users u ON u.id = p.manager_id
              LEFT JOIN project_types pt ON pt.code = p.program_type
              WHERE p.organization_id = ? ORDER BY p.created_at DESC`, [req.user.organization_id]);
    ok(res, rows);
  });
  app.get('/api/programs/:id', authRequired, async (req, res) => {
    const program = await one(`SELECT p.*, o.name_ar AS org_name_ar, o.name_en AS org_name_en, u.first_name, u.last_name, u.email AS manager_email,
        pt.name_ar AS program_type_ar, pt.name_en AS program_type_en,
        (SELECT COUNT(*) FROM projects pr WHERE pr.program_id = p.id) AS project_count
      FROM programs p
      LEFT JOIN organizations o ON o.id = p.organization_id
      LEFT JOIN users u ON u.id = p.manager_id
      LEFT JOIN project_types pt ON pt.code = p.program_type
      WHERE p.id = ?`, [req.params.id]);
    if (!program) return fail(res, 404, 'Program not found');
    if (req.user.role !== 'super_admin' && req.user.role !== 'government' && program.organization_id !== req.user.organization_id) {
      return fail(res, 403, 'Forbidden');
    }
    ok(res, {
      ...program,
      region_ids: typeof program.region_ids === 'string' ? JSON.parse(program.region_ids || '[]') : (program.region_ids || []),
      sector_ids: typeof program.sector_ids === 'string' ? JSON.parse(program.sector_ids || '[]') : (program.sector_ids || []),
      projects: await many(`SELECT id, code, name_ar, name_en, status, approval_status, budget_sar, city FROM projects WHERE program_id = ? ORDER BY created_at DESC`, [program.id])
    });
  });
  app.post('/api/programs', authRequired, requireRoles('org_admin', 'org_member', 'super_admin'), async (req, res) => {
    const b = req.body || {};
    if (!b.code || !b.name_ar) return fail(res, 400, 'Code and Arabic name are required');
    const programType = await findProjectType(b.program_type);
    if (!programType || programType.status !== 'active') return fail(res, 400, 'Select a valid Program Type');
    const sectorIds = programType.sector_id ? [programType.sector_id] : (Array.isArray(b.sector_ids) ? b.sector_ids : []);
    const pid = id('prg');
    const orgId = req.user.role === 'super_admin' ? (b.organization_id || req.user.organization_id) : req.user.organization_id;
    const org = await one('SELECT status FROM organizations WHERE id = ?', [orgId]);
    if (!org || org.status !== 'active') return fail(res, 403, 'The organisation must be approved before a program can be posted');
    const fromAdmin = req.user.role === 'super_admin';
    const approval = fromAdmin ? 'approved' : 'pending';
    const status = fromAdmin ? (b.status || 'draft') : 'draft';
    await run(`INSERT INTO programs (id, organization_id, code, name_ar, name_en, description_ar, description_en, strategic_objective, impact_dimension, manager_id, start_date, end_date, status, approval_status, region_ids, sector_ids, program_type, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?::jsonb, ?::jsonb, ?, ?)`,
      [pid, orgId, b.code, b.name_ar, b.name_en || '', b.description_ar || '', b.description_en || '', b.strategic_objective || '', b.impact_dimension || '', b.manager_id || null, b.start_date || null, b.end_date || null, status, approval, JSON.stringify(Array.isArray(b.region_ids) ? b.region_ids : []), JSON.stringify(sectorIds), programType.code, now()]);
    await seedProgramKpiSet(pid, req.user.id);
    if (!fromAdmin) {
      const admins = await many(`SELECT id FROM users WHERE role = 'super_admin'`);
      for (const admin of admins) await notify(admin.id, 'طلب اعتماد برنامج', `${b.name_ar} · ${b.code}`, `/admin/programs?tab=pending&program=${pid}`);
      const recipients = await adminNotifyRecipients();
      if (recipients.to) {
        const mail = reviewNoticeEmail({
          locale: await adminMailLocale(),
          kind: 'program',
          name: b.name_en || b.name_ar,
          details: `${b.code}${b.strategic_objective ? ` · ${b.strategic_objective}` : ''}`,
          actionUrl: appUrl(`/admin/programs?tab=pending&program=${pid}`)
        });
        await sendMail({ to: recipients.to, cc: recipients.cc, subject: mail.subject, body: mail.text, html: mail.html, relatedType: 'program', relatedId: pid });
      }
    }
    await audit({ actorId: req.user.id, organizationId: orgId, action: 'program.created', entity: 'program', entityId: pid });
    ok(res, await one('SELECT * FROM programs WHERE id = ?', [pid]));
  });
  app.patch('/api/programs/:id', authRequired, requireRoles('org_admin', 'org_member', 'super_admin'), async (req, res) => {
    const current = await one('SELECT * FROM programs WHERE id = ?', [req.params.id]);
    if (!current) return fail(res, 404, 'Program not found');
    if (req.user.role !== 'super_admin' && current.organization_id !== req.user.organization_id) return fail(res, 403, 'Forbidden');
    const b = req.body || {};
    const nextStatus = req.user.role === 'super_admin' || current.approval_status === 'approved' ? b.status : current.status;
    await run(`UPDATE programs SET name_ar = COALESCE(?, name_ar), name_en = COALESCE(?, name_en), status = COALESCE(?, status),
         description_ar = COALESCE(?, description_ar), description_en = COALESCE(?, description_en), manager_id = COALESCE(?, manager_id),
         start_date = COALESCE(?, start_date), end_date = COALESCE(?, end_date),
         region_ids = COALESCE(?::jsonb, region_ids), sector_ids = COALESCE(?::jsonb, sector_ids) WHERE id = ?`,
      [b.name_ar, b.name_en, nextStatus, b.description_ar, b.description_en, b.manager_id, b.start_date, b.end_date, b.region_ids ? JSON.stringify(b.region_ids) : null, b.sector_ids ? JSON.stringify(b.sector_ids) : null, current.id]);
    ok(res, await one('SELECT * FROM programs WHERE id = ?', [current.id]));
  });
  app.post('/api/admin/programs/:id/approve', authRequired, requireRoles('super_admin'), async (req, res) => {
    const program = await one('SELECT * FROM programs WHERE id = ?', [req.params.id]);
    if (!program) return fail(res, 404, 'Program not found');
    await run(`UPDATE programs SET approval_status = 'approved', status = CASE WHEN status = 'draft' THEN 'active' ELSE status END, review_note = ?, reviewed_at = ?, reviewed_by = ?, updated_at = ? WHERE id = ?`,
      [req.body?.note || null, now(), req.user.id, now(), program.id]);
    const orgUsers = await many(`SELECT id FROM users WHERE organization_id = ? AND status = 'active'`, [program.organization_id]);
    for (const user of orgUsers) await notify(user.id, 'تم اعتماد البرنامج', program.name_ar, '/app/programs');
    const org = await one('SELECT * FROM organizations WHERE id = ?', [program.organization_id]);
    if (org?.email) {
      const mail = reviewNoticeEmail({
        locale: await organisationLocale(org),
        kind: 'program',
        name: program.name_en || program.name_ar,
        details: program.code,
        actionUrl: appUrl('/app/programs'),
        approved: true
      });
      await sendMail({ to: org.email, subject: mail.subject, body: mail.text, html: mail.html, relatedType: 'program', relatedId: program.id });
    }
    await audit({ actorId: req.user.id, organizationId: program.organization_id, action: 'admin.program.approve', entity: 'program', entityId: program.id });
    ok(res, await one('SELECT * FROM programs WHERE id = ?', [program.id]));
  });
  app.post('/api/admin/programs/:id/reject', authRequired, requireRoles('super_admin'), async (req, res) => {
    const program = await one('SELECT * FROM programs WHERE id = ?', [req.params.id]);
    if (!program) return fail(res, 404, 'Program not found');
    const reason = String(req.body?.reason || '').trim();
    if (!reason) return fail(res, 400, 'Rejection reason is required');
    await run(`UPDATE programs SET approval_status = 'rejected', review_note = ?, reviewed_at = ?, reviewed_by = ?, updated_at = ? WHERE id = ?`,
      [reason, now(), req.user.id, now(), program.id]);
    const orgUsers = await many(`SELECT id FROM users WHERE organization_id = ? AND status = 'active'`, [program.organization_id]);
    for (const user of orgUsers) await notify(user.id, 'رُفض البرنامج', reason, '/app/programs');
    const org = await one('SELECT * FROM organizations WHERE id = ?', [program.organization_id]);
    if (org?.email) {
      const mail = reviewNoticeEmail({
        locale: await organisationLocale(org),
        kind: 'program',
        name: program.name_en || program.name_ar,
        details: program.code,
        actionUrl: appUrl('/app/programs'),
        approved: false,
        reason
      });
      await sendMail({ to: org.email, subject: mail.subject, body: mail.text, html: mail.html, relatedType: 'program', relatedId: program.id });
    }
    await audit({ actorId: req.user.id, organizationId: program.organization_id, action: 'admin.program.reject', entity: 'program', entityId: program.id, details: { reason } });
    ok(res, await one('SELECT * FROM programs WHERE id = ?', [program.id]));
  });

  app.get('/api/finance/overview', authRequired, async (req, res) => {
    ok(res, await buildFinanceOverview({
      organizationId: req.user.role === 'super_admin' ? null : req.user.organization_id,
      superAdmin: req.user.role === 'super_admin'
    }));
  });

  const financeCreates = [
    ['/api/finance/budgets', 'budgets', (b) => [id('bdg'), b.organization_id || null, b.project_id || null, b.name, b.fiscal_year || '', b.currency || 'SAR', Number(b.total_approved || 0), b.status || 'approved', now()],
      `INSERT INTO budgets (id, organization_id, project_id, name, fiscal_year, currency, total_approved, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`],
    ['/api/finance/expenses', 'expenses', (b) => [id('exp'), b.organization_id || null, b.project_id || null, b.number || id('exn'), b.expense_date || now().slice(0, 10), b.vendor_name || '', b.description || '', Number(b.amount_sar || 0), Number(b.tax_amount || 0), b.currency || 'SAR', 'recorded', now()],
      `INSERT INTO expenses (id, organization_id, project_id, number, expense_date, vendor_name, description, amount_sar, tax_amount, currency, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`],
    ['/api/finance/revenues', 'revenues', (b) => [id('rev'), b.organization_id || null, b.project_id || null, b.revenue_type || 'grant', b.description || '', Number(b.amount_sar || 0), b.currency || 'SAR', b.revenue_date || now().slice(0, 10), 'confirmed', now()],
      `INSERT INTO revenues (id, organization_id, project_id, revenue_type, description, amount_sar, currency, revenue_date, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`],
    ['/api/finance/payments', 'payments', (b) => [id('pay'), b.organization_id || null, b.invoice_id || null, b.reference, Number(b.amount_sar || 0), b.currency || 'SAR', b.paid_at || now().slice(0, 10), b.method || 'bank_transfer', now()],
      `INSERT INTO payments (id, organization_id, invoice_id, reference, amount_sar, currency, paid_at, method, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`],
    ['/api/finance/purchases', 'purchase_requests', (b) => [id('prq'), b.organization_id || null, b.project_id || null, b.description, Number(b.amount_sar || 0), 'pending', now()],
      `INSERT INTO purchase_requests (id, organization_id, project_id, description, amount_sar, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`],
    ['/api/finance/assets', 'assets', (b) => [id('ast'), b.organization_id || null, b.project_id || null, b.code, b.name, b.category || '', b.acquired_at || now().slice(0, 10), Number(b.cost_sar || 0), b.location || '', now()],
      `INSERT INTO assets (id, organization_id, project_id, code, name, category, acquired_at, cost_sar, location, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`],
    ['/api/finance/inventory', 'inventory_items', (b) => [id('invt'), b.organization_id || null, b.code, b.name, b.unit || '', Number(b.reorder_level || 0), Number(b.quantity || 0), now()],
      `INSERT INTO inventory_items (id, organization_id, code, name, unit, reorder_level, quantity, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`]
  ];
  for (const [path, table, values, sql] of financeCreates) {
    app.post(path, authRequired, requireRoles('org_admin', 'org_member', 'super_admin'), async (req, res) => {
      const body = { ...(req.body || {}), organization_id: req.user.role === 'super_admin' ? (req.body?.organization_id || req.user.organization_id) : req.user.organization_id };
      if (path.endsWith('/purchases') && !String(body.description || '').trim()) return fail(res, 400, 'Description is required');
      if (path.endsWith('/purchases') && !(Number(body.amount_sar) > 0)) return fail(res, 400, 'Enter a valid amount');
      if (path.endsWith('/assets') && !String(body.name || '').trim()) return fail(res, 400, 'Name is required');
      if (path.endsWith('/inventory') && !String(body.name || '').trim()) return fail(res, 400, 'Name is required');
      const rowId = values(body)[0];
      if (path.endsWith('/payments') && body.invoice_id) {
        const invoice = await one('SELECT * FROM invoices WHERE id = ?', [body.invoice_id]);
        if (!invoice) return fail(res, 404, 'Invoice not found');
        await recordInvoicePayment({
          invoice,
          reference: body.reference,
          paidAt: body.paid_at || now(),
          method: body.method || 'bank_transfer'
        });
        await sendInvoicePaidNotice(invoice.id);
        await audit({ actorId: req.user.id, organizationId: body.organization_id, action: 'invoice.paid', entity: 'invoice', entityId: invoice.id });
        return ok(res, await one('SELECT * FROM payments WHERE invoice_id = ?', [invoice.id]));
      }
      await run(sql, values(body));
      await audit({ actorId: req.user.id, organizationId: body.organization_id, action: `${table}.created`, entity: table, entityId: rowId });
      ok(res, await one(`SELECT * FROM ${table} WHERE id = ?`, [rowId]));
    });
  }
  app.post('/api/admin/invoices', authRequired, requireRoles('super_admin', 'org_admin'), async (req, res) => {
    const b = req.body || {};
    const iid = id('invc');
    await run(`INSERT INTO invoices (id, organization_id, provider_id, number, kind, amount_sar, status, issued_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [iid, b.organization_id || req.user.organization_id, b.provider_id || null, b.number || `INV-${Date.now()}`, b.kind || 'service', Number(b.amount_sar || 0), b.status || 'issued', b.issued_at || now()]);
    ok(res, await one('SELECT * FROM invoices WHERE id = ?', [iid]));
  });

  app.get('/api/sroi/proxies', authRequired, async (_req, res) => ok(res, await many('SELECT * FROM financial_proxies ORDER BY created_at DESC')));
  app.post('/api/sroi/proxies', authRequired, requireRoles('org_admin', 'super_admin'), async (req, res) => {
    const b = req.body || {};
    if (!b.code || !b.name_ar || b.proxy_value == null) return fail(res, 400, 'Code, Arabic name and proxy value are required');
    const pid = id('prx');
    await run(`INSERT INTO financial_proxies (id, code, name_ar, name_en, impact_domain, proxy_value, currency, price_year, country, region, source_type, source_title, source_org, source_url, published_at, rationale, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?)`,
      [pid, b.code, b.name_ar, b.name_en || '', b.impact_domain || '', Number(b.proxy_value), b.currency || 'SAR', b.price_year || null, b.country || 'SA', b.region || '', b.source_type || '', b.source_title || '', b.source_org || '', b.source_url || '', b.published_at || null, b.rationale || '', now()]);
    ok(res, await one('SELECT * FROM financial_proxies WHERE id = ?', [pid]));
  });

  app.get('/api/governance/overview', authRequired, async (req, res) => {
    const org = req.user.role === 'super_admin' ? null : req.user.organization_id;
    const where = org ? 'WHERE organization_id = ?' : '';
    const params = org ? [org] : [];
    ok(res, {
      pending_decisions: (await one(`SELECT COUNT(*) AS c FROM governance_decisions ${where ? `${where} AND` : 'WHERE'} status = 'pending'`, params))?.c || 0,
      overdue_decisions: (await one(`SELECT COUNT(*) AS c FROM governance_decisions ${where ? `${where} AND` : 'WHERE'} status = 'pending' AND due_date IS NOT NULL AND due_date < ?`, org ? [org, now().slice(0, 10)] : [now().slice(0, 10)]))?.c || 0,
      critical_risks: (await one(`SELECT COUNT(*) AS c FROM risks WHERE status = 'open' AND severity = 'critical'`))?.c || 0,
      compliance_gaps: 0,
      overdue_actions: (await one(`SELECT COUNT(*) AS c FROM corrective_actions ${where ? `${where} AND` : 'WHERE'} status != 'done' AND due_date IS NOT NULL AND due_date < ?`, org ? [org, now().slice(0, 10)] : [now().slice(0, 10)]))?.c || 0,
      committees: await many(`SELECT * FROM committees ${where} ORDER BY created_at DESC`, params),
      meetings: await many(`SELECT * FROM governance_meetings ${where} ORDER BY created_at DESC`, params),
      decisions: await many(`SELECT * FROM governance_decisions ${where} ORDER BY created_at DESC`, params),
      policies: await many(`SELECT * FROM policies ${where} ORDER BY created_at DESC`, params),
      actions: await many(`SELECT * FROM corrective_actions ${where} ORDER BY created_at DESC`, params),
      risks: await many(`SELECT r.*, p.name_ar, p.name_en FROM risks r JOIN projects p ON p.id = r.project_id ORDER BY r.created_at DESC`),
      compliance: await many('SELECT * FROM compliance_items LIMIT 20')
    });
  });
  app.post('/api/governance/:kind', authRequired, requireRoles('org_admin', 'org_member', 'super_admin'), async (req, res) => {
    const orgId = req.user.role === 'super_admin' ? (req.body?.organization_id || req.user.organization_id) : req.user.organization_id;
    const b = req.body || {};
    const map = {
      committees: async () => { const i = id('cmt'); await run(`INSERT INTO committees (id, organization_id, name, purpose, status, created_at) VALUES (?, ?, ?, ?, 'active', ?)`, [i, orgId, b.name, b.purpose || '', now()]); return await one('SELECT * FROM committees WHERE id = ?', [i]); },
      meetings: async () => { const i = id('mtg'); await run(`INSERT INTO governance_meetings (id, organization_id, committee_id, title, held_at, status, created_at) VALUES (?, ?, ?, ?, ?, 'scheduled', ?)`, [i, orgId, b.committee_id || null, b.title, b.held_at || now(), now()]); return await one('SELECT * FROM governance_meetings WHERE id = ?', [i]); },
      decisions: async () => { const i = id('dec'); await run(`INSERT INTO governance_decisions (id, organization_id, title, status, due_date, created_at) VALUES (?, ?, ?, 'pending', ?, ?)`, [i, orgId, b.title, b.due_date || null, now()]); return await one('SELECT * FROM governance_decisions WHERE id = ?', [i]); },
      policies: async () => { const i = id('pol'); await run(`INSERT INTO policies (id, organization_id, title, status, created_at) VALUES (?, ?, ?, 'draft', ?)`, [i, orgId, b.title, now()]); return await one('SELECT * FROM policies WHERE id = ?', [i]); },
      actions: async () => { const i = id('actn'); await run(`INSERT INTO corrective_actions (id, organization_id, title, status, due_date, created_at) VALUES (?, ?, ?, 'open', ?, ?)`, [i, orgId, b.title, b.due_date || null, now()]); return await one('SELECT * FROM corrective_actions WHERE id = ?', [i]); }
    };
    if (!map[req.params.kind]) return fail(res, 404, 'Unknown governance record');
    ok(res, map[req.params.kind]());
  });

  app.get('/api/admin/privacy', authRequired, requireRoles('super_admin'), async (_req, res) => {
    ok(res, {
      breaches: await many('SELECT * FROM privacy_breaches ORDER BY created_at DESC'),
      requests: await many('SELECT * FROM data_subject_requests ORDER BY created_at DESC'),
      retention: await many('SELECT * FROM retention_policies ORDER BY created_at DESC'),
      transfers: await many('SELECT * FROM transfer_assessments ORDER BY created_at DESC'),
      locations: await many('SELECT * FROM data_locations ORDER BY component')
    });
  });
  app.post('/api/admin/privacy/breaches', authRequired, requireRoles('super_admin'), async (req, res) => {
    const b = req.body || {};
    const i = id('brc');
    await run(`INSERT INTO privacy_breaches (id, title, severity, occurred_at, aware_at, subjects_affected, details, containment, categories_json, notify_authority, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?)`,
      [i, b.title, b.severity || 'medium', b.occurred_at || null, b.aware_at || now(), Number(b.subjects_affected || 0), b.details || '', b.containment || '', JSON.stringify(b.categories || []), Boolean(b.notify_authority), now()]);
    ok(res, await one('SELECT * FROM privacy_breaches WHERE id = ?', [i]));
  });
  app.post('/api/admin/privacy/requests', authRequired, requireRoles('super_admin'), async (req, res) => {
    const b = req.body || {};
    const i = id('dsr');
    await run(`INSERT INTO data_subject_requests (id, request_type, data_subject, requester_email, received_at, details, status, created_at) VALUES (?, ?, ?, ?, ?, ?, 'open', ?)`,
      [i, b.request_type || 'access', b.data_subject || '', b.requester_email || '', b.received_at || now(), b.details || '', now()]);
    ok(res, await one('SELECT * FROM data_subject_requests WHERE id = ?', [i]));
  });
  app.post('/api/admin/privacy/retention', authRequired, requireRoles('super_admin'), async (req, res) => {
    const b = req.body || {};
    const i = id('ret');
    await run(`INSERT INTO retention_policies (id, data_category, retention_days, period_starts, action_at_expiry, legal_basis, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [i, b.data_category, Number(b.retention_days || 0), b.period_starts || '', b.action_at_expiry || 'review', b.legal_basis || '', now()]);
    ok(res, await one('SELECT * FROM retention_policies WHERE id = ?', [i]));
  });
  app.post('/api/admin/privacy/transfers', authRequired, requireRoles('super_admin'), async (req, res) => {
    const b = req.body || {};
    const i = id('trf');
    await run(`INSERT INTO transfer_assessments (id, endpoint, processing_location, outside_kingdom, purpose, nature_scope, data_minimization, safeguard, recipient_ability, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'under_review', ?)`,
      [i, b.endpoint || '', b.processing_location || '', Boolean(b.outside_kingdom), b.purpose || '', b.nature_scope || '', b.data_minimization || '', b.safeguard || '', b.recipient_ability || '', now()]);
    ok(res, await one('SELECT * FROM transfer_assessments WHERE id = ?', [i]));
  });
  app.post('/api/admin/privacy/locations', authRequired, requireRoles('super_admin'), async (req, res) => {
    const b = req.body || {};
    const i = id('loc');
    await run(`INSERT INTO data_locations (id, component, data_summary, stored_at, backup, processor, leaves_kingdom, basis, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'under_review', ?)`,
      [i, b.component, b.data_summary || '', b.stored_at || '', b.backup || '', b.processor || '', Boolean(b.leaves_kingdom), b.basis || '', now()]);
    ok(res, await one('SELECT * FROM data_locations WHERE id = ?', [i]));
  });
  app.patch('/api/admin/privacy/locations/:id', authRequired, requireRoles('super_admin'), async (req, res) => {
    await run(`UPDATE data_locations SET status = COALESCE(?, status) WHERE id = ?`, [req.body?.status, req.params.id]);
    ok(res, await one('SELECT * FROM data_locations WHERE id = ?', [req.params.id]));
  });

  app.get('/api/admin/operations', authRequired, requireRoles('super_admin'), async (_req, res) => {
    const jobs = await many('SELECT * FROM jobs ORDER BY created_at DESC');
    ok(res, {
      backups: await many('SELECT * FROM backups ORDER BY created_at DESC'),
      restore_tests: await many('SELECT * FROM restore_tests ORDER BY created_at DESC'),
      jobs,
      job_counts: {
        queued: jobs.filter((j) => j.status === 'queued').length,
        running: jobs.filter((j) => j.status === 'running').length,
        retrying: jobs.filter((j) => j.status === 'retrying').length,
        succeeded: jobs.filter((j) => j.status === 'succeeded').length,
        failed: jobs.filter((j) => j.status === 'failed').length,
        dead: jobs.filter((j) => j.status === 'dead').length
      },
      flags: await many('SELECT * FROM feature_flags ORDER BY kill_switch DESC, code'),
      break_glass: await many(`SELECT b.*, o.name_ar, o.name_en FROM break_glass b LEFT JOIN organizations o ON o.id = b.organization_id ORDER BY b.created_at DESC`),
      pilots: await many(`SELECT p.*, o.name_ar, o.name_en FROM pilots p JOIN organizations o ON o.id = p.organization_id ORDER BY p.created_at DESC`),
      releases: await many('SELECT * FROM releases ORDER BY created_at DESC'),
      organizations: await many('SELECT id, name_ar, name_en FROM organizations ORDER BY name_en')
    });
  });
  app.post('/api/admin/operations/backups', authRequired, requireRoles('super_admin'), async (_req, res) => {
    const i = id('bak');
    await run(`INSERT INTO backups (id, label, status, size_bytes, created_at) VALUES (?, ?, 'verified', ?, ?)`, [i, `sqlite-${now()}`, 0, now()]);
    ok(res, await one('SELECT * FROM backups WHERE id = ?', [i]));
  });
  app.post('/api/admin/operations/restore-tests', authRequired, requireRoles('super_admin'), async (req, res) => {
    const i = id('rst');
    await run(`INSERT INTO restore_tests (id, backup_id, result, notes, created_at) VALUES (?, ?, ?, ?, ?)`, [i, req.body?.backup_id || null, req.body?.result || 'passed', req.body?.notes || '', now()]);
    ok(res, await one('SELECT * FROM restore_tests WHERE id = ?', [i]));
  });
  app.post('/api/admin/operations/flags', authRequired, requireRoles('super_admin'), async (req, res) => {
    const b = req.body || {};
    const i = id('flg');
    await run(`INSERT INTO feature_flags (id, code, description, scope, environment, organization_id, share_pct, enabled, kill_switch, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, FALSE, ?)`,
      [i, b.code, b.description || '', b.scope || 'platform', b.environment || '', b.organization_id || null, b.share_pct || null, b.enabled !== false, now()]);
    ok(res, await one('SELECT * FROM feature_flags WHERE id = ?', [i]));
  });
  app.patch('/api/admin/operations/flags/:id', authRequired, requireRoles('super_admin'), async (req, res) => {
    await run(`UPDATE feature_flags SET enabled = COALESCE(?, enabled) WHERE id = ?`, [req.body?.enabled == null ? null : Boolean(req.body.enabled), req.params.id]);
    ok(res, await one('SELECT * FROM feature_flags WHERE id = ?', [req.params.id]));
  });
  app.post('/api/admin/operations/break-glass', authRequired, requireRoles('super_admin'), async (req, res) => {
    const i = id('bg');
    await run(`INSERT INTO break_glass (id, organization_id, reason, duration_minutes, status, created_at) VALUES (?, ?, ?, ?, 'active', ?)`,
      [i, req.body?.organization_id || null, req.body?.reason, Number(req.body?.duration_minutes || 60), now()]);
    await audit({ actorId: req.user.id, action: 'break_glass.activated', entity: 'break_glass', entityId: i, details: req.body });
    ok(res, await one('SELECT * FROM break_glass WHERE id = ?', [i]));
  });
  app.post('/api/admin/operations/pilots', authRequired, requireRoles('super_admin'), async (req, res) => {
    const i = id('plt');
    await run(`INSERT INTO pilots (id, organization_id, status, created_at) VALUES (?, ?, 'active', ?)`, [i, req.body.organization_id, now()]);
    ok(res, await one('SELECT * FROM pilots WHERE id = ?', [i]));
  });
  app.post('/api/admin/operations/releases', authRequired, requireRoles('super_admin'), async (req, res) => {
    const b = req.body || {};
    const i = id('rel');
    await run(`INSERT INTO releases (id, version, environment, commit_ref, migration, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [i, b.version, b.environment || 'production', b.commit_ref || '', b.migration || '', b.notes || '', now()]);
    ok(res, await one('SELECT * FROM releases WHERE id = ?', [i]));
  });

  app.get('/api/admin/imports', authRequired, requireRoles('super_admin'), async (_req, res) => ok(res, await many('SELECT * FROM import_batches ORDER BY created_at DESC')));
  app.post('/api/admin/imports', authRequired, requireRoles('super_admin'), upload.single('file'), async (req, res) => {
    const dataType = req.body?.data_type || 'beneficiaries';
    const text = req.file ? req.file.buffer?.toString('utf8') : (req.body?.csv || '');
    const rows = parseCsv(text);
    let imported = 0;
    const orgId = req.body?.organization_id || 'org_client';
    for (const row of rows) {
      if (dataType === 'beneficiaries' && (row.name || row.Name)) {
        await run(`INSERT INTO beneficiaries (id, organization_id, name, category, city, phone, notes, consent, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [id('ben'), orgId, row.name || row.Name, row.category || '', row.city || '', row.phone || '', row.notes || '', true, now()]);
        imported += 1;
      }
      if (dataType === 'volunteers' && (row.name || row.Name)) {
        await run(`INSERT INTO volunteers (id, organization_id, name, email, phone, skills, status, hours_total) VALUES (?, ?, ?, ?, ?, ?, 'active', 0)`,
          [id('vol'), orgId, row.name || row.Name, row.email || '', row.phone || '', row.skills || '']);
        imported += 1;
      }
    }
    const batchId = id('imp');
    await run(`INSERT INTO import_batches (id, data_type, filename, rows_imported, status, created_at) VALUES (?, ?, ?, ?, 'completed', ?)`,
      [batchId, dataType, req.file?.originalname || 'paste.csv', imported, now()]);
    ok(res, { id: batchId, rows_imported: imported, preview: rows.slice(0, 20) });
  });
  app.get('/api/admin/imports/template', authRequired, requireRoles('super_admin'), (req, res) => {
    const type = req.query.type === 'volunteers' ? 'volunteers' : 'beneficiaries';
    const csv = type === 'volunteers' ? 'name,email,phone,skills\n' : 'name,category,city,phone,notes\n';
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${type}-template.csv"`);
    res.send(csv);
  });

  app.get('/api/admin/support', authRequired, requireRoles('super_admin'), async (_req, res) => {
    ok(res, {
      tickets: await many(`SELECT t.*, o.name_ar, o.name_en FROM support_tickets t LEFT JOIN organizations o ON o.id = t.organization_id ORDER BY t.created_at DESC`),
      requests: await many(`SELECT r.*, s.name_ar, s.name_en FROM service_requests r LEFT JOIN service_catalog s ON s.id = r.service_id ORDER BY r.created_at DESC`),
      integrations: await many('SELECT * FROM integrations ORDER BY code')
    });
  });
  app.post('/api/admin/support', authRequired, requireRoles('super_admin'), async (req, res) => {
    const b = req.body || {};
    const i = id('tkt');
    await run(`INSERT INTO support_tickets (id, organization_id, support, priority, subject, requirements, status, created_at) VALUES (?, ?, ?, ?, ?, ?, 'open', ?)`,
      [i, b.organization_id || req.user.organization_id, b.support || 'platform', b.priority || 'medium', b.subject, b.requirements || '', now()]);
    ok(res, await one('SELECT * FROM support_tickets WHERE id = ?', [i]));
  });
  app.post('/api/service-requests', authRequired, async (req, res) => {
    const i = id('srq');
    await run(`INSERT INTO service_requests (id, organization_id, service_id, requirements, status, created_at) VALUES (?, ?, ?, ?, 'new', ?)`,
      [i, req.user.organization_id, req.body?.service_id || null, req.body?.requirements || '', now()]);
    ok(res, await one('SELECT * FROM service_requests WHERE id = ?', [i]));
  });

  app.get('/api/admin/roles', authRequired, requireRoles('super_admin'), (_req, res) => {
    ok(res, [
      { code: 'super_admin', name_en: 'Super Admin', name_ar: 'مدير المنصة' },
      { code: 'org_admin', name_en: 'Organisation Admin', name_ar: 'مدير الجهة' },
      { code: 'org_member', name_en: 'Project Manager', name_ar: 'مدير المشروع' },
      { code: 'provider', name_en: 'Service Provider', name_ar: 'مقدم الخدمة' },
      { code: 'partner', name_en: 'Partner', name_ar: 'شريك' },
      { code: 'volunteer', name_en: 'Volunteer', name_ar: 'متطوع' },
      { code: 'beneficiary', name_en: 'Beneficiary', name_ar: 'مستفيد' },
      { code: 'government', name_en: 'Government', name_ar: 'جهة حكومية' }
    ]);
  });
}
