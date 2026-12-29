import { many, one, run, now, id, audit, notify } from './db.js';
import { findProjectType, kpiDetailRows, normalizeEvaluations } from './projectTypes.js';

function parseJson(value, fallback) {
  if (value == null || value === '') return fallback;
  if (typeof value === 'object') return value;
  try { return JSON.parse(value); } catch { return fallback; }
}

function asList(value) {
  if (Array.isArray(value)) return value.map(String).filter(Boolean);
  if (typeof value === 'string' && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed.map(String).filter(Boolean);
    } catch { /* ignore */ }
    return value.split(',').map((item) => item.trim()).filter(Boolean);
  }
  return [];
}

export function presentKpiItem(row) {
  if (!row) return null;
  const { evaluations_json, ...rest } = row;
  return {
    ...rest,
    mandatory: row.mandatory === true || row.mandatory === 't' || row.mandatory === 1,
    evaluations: row.level ? kpiDetailRows({ ...row, evaluations: row.evaluations ?? evaluations_json ?? [] }) : normalizeEvaluations(row.evaluations ?? evaluations_json ?? [])
  };
}

export async function loadKpiSet(setId) {
  const set = await one('SELECT * FROM kpi_sets WHERE id = ?', [setId]);
  if (!set) return null;
  const items = (await many('SELECT * FROM kpi_set_items WHERE kpi_set_id = ? ORDER BY sort_order, created_at', [set.id])).map(presentKpiItem);
  return { ...set, items };
}

export async function publishedKpiSetForProgram(programId) {
  if (!programId) return null;
  const program = await one('SELECT published_kpi_set_id FROM programs WHERE id = ?', [programId]);
  if (program?.published_kpi_set_id) return loadKpiSet(program.published_kpi_set_id);
  const latest = await one(`SELECT id FROM kpi_sets WHERE program_id = ? AND status = 'published' ORDER BY version DESC LIMIT 1`, [programId]);
  return latest ? loadKpiSet(latest.id) : null;
}

function withDescription(item, source = null) {
  const nameAr = item.name_ar || item.name_en || '';
  const nameEn = item.name_en || item.name_ar || '';
  const unit = item.unit || source?.unit || '';
  const descAr = String(item.description_ar || '').trim() || String(source?.description_ar || '').trim()
    || `يقيس هذا المؤشر ${nameAr}${unit ? ` بوحدة ${unit}` : ''}.`;
  const descEn = String(item.description_en || '').trim() || String(source?.description_en || '').trim()
    || `This KPI measures ${nameEn}${unit ? ` in ${unit}` : ''}.`;
  const evaluations = normalizeEvaluations(item.evaluations ?? item.evaluations_json ?? []);
  return presentKpiItem({
    ...item,
    code: item.code || source?.code || '',
    name_ar: nameAr,
    name_en: nameEn,
    unit,
    level: item.level || source?.level || 'output',
    national_baseline: item.national_baseline ?? source?.national_baseline ?? '',
    national_target: item.national_target ?? source?.national_target ?? '',
    description_ar: descAr,
    description_en: descEn,
    evaluations: evaluations.length ? evaluations : normalizeEvaluations(source?.evaluations_json ?? [])
  });
}

async function typeKpiCatalogue() {
  return many(`SELECT k.*, i.source FROM project_type_kpis k LEFT JOIN indicators i ON i.id = k.indicator_id ORDER BY k.sort_order, k.code`);
}

function matchTypeKpi(catalogue, item) {
  const en = String(item.name_en || '').trim().toLowerCase();
  const ar = String(item.name_ar || '').trim();
  return catalogue.find((row) => item.source_kpi_id && row.id === item.source_kpi_id)
    || catalogue.find((row) => item.indicator_id && row.indicator_id === item.indicator_id)
    || catalogue.find((row) => (en && row.name_en.toLowerCase() === en) || (ar && row.name_ar === ar))
    || null;
}

function typeKpiToItem(kpi, index, overrides = {}) {
  return withDescription({
    id: kpi.id,
    code: kpi.code,
    level: kpi.level || '',
    national_baseline: kpi.national_baseline || '',
    national_target: kpi.national_target || '',
    name_ar: kpi.name_ar,
    name_en: kpi.name_en,
    description_ar: kpi.description_ar,
    description_en: kpi.description_en,
    parameter: kpi.code,
    required_value: Number(kpi.default_target) > 0 ? String(Number(kpi.default_target)) : '',
    unit: kpi.unit,
    mandatory: true,
    source_clause: kpi.source || '',
    source_page: '',
    sort_order: index + 1,
    evaluations_json: kpi.evaluations_json,
    source_kpi_id: kpi.id,
    ...overrides
  });
}

export async function projectKpiChecklist(projectOrId) {
  const projectId = typeof projectOrId === 'string' ? projectOrId : (projectOrId?.project_id || projectOrId?.id);
  const project = projectId ? await one('SELECT id, program_id, project_type FROM projects WHERE id = ?', [projectId]) : null;
  if (!project) return { set: null, items: [] };
  const catalogue = await typeKpiCatalogue();
  const indicators = await many(
    `SELECT pi.id, pi.indicator_id, pi.kpi_id, pi.target, i.code, i.name_ar, i.name_en, i.unit, i.source, i.level, i.baseline, i.target_2030
     FROM project_indicators pi JOIN indicators i ON i.id = pi.indicator_id
     WHERE pi.project_id = ? AND COALESCE(pi.approval_status, 'approved') <> 'rejected'
     ORDER BY i.code`,
    [project.id]
  );
  const indicatorItems = indicators.map((row, index) => {
    const source = matchTypeKpi(catalogue, { source_kpi_id: row.kpi_id, indicator_id: row.indicator_id });
    const base = source || { id: null, name_ar: row.name_ar, name_en: row.name_en, code: row.code, unit: row.unit, source: row.source, default_target: row.target, level: row.level, national_baseline: row.baseline, national_target: row.target_2030 };
    return typeKpiToItem(base, index, {
      id: row.id,
      required_value: Number(row.target) > 0 ? String(Number(row.target)) : '',
      source_kpi_id: source?.id || null
    });
  });

  const set = await publishedKpiSetForProgram(project.program_id);
  if (set?.items?.length) {
    const chosen = new Map(indicators.filter((row) => row.kpi_id).map((row) => [row.kpi_id, row]));
    const items = set.items
      .filter((item) => !item.source_kpi_id || !chosen.size || chosen.has(item.source_kpi_id))
      .map((item) => {
        const row = chosen.get(item.source_kpi_id);
        const target = row && Number(row.target) > 0 ? String(Number(row.target)) : item.required_value;
        return withDescription({ ...item, required_value: target }, matchTypeKpi(catalogue, item));
      });
    if (items.length) return { set, items };
  }
  if (indicatorItems.length) return { set: null, items: indicatorItems };

  const program = project.program_id ? await one('SELECT program_type FROM programs WHERE id = ?', [project.program_id]) : null;
  let type = await findProjectType(project.project_type || program?.program_type);
  if (!type) {
    type = await one(`SELECT pt.* FROM project_sectors ps JOIN project_types pt ON pt.sector_id = ps.sector_id WHERE ps.project_id = ? LIMIT 1`, [project.id]);
  }
  if (!type) return { set: null, items: [] };
  return { set: null, items: catalogue.filter((row) => row.project_type_id === type.id).map((row, index) => typeKpiToItem(row, index)) };
}

export async function freezeTenderKpis(tenderId, project) {
  const { set, items } = await projectKpiChecklist(project);
  if (!items.length) {
    await run('UPDATE tenders SET kpi_set_id = NULL, kpi_snapshot_json = NULL WHERE id = ?', [tenderId]);
    return null;
  }
  const snapshot = {
    kpi_set_id: set?.id || null,
    version: set?.version || null,
    frozen_at: now(),
    document_path: set?.document_path || null,
    items
  };
  await run('UPDATE tenders SET kpi_set_id = ?, kpi_snapshot_json = ?::jsonb WHERE id = ?', [set?.id || null, JSON.stringify(snapshot), tenderId]);
  return snapshot;
}

export async function ensureTenderKpis(tender) {
  if (!tender || tenderKpiItems(tender).length) return tender;
  const status = tender.tender_status || tender.status;
  if (status !== 'open') return tender;
  const snapshot = await freezeTenderKpis(tender.tender_id || tender.id, tender.project_id);
  if (!snapshot) return tender;
  return { ...tender, kpi_set_id: snapshot.kpi_set_id, kpi_snapshot_json: snapshot };
}

export function tenderKpiItems(tender) {
  const snapshot = parseJson(tender?.kpi_snapshot_json, null);
  if (snapshot?.items?.length) return snapshot.items.map(presentKpiItem);
  return [];
}

export async function loadBidKpiAnswers(bidId) {
  return many('SELECT * FROM bid_kpi_answers WHERE bid_id = ? ORDER BY kpi_item_id', [bidId]);
}

function bidFiles(req) {
  if (Array.isArray(req.files)) {
    const map = {};
    for (const file of req.files) {
      if (!map[file.fieldname]) map[file.fieldname] = [];
      map[file.fieldname].push(file);
    }
    return map;
  }
  return req.files || {};
}

function readBidKpiSelection(tender, req) {
  const items = tenderKpiItems(tender);
  const raw = req.body?.kpi_answers;
  const parsed = parseJson(raw, Array.isArray(raw) ? raw : []);
  const answers = Array.isArray(parsed) ? parsed : [];
  const byId = Object.fromEntries(answers.map((row) => [row.kpi_item_id || row.id, row]));
  const explicit = answers.some((row) => row && row.selected !== undefined);
  const selected = items.filter((item) => {
    const row = byId[item.id];
    if (!row) return false;
    if (explicit) return row.selected === true || row.selected === 'true';
    return Boolean(String(row.answer_text || row.answer || '').trim());
  });
  return { items, byId, selected };
}

export function validateBidKpiSelection(tender, req) {
  const { items, selected } = readBidKpiSelection(tender, req);
  if (items.length && !selected.length) return 'Select at least one KPI you can provide';
  return '';
}

export async function saveBidKpiAnswers(bidId, tender, req, { requireAnswers = true } = {}) {
  const { items, byId, selected } = readBidKpiSelection(tender, req);
  if (!items.length) return [];
  if (requireAnswers && !selected.length) {
    const error = new Error('Select at least one KPI you can provide');
    error.status = 400;
    throw error;
  }
  const files = bidFiles(req);
  const existing = await loadBidKpiAnswers(bidId);
  const existingByItem = Object.fromEntries(existing.map((row) => [row.kpi_item_id, row]));
  const selectedIds = new Set(selected.map((item) => item.id));
  for (const row of existing) {
    if (!selectedIds.has(row.kpi_item_id)) await run('DELETE FROM bid_kpi_answers WHERE id = ?', [row.id]);
  }
  for (const item of selected) {
    const incoming = byId[item.id] || {};
    const answerText = String(incoming.answer_text || incoming.answer || '').trim();
    const file = files[`kpi_file_${item.id}`]?.[0];
    const documentPath = file ? `/uploads/${file.filename}` : (existingByItem[item.id]?.document_path || incoming.document_path || null);
    const current = existingByItem[item.id];
    if (current) {
      await run(
        `UPDATE bid_kpi_answers SET answer_text = ?, document_path = ?, review_status = 'pending', review_note = NULL, reviewed_by = NULL, reviewed_at = NULL, evaluation_results_json = '[]'::jsonb WHERE id = ?`,
        [answerText, documentPath, current.id]
      );
    } else {
      await run(
        `INSERT INTO bid_kpi_answers (id, bid_id, kpi_item_id, answer_text, document_path, review_status)
         VALUES (?, ?, ?, ?, ?, 'pending')`,
        [id('bka'), bidId, item.id, answerText, documentPath]
      );
    }
  }
  await run(`UPDATE bids SET technical_status = 'pending', technical_review_note = NULL, technical_reviewed_at = NULL, technical_reviewed_by = NULL WHERE id = ?`, [bidId]);
  return loadBidKpiAnswers(bidId);
}

export async function attachBidKpis(bid, tender) {
  const items = tenderKpiItems(tender);
  const answers = await loadBidKpiAnswers(bid.id);
  const byItem = Object.fromEntries(answers.map((row) => [row.kpi_item_id, row]));
  const offered = items.filter((item) => byItem[item.id]);
  return {
    ...bid,
    technical_status: bid.technical_status || 'pending',
    kpi_total: items.length,
    kpi_answers: offered.map((item) => {
      const { evaluation_results_json, ...answer } = byItem[item.id];
      return { ...item, ...answer, kpi_item_id: item.id, selected: true, evaluation_results: asList(parseJson(evaluation_results_json, [])) };
    }),
    kpi_not_offered: offered.length ? items.filter((item) => !byItem[item.id]) : []
  };
}

export function financialVisible(bid, viewerRole) {
  if (!tenderHasKpisHint(bid)) return true;
  if (viewerRole === 'provider') return true;
  return (bid.technical_status || 'pending') === 'complied';
}

function tenderHasKpisHint(bid) {
  return Array.isArray(bid.kpi_answers) && bid.kpi_answers.length > 0;
}

async function canManageProgram(req, program) {
  if (!program) return false;
  if (req.user.role === 'super_admin' || req.user.role === 'platform_staff') return true;
  return program.organization_id === req.user.organization_id && ['org_admin', 'org_member'].includes(req.user.role);
}

function withPrimaryDetail(item) {
  const rows = normalizeEvaluations(item.evaluations ?? item.evaluations_json ?? []);
  const first = rows[0]?.level ? rows[0] : null;
  const next = first ? { ...item, level: first.level, unit: first.unit, national_baseline: first.national_baseline, national_target: first.national_target } : { ...item };
  next.level = next.level || 'output';
  next.evaluations = kpiDetailRows({ ...next, id: next.id || id('kpi'), evaluations: rows });
  return next;
}

async function insertKpiItem(setId, source) {
  const item = withPrimaryDetail(source);
  await run(
    `INSERT INTO kpi_set_items (id, kpi_set_id, name_ar, name_en, description_ar, description_en, parameter, required_value, unit, mandatory, source_clause, source_page, sort_order, evaluations_json, source_kpi_id, level, national_baseline, national_target, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?::jsonb, ?, ?, ?, ?, ?)`,
    [id('kpi'), setId, item.name_ar || item.name_en, item.name_en || item.name_ar, item.description_ar || '', item.description_en || '', item.parameter || '', item.required_value || '', item.unit || '', item.mandatory !== false, item.source_clause || '', item.source_page || '', item.sort_order || 0, JSON.stringify(normalizeEvaluations(item.evaluations ?? item.evaluations_json ?? [])), item.source_kpi_id || null, item.level || 'output', item.national_baseline || '', item.national_target || '', now()]
  );
}

async function typeKpiItems(programId) {
  const program = await one('SELECT program_type FROM programs WHERE id = ?', [programId]);
  const type = await findProjectType(program?.program_type);
  if (!type) return [];
  const kpis = await many(
    `SELECT k.*, i.source FROM project_type_kpis k LEFT JOIN indicators i ON i.id = k.indicator_id
     WHERE k.project_type_id = ? ORDER BY k.sort_order, k.code`,
    [type.id]
  );
  return kpis.map((kpi, index) => ({
    name_ar: kpi.name_ar,
    name_en: kpi.name_en,
    description_ar: kpi.description_ar,
    description_en: kpi.description_en,
    parameter: kpi.code,
    required_value: Number(kpi.default_target) > 0 ? String(Number(kpi.default_target)) : '',
    unit: kpi.unit,
    level: kpi.level,
    national_baseline: kpi.national_baseline,
    national_target: kpi.national_target,
    mandatory: true,
    source_clause: kpi.source || '',
    sort_order: index + 1,
    evaluations_json: kpi.evaluations_json,
    source_kpi_id: kpi.id
  }));
}

export async function seedProgramKpiSet(programId, userId) {
  const existing = await one('SELECT id FROM kpi_sets WHERE program_id = ? LIMIT 1', [programId]);
  if (existing) return null;
  const items = await typeKpiItems(programId);
  if (!items.length) return null;
  const setId = id('kps');
  await run(
    `INSERT INTO kpi_sets (id, program_id, version, status, notes, created_by, published_by, created_at, published_at)
     VALUES (?, ?, 1, 'published', ?, ?, ?, ?, ?)`,
    [setId, programId, 'Predefined KPIs from the Program Type.', userId, userId, now(), now()]
  );
  for (const item of items) await insertKpiItem(setId, item);
  await run('UPDATE programs SET published_kpi_set_id = ? WHERE id = ?', [setId, programId]);
  return loadKpiSet(setId);
}

async function draftSetForProgram(programId, userId) {
  const draft = await one(`SELECT * FROM kpi_sets WHERE program_id = ? AND status = 'draft' ORDER BY version DESC LIMIT 1`, [programId]);
  if (draft) return loadKpiSet(draft.id);
  const published = await publishedKpiSetForProgram(programId);
  const version = Number(published?.version || 0) + 1;
  const setId = id('kps');
  await run(
    `INSERT INTO kpi_sets (id, program_id, version, status, document_path, notes, created_by, created_at)
     VALUES (?, ?, ?, 'draft', ?, ?, ?, ?)`,
    [setId, programId, version, published?.document_path || null, published?.notes || '', userId, now()]
  );
  const items = published ? published.items : await typeKpiItems(programId);
  for (const item of items || []) await insertKpiItem(setId, item);
  return loadKpiSet(setId);
}

export async function ensureKpiWorkflowData() {
  const seeded = await many(`SELECT * FROM kpi_sets WHERE notes = 'Seeded program KPI set for bidding.'`);
  for (const set of seeded) {
    const items = await typeKpiItems(set.program_id);
    if (!items.length) continue;
    await run('DELETE FROM kpi_set_items WHERE kpi_set_id = ?', [set.id]);
    for (const item of items) await insertKpiItem(set.id, item);
    await run(`UPDATE kpi_sets SET notes = 'Predefined KPIs from the Program Type.' WHERE id = ?`, [set.id]);
  }
  const bare = await many(`SELECT p.id FROM programs p WHERE NOT EXISTS (SELECT 1 FROM kpi_sets s WHERE s.program_id = p.id)`);
  for (const program of bare) await seedProgramKpiSet(program.id, null);

  const catalogue = await typeKpiCatalogue();
  const missing = await many(`SELECT * FROM kpi_set_items WHERE COALESCE(description_en, '') = '' OR COALESCE(description_ar, '') = '' OR level IS NULL`);
  for (const item of missing) {
    const filled = withDescription(item, matchTypeKpi(catalogue, item));
    await run('UPDATE kpi_set_items SET description_ar = ?, description_en = ?, evaluations_json = ?::jsonb, level = ?, national_baseline = ?, national_target = ? WHERE id = ?',
      [filled.description_ar, filled.description_en, JSON.stringify(filled.evaluations), filled.level || 'output', filled.national_baseline, filled.national_target, item.id]);
  }

  const tenders = await many(`SELECT t.id, t.project_id, t.status, t.kpi_snapshot_json,
      EXISTS (SELECT 1 FROM bid_kpi_answers a JOIN bids b ON b.id = a.bid_id WHERE b.tender_id = t.id) AS answered
    FROM tenders t`);
  for (const tender of tenders) {
    const snapshot = parseJson(tender.kpi_snapshot_json, null);
    const outdated = !snapshot?.items?.length || snapshot.items.some((item) => item.national_target === undefined || !item.level);
    if (!outdated) continue;
    if (!tender.answered && (tender.status === 'open' || snapshot)) {
      await freezeTenderKpis(tender.id, tender.project_id);
    } else if (snapshot?.items?.length) {
      snapshot.items = snapshot.items.map((item) => withDescription(item, matchTypeKpi(catalogue, item)));
      await run('UPDATE tenders SET kpi_snapshot_json = ?::jsonb WHERE id = ?', [JSON.stringify(snapshot), tender.id]);
    }
  }
}

export function registerKpiSets(app, { authRequired, requireRoles, ok, fail, upload }) {
  app.get('/api/lookups', authRequired, async (_req, res) => {
    ok(res, {
      sectors: await many('SELECT id, code, name_ar, name_en FROM sectors ORDER BY sort_order'),
      regions: await many('SELECT id, name_ar, name_en FROM regions ORDER BY name_en')
    });
  });

  app.get('/api/programs/:id/kpi-sets', authRequired, async (req, res) => {
    const program = await one('SELECT * FROM programs WHERE id = ?', [req.params.id]);
    if (!program) return fail(res, 404, 'Program not found');
    if (req.user.role !== 'government' && !(await canManageProgram(req, program)) && req.user.role !== 'super_admin') {
      if (req.user.role !== 'provider') return fail(res, 403, 'Forbidden');
    }
    const sets = await many('SELECT * FROM kpi_sets WHERE program_id = ? ORDER BY version DESC', [program.id]);
    const detailed = [];
    for (const set of sets) detailed.push(await loadKpiSet(set.id));
    ok(res, {
      program: {
        ...program,
        region_ids: parseJson(program.region_ids, []),
        sector_ids: parseJson(program.sector_ids, [])
      },
      published: await publishedKpiSetForProgram(program.id),
      sets: detailed
    });
  });

  app.post('/api/programs/:id/kpi-sets', authRequired, requireRoles('org_admin', 'org_member', 'super_admin', 'platform_staff'), async (req, res) => {
    const program = await one('SELECT * FROM programs WHERE id = ?', [req.params.id]);
    if (!program || !(await canManageProgram(req, program))) return fail(res, 403, 'Forbidden');
    const draft = await draftSetForProgram(program.id, req.user.id);
    await audit({ actorId: req.user.id, organizationId: program.organization_id, action: 'kpi_set.drafted', entity: 'kpi_set', entityId: draft.id });
    ok(res, draft);
  });

  app.post('/api/kpi-sets/:id/document', authRequired, requireRoles('org_admin', 'org_member', 'super_admin', 'platform_staff'), upload.single('file'), async (req, res) => {
    const set = await one('SELECT * FROM kpi_sets WHERE id = ?', [req.params.id]);
    const program = set ? await one('SELECT * FROM programs WHERE id = ?', [set.program_id]) : null;
    if (!set || !program || !(await canManageProgram(req, program))) return fail(res, 403, 'Forbidden');
    if (set.status !== 'draft') return fail(res, 400, 'Publish a new version before changing a published KPI set');
    if (!req.file) return fail(res, 400, 'KPI document is required');
    const url = `/uploads/cms/${req.file.filename}`;
    await run('UPDATE kpi_sets SET document_path = ? WHERE id = ?', [url, set.id]);
    await audit({ actorId: req.user.id, organizationId: program.organization_id, action: 'kpi_set.document', entity: 'kpi_set', entityId: set.id });
    ok(res, await loadKpiSet(set.id));
  });

  app.post('/api/kpi-sets/:id/items', authRequired, requireRoles('org_admin', 'org_member', 'super_admin', 'platform_staff'), async (req, res) => {
    const set = await one('SELECT * FROM kpi_sets WHERE id = ?', [req.params.id]);
    const program = set ? await one('SELECT * FROM programs WHERE id = ?', [set.program_id]) : null;
    if (!set || !program || !(await canManageProgram(req, program))) return fail(res, 403, 'Forbidden');
    if (set.status !== 'draft') return fail(res, 400, 'Only a draft KPI set can be edited');
    const b = req.body || {};
    if (!String(b.name_ar || '').trim() && !String(b.name_en || '').trim()) return fail(res, 400, 'KPI name is required');
    const sort = await one('SELECT COALESCE(MAX(sort_order), 0) AS max FROM kpi_set_items WHERE kpi_set_id = ?', [set.id]);
    await insertKpiItem(set.id, { ...b, source_kpi_id: null, sort_order: Number(sort?.max || 0) + 1 });
    ok(res, await loadKpiSet(set.id));
  });

  app.patch('/api/kpi-set-items/:id', authRequired, requireRoles('org_admin', 'org_member', 'super_admin', 'platform_staff'), async (req, res) => {
    const item = await one('SELECT * FROM kpi_set_items WHERE id = ?', [req.params.id]);
    const set = item ? await one('SELECT * FROM kpi_sets WHERE id = ?', [item.kpi_set_id]) : null;
    const program = set ? await one('SELECT * FROM programs WHERE id = ?', [set.program_id]) : null;
    if (!item || !set || !program || !(await canManageProgram(req, program))) return fail(res, 403, 'Forbidden');
    if (set.status !== 'draft') return fail(res, 400, 'Only a draft KPI set can be edited');
    const body = req.body || {};
    const b = Array.isArray(body.evaluations)
      ? (() => {
        const merged = withPrimaryDetail({ ...item, ...body, evaluations: body.evaluations });
        return { ...body, level: merged.level, unit: merged.unit, national_baseline: merged.national_baseline, national_target: merged.national_target, evaluations: merged.evaluations };
      })()
      : body;
    await run(
      `UPDATE kpi_set_items SET name_ar = COALESCE(?, name_ar), name_en = COALESCE(?, name_en), description_ar = COALESCE(?, description_ar),
              description_en = COALESCE(?, description_en), parameter = COALESCE(?, parameter), required_value = COALESCE(?, required_value),
              unit = COALESCE(?, unit), mandatory = COALESCE(?, mandatory), source_clause = COALESCE(?, source_clause), source_page = COALESCE(?, source_page),
              evaluations_json = COALESCE(?::jsonb, evaluations_json),
              level = COALESCE(?, level), national_baseline = COALESCE(?, national_baseline), national_target = COALESCE(?, national_target)
       WHERE id = ?`,
      [b.name_ar ?? null, b.name_en ?? null, b.description_ar ?? null, b.description_en ?? null, b.parameter ?? null, b.required_value ?? null, b.unit ?? null, b.mandatory == null ? null : Boolean(b.mandatory), b.source_clause ?? null, b.source_page ?? null, b.evaluations == null ? null : JSON.stringify(normalizeEvaluations(b.evaluations)), b.level ?? null, b.national_baseline ?? null, b.national_target ?? null, item.id]
    );
    ok(res, await loadKpiSet(set.id));
  });

  app.delete('/api/kpi-set-items/:id', authRequired, requireRoles('org_admin', 'org_member', 'super_admin', 'platform_staff'), async (req, res) => {
    const item = await one('SELECT * FROM kpi_set_items WHERE id = ?', [req.params.id]);
    const set = item ? await one('SELECT * FROM kpi_sets WHERE id = ?', [item.kpi_set_id]) : null;
    const program = set ? await one('SELECT * FROM programs WHERE id = ?', [set.program_id]) : null;
    if (!item || !set || !program || !(await canManageProgram(req, program))) return fail(res, 403, 'Forbidden');
    if (set.status !== 'draft') return fail(res, 400, 'Only a draft KPI set can be edited');
    await run('DELETE FROM kpi_set_items WHERE id = ?', [item.id]);
    ok(res, await loadKpiSet(set.id));
  });

  app.post('/api/kpi-sets/:id/publish', authRequired, requireRoles('org_admin', 'super_admin', 'platform_staff'), async (req, res) => {
    const set = await one('SELECT * FROM kpi_sets WHERE id = ?', [req.params.id]);
    const program = set ? await one('SELECT * FROM programs WHERE id = ?', [set.program_id]) : null;
    if (!set || !program || !(await canManageProgram(req, program))) return fail(res, 403, 'Forbidden');
    const items = await many('SELECT id FROM kpi_set_items WHERE kpi_set_id = ?', [set.id]);
    if (!items.length) return fail(res, 400, 'Add at least one KPI before publishing');
    await run(`UPDATE kpi_sets SET status = 'archived' WHERE program_id = ? AND status = 'published' AND id <> ?`, [program.id, set.id]);
    await run(`UPDATE kpi_sets SET status = 'published', published_at = ?, published_by = ? WHERE id = ?`, [now(), req.user.id, set.id]);
    await run('UPDATE programs SET published_kpi_set_id = ?, updated_at = ? WHERE id = ?', [set.id, now(), program.id]);
    await audit({ actorId: req.user.id, organizationId: program.organization_id, action: 'kpi_set.published', entity: 'kpi_set', entityId: set.id, details: { version: set.version } });
    ok(res, await loadKpiSet(set.id));
  });

  app.post('/api/bids/:id/kpis/:itemId/review', authRequired, requireRoles('org_admin', 'org_member', 'super_admin', 'platform_staff'), async (req, res) => {
    const bid = await one(`SELECT b.*, t.organization_id, t.kpi_snapshot_json FROM bids b JOIN tenders t ON t.id = b.tender_id WHERE b.id = ?`, [req.params.id]);
    if (!bid) return fail(res, 404, 'Bid not found');
    if (req.user.role !== 'super_admin' && req.user.role !== 'platform_staff' && bid.organization_id !== req.user.organization_id) return fail(res, 403, 'Forbidden');
    const answer = await one('SELECT * FROM bid_kpi_answers WHERE bid_id = ? AND kpi_item_id = ?', [bid.id, req.params.itemId]);
    if (!answer) return fail(res, 404, 'KPI answer not found');
    const hasResults = Array.isArray(req.body?.evaluation_results);
    const status = ['pass', 'fail', 'needs_review'].includes(req.body?.review_status)
      ? req.body.review_status
      : (hasResults && req.body?.review_status == null ? answer.review_status : null);
    if (!status) return fail(res, 400, 'Review status must be pass, fail, or needs_review');
    const item = tenderKpiItems(bid).find((row) => row.id === req.params.itemId);
    const allowed = new Set((item?.evaluations || []).map((row) => row.id));
    const results = hasResults ? JSON.stringify([...new Set(asList(req.body.evaluation_results))].filter((value) => allowed.has(value))) : null;
    await run(
      `UPDATE bid_kpi_answers SET review_status = ?, review_note = ?, reviewed_by = ?, reviewed_at = ?, evaluation_results_json = COALESCE(?::jsonb, evaluation_results_json) WHERE id = ?`,
      [status, req.body?.review_note || '', req.user.id, now(), results, answer.id]
    );
    await audit({ actorId: req.user.id, organizationId: bid.organization_id, action: 'bid.kpi.reviewed', entity: 'bid', entityId: bid.id, details: { kpi: req.params.itemId, status } });
    ok(res, await attachBidKpis(await one('SELECT * FROM bids WHERE id = ?', [bid.id]), bid));
  });

  app.post('/api/bids/:id/technical-comply', authRequired, requireRoles('org_admin', 'super_admin', 'platform_staff'), async (req, res) => {
    const bid = await one(`SELECT b.*, t.organization_id, t.kpi_snapshot_json, t.title_ar FROM bids b JOIN tenders t ON t.id = b.tender_id WHERE b.id = ?`, [req.params.id]);
    if (!bid) return fail(res, 404, 'Bid not found');
    if (req.user.role !== 'super_admin' && req.user.role !== 'platform_staff' && bid.organization_id !== req.user.organization_id) return fail(res, 403, 'Forbidden');
    const items = tenderKpiItems(bid);
    const answers = await loadBidKpiAnswers(bid.id);
    const byItem = Object.fromEntries(answers.map((row) => [row.kpi_item_id, row]));
    const offered = items.filter((item) => byItem[item.id]);
    if (!offered.length) return fail(res, 400, 'This bid does not include any KPI');
    const blocked = offered.filter((item) => byItem[item.id].review_status !== 'pass');
    if (blocked.length) return fail(res, 400, 'Every KPI offered in this bid must be marked Pass before the technical proposal is Complied');
    await run(
      `UPDATE bids SET technical_status = 'complied', technical_review_note = ?, technical_reviewed_at = ?, technical_reviewed_by = ?, status = 'submitted' WHERE id = ?`,
      [req.body?.note || 'Complied', now(), req.user.id, bid.id]
    );
    const providerUser = await one('SELECT id FROM users WHERE provider_id = ?', [bid.provider_id]);
    await notify(providerUser?.id, 'العرض الفني مستوفٍ', bid.title_ar, `/provider/opportunities/${bid.tender_id}`);
    await audit({ actorId: req.user.id, organizationId: bid.organization_id, action: 'bid.technical.complied', entity: 'bid', entityId: bid.id });
    ok(res, await attachBidKpis(await one('SELECT * FROM bids WHERE id = ?', [bid.id]), bid));
  });

  app.post('/api/bids/:id/return', authRequired, requireRoles('org_admin', 'org_member', 'super_admin', 'platform_staff'), async (req, res) => {
    const bid = await one(`SELECT b.*, t.organization_id, t.status AS tender_status, t.title_ar FROM bids b JOIN tenders t ON t.id = b.tender_id WHERE b.id = ?`, [req.params.id]);
    if (!bid) return fail(res, 404, 'Bid not found');
    if (req.user.role !== 'super_admin' && req.user.role !== 'platform_staff' && bid.organization_id !== req.user.organization_id) return fail(res, 403, 'Forbidden');
    if (bid.tender_status !== 'open') return fail(res, 400, 'The tender is closed');
    const note = String(req.body?.note || req.body?.reason || '').trim();
    if (!note) return fail(res, 400, 'Return the gaps to the provider');
    await run(
      `UPDATE bids SET status = 'returned', technical_status = 'not_complied', technical_review_note = ?, technical_reviewed_at = ?, technical_reviewed_by = ?, org_response = ?, updated_at = ? WHERE id = ?`,
      [note, now(), req.user.id, note, now(), bid.id]
    );
    const providerUser = await one('SELECT id FROM users WHERE provider_id = ?', [bid.provider_id]);
    await notify(providerUser?.id, 'العرض الفني يحتاج تعديلاً', note, `/provider/opportunities/${bid.tender_id}`);
    await audit({ actorId: req.user.id, organizationId: bid.organization_id, action: 'bid.returned', entity: 'bid', entityId: bid.id });
    ok(res, await one('SELECT * FROM bids WHERE id = ?', [bid.id]));
  });
}

export { asList, parseJson };
