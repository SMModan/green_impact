import { many, one, run, now, id, audit } from './db.js';
import { KPI_DESCRIPTIONS } from './kpiDescriptions.js';

const SECTOR_NAMES = {
  afforestation: ['التشجير والغطاء النباتي', 'Afforestation and vegetation cover'],
  water: ['المياه', 'Water'],
  agriculture: ['الزراعة والأمن الغذائي', 'Agriculture and food security'],
  waste: ['النفايات والاقتصاد الدائري', 'Waste and circular economy'],
  climate: ['الطاقة والمناخ', 'Energy and climate'],
  community: ['المجتمع والتطوع', 'Community and volunteering'],
  economy: ['الأثر الاقتصادي', 'Economic impact'],
  roads: ['الطرق والبنية التحتية', 'Roads and infrastructure'],
  tourism: ['السياحة البيئية', 'Eco-tourism']
};

const LEGACY_TYPES = {
  pty_env: 'afforestation',
  pty_soc: 'community',
  pty_tou: 'tourism',
  pty_tec: 'climate',
  pty_eco: 'economy',
  pty_cap: 'community',
  pty_vol: 'community',
  pty_oth: 'afforestation'
};

const DEFAULT_TARGETS = {
  ind_01: 1000, ind_02: 80, ind_03: 1, ind_04: 1, ind_05: 80,
  ind_06: 150, ind_07: 70, ind_08: 10, ind_09: 75, ind_10: 100,
  ind_11: 17, ind_12: 10, ind_13: 10, ind_14: 50, ind_15: 10,
  ind_16: 10, ind_17: 1000, ind_18: 50, ind_19: 80, ind_20: 80,
  ind_21: 100, ind_22: 70, ind_23: 10000, ind_24: 20000, ind_25: 100,
  ind_26: 0, ind_27: 200, ind_28: 80
};

const DEFAULT_EVALUATIONS = {
  input: [
    ['توثيق الموارد والمدخلات', 'Resources and inputs are documented'],
    ['سجلات الحضور أو الاستخدام متاحة', 'Attendance or usage records are available']
  ],
  operational: [
    ['خطة تشغيل ومتابعة واضحة', 'Clear operating and monitoring plan'],
    ['قياسات دورية موثقة', 'Regular measurements are documented']
  ],
  output: [
    ['منهجية التنفيذ واضحة', 'Clear delivery methodology'],
    ['آلية التحقق من الكميات المنفذة', 'Method to verify delivered quantities']
  ],
  outcome: [
    ['تحديد خط الأساس وطريقة القياس', 'Baseline and measurement method defined'],
    ['أدلة موثوقة على التحسن', 'Reliable evidence of improvement']
  ],
  impact: [
    ['منهجية احتساب الأثر معتمدة', 'Approved impact calculation method'],
    ['استدامة الأثر بعد انتهاء المشروع', 'Impact is sustained after the project']
  ]
};

export function normalizeEvaluations(value) {
  let rows = value;
  if (typeof rows === 'string') {
    try { rows = JSON.parse(rows); } catch { rows = []; }
  }
  if (!Array.isArray(rows)) return [];
  const seen = new Set();
  const result = [];
  for (const row of rows.slice(0, 30)) {
    const source = typeof row === 'string' ? { title_en: row } : (row || {});
    const ar = String(source.title_ar || source.title || '').trim().slice(0, 200);
    const en = String(source.title_en || source.title || '').trim().slice(0, 200);
    if (!ar && !en) continue;
    let rowId = String(source.id || '').trim() || id('ev');
    if (seen.has(rowId)) rowId = id('ev');
    seen.add(rowId);
    const text = (key) => String(source[key] ?? '').trim().slice(0, 120);
    result.push({
      id: rowId,
      title_ar: ar || en,
      title_en: en || ar,
      level: text('level'),
      unit: text('unit'),
      national_baseline: text('national_baseline'),
      national_target: text('national_target')
    });
  }
  return result;
}

export function kpiDetailRows(kpi) {
  const rows = normalizeEvaluations(kpi.evaluations ?? kpi.evaluations_json ?? []);
  const primary = {
    id: rows[0]?.id || `ev_${kpi.id || 'main'}`,
    title_ar: kpi.name_ar || kpi.name_en || '',
    title_en: kpi.name_en || kpi.name_ar || '',
    level: kpi.level || 'output',
    unit: kpi.unit || '',
    national_baseline: kpi.national_baseline || '',
    national_target: kpi.national_target || ''
  };
  if (!rows.length) return [primary];
  if (!rows[0].level) return [{ ...primary, id: `ev_${kpi.id || 'main'}` }, ...rows.map((row) => ({ ...row, level: primary.level, unit: row.unit || primary.unit }))];
  return rows;
}

function ok(res, data) {
  res.json({ ok: true, data });
}

function fail(res, status, error) {
  res.status(status).json({ ok: false, error });
}

function slugCode(value) {
  return String(value || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function presentKpi(row) {
  if (!row) return null;
  return {
    id: row.id,
    project_type_id: row.project_type_id,
    indicator_id: row.indicator_id,
    code: row.code,
    name_ar: row.name_ar,
    name_en: row.name_en,
    description_ar: row.description_ar || '',
    description_en: row.description_en || '',
    unit: row.unit || '',
    level: row.level || '',
    national_baseline: row.national_baseline || '',
    national_target: row.national_target || '',
    default_baseline: Number(row.default_baseline || 0),
    default_target: Number(row.default_target || 0),
    sort_order: Number(row.sort_order || 0),
    evaluations: kpiDetailRows(row)
  };
}

function presentType(row, kpis = []) {
  if (!row) return null;
  return {
    id: row.id,
    code: row.code,
    name_ar: row.name_ar,
    name_en: row.name_en,
    description_ar: row.description_ar || '',
    description_en: row.description_en || '',
    sort_order: Number(row.sort_order || 0),
    status: row.status || 'active',
    sector_id: row.sector_id || null,
    kpi_count: kpis.length,
    kpis: kpis.map(presentKpi)
  };
}

async function kpisForType(typeId) {
  return many(
    `SELECT * FROM project_type_kpis WHERE project_type_id = ? ORDER BY sort_order, code`,
    [typeId]
  );
}

export async function listProjectTypes({ activeOnly = false } = {}) {
  const rows = await many(
    `SELECT * FROM project_types ${activeOnly ? "WHERE status = 'active'" : ''} ORDER BY sort_order, name_en`
  );
  const result = [];
  for (const row of rows) result.push(presentType(row, await kpisForType(row.id)));
  return result;
}

export async function findProjectType(code) {
  if (!code) return null;
  return one('SELECT * FROM project_types WHERE code = ?', [code]);
}

async function ensureIndicator({ code, name_ar, name_en, unit, level }) {
  const existing = await one('SELECT * FROM indicators WHERE code = ?', [code]);
  if (existing) {
    if (existing.standard) return existing.id;
    await run(
      `UPDATE indicators SET name_ar = ?, name_en = ?, unit = COALESCE(?, unit), level = COALESCE(?, level) WHERE id = ?`,
      [name_ar, name_en, unit || null, level || null, existing.id]
    );
    return existing.id;
  }
  const indicatorId = id('ind');
  await run(
    `INSERT INTO indicators (id, code, sector_id, name_ar, name_en, level, unit, baseline, target_2030, source, standard)
     VALUES (?, ?, NULL, ?, ?, ?, ?, NULL, NULL, 'Program Type KPI', FALSE)`,
    [indicatorId, code, name_ar, name_en, level || 'output', unit || 'count']
  );
  return indicatorId;
}

export async function attachProjectTypeKpis(projectId, typeCode, selectedIds = null, { approved = false } = {}) {
  const type = await findProjectType(typeCode);
  if (!type) return [];
  const kpis = await kpisForType(type.id);
  const selected = Array.isArray(selectedIds) ? new Set(selectedIds.map(String)) : null;
  const attached = [];
  for (const kpi of kpis) {
    if (selected && !selected.has(kpi.id) && !selected.has(kpi.code) && !selected.has(kpi.indicator_id)) continue;
    let indicatorId = kpi.indicator_id;
    if (!indicatorId) {
      indicatorId = await ensureIndicator(kpi);
      await run('UPDATE project_type_kpis SET indicator_id = ? WHERE id = ?', [indicatorId, kpi.id]);
    }
    const existing = await one(
      'SELECT id FROM project_indicators WHERE project_id = ? AND indicator_id = ?',
      [projectId, indicatorId]
    );
    if (existing) continue;
    const target = Number(kpi.default_target) > 0 ? Number(kpi.default_target) : 1;
    const rowId = id('pi');
    await run(
      `INSERT INTO project_indicators (id, project_id, indicator_id, baseline, target, current_value, approval_status, kpi_id)
       VALUES (?, ?, ?, ?, ?, 0, ?, ?)`,
      [rowId, projectId, indicatorId, Number(kpi.default_baseline || 0), target, approved ? 'approved' : 'pending', kpi.id]
    );
    attached.push(rowId);
  }
  return attached;
}

export async function typeHasKpis(typeCode) {
  const type = await findProjectType(typeCode);
  if (!type) return false;
  const row = await one('SELECT COUNT(*) AS c FROM project_type_kpis WHERE project_type_id = ?', [type.id]);
  return Number(row?.c || 0) > 0;
}

export async function ensureProjectTypeData() {
  await run(`UPDATE project_type_kpis SET description_ar = COALESCE(NULLIF(description_ar, ''), name_ar), description_en = COALESCE(NULLIF(description_en, ''), name_en)
    WHERE COALESCE(description_ar, '') = '' OR COALESCE(description_en, '') = ''`);
  await run(`UPDATE project_types SET description_en = 'Other Program Types whose KPIs are set by the platform admin.' WHERE description_en = 'Other project types whose KPIs are set by the platform admin.'`);
  await run(`UPDATE project_types SET description_ar = 'أنواع برامج أخرى يحدد مسؤول المنصة مؤشراتها.' WHERE description_ar = 'أنواع مشاريع أخرى يحدد مسؤول المنصة مؤشراتها.'`);
  await run(`UPDATE indicators SET source = 'Program Type KPI' WHERE source = 'Project type KPI'`);
  const existing = await many('SELECT * FROM project_types');
  const legacy = existing.filter((row) => LEGACY_TYPES[row.id]);
  const seeded = existing.some((row) => row.sector_id);
  if (!seeded && (existing.length === 0 || legacy.length)) {
    const t = now();
    for (const row of legacy) {
      await run('UPDATE project_types SET code = ? WHERE id = ?', [`LEGACY_${row.code}`, row.id]);
    }
    const sectors = await many('SELECT * FROM sectors ORDER BY sort_order');
    const bySector = {};
    for (const [index, sector] of sectors.entries()) {
      const code = slugCode(sector.code);
      const [nameAr, nameEn] = SECTOR_NAMES[sector.code] || [sector.name_ar, sector.name_en];
      let type = await findProjectType(code);
      if (!type) {
        const typeId = `pty_${sector.code}`;
        await run(
          `INSERT INTO project_types (id, code, name_ar, name_en, description_ar, description_en, sort_order, status, sector_id, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?)`,
          [typeId, code, nameAr, nameEn, sector.summary_ar || '', sector.summary_en || '', index + 1, sector.id, t, t]
        );
        type = { id: typeId, code };
      } else {
        await run('UPDATE project_types SET sector_id = ? WHERE id = ?', [sector.id, type.id]);
      }
      bySector[sector.code] = type;
      const indicators = await many('SELECT * FROM indicators WHERE sector_id = ? ORDER BY id', [sector.id]);
      for (const [order, indicator] of indicators.entries()) {
        const evaluations = [];
        const national = indicator.target_2030 && indicator.target_2030 !== 'n/a' ? indicator.target_2030 : '';
        const descEn = [`${indicator.name_en} (${indicator.unit || 'count'}).`, indicator.source ? `Source: ${indicator.source}.` : '', national ? `National 2030 target: ${national}.` : ''].filter(Boolean).join(' ');
        const descAr = [`${indicator.name_ar} (${indicator.unit || 'عدد'}).`, indicator.source ? `المصدر: ${indicator.source}.` : '', national ? `المستهدف الوطني 2030: ${national}.` : ''].filter(Boolean).join(' ');
        await run(
          `INSERT INTO project_type_kpis (id, project_type_id, indicator_id, code, name_ar, name_en, description_ar, description_en, unit, level, default_baseline, default_target, sort_order, evaluations_json, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?::jsonb, ?, ?)
           ON CONFLICT (project_type_id, code) DO NOTHING`,
          [id('ptk'), type.id, indicator.id, indicator.code, indicator.name_ar, indicator.name_en, descAr, descEn, indicator.unit, indicator.level, DEFAULT_TARGETS[indicator.id] ?? 1, order + 1, JSON.stringify(evaluations), t, t]
        );
      }
    }
    for (const row of legacy) {
      const target = bySector[LEGACY_TYPES[row.id]];
      if (target) await run('UPDATE projects SET project_type = ? WHERE project_type = ?', [target.code, row.code]);
      await run('DELETE FROM project_types WHERE id = ?', [row.id]);
    }
    await run(`UPDATE project_indicators pi SET kpi_id = k.id
      FROM project_type_kpis k
      WHERE pi.kpi_id IS NOT NULL AND k.indicator_id = pi.indicator_id
        AND NOT EXISTS (SELECT 1 FROM project_type_kpis old WHERE old.id = pi.kpi_id)`);
  }
  for (const [indicatorId, [ar, en]] of Object.entries(KPI_DESCRIPTIONS)) {
    const indicator = await one('SELECT name_ar, name_en, unit FROM indicators WHERE id = ?', [indicatorId]);
    if (!indicator) continue;
    const oldEn = `${indicator.name_en} (${indicator.unit || 'count'}).`;
    const oldAr = `${indicator.name_ar} (${indicator.unit || 'عدد'}).`;
    await run(`UPDATE project_type_kpis SET description_en = ?, description_ar = CASE WHEN description_ar LIKE ? THEN ? ELSE description_ar END
      WHERE indicator_id = ? AND description_en LIKE ?`, [en, `${oldAr}%`, ar, indicatorId, `${oldEn}%`]);
    await run(`UPDATE kpi_set_items SET description_en = ?, description_ar = CASE WHEN description_ar LIKE ? THEN ? ELSE description_ar END
      WHERE description_en LIKE ?`, [en, `${oldAr}%`, ar, `${oldEn}%`]);
  }
  await run(`UPDATE project_type_kpis k SET national_baseline = COALESCE(i.baseline, ''), national_target = COALESCE(i.target_2030, ''),
      level = COALESCE(NULLIF(k.level, ''), i.level), unit = COALESCE(NULLIF(k.unit, ''), i.unit)
    FROM indicators i WHERE i.id = k.indicator_id AND k.national_baseline IS NULL AND k.national_target IS NULL`);
  await run(`UPDATE project_type_kpis SET national_baseline = COALESCE(national_baseline, ''), national_target = COALESCE(national_target, '')
    WHERE national_baseline IS NULL OR national_target IS NULL`);
  const defaults = new Set(Object.values(DEFAULT_EVALUATIONS).flat().map(([, en]) => en));
  for (const table of ['project_type_kpis', 'kpi_set_items']) {
    const rows = await many(`SELECT id, evaluations_json FROM ${table} WHERE jsonb_array_length(evaluations_json) > 0`);
    for (const row of rows) {
      const list = normalizeEvaluations(row.evaluations_json);
      if (list.every((item) => defaults.has(item.title_en))) {
        await run(`UPDATE ${table} SET evaluations_json = '[]'::jsonb WHERE id = ?`, [row.id]);
      }
    }
  }
  await backfillProgramTypes();
}

async function backfillProgramTypes() {
  const types = await many(`SELECT * FROM project_types WHERE status = 'active' ORDER BY sort_order`);
  if (!types.length) return;
  const programs = await many(`SELECT id, sector_ids FROM programs WHERE COALESCE(program_type, '') = ''`);
  for (const program of programs) {
    const sectorIds = Array.isArray(program.sector_ids) ? program.sector_ids : [];
    let type = types.find((row) => row.sector_id && sectorIds.includes(row.sector_id));
    if (!type && program.id === 'prg_green') type = types.find((row) => row.code === 'ROADS');
    if (!type) {
      const used = await one(`SELECT project_type FROM projects WHERE program_id = ? AND project_type IS NOT NULL
        GROUP BY project_type ORDER BY COUNT(*) DESC LIMIT 1`, [program.id]);
      type = used && types.find((row) => row.code === used.project_type);
    }
    if (!type) {
      const sector = await one(`SELECT ps.sector_id FROM project_sectors ps JOIN projects p ON p.id = ps.project_id
        WHERE p.program_id = ? GROUP BY ps.sector_id ORDER BY COUNT(*) DESC LIMIT 1`, [program.id]);
      type = sector && types.find((row) => row.sector_id === sector.sector_id);
    }
    type = type || types[0];
    await run('UPDATE programs SET program_type = ?, sector_ids = ?::jsonb WHERE id = ?',
      [type.code, JSON.stringify(type.sector_id ? [type.sector_id] : sectorIds), program.id]);
  }
}

function readTypeBody(body = {}, current = null) {
  const nameAr = String(body.name_ar ?? current?.name_ar ?? '').trim();
  const nameEn = String(body.name_en ?? current?.name_en ?? '').trim();
  const code = slugCode(body.code ?? current?.code ?? nameEn);
  if (!nameAr) return { error: 'Arabic name is required' };
  if (!nameEn) return { error: 'English name is required' };
  if (!code) return { error: 'Program Type code is required' };
  const status = ['active', 'inactive'].includes(body.status) ? body.status : (current?.status || 'active');
  return {
    code,
    name_ar: nameAr,
    name_en: nameEn,
    description_ar: String(body.description_ar ?? current?.description_ar ?? '').trim(),
    description_en: String(body.description_en ?? current?.description_en ?? '').trim(),
    sort_order: body.sort_order == null || body.sort_order === '' ? Number(current?.sort_order || 0) : Number(body.sort_order),
    status
  };
}

function readKpiBody(body = {}, current = null) {
  const nameAr = String(body.name_ar ?? current?.name_ar ?? '').trim();
  const nameEn = String(body.name_en ?? current?.name_en ?? '').trim();
  const code = slugCode(body.code ?? current?.code ?? nameEn).replace(/_/g, '-');
  if (!nameAr) return { error: 'Arabic KPI name is required' };
  if (!nameEn) return { error: 'English KPI name is required' };
  if (!code) return { error: 'KPI code is required' };
  const baseline = Number(body.default_baseline ?? current?.default_baseline ?? 0);
  const target = Number(body.default_target ?? current?.default_target ?? 0);
  if (!Number.isFinite(baseline) || baseline < 0) return { error: 'Baseline must be zero or more' };
  if (!Number.isFinite(target) || target < 0) return { error: 'Target must be zero or more' };
  const incoming = Array.isArray(body.evaluations) ? normalizeEvaluations(body.evaluations) : null;
  const first = incoming?.[0]?.level ? incoming[0] : null;
  const parsed = {
    code,
    name_ar: nameAr,
    name_en: nameEn,
    description_ar: String(body.description_ar ?? current?.description_ar ?? '').trim(),
    description_en: String(body.description_en ?? current?.description_en ?? '').trim(),
    unit: first ? first.unit : String(body.unit ?? current?.unit ?? '').trim(),
    level: first ? first.level : (String(body.level ?? current?.level ?? 'output').trim() || 'output'),
    national_baseline: first ? first.national_baseline : String(body.national_baseline ?? current?.national_baseline ?? '').trim().slice(0, 120),
    national_target: first ? first.national_target : String(body.national_target ?? current?.national_target ?? '').trim().slice(0, 120),
    default_baseline: baseline,
    default_target: target,
    sort_order: body.sort_order == null || body.sort_order === '' ? Number(current?.sort_order || 0) : Number(body.sort_order),
    evaluations: incoming ?? normalizeEvaluations(current?.evaluations_json ?? [])
  };
  parsed.evaluations = kpiDetailRows({ ...parsed, id: current?.id || id('ptk') });
  if (!incoming && current) {
    parsed.evaluations[0] = { ...parsed.evaluations[0], level: parsed.level, unit: parsed.unit, national_baseline: parsed.national_baseline, national_target: parsed.national_target };
  }
  return parsed;
}

export function registerProjectTypes(app, { authRequired, requireRoles }) {
  app.get('/api/project-types', authRequired, async (_req, res) => {
    ok(res, await listProjectTypes({ activeOnly: true }));
  });

  app.get('/api/admin/project-types', authRequired, requireRoles('super_admin'), async (_req, res) => {
    ok(res, await listProjectTypes());
  });

  app.get('/api/admin/project-types/:id', authRequired, requireRoles('super_admin'), async (req, res) => {
    const row = await one('SELECT * FROM project_types WHERE id = ?', [req.params.id]);
    if (!row) return fail(res, 404, 'Program Type not found');
    ok(res, presentType(row, await kpisForType(row.id)));
  });

  app.post('/api/admin/project-types', authRequired, requireRoles('super_admin'), async (req, res) => {
    const parsed = readTypeBody(req.body || {});
    if (parsed.error) return fail(res, 400, parsed.error);
    const duplicate = await one('SELECT id FROM project_types WHERE code = ?', [parsed.code]);
    if (duplicate) return fail(res, 400, 'A Program Type with this code already exists');
    const typeId = id('pty');
    const t = now();
    const maxOrder = await one('SELECT COALESCE(MAX(sort_order), 0) AS n FROM project_types');
    await run(
      `INSERT INTO project_types (id, code, name_ar, name_en, description_ar, description_en, sort_order, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [typeId, parsed.code, parsed.name_ar, parsed.name_en, parsed.description_ar, parsed.description_en, parsed.sort_order || Number(maxOrder?.n || 0) + 1, parsed.status, t, t]
    );
    await audit({ actorId: req.user.id, action: 'project_type.created', entity: 'project_type', entityId: typeId, details: { code: parsed.code } });
    ok(res, presentType(await one('SELECT * FROM project_types WHERE id = ?', [typeId]), []));
  });

  app.patch('/api/admin/project-types/:id', authRequired, requireRoles('super_admin'), async (req, res) => {
    const current = await one('SELECT * FROM project_types WHERE id = ?', [req.params.id]);
    if (!current) return fail(res, 404, 'Program Type not found');
    const parsed = readTypeBody(req.body || {}, current);
    if (parsed.error) return fail(res, 400, parsed.error);
    const duplicate = await one('SELECT id FROM project_types WHERE code = ? AND id != ?', [parsed.code, current.id]);
    if (duplicate) return fail(res, 400, 'A Program Type with this code already exists');
    if (parsed.code !== current.code) {
      await run('UPDATE projects SET project_type = ? WHERE project_type = ?', [parsed.code, current.code]);
      await run('UPDATE programs SET program_type = ? WHERE program_type = ?', [parsed.code, current.code]);
    }
    await run(
      `UPDATE project_types SET code = ?, name_ar = ?, name_en = ?, description_ar = ?, description_en = ?, sort_order = ?, status = ?, updated_at = ?
       WHERE id = ?`,
      [parsed.code, parsed.name_ar, parsed.name_en, parsed.description_ar, parsed.description_en, parsed.sort_order, parsed.status, now(), current.id]
    );
    await audit({ actorId: req.user.id, action: 'project_type.updated', entity: 'project_type', entityId: current.id, details: { code: parsed.code } });
    ok(res, presentType(await one('SELECT * FROM project_types WHERE id = ?', [current.id]), await kpisForType(current.id)));
  });

  app.delete('/api/admin/project-types/:id', authRequired, requireRoles('super_admin'), async (req, res) => {
    const current = await one('SELECT * FROM project_types WHERE id = ?', [req.params.id]);
    if (!current) return fail(res, 404, 'Program Type not found');
    const used = await one('SELECT COUNT(*) AS c FROM projects WHERE project_type = ?', [current.code]);
    if (Number(used?.c || 0) > 0) return fail(res, 400, 'This Program Type is used by existing projects. Deactivate it instead.');
    const usedByProgram = await one('SELECT COUNT(*) AS c FROM programs WHERE program_type = ?', [current.code]);
    if (Number(usedByProgram?.c || 0) > 0) return fail(res, 400, 'This Program Type is used by existing programs. Deactivate it instead.');
    await run('DELETE FROM project_types WHERE id = ?', [current.id]);
    await audit({ actorId: req.user.id, action: 'project_type.deleted', entity: 'project_type', entityId: current.id, details: { code: current.code } });
    ok(res, { id: current.id });
  });

  app.post('/api/admin/project-types/:id/kpis', authRequired, requireRoles('super_admin'), async (req, res) => {
    const type = await one('SELECT * FROM project_types WHERE id = ?', [req.params.id]);
    if (!type) return fail(res, 404, 'Program Type not found');
    const parsed = readKpiBody(req.body || {});
    if (parsed.error) return fail(res, 400, parsed.error);
    const duplicate = await one('SELECT id FROM project_type_kpis WHERE project_type_id = ? AND code = ?', [type.id, parsed.code]);
    if (duplicate) return fail(res, 400, 'This KPI code already exists on the Program Type');
    const indicatorId = await ensureIndicator(parsed);
    const kpiId = id('ptk');
    const t = now();
    const maxOrder = await one('SELECT COALESCE(MAX(sort_order), 0) AS n FROM project_type_kpis WHERE project_type_id = ?', [type.id]);
    await run(
      `INSERT INTO project_type_kpis (id, project_type_id, indicator_id, code, name_ar, name_en, description_ar, description_en, unit, level, default_baseline, default_target, sort_order, evaluations_json, national_baseline, national_target, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?::jsonb, ?, ?, ?, ?)`,
      [kpiId, type.id, indicatorId, parsed.code, parsed.name_ar, parsed.name_en, parsed.description_ar, parsed.description_en, parsed.unit, parsed.level, parsed.default_baseline, parsed.default_target, parsed.sort_order || Number(maxOrder?.n || 0) + 1, JSON.stringify(parsed.evaluations), parsed.national_baseline, parsed.national_target, t, t]
    );
    await audit({ actorId: req.user.id, action: 'project_type_kpi.created', entity: 'project_type_kpi', entityId: kpiId, details: { type: type.code, code: parsed.code } });
    ok(res, presentKpi(await one('SELECT * FROM project_type_kpis WHERE id = ?', [kpiId])));
  });

  app.patch('/api/admin/project-type-kpis/:id', authRequired, requireRoles('super_admin'), async (req, res) => {
    const current = await one('SELECT * FROM project_type_kpis WHERE id = ?', [req.params.id]);
    if (!current) return fail(res, 404, 'KPI not found');
    const parsed = readKpiBody(req.body || {}, current);
    if (parsed.error) return fail(res, 400, parsed.error);
    const duplicate = await one(
      'SELECT id FROM project_type_kpis WHERE project_type_id = ? AND code = ? AND id != ?',
      [current.project_type_id, parsed.code, current.id]
    );
    if (duplicate) return fail(res, 400, 'This KPI code already exists on the Program Type');
    const indicatorId = await ensureIndicator(parsed);
    await run(
      `UPDATE project_type_kpis SET indicator_id = ?, code = ?, name_ar = ?, name_en = ?, description_ar = ?, description_en = ?, unit = ?, level = ?, default_baseline = ?, default_target = ?, sort_order = ?, evaluations_json = ?::jsonb, national_baseline = ?, national_target = ?, updated_at = ?
       WHERE id = ?`,
      [indicatorId, parsed.code, parsed.name_ar, parsed.name_en, parsed.description_ar, parsed.description_en, parsed.unit, parsed.level, parsed.default_baseline, parsed.default_target, parsed.sort_order, JSON.stringify(parsed.evaluations), parsed.national_baseline, parsed.national_target, now(), current.id]
    );
    await audit({ actorId: req.user.id, action: 'project_type_kpi.updated', entity: 'project_type_kpi', entityId: current.id, details: { code: parsed.code } });
    ok(res, presentKpi(await one('SELECT * FROM project_type_kpis WHERE id = ?', [current.id])));
  });

  app.delete('/api/admin/project-type-kpis/:id', authRequired, requireRoles('super_admin'), async (req, res) => {
    const current = await one('SELECT * FROM project_type_kpis WHERE id = ?', [req.params.id]);
    if (!current) return fail(res, 404, 'KPI not found');
    await run('DELETE FROM project_type_kpis WHERE id = ?', [current.id]);
    await audit({ actorId: req.user.id, action: 'project_type_kpi.deleted', entity: 'project_type_kpi', entityId: current.id, details: { code: current.code } });
    ok(res, { id: current.id });
  });
}
