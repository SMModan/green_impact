import { one, many, run, id } from './db.js';

async function nextCode(organizationId) {
  const year = new Date().getFullYear();
  const row = await one(
    `SELECT partner_code FROM partners
     WHERE organization_id = ? AND partner_code LIKE ?
     ORDER BY partner_code DESC LIMIT 1`,
    [organizationId, `PTR-${year}-%`]
  );
  const next = row?.partner_code ? Number(String(row.partner_code).split('-').pop()) + 1 : 1;
  return `PTR-${year}-${String(next).padStart(5, '0')}`;
}

async function enrich(row) {
  const owner = row.owner_id ? await one(`SELECT first_name, last_name FROM users WHERE id = ?`, [row.owner_id]) : null;
  const agreements = await one(`SELECT COUNT(*) AS c FROM partner_agreements WHERE partner_id = ?`, [row.id]);
  const projects = await one(`SELECT COUNT(*) AS c FROM partner_projects WHERE partner_id = ?`, [row.id]);
  return {
    ...row,
    display_name: row.name_ar || row.name,
    owner_name: owner ? `${owner.first_name} ${owner.last_name}` : '—',
    agreements_count: Number(agreements?.c || 0),
    projects_count: Number(projects?.c || 0),
    relationship_status: row.relationship_status || row.status || 'active'
  };
}

export async function ensurePartnerData() {
  const rows = await many(`SELECT * FROM partners WHERE partner_code IS NULL OR name_ar IS NULL OR relationship_status IS NULL`);
  for (const row of rows) {
    const code = row.partner_code || await nextCode(row.organization_id);
    await run(
      `UPDATE partners SET
         partner_code = COALESCE(partner_code, ?),
         name_ar = COALESCE(NULLIF(name_ar, ''), name),
         relationship_status = COALESCE(NULLIF(relationship_status, ''), CASE WHEN status = 'active' THEN 'active' ELSE COALESCE(status, 'prospect') END),
         owner_id = COALESCE(owner_id, (SELECT id FROM users WHERE organization_id = partners.organization_id AND role = 'org_admin' LIMIT 1))
       WHERE id = ?`,
      [code, row.id]
    );
  }

  const partners = await many(`SELECT * FROM partners`);
  for (const partner of partners) {
    const linked = await one(`SELECT id FROM partner_projects WHERE partner_id = ? LIMIT 1`, [partner.id]);
    if (!linked) {
      const project = await one(`SELECT id FROM projects WHERE organization_id = ? ORDER BY created_at LIMIT 1`, [partner.organization_id]);
      if (project) {
        await run(
          `INSERT INTO partner_projects (id, organization_id, partner_id, project_id, role, status)
           VALUES (?, ?, ?, ?, 'delivery', 'active') ON CONFLICT DO NOTHING`,
          [id('ppr'), partner.organization_id, partner.id, project.id]
        );
      }
    }
    const agreement = await one(`SELECT id FROM partner_agreements WHERE partner_id = ? LIMIT 1`, [partner.id]);
    if (!agreement) {
      await run(
        `INSERT INTO partner_agreements (id, organization_id, partner_id, agreement_number, title, status, starts_at)
         VALUES (?, ?, ?, ?, ?, 'active', CURRENT_DATE)`,
        [id('pag'), partner.organization_id, partner.id, `AGR-${partner.partner_code || partner.id}`, `اتفاقية ${partner.name_ar || partner.name}`]
      );
    }
  }
}

export function registerPartners(app, { authRequired, requireRoles, orgIdOf, ok, fail }) {
  app.get('/api/partners', authRequired, async (req, res) => {
    if (req.user.role === 'partner') {
      return ok(res, await many('SELECT * FROM partners WHERE partner_org_id = ? OR organization_id = ?', [req.user.organization_id, req.user.organization_id]));
    }
    const params = [];
    const adminAll = req.user.role === 'super_admin' && !req.query.org;
    let sql = adminAll
      ? `SELECT p.*, o.name_ar AS org_name_ar, o.name_en AS org_name_en FROM partners p LEFT JOIN organizations o ON o.id = p.organization_id WHERE TRUE`
      : `SELECT * FROM partners WHERE organization_id = ?`;
    if (!adminAll) params.push(orgIdOf(req));
    const col = (name) => (adminAll ? `p.${name}` : name);
    const q = String(req.query.q || '').trim();
    if (q) {
      sql += ` AND (${col('name')} ILIKE ? OR COALESCE(${col('name_ar')},'') ILIKE ? OR COALESCE(${col('partner_code')},'') ILIKE ? OR COALESCE(${col('name_en')},'') ILIKE ?)`;
      const like = `%${q}%`;
      params.push(like, like, like, like);
    }
    if (req.query.type) {
      sql += ` AND COALESCE(${col('type')}, '') = ?`;
      params.push(req.query.type);
    }
    if (req.query.relationship && req.query.relationship !== 'all') {
      sql += ` AND COALESCE(${col('relationship_status')}, ${col('status')}) = ?`;
      params.push(req.query.relationship);
    }
    if (req.query.region) {
      sql += ` AND (COALESCE(${col('region')}, '') ILIKE ? OR COALESCE(${col('city')}, '') ILIKE ?)`;
      params.push(`%${req.query.region}%`, `%${req.query.region}%`);
    }
    sql += adminAll ? ` ORDER BY p.name` : ` ORDER BY name`;
    const rows = await many(sql, params);
    ok(res, await Promise.all(rows.map(enrich)));
  });

  app.post('/api/partners', authRequired, requireRoles('org_admin', 'org_member', 'super_admin'), async (req, res) => {
    const b = req.body || {};
    const nameAr = String(b.name_ar || b.name || '').trim();
    if (!nameAr) return fail(res, 400, 'Partner name is required');
    const orgId = orgIdOf(req);
    const pid = id('prt');
    await run(
      `INSERT INTO partners (id, organization_id, partner_code, name, name_ar, name_en, type, sector, registration_number, website, email, phone, region, city, relationship_status, owner_id, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)`,
      [pid, orgId, await nextCode(orgId), nameAr, nameAr, b.name_en || nameAr, b.type || b.partner_type || 'partner', b.sector || '', b.registration_number || '', b.website || '', b.email || '', b.phone || '', b.region || '', b.city || '', b.relationship_status || 'prospect', b.owner_id || req.user.id, b.notes || '']
    );
    ok(res, await enrich(await one('SELECT * FROM partners WHERE id = ?', [pid])));
  });

  app.get('/api/partners/:id', authRequired, async (req, res) => {
    const row = await one('SELECT * FROM partners WHERE id = ?', [req.params.id]);
    if (!row) return fail(res, 404, 'Partner not found');
    if (req.user.role !== 'super_admin' && req.user.role !== 'partner' && row.organization_id !== req.user.organization_id) {
      return fail(res, 403, 'Forbidden');
    }
    const detail = await enrich(row);
    ok(res, {
      ...detail,
      agreements: await many(`SELECT * FROM partner_agreements WHERE partner_id = ? ORDER BY created_at DESC`, [row.id]),
      projects: await many(
        `SELECT pp.*, p.name_ar, p.name_en, p.code FROM partner_projects pp JOIN projects p ON p.id = pp.project_id WHERE pp.partner_id = ?`,
        [row.id]
      )
    });
  });
}
