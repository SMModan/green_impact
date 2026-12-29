import { one, many, run, now, id, audit } from './db.js';

function parseJson(value, fallback) {
  if (value == null) return fallback;
  if (typeof value === 'object') return value;
  try { return JSON.parse(value); } catch { return fallback; }
}

function displayName(row) {
  if (row.preferred_name) return row.preferred_name;
  const parts = [row.first_name, row.middle_name, row.last_name].filter(Boolean);
  return parts.length ? parts.join(' ') : row.name;
}

function regionLabel(row) {
  return [row.region, row.city].filter(Boolean).join(' — ') || '—';
}

async function nextCode(organizationId) {
  const year = new Date().getFullYear();
  const row = await one(
    `SELECT beneficiary_code FROM beneficiaries
     WHERE organization_id = ? AND beneficiary_code LIKE ?
     ORDER BY beneficiary_code DESC LIMIT 1`,
    [organizationId, `BEN-${year}-%`]
  );
  const next = row?.beneficiary_code ? Number(String(row.beneficiary_code).split('-').pop()) + 1 : 1;
  return `BEN-${year}-${String(next).padStart(5, '0')}`;
}

async function enrich(row) {
  const projects = await many(
    `SELECT bp.*, p.name_ar, p.name_en, p.code
     FROM beneficiary_projects bp
     JOIN projects p ON p.id = bp.project_id
     WHERE bp.beneficiary_id = ?
     ORDER BY bp.enrolled_at DESC`,
    [row.id]
  );
  const lastAttendance = await one(
    `SELECT MAX(attendance_date) AS d FROM beneficiary_attendance WHERE beneficiary_id = ?`,
    [row.id]
  );
  const lastAssessment = await one(
    `SELECT MAX(recorded_at) AS d FROM assessment_responses WHERE beneficiary_id = ?`,
    [row.id]
  );
  const lastEnroll = projects[0]?.enrolled_at || null;
  const dates = [lastAttendance?.d, lastAssessment?.d, lastEnroll].filter(Boolean).map((d) => new Date(d).getTime());
  return {
    ...row,
    display_name: displayName(row),
    region_label: regionLabel(row),
    projects_count: projects.length,
    last_participation: dates.length ? new Date(Math.max(...dates)).toISOString() : null,
    projects
  };
}

function scopeSql(req, orgIdOf) {
  if (req.user.role === 'super_admin' && !req.query.org) return { sql: 'TRUE', params: [] };
  return { sql: 'b.organization_id = ?', params: [orgIdOf(req)] };
}

async function listRows(req, orgIdOf) {
  const scope = scopeSql(req, orgIdOf);
  const params = [...scope.params];
  let sql = `SELECT b.* FROM beneficiaries b WHERE ${scope.sql}`;
  const q = String(req.query.q || '').trim();
  if (q) {
    sql += ` AND (b.name ILIKE ? OR b.beneficiary_code ILIKE ? OR COALESCE(b.first_name,'') ILIKE ? OR COALESCE(b.last_name,'') ILIKE ? OR COALESCE(b.city,'') ILIKE ? OR COALESCE(b.region,'') ILIKE ?)`;
    const like = `%${q}%`;
    params.push(like, like, like, like, like, like);
  }
  if (req.query.region) {
    sql += ` AND (b.region ILIKE ? OR b.city ILIKE ?)`;
    params.push(`%${req.query.region}%`, `%${req.query.region}%`);
  }
  if (req.query.status && req.query.status !== 'all') {
    sql += ` AND b.status = ?`;
    params.push(req.query.status);
  }
  if (req.query.project_id) {
    sql += ` AND EXISTS (SELECT 1 FROM beneficiary_projects bp WHERE bp.beneficiary_id = b.id AND bp.project_id = ?)`;
    params.push(req.query.project_id);
  }
  sql += ` ORDER BY b.created_at DESC`;
  const rows = await many(sql, params);
  return Promise.all(rows.map(enrich));
}

function canAccess(req, row) {
  if (!row) return false;
  if (req.user.role === 'super_admin') return true;
  return row.organization_id === req.user.organization_id;
}

function definitionOrgId(req, orgIdOf) {
  if (req.user.role === 'super_admin') {
    return req.query.organization_id || req.query.org || req.body?.organization_id || req.user.organization_id;
  }
  return orgIdOf(req);
}

function mapDefinition(row) {
  const questions = parseJson(row.questions_json, []);
  return {
    ...row,
    questions,
    questions_count: questions.length,
    responses_count: Number(row.responses_count || 0)
  };
}

function normalizeQuestions(list) {
  return (Array.isArray(list) ? list : [])
    .map((item, index) => ({
      id: item.id || `q${index + 1}`,
      sequence: index + 1,
      label_ar: String(item.label_ar || item.question_ar || '').trim(),
      label_en: String(item.label_en || item.question_en || item.label_ar || item.question_ar || '').trim(),
      type: String(item.type || item.question_type || 'text').toLowerCase(),
      required: Boolean(item.required),
      options: item.options || '',
      min: item.min === '' || item.min == null ? null : Number(item.min),
      max: item.max === '' || item.max == null ? null : Number(item.max)
    }))
    .filter((item) => item.label_ar);
}

export async function ensureBeneficiaryData() {
  const rows = await many(`SELECT * FROM beneficiaries WHERE beneficiary_code IS NULL OR first_name IS NULL OR status IS NULL`);
  for (const row of rows) {
    const parts = String(row.name || '').trim().split(/\s+/);
    const code = row.beneficiary_code || await nextCode(row.organization_id);
    await run(
      `UPDATE beneficiaries SET
         beneficiary_code = COALESCE(beneficiary_code, ?),
         first_name = COALESCE(NULLIF(first_name, ''), ?),
         last_name = COALESCE(NULLIF(last_name, ''), ?),
         region = COALESCE(NULLIF(region, ''), city),
         status = COALESCE(NULLIF(status, ''), 'active'),
         updated_at = COALESCE(updated_at, NOW())
       WHERE id = ?`,
      [code, parts[0] || row.name, parts.slice(1).join(' ') || parts[0] || row.name, row.id]
    );
  }

  const orgs = await many(`SELECT DISTINCT organization_id FROM beneficiaries`);
  for (const org of orgs) {
    const consent = await one(`SELECT id FROM consent_definitions WHERE organization_id = ? LIMIT 1`, [org.organization_id]);
    if (!consent) {
      await run(
        `INSERT INTO consent_definitions (id, organization_id, code, title_ar, title_en, purpose_ar, purpose_en, version, status, effective_from)
         VALUES (?, ?, 'CONSENT-DATA', 'الموافقة على معالجة البيانات', 'Data processing consent', 'أوافق على جمع ومعالجة بياناتي لتقديم الخدمة وقياس الأثر.', 'I agree to the collection and processing of my data for service delivery and impact measurement.', 1, 'active', CURRENT_DATE)`,
        [id('cns'), org.organization_id]
      );
    }
    const assessment = await one(`SELECT id FROM assessment_definitions WHERE organization_id = ? LIMIT 1`, [org.organization_id]);
    if (!assessment) {
      await run(
        `INSERT INTO assessment_definitions (id, organization_id, name_ar, name_en, assessment_type, questions_json, version, status)
         VALUES (?, ?, 'تقييم خط الأساس', 'Baseline assessment', 'baseline', ?::jsonb, 1, 'active')`,
        [id('asd'), org.organization_id, JSON.stringify([
          { id: 'q1', label_ar: 'مستوى الرضا عن الخدمة', label_en: 'Service satisfaction', type: 'scale' },
          { id: 'q2', label_ar: 'هل تحسّن الوصول إلى المساحات الخضراء؟', label_en: 'Did access to green space improve?', type: 'boolean' }
        ])]
      );
    }
  }

  const sample = await one(`SELECT id, organization_id FROM beneficiaries WHERE id = 'ben_01'`);
  if (sample) {
    const enrolled = await one(`SELECT id FROM beneficiary_projects WHERE beneficiary_id = 'ben_01' LIMIT 1`);
    if (!enrolled) {
      const project = await one(`SELECT id FROM projects WHERE organization_id = ? ORDER BY created_at LIMIT 1`, [sample.organization_id]);
      if (project) {
        await run(
          `INSERT INTO beneficiary_projects (id, organization_id, beneficiary_id, project_id, status, enrolled_at)
           VALUES (?, ?, 'ben_01', ?, 'active', NOW()) ON CONFLICT DO NOTHING`,
          [id('bpr'), sample.organization_id, project.id]
        );
      }
    }
  }
}

export function registerBeneficiaries(app, { authRequired, requireRoles, orgIdOf, ok, fail }) {
  const staff = requireRoles('org_admin', 'org_member', 'super_admin');

  app.get('/api/beneficiaries/export', authRequired, staff, async (req, res) => {
    const rows = await listRows(req, orgIdOf);
    const header = ['code', 'name', 'region', 'city', 'status', 'projects', 'last_participation', 'mobile', 'email'];
    const lines = [header.join(',')];
    for (const row of rows) {
      lines.push([
        row.beneficiary_code, row.display_name, row.region || '', row.city || '', row.status,
        row.projects_count, row.last_participation || '', row.phone || '', row.email || ''
      ].map((value) => `"${String(value ?? '').replace(/"/g, '""')}"`).join(','));
    }
    await audit({ actorId: req.user.id, organizationId: orgIdOf(req), action: 'beneficiary.export', entity: 'beneficiary' });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="beneficiaries-${new Date().toISOString().slice(0, 10)}.csv"`);
    res.send(`\uFEFF${lines.join('\n')}`);
  });

  app.post('/api/beneficiaries/duplicates', authRequired, staff, async (req, res) => {
    const orgId = orgIdOf(req);
    const { first_name, last_name, date_of_birth, phone, email } = req.body || {};
    const rows = await many(
      `SELECT * FROM beneficiaries WHERE organization_id = ? AND (
         (? <> '' AND phone = ?) OR (? <> '' AND email = ?) OR
         (LOWER(COALESCE(first_name, '')) = LOWER(?) AND LOWER(COALESCE(last_name, '')) = LOWER(?) AND (?::date IS NULL OR date_of_birth = ?::date))
       )`,
      [orgId, phone || '', phone || '', email || '', email || '', first_name || '', last_name || '', date_of_birth || null, date_of_birth || null]
    );
    ok(res, rows.map((row) => ({ id: row.id, beneficiary_code: row.beneficiary_code, name: displayName(row) })));
  });

  app.get('/api/consent-definitions', authRequired, staff, async (req, res) => {
    const orgId = req.user.role === 'super_admin' ? null : orgIdOf(req);
    ok(res, orgId
      ? await many(`SELECT * FROM consent_definitions WHERE organization_id = ? ORDER BY created_at DESC`, [orgId])
      : await many(`SELECT * FROM consent_definitions ORDER BY created_at DESC`));
  });
  app.post('/api/consent-definitions', authRequired, staff, async (req, res) => {
    const b = req.body || {};
    if (!b.code || !b.title_ar || !b.purpose_ar) return fail(res, 400, 'Consent code, title and purpose are required');
    const defId = id('cns');
    await run(
      `INSERT INTO consent_definitions (id, organization_id, code, title_ar, title_en, purpose_ar, purpose_en, version, status, effective_from)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1, 'active', ?)`,
      [defId, orgIdOf(req), b.code, b.title_ar, b.title_en || b.title_ar, b.purpose_ar, b.purpose_en || b.purpose_ar, b.effective_from || null]
    );
    ok(res, await one(`SELECT * FROM consent_definitions WHERE id = ?`, [defId]));
  });

  app.get('/api/assessment-definitions', authRequired, staff, async (req, res) => {
    const orgId = definitionOrgId(req, orgIdOf);
    const rows = await many(
      `SELECT ad.*,
              (SELECT COUNT(*) FROM assessment_responses ar WHERE ar.definition_id = ad.id) AS responses_count
       FROM assessment_definitions ad
       WHERE ad.organization_id = ? AND ad.status <> 'retired'
       ORDER BY ad.assessment_type, ad.name_ar`,
      [orgId]
    );
    ok(res, rows.map(mapDefinition));
  });
  app.post('/api/assessment-definitions', authRequired, staff, async (req, res) => {
    const b = req.body || {};
    if (!b.name_ar) return fail(res, 400, 'Assessment name is required');
    const questions = normalizeQuestions(b.questions);
    if (!questions.length) return fail(res, 400, 'Add at least one question');
    const defId = id('asd');
    await run(
      `INSERT INTO assessment_definitions (id, organization_id, name_ar, name_en, description, assessment_type, questions_json, version, status)
       VALUES (?, ?, ?, ?, ?, ?, ?::jsonb, 1, 'active')`,
      [defId, definitionOrgId(req, orgIdOf), b.name_ar, b.name_en || b.name_ar, b.description || null, b.assessment_type || 'custom', JSON.stringify(questions)]
    );
    const row = await one(
      `SELECT ad.*, 0 AS responses_count FROM assessment_definitions ad WHERE ad.id = ?`,
      [defId]
    );
    ok(res, mapDefinition(row));
  });
  app.delete('/api/assessment-definitions/:id', authRequired, staff, async (req, res) => {
    const row = await one(`SELECT * FROM assessment_definitions WHERE id = ?`, [req.params.id]);
    if (!row || (req.user.role !== 'super_admin' && row.organization_id !== req.user.organization_id)) return fail(res, 404, 'Assessment not found');
    await run(`UPDATE assessment_definitions SET status = 'retired' WHERE id = ?`, [row.id]);
    ok(res, { retired: true });
  });

  app.get('/api/survey-definitions', authRequired, staff, async (req, res) => {
    const orgId = definitionOrgId(req, orgIdOf);
    const rows = await many(
      `SELECT sd.*,
              (SELECT COUNT(*) FROM survey_responses sr WHERE sr.definition_id = sd.id) AS responses_count
       FROM survey_definitions sd
       WHERE sd.organization_id = ? AND sd.status <> 'retired'
       ORDER BY sd.purpose, sd.name_ar`,
      [orgId]
    );
    ok(res, rows.map(mapDefinition));
  });
  app.post('/api/survey-definitions', authRequired, staff, async (req, res) => {
    const b = req.body || {};
    if (!b.name_ar) return fail(res, 400, 'Survey name is required');
    const questions = normalizeQuestions(b.questions);
    if (!questions.length) return fail(res, 400, 'Add at least one question');
    const defId = id('svd');
    await run(
      `INSERT INTO survey_definitions (id, organization_id, name_ar, name_en, description, purpose, questions_json, version, status)
       VALUES (?, ?, ?, ?, ?, ?, ?::jsonb, 1, 'active')`,
      [defId, definitionOrgId(req, orgIdOf), b.name_ar, b.name_en || b.name_ar, b.description || null, b.purpose || 'feedback', JSON.stringify(questions)]
    );
    const row = await one(
      `SELECT sd.*, 0 AS responses_count FROM survey_definitions sd WHERE sd.id = ?`,
      [defId]
    );
    ok(res, mapDefinition(row));
  });
  app.delete('/api/survey-definitions/:id', authRequired, staff, async (req, res) => {
    const row = await one(`SELECT * FROM survey_definitions WHERE id = ?`, [req.params.id]);
    if (!row || (req.user.role !== 'super_admin' && row.organization_id !== req.user.organization_id)) return fail(res, 404, 'Survey not found');
    await run(`UPDATE survey_definitions SET status = 'retired' WHERE id = ?`, [row.id]);
    ok(res, { retired: true });
  });

  app.get('/api/beneficiaries', authRequired, async (req, res) => {
    if (req.user.role === 'beneficiary') {
      return ok(res, await many('SELECT id, name, category, city, notes, consent, beneficiary_code, status FROM beneficiaries WHERE organization_id = ?', [req.user.organization_id]));
    }
    ok(res, await listRows(req, orgIdOf));
  });

  app.post('/api/beneficiaries', authRequired, staff, async (req, res) => {
    const b = req.body || {};
    const first = String(b.first_name || '').trim();
    const last = String(b.last_name || '').trim();
    const name = String(b.name || b.preferred_name || `${first} ${last}`).trim();
    if (!name) return fail(res, 400, 'Beneficiary name is required');
    const orgId = orgIdOf(req);
    if (!b.acknowledge_duplicates) {
      const dupes = await many(
        `SELECT id FROM beneficiaries WHERE organization_id = ? AND (
           (? <> '' AND phone = ?) OR (? <> '' AND email = ?) OR
           (LOWER(COALESCE(first_name,'')) = LOWER(?) AND LOWER(COALESCE(last_name,'')) = LOWER(?) AND ? <> '' AND ? <> '')
         ) LIMIT 5`,
        [orgId, b.phone || '', b.phone || '', b.email || '', b.email || '', first, last, first, last]
      );
      if (dupes.length) return fail(res, 409, 'Possible duplicate beneficiary. Review the match before saving.');
    }
    const bid = id('ben');
    const code = await nextCode(orgId);
    await run(
      `INSERT INTO beneficiaries (
         id, organization_id, beneficiary_code, name, first_name, middle_name, last_name, preferred_name,
         gender, date_of_birth, nationality, region, city, phone, email, preferred_language, category,
         notes, consent, status, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?)`,
      [bid, orgId, code, name, first || name, b.middle_name || '', last || name, b.preferred_name || '',
        b.gender || '', b.date_of_birth || null, b.nationality || '', b.region || '', b.city || '',
        b.phone || '', b.email || '', b.preferred_language || 'ar', b.category || '', b.notes || '',
        Boolean(b.consent), now(), now()]
    );
    if (b.project_id) {
      await run(
        `INSERT INTO beneficiary_projects (id, organization_id, beneficiary_id, project_id, status, enrolled_at)
         VALUES (?, ?, ?, ?, 'enrolled', ?) ON CONFLICT DO NOTHING`,
        [id('bpr'), orgId, bid, b.project_id, now()]
      );
    }
    if (b.consent_definition_id) {
      await run(
        `INSERT INTO consent_records (id, organization_id, beneficiary_id, definition_id, channel, status, recorded_by, recorded_at)
         VALUES (?, ?, ?, ?, ?, 'granted', ?, ?)`,
        [id('cnr'), orgId, bid, b.consent_definition_id, b.consent_channel || 'in_person', req.user.id, now()]
      );
      await run(`UPDATE beneficiaries SET consent = TRUE WHERE id = ?`, [bid]);
    }
    await audit({ actorId: req.user.id, organizationId: orgId, action: 'beneficiary.create', entity: 'beneficiary', entityId: bid });
    ok(res, await enrich(await one(`SELECT * FROM beneficiaries WHERE id = ?`, [bid])));
  });

  app.get('/api/beneficiaries/:id', authRequired, async (req, res) => {
    const row = await one(`SELECT * FROM beneficiaries WHERE id = ?`, [req.params.id]);
    if (!canAccess(req, row)) return fail(res, 404, 'Beneficiary not found');
    if (req.user.role === 'beneficiary') {
      return ok(res, { id: row.id, name: row.name, category: row.category, city: row.city, notes: row.notes, consent: row.consent, beneficiary_code: row.beneficiary_code, status: row.status });
    }
    const detail = await enrich(row);
    ok(res, {
      ...detail,
      consents: await many(
        `SELECT cr.*, cd.code, cd.title_ar, cd.title_en, cd.version
         FROM consent_records cr JOIN consent_definitions cd ON cd.id = cr.definition_id
         WHERE cr.beneficiary_id = ? ORDER BY cr.recorded_at DESC`,
        [row.id]
      ),
      assessments: await many(
        `SELECT ar.*, ad.name_ar, ad.name_en, ad.assessment_type
         FROM assessment_responses ar JOIN assessment_definitions ad ON ad.id = ar.definition_id
         WHERE ar.beneficiary_id = ? ORDER BY ar.recorded_at DESC`,
        [row.id]
      ),
      surveys: await many(
        `SELECT sr.*, sd.name_ar, sd.name_en, sd.purpose
         FROM survey_responses sr JOIN survey_definitions sd ON sd.id = sr.definition_id
         WHERE sr.beneficiary_id = ? ORDER BY sr.recorded_at DESC`,
        [row.id]
      ),
      attendance: await many(`SELECT * FROM beneficiary_attendance WHERE beneficiary_id = ? ORDER BY attendance_date DESC`, [row.id]),
      follow_ups: await many(`SELECT * FROM beneficiary_follow_ups WHERE beneficiary_id = ? ORDER BY follow_up_date DESC`, [row.id])
    });
  });

  app.post('/api/beneficiaries/:id/enroll', authRequired, staff, async (req, res) => {
    const row = await one(`SELECT * FROM beneficiaries WHERE id = ?`, [req.params.id]);
    if (!canAccess(req, row)) return fail(res, 404, 'Beneficiary not found');
    if (!req.body?.project_id) return fail(res, 400, 'Project is required');
    await run(
      `INSERT INTO beneficiary_projects (id, organization_id, beneficiary_id, project_id, status, enrolled_at)
       VALUES (?, ?, ?, ?, 'enrolled', ?) ON CONFLICT (beneficiary_id, project_id) DO UPDATE SET status = 'enrolled'`,
      [id('bpr'), row.organization_id, row.id, req.body.project_id, now()]
    );
    ok(res, await enrich(row));
  });

  app.post('/api/beneficiaries/:id/consents', authRequired, staff, async (req, res) => {
    const row = await one(`SELECT * FROM beneficiaries WHERE id = ?`, [req.params.id]);
    if (!canAccess(req, row)) return fail(res, 404, 'Beneficiary not found');
    if (!req.body?.definition_id) return fail(res, 400, 'Consent definition is required');
    await run(
      `INSERT INTO consent_records (id, organization_id, beneficiary_id, definition_id, channel, status, recorded_by, recorded_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id('cnr'), row.organization_id, row.id, req.body.definition_id, req.body.channel || 'in_person', req.body.status || 'granted', req.user.id, now()]
    );
    await run(`UPDATE beneficiaries SET consent = ?, updated_at = ? WHERE id = ?`, [req.body.status !== 'withdrawn', now(), row.id]);
    ok(res, { saved: true });
  });

  app.post('/api/beneficiaries/:id/assessments', authRequired, staff, async (req, res) => {
    const row = await one(`SELECT * FROM beneficiaries WHERE id = ?`, [req.params.id]);
    if (!canAccess(req, row)) return fail(res, 404, 'Beneficiary not found');
    if (!req.body?.definition_id) return fail(res, 400, 'Assessment definition is required');
    await run(
      `INSERT INTO assessment_responses (id, organization_id, beneficiary_id, definition_id, project_id, answers_json, score, recorded_by, recorded_at)
       VALUES (?, ?, ?, ?, ?, ?::jsonb, ?, ?, ?)`,
      [id('asr'), row.organization_id, row.id, req.body.definition_id, req.body.project_id || null, JSON.stringify(req.body.answers || {}), req.body.score || null, req.user.id, now()]
    );
    ok(res, { saved: true });
  });

  app.post('/api/beneficiaries/:id/surveys', authRequired, staff, async (req, res) => {
    const row = await one(`SELECT * FROM beneficiaries WHERE id = ?`, [req.params.id]);
    if (!canAccess(req, row)) return fail(res, 404, 'Beneficiary not found');
    if (!req.body?.definition_id) return fail(res, 400, 'Survey definition is required');
    await run(
      `INSERT INTO survey_responses (id, organization_id, beneficiary_id, definition_id, project_id, answers_json, score, recorded_by, recorded_at)
       VALUES (?, ?, ?, ?, ?, ?::jsonb, ?, ?, ?)`,
      [id('svr'), row.organization_id, row.id, req.body.definition_id, req.body.project_id || null, JSON.stringify(req.body.answers || {}), req.body.score || null, req.user.id, now()]
    );
    ok(res, { saved: true });
  });

  app.post('/api/beneficiaries/:id/attendance', authRequired, staff, async (req, res) => {
    const row = await one(`SELECT * FROM beneficiaries WHERE id = ?`, [req.params.id]);
    if (!canAccess(req, row)) return fail(res, 404, 'Beneficiary not found');
    if (!req.body?.attendance_date) return fail(res, 400, 'Attendance date is required');
    await run(
      `INSERT INTO beneficiary_attendance (id, organization_id, beneficiary_id, project_id, attendance_date, status, notes, recorded_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id('bat'), row.organization_id, row.id, req.body.project_id || null, req.body.attendance_date, req.body.status || 'present', req.body.notes || '', req.user.id, now()]
    );
    ok(res, { saved: true });
  });

  app.post('/api/beneficiaries/:id/follow-ups', authRequired, staff, async (req, res) => {
    const row = await one(`SELECT * FROM beneficiaries WHERE id = ?`, [req.params.id]);
    if (!canAccess(req, row)) return fail(res, 404, 'Beneficiary not found');
    if (!req.body?.follow_up_date) return fail(res, 400, 'Follow-up date is required');
    await run(
      `INSERT INTO beneficiary_follow_ups (id, organization_id, beneficiary_id, project_id, follow_up_date, method, status, notes, created_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id('bfu'), row.organization_id, row.id, req.body.project_id || null, req.body.follow_up_date, req.body.method || 'phone', req.body.status || 'planned', req.body.notes || '', req.user.id, now()]
    );
    ok(res, { saved: true });
  });
}
