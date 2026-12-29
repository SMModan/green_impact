import { many, one, run, now, id, audit } from './db.js';
import { kpiDetailRows } from './projectTypes.js';

export async function projectKpiRows(projectId) {
  const rows = await many(
    `SELECT pi.*, i.code,
            COALESCE(k.name_ar, i.name_ar) AS name_ar,
            COALESCE(k.name_en, i.name_en) AS name_en,
            COALESCE(NULLIF(k.unit, ''), i.unit) AS unit,
            COALESCE(NULLIF(s.description_ar, ''), k.description_ar) AS description_ar,
            COALESCE(NULLIF(s.description_en, ''), k.description_en) AS description_en,
            COALESCE(NULLIF(s.level, ''), NULLIF(k.level, ''), i.level, '') AS level,
            COALESCE(s.national_baseline, k.national_baseline, i.baseline, '') AS national_baseline,
            COALESCE(s.national_target, k.national_target, i.target_2030, '') AS national_target,
            COALESCE(s.evaluations_json, k.evaluations_json) AS evaluations_json
     FROM project_indicators pi
     JOIN indicators i ON i.id = pi.indicator_id
     LEFT JOIN project_type_kpis k ON k.id = pi.kpi_id
     LEFT JOIN projects p ON p.id = pi.project_id
     LEFT JOIN programs pr ON pr.id = p.program_id
     LEFT JOIN kpi_set_items s ON s.kpi_set_id = pr.published_kpi_set_id AND s.source_kpi_id = pi.kpi_id
     WHERE pi.project_id = ?
     ORDER BY i.code`,
    [projectId]
  );
  return rows.map(({ evaluations_json, ...row }) => ({ ...row, evaluations: kpiDetailRows({ ...row, evaluations_json }) }));
}

export async function kpiCoverage(project) {
  const rows = await projectKpiRows(project.id);
  const pending = rows.filter((row) => (row.approval_status || 'approved') === 'pending');
  const rejected = rows.filter((row) => row.approval_status === 'rejected');
  const approved = rows.filter((row) => (row.approval_status || 'approved') === 'approved');
  return {
    rows,
    pending,
    rejected,
    approved,
    missing: rows.length === 0,
    allApproved: rows.length > 0 && pending.length === 0 && rejected.length === 0
  };
}

export async function approveProjectKpi(kpiId, actorId, note = '') {
  const row = await one('SELECT * FROM project_indicators WHERE id = ?', [kpiId]);
  if (!row) return null;
  await run(
    `UPDATE project_indicators SET approval_status = 'approved', review_note = ? WHERE id = ?`,
    [note || null, kpiId]
  );
  await audit({ actorId, action: 'project_kpi.approved', entity: 'project_indicator', entityId: kpiId });
  return one('SELECT * FROM project_indicators WHERE id = ?', [kpiId]);
}

export async function rejectProjectKpi(kpiId, actorId, reason) {
  const row = await one('SELECT * FROM project_indicators WHERE id = ?', [kpiId]);
  if (!row) return null;
  await run(
    `UPDATE project_indicators SET approval_status = 'rejected', review_note = ? WHERE id = ?`,
    [reason, kpiId]
  );
  await audit({ actorId, action: 'project_kpi.rejected', entity: 'project_indicator', entityId: kpiId, details: { reason } });
  return one('SELECT * FROM project_indicators WHERE id = ?', [kpiId]);
}

export async function approveAllProjectKpis(projectId, actorId) {
  await run(
    `UPDATE project_indicators SET approval_status = 'approved' WHERE project_id = ? AND COALESCE(approval_status, 'pending') != 'rejected'`,
    [projectId]
  );
  await audit({ actorId, action: 'project_kpi.approved_all', entity: 'project', entityId: projectId });
}

export async function ensureKpiDeliveryPlan(project) {
  if (!project) return { milestones: 0, tasks: 0 };
  if ((project.approval_status || 'approved') !== 'approved') return { milestones: 0, tasks: 0 };
  const coverage = await kpiCoverage(project);
  if (!coverage.allApproved) return { milestones: 0, tasks: 0 };

  const existing = await many('SELECT id, project_indicator_id FROM milestones WHERE project_id = ?', [project.id]);
  const linked = new Set(existing.map((row) => row.project_indicator_id).filter(Boolean));
  const budget = Number(project.budget_sar || 0);
  const share = coverage.approved.length ? Math.round((budget / coverage.approved.length) * 100) / 100 : 0;
  let createdMilestones = 0;
  let createdTasks = 0;
  let order = existing.length;

  for (const kpi of coverage.approved) {
    if (linked.has(kpi.id)) continue;
    order += 1;
    const msId = id('ms');
    await run(
      `INSERT INTO milestones (id, project_id, title_ar, title_en, start_date, due_date, amount_sar, status, criterion, target_value, project_indicator_id, description, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', 'kpi', ?, ?, ?, ?)`,
      [
        msId,
        project.id,
        `معلم مؤشر: ${kpi.name_ar}`,
        `KPI milestone: ${kpi.name_en}`,
        project.start_date || null,
        project.end_date || null,
        share,
        Number(kpi.target || 0),
        kpi.id,
        `${kpi.code} · target ${kpi.target || 0} ${kpi.unit || ''}`.trim(),
        order
      ]
    );
    createdMilestones += 1;
    const tasks = [
      [`تسجيل خط الأساس لمؤشر ${kpi.name_ar}`, `Record baseline for ${kpi.name_en}`],
      [`تحديث تقدم مؤشر ${kpi.name_ar}`, `Update progress for ${kpi.name_en}`],
      [`رفع أدلة إنجاز معلم ${kpi.name_ar}`, `Submit evidence for ${kpi.name_en} milestone`]
    ];
    for (const [titleAr, titleEn] of tasks) {
      await run(
        `INSERT INTO tasks (id, project_id, title, status, due_date, description, kind, related_id, created_at)
         VALUES (?, ?, ?, 'open', ?, ?, 'kpi', ?, ?)`,
        [id('tsk'), project.id, titleEn, project.end_date || null, titleAr, msId, now()]
      );
      createdTasks += 1;
    }
  }
  return { milestones: createdMilestones, tasks: createdTasks };
}

export function registerProjectKpis(app, { authRequired, requireRoles, ok, fail }) {
  app.post('/api/admin/projects/:id/kpis/approve-all', authRequired, requireRoles('super_admin'), async (req, res) => {
    const project = await one('SELECT * FROM projects WHERE id = ?', [req.params.id]);
    if (!project) return fail(res, 404, 'Project not found');
    await approveAllProjectKpis(project.id, req.user.id);
    const fresh = await one('SELECT * FROM projects WHERE id = ?', [project.id]);
    const created = await ensureKpiDeliveryPlan(fresh);
    ok(res, { indicators: await projectKpiRows(project.id), created });
  });

  app.post('/api/admin/project-indicators/:id/approve', authRequired, requireRoles('super_admin'), async (req, res) => {
    const row = await approveProjectKpi(req.params.id, req.user.id, req.body?.note || '');
    if (!row) return fail(res, 404, 'KPI not found');
    const project = await one('SELECT * FROM projects WHERE id = ?', [row.project_id]);
    const created = await ensureKpiDeliveryPlan(project);
    ok(res, { indicator: row, created });
  });

  app.post('/api/admin/project-indicators/:id/reject', authRequired, requireRoles('super_admin'), async (req, res) => {
    const reason = String(req.body?.reason || '').trim();
    if (!reason) return fail(res, 400, 'Rejection reason is required');
    const row = await rejectProjectKpi(req.params.id, req.user.id, reason);
    if (!row) return fail(res, 404, 'KPI not found');
    ok(res, row);
  });
}
