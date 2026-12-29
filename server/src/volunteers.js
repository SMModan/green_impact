import { one, many, run, now, id, audit, notify, emailTaken } from './db.js';
import { hashPassword } from './auth.js';
import {
  volunteerApprovedEmail, volunteerInfoRequestEmail, volunteerReceivedEmail,
  volunteerRecognitionEmail, volunteerRejectedEmail, volunteerWorkGrantedEmail
} from './mailTemplates.js';

function splitName(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  return {
    first_name: parts[0] || name || '',
    last_name: parts.slice(1).join(' ') || parts[0] || name || ''
  };
}

async function nextCode(organizationId) {
  const year = new Date().getFullYear();
  const row = organizationId
    ? await one(
      `SELECT volunteer_code FROM volunteers
       WHERE organization_id = ? AND volunteer_code LIKE ?
       ORDER BY volunteer_code DESC LIMIT 1`,
      [organizationId, `VOL-${year}-%`]
    )
    : await one(
      `SELECT volunteer_code FROM volunteers
       WHERE organization_id IS NULL AND volunteer_code LIKE ?
       ORDER BY volunteer_code DESC LIMIT 1`,
      [`VOL-${year}-%`]
    );
  const next = row?.volunteer_code ? Number(String(row.volunteer_code).split('-').pop()) + 1 : 1;
  return `VOL-${year}-${String(next).padStart(5, '0')}`;
}

function skillsList(value) {
  return String(value || '').split(/[,،]/).map((item) => item.trim()).filter(Boolean);
}

async function enrich(row) {
  const hours = await one(
    `SELECT
       COALESCE(SUM(CASE WHEN verified THEN hours ELSE 0 END), 0) AS verified_hours,
       COALESCE(SUM(CASE WHEN verified THEN 0 ELSE hours END), 0) AS pending_hours
     FROM volunteer_logs WHERE volunteer_id = ?`,
    [row.id]
  );
  const names = splitName(row.name);
  return {
    ...row,
    first_name: row.first_name || names.first_name,
    last_name: row.last_name || names.last_name,
    display_name: row.name,
    skills_list: skillsList(row.skills),
    region_label: [row.region, row.city].filter(Boolean).join(' — ') || '—',
    verified_hours: Number(hours?.verified_hours || 0),
    pending_hours: Number(hours?.pending_hours || 0)
  };
}

async function recordVolunteerEvent({ volunteerId, kind, actorRole = 'system', actorId = null, actorName = null, message = null }) {
  await run(
    `INSERT INTO volunteer_events (id, volunteer_id, kind, actor_role, actor_id, actor_name, message, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [id('vev'), volunteerId, kind, actorRole, actorId, actorName, message, now()]
  );
}

async function volunteerHistory(volunteerId) {
  return many(`SELECT * FROM volunteer_events WHERE volunteer_id = ? ORDER BY created_at ASC`, [volunteerId]);
}

async function volunteerByUser(userId) {
  return one('SELECT * FROM volunteers WHERE user_id = ?', [userId]);
}

async function volunteerPortalPath(volunteer, volunteerPath) {
  if (!volunteer?.user_id) return volunteerPath;
  const user = await one('SELECT role FROM users WHERE id = ?', [volunteer.user_id]);
  if (!['org_admin', 'org_member'].includes(user?.role)) return volunteerPath;
  if (volunteerPath.includes('recognition')) return '/app/volunteer-recognition';
  if (volunteerPath.includes('opportunities')) return '/app/volunteer-opportunities';
  return '/app/volunteer-work';
}

function volunteerLocale(row, user) {
  return String(row?.locale || user?.locale || 'ar').toLowerCase() === 'en' ? 'en' : 'ar';
}

async function sendVolunteerMail(sendMail, to, content, relatedId) {
  if (!to || !sendMail) return null;
  return sendMail({
    to,
    subject: content.subject,
    body: content.text,
    html: content.html,
    relatedType: 'volunteer',
    relatedId
  });
}

const PARTICIPANT_ROLES = ['volunteer', 'org_admin', 'org_member'];

export async function ensureProjectVolunteerOpportunity(project) {
  if (!project?.id || !project.organization_id) return null;
  if (project.status === 'completed') {
    await run(`UPDATE volunteer_opportunities SET status = 'closed' WHERE project_id = ? AND status = 'open'`, [project.id]);
    return null;
  }
  const approved = !project.approval_status || project.approval_status === 'approved';
  if (!approved || !['active', 'on_hold'].includes(project.status)) return null;
  const existing = await one(
    `SELECT * FROM volunteer_opportunities WHERE project_id = ? ORDER BY created_at DESC LIMIT 1`,
    [project.id]
  );
  if (existing) {
    if (existing.status !== 'open' && project.status === 'active') {
      await run(`UPDATE volunteer_opportunities SET status = 'open' WHERE id = ?`, [existing.id]);
      return one('SELECT * FROM volunteer_opportunities WHERE id = ?', [existing.id]);
    }
    return existing;
  }
  const oid = id('vop');
  const titleAr = `تطوع في ${project.name_ar || 'المشروع'}`;
  const titleEn = `Volunteer on ${project.name_en || project.name_ar || 'this project'}`;
  const description = 'فرصة تطوع على مشروع معتمد: أبدِ الاهتمام، نفّذ العمل الميداني، ثم سلّم الإنجاز مع الوقت لتحصل على الاعتراف. / Volunteer on an approved project: submit interest, complete the field work, then submit delivery with a timestamp to receive recognition.';
  await run(
    `INSERT INTO volunteer_opportunities (id, organization_id, project_id, title_ar, title_en, description, region, city, required_volunteers, required_skills, status, starts_at, ends_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 12, ?, 'open', ?, ?)`,
    [oid, project.organization_id, project.id, titleAr, titleEn, description, project.city || '', project.city || '', 'عمل ميداني, خدمة مجتمعية', project.start_date || null, project.end_date || null]
  );
  return one('SELECT * FROM volunteer_opportunities WHERE id = ?', [oid]);
}

async function publicOpportunityRows() {
  return many(
    `SELECT vo.*, p.name_ar, p.name_en, p.code, p.status AS project_status, p.city AS project_city, p.summary_ar, p.summary_en,
            o.name_ar AS org_name_ar, o.name_en AS org_name_en,
            (SELECT COUNT(*) FROM volunteer_interests vi WHERE vi.opportunity_id = vo.id) AS interest_count,
            (SELECT COUNT(*) FROM volunteer_assignments va WHERE va.opportunity_id = vo.id) AS granted_count
     FROM volunteer_opportunities vo
     LEFT JOIN projects p ON p.id = vo.project_id
     LEFT JOIN organizations o ON o.id = vo.organization_id
     WHERE vo.status = 'open'
       AND (vo.project_id IS NULL OR (
         COALESCE(p.approval_status, 'approved') = 'approved'
         AND p.status IN ('active', 'on_hold')
         AND COALESCE(o.status, 'active') = 'active'
       ))
     ORDER BY vo.created_at DESC`
  );
}

async function decorateOpportunity(row, volunteer) {
  if (!row) return null;
  const interest = volunteer
    ? await one(`SELECT * FROM volunteer_interests WHERE volunteer_id = ? AND opportunity_id = ?`, [volunteer.id, row.id])
    : null;
  return {
    ...row,
    interest_count: Number(row.interest_count || 0),
    granted_count: Number(row.granted_count || 0),
    interest: interest || null
  };
}

export async function ensureVolunteerData() {
  const rows = await many(`SELECT * FROM volunteers WHERE volunteer_code IS NULL OR first_name IS NULL OR region IS NULL OR region = ''`);
  for (const row of rows) {
    const names = splitName(row.name);
    const code = row.volunteer_code || await nextCode(row.organization_id);
    const org = row.organization_id ? await one(`SELECT city FROM organizations WHERE id = ?`, [row.organization_id]) : null;
    await run(
      `UPDATE volunteers SET
         volunteer_code = COALESCE(volunteer_code, ?),
         first_name = COALESCE(NULLIF(first_name, ''), ?),
         last_name = COALESCE(NULLIF(last_name, ''), ?),
         region = COALESCE(NULLIF(region, ''), ?),
         city = COALESCE(NULLIF(city, ''), ?),
         status = COALESCE(NULLIF(status, ''), 'active')
       WHERE id = ?`,
      [code, names.first_name, names.last_name, org?.city || '', org?.city || '', row.id]
    );
  }

  const orgs = await many(`SELECT DISTINCT organization_id FROM volunteers WHERE organization_id IS NOT NULL`);
  for (const org of orgs) {
    const existing = await one(`SELECT id FROM volunteer_opportunities WHERE organization_id = ? LIMIT 1`, [org.organization_id]);
    if (existing) continue;
    const project = await one(`SELECT id, name_ar, name_en FROM projects WHERE organization_id = ? ORDER BY created_at LIMIT 1`, [org.organization_id]);
    if (!project) continue;
    await run(
      `INSERT INTO volunteer_opportunities (id, organization_id, project_id, title_ar, title_en, description, region, required_volunteers, required_skills, status, starts_at)
       VALUES (?, ?, ?, 'يوم زراعة مجتمعي', 'Community planting day', 'فرصة تطوع ميدانية لزراعة الشتلات ومتابعة الري.', 'الرياض', 12, 'زراعة ميدانية, ري وصيانة', 'open', CURRENT_DATE)`,
      [id('vop'), org.organization_id, project.id]
    );
  }

  const openOpp = await one(`SELECT id FROM volunteer_opportunities WHERE status = 'open' LIMIT 1`);
  if (!openOpp) {
    const project = await one(`SELECT id, organization_id FROM projects ORDER BY created_at LIMIT 1`);
    if (project) {
      await run(
        `INSERT INTO volunteer_opportunities (id, organization_id, project_id, title_ar, title_en, description, region, required_volunteers, required_skills, status, starts_at)
         VALUES (?, ?, ?, 'يوم زراعة مجتمعي', 'Community planting day', 'فرصة تطوع ميدانية لزراعة الشتلات ومتابعة الري.', 'الرياض', 12, 'زراعة ميدانية, ري وصيانة', 'open', CURRENT_DATE)`,
        [id('vop'), project.organization_id, project.id]
      );
    }
  }

  const liveProjects = await many(
    `SELECT * FROM projects
     WHERE COALESCE(approval_status, 'approved') = 'approved'
       AND status IN ('active', 'on_hold')`
  );
  for (const project of liveProjects) {
    await ensureProjectVolunteerOpportunity(project);
  }
}

async function ensureStaffVolunteer(user) {
  const existing = await volunteerByUser(user.id);
  if (existing) {
    if (existing.status !== 'active' && ['org_admin', 'org_member'].includes(user.role)) {
      await run(`UPDATE volunteers SET status = 'active' WHERE id = ?`, [existing.id]);
      return one('SELECT * FROM volunteers WHERE id = ?', [existing.id]);
    }
    return existing;
  }
  if (!['org_admin', 'org_member'].includes(user.role)) return null;
  const vid = id('vol');
  const name = `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.email;
  const org = user.organization_id ? await one(`SELECT city FROM organizations WHERE id = ?`, [user.organization_id]) : null;
  await run(
    `INSERT INTO volunteers (id, organization_id, user_id, volunteer_code, name, first_name, last_name, email, phone, region, city, status, hours_total, locale, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', 0, ?, ?)`,
    [vid, user.organization_id || null, user.id, await nextCode(user.organization_id), name, user.first_name || '', user.last_name || '', user.email || '', user.phone || '', org?.city || '', org?.city || '', user.locale || 'ar', now()]
  );
  await recordVolunteerEvent({
    volunteerId: vid,
    kind: 'staff_joined',
    actorRole: user.role,
    actorId: user.id,
    actorName: name,
    message: 'Project team volunteer participation'
  });
  return one('SELECT * FROM volunteers WHERE id = ?', [vid]);
}

async function participantVolunteer(user, { create = false } = {}) {
  if (!user) return null;
  if (user.role === 'volunteer') return volunteerByUser(user.id);
  if (['org_admin', 'org_member'].includes(user.role)) {
    return create ? ensureStaffVolunteer(user) : volunteerByUser(user.id);
  }
  return volunteerByUser(user.id);
}

export function registerVolunteers(app, {
  authRequired, optionalAuth, requireRoles, orgIdOf, ok, fail,
  notifyAdmins, sendMail, appUrl, requestLocale, clientIp
}) {
  const staff = requireRoles('org_admin', 'org_member', 'super_admin');
  const adminOnly = requireRoles('super_admin');
  const participant = requireRoles(...PARTICIPANT_ROLES);

  app.post('/api/public/volunteers/join', async (req, res) => {
    const b = req.body || {};
    const email = String(b.email || '').trim().toLowerCase();
    const password = String(b.password || '');
    const first = String(b.first_name || '').trim();
    const last = String(b.last_name || '').trim();
    if (!email || !password || password.length < 10) return fail(res, 400, 'Password must be at least 10 characters');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(email)) return fail(res, 400, 'Enter a valid email address');
    if (b.phone && !/^(?:\+?966|00966|0)?5\d{8}$/.test(String(b.phone).replace(/[\s()-]/g, '')) && String(b.phone).replace(/\D/g, '').length < 8) {
      return fail(res, 400, 'Enter a valid mobile number');
    }
    if (b.confirm != null && b.confirm !== password) return fail(res, 400, 'Passwords do not match');
    if (b.consent === false) return fail(res, 400, 'Please accept the terms');
    if (!first || !last) return fail(res, 400, 'First and last name are required');
    if (await emailTaken(email)) return fail(res, 409, 'Email already registered');
    const locale = requestLocale ? requestLocale(req) : (b.locale === 'en' ? 'en' : 'ar');
    const userId = id('usr');
    const vid = id('vol');
    const t = now();
    const name = `${first} ${last}`.trim();
    await run(
      `INSERT INTO users (id, email, password_hash, first_name, last_name, phone, role, locale, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'volunteer', ?, 'pending', ?)`,
      [userId, email, hashPassword(password), first, last, b.phone || '', locale, t]
    );
    await run(
      `INSERT INTO volunteers (id, organization_id, user_id, volunteer_code, name, first_name, last_name, email, phone, skills, interests, availability, region, city, status, hours_total, admin_new, locale, created_at)
       VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 0, TRUE, ?, ?)`,
      [vid, userId, await nextCode(null), name, first, last, email, b.phone || '', b.skills || '', b.interests || '', b.availability || '', b.region || '', b.city || '', locale, t]
    );
    await recordVolunteerEvent({ volunteerId: vid, kind: 'registered', actorRole: 'volunteer', actorId: userId, actorName: name });
    if (notifyAdmins) {
      await notifyAdmins('طلب تسجيل متطوع جديد', `${name} · ${email}`, `/admin/volunteers/${vid}`, {
        kind: 'volunteer',
        name,
        email,
        details: [b.city, b.region, b.skills].filter(Boolean).join(' · '),
        relatedType: 'volunteer',
        relatedId: vid
      });
    }
    const received = volunteerReceivedEmail({ firstName: first, loginUrl: appUrl ? appUrl('/login') : '/login', locale });
    await sendVolunteerMail(sendMail, email, received, vid);
    if (audit) await audit({ actorId: userId, action: 'volunteer.registered', entity: 'volunteer', entityId: vid, ip: clientIp ? clientIp(req) : null });
    ok(res, { pending: true, email, volunteer_id: vid });
  });

  app.get('/api/public/volunteer-info/:token', async (req, res) => {
    const row = await one(`SELECT id, name, email, status, info_request, first_name, last_name, phone, city, region FROM volunteers WHERE info_token = ?`, [req.params.token]);
    if (!row || row.status !== 'info_requested') return fail(res, 404, 'This information request is no longer available');
    ok(res, { ...row, messages: await volunteerHistory(row.id) });
  });

  app.post('/api/public/volunteer-info/:token', async (req, res) => {
    const row = await one(`SELECT * FROM volunteers WHERE info_token = ?`, [req.params.token]);
    if (!row || row.status !== 'info_requested') return fail(res, 404, 'This information request is no longer available');
    const response = String(req.body?.response || '').trim();
    if (!response) return fail(res, 400, 'Enter the requested information');
    await run(
      `UPDATE volunteers SET status = 'pending', admin_new = TRUE, info_response = ?, phone = COALESCE(?, phone), city = COALESCE(?, city), region = COALESCE(?, region) WHERE id = ?`,
      [response, req.body?.phone || null, req.body?.city || null, req.body?.region || null, row.id]
    );
    if (row.user_id) await run(`UPDATE users SET status = 'pending' WHERE id = ? AND status <> 'active'`, [row.user_id]);
    await recordVolunteerEvent({ volunteerId: row.id, kind: 'info_response', actorRole: 'volunteer', actorName: row.name, message: response });
    if (notifyAdmins) {
      await notifyAdmins('رد متطوع على طلب معلومات', `${row.name} · ${row.email}`, `/admin/volunteers/${row.id}`, {
        kind: 'info',
        name: row.name,
        email: row.email,
        details: response,
        relatedType: 'volunteer',
        relatedId: row.id
      });
    }
    ok(res, { submitted: true });
  });

  app.get('/api/admin/volunteers', authRequired, adminOnly, async (_req, res) => {
    const rows = await many(
      `SELECT v.*, u.status AS user_status, u.locale AS user_locale
       FROM volunteers v
       LEFT JOIN users u ON u.id = v.user_id
       ORDER BY CASE WHEN v.admin_new THEN 0 ELSE 1 END,
                CASE v.status WHEN 'pending' THEN 0 WHEN 'info_requested' THEN 1 ELSE 2 END,
                v.created_at DESC NULLS LAST, v.name`
    );
    ok(res, await Promise.all(rows.map(enrich)));
  });

  app.get('/api/admin/volunteers/:id', authRequired, adminOnly, async (req, res) => {
    const row = await one('SELECT * FROM volunteers WHERE id = ?', [req.params.id]);
    if (!row) return fail(res, 404, 'Volunteer not found');
    if (row.admin_new) await run(`UPDATE volunteers SET admin_new = FALSE WHERE id = ?`, [row.id]);
    const detail = await enrich(row);
    ok(res, {
      ...detail,
      user: row.user_id ? await one(`SELECT id, email, first_name, last_name, phone, status, locale, created_at FROM users WHERE id = ?`, [row.user_id]) : null,
      emails: await many(`SELECT id, to_email, subject, status, error, created_at, sent_at FROM outbound_emails WHERE related_type = 'volunteer' AND related_id = ? ORDER BY created_at DESC`, [row.id]),
      history: await volunteerHistory(row.id),
      interest_requests: await many(
        `SELECT vi.*, vo.title_ar, vo.title_en FROM volunteer_interests vi
         JOIN volunteer_opportunities vo ON vo.id = vi.opportunity_id
         WHERE vi.volunteer_id = ? ORDER BY vi.created_at DESC`,
        [row.id]
      ),
      assignments: await many(
        `SELECT va.*, vo.title_ar, vo.title_en FROM volunteer_assignments va
         JOIN volunteer_opportunities vo ON vo.id = va.opportunity_id
         WHERE va.volunteer_id = ? ORDER BY va.granted_at DESC`,
        [row.id]
      ),
      recognitions: await many(`SELECT * FROM volunteer_recognitions WHERE volunteer_id = ? ORDER BY issued_at DESC`, [row.id]),
      logs: await many(
        `SELECT vl.*, p.name_ar, p.name_en FROM volunteer_logs vl LEFT JOIN projects p ON p.id = vl.project_id
         WHERE vl.volunteer_id = ? ORDER BY vl.logged_at DESC`,
        [row.id]
      )
    });
  });

  app.post('/api/admin/volunteers/:id/approve', authRequired, adminOnly, async (req, res) => {
    const row = await one('SELECT * FROM volunteers WHERE id = ?', [req.params.id]);
    if (!row) return fail(res, 404, 'Volunteer not found');
    await run(
      `UPDATE volunteers SET status = 'active', admin_new = FALSE, review_note = ?, reviewed_at = ?, reviewed_by = ?, info_token = NULL WHERE id = ?`,
      [req.body?.note || null, now(), req.user.id, row.id]
    );
    if (row.user_id) await run(`UPDATE users SET status = 'active' WHERE id = ?`, [row.user_id]);
    const locale = volunteerLocale(row);
    const mail = volunteerApprovedEmail({
      volunteerName: row.name,
      loginUrl: appUrl ? appUrl('/login') : '/login',
      locale
    });
    await sendVolunteerMail(sendMail, row.email, mail, row.id);
    if (row.user_id) await notify(row.user_id, locale === 'en' ? 'Volunteer account approved' : 'تم اعتماد حساب المتطوع', locale === 'en' ? 'You can now sign in and submit interest in volunteer work.' : 'يمكنك الآن تسجيل الدخول وإبداء الاهتمام بفرص التطوع.', '/login');
    await recordVolunteerEvent({ volunteerId: row.id, kind: 'approved', actorRole: 'admin', actorId: req.user.id, message: req.body?.note || null });
    await audit({ actorId: req.user.id, action: 'admin.volunteer.approve', entity: 'volunteer', entityId: row.id });
    ok(res, await enrich(await one('SELECT * FROM volunteers WHERE id = ?', [row.id])));
  });

  app.post('/api/admin/volunteers/:id/reject', authRequired, adminOnly, async (req, res) => {
    const row = await one('SELECT * FROM volunteers WHERE id = ?', [req.params.id]);
    if (!row) return fail(res, 404, 'Volunteer not found');
    const reason = String(req.body?.reason || '').trim();
    if (!reason) return fail(res, 400, 'Rejection reason is required');
    await run(
      `UPDATE volunteers SET status = 'rejected', admin_new = FALSE, review_note = ?, reviewed_at = ?, reviewed_by = ?, info_token = NULL WHERE id = ?`,
      [reason, now(), req.user.id, row.id]
    );
    if (row.user_id) await run(`UPDATE users SET status = 'inactive' WHERE id = ?`, [row.user_id]);
    const mail = volunteerRejectedEmail({ volunteerName: row.name, reason, locale: volunteerLocale(row) });
    await sendVolunteerMail(sendMail, row.email, mail, row.id);
    await recordVolunteerEvent({ volunteerId: row.id, kind: 'rejected', actorRole: 'admin', actorId: req.user.id, message: reason });
    await audit({ actorId: req.user.id, action: 'admin.volunteer.reject', entity: 'volunteer', entityId: row.id, details: { reason } });
    ok(res, await enrich(await one('SELECT * FROM volunteers WHERE id = ?', [row.id])));
  });

  app.post('/api/admin/volunteers/:id/request-info', authRequired, adminOnly, async (req, res) => {
    const row = await one('SELECT * FROM volunteers WHERE id = ?', [req.params.id]);
    if (!row) return fail(res, 404, 'Volunteer not found');
    if (!['pending', 'info_requested'].includes(row.status)) return fail(res, 400, 'Information can be requested only while the volunteer is under review');
    const message = String(req.body?.message || '').trim();
    if (!message) return fail(res, 400, 'Describe the information required');
    if (!row.email) return fail(res, 400, 'This volunteer has no email address to send the request to');
    const token = row.status === 'info_requested' && row.info_token ? row.info_token : id('vinf');
    await run(
      `UPDATE volunteers SET status = 'info_requested', admin_new = FALSE, info_request = ?, info_token = ?, reviewed_at = ?, reviewed_by = ? WHERE id = ?`,
      [message, token, now(), req.user.id, row.id]
    );
    const locale = volunteerLocale(row);
    const mail = volunteerInfoRequestEmail({
      volunteerName: row.name,
      message,
      completeUrl: appUrl ? appUrl(`/volunteers/join/complete?token=${token}`) : `/volunteers/join/complete?token=${token}`,
      locale
    });
    const sent = await sendVolunteerMail(sendMail, row.email, mail, row.id);
    await recordVolunteerEvent({ volunteerId: row.id, kind: 'request_info', actorRole: 'admin', actorId: req.user.id, message });
    await audit({ actorId: req.user.id, action: 'admin.volunteer.request_info', entity: 'volunteer', entityId: row.id, details: { message } });
    ok(res, { ...(await enrich(await one('SELECT * FROM volunteers WHERE id = ?', [row.id]))), mail: sent ? [sent] : [], history: await volunteerHistory(row.id) });
  });

  app.post('/api/admin/volunteers/:id/suspend', authRequired, adminOnly, async (req, res) => {
    const row = await one('SELECT * FROM volunteers WHERE id = ?', [req.params.id]);
    if (!row) return fail(res, 404, 'Volunteer not found');
    if (row.status !== 'active') return fail(res, 400, 'Only an active volunteer can be suspended');
    const reason = String(req.body?.reason || req.body?.note || '').trim();
    if (!reason) return fail(res, 400, 'Suspension comment is required');
    await run(`UPDATE volunteers SET status = 'suspended', review_note = ?, reviewed_at = ?, reviewed_by = ? WHERE id = ?`, [reason, now(), req.user.id, row.id]);
    if (row.user_id) await run(`UPDATE users SET status = 'inactive' WHERE id = ?`, [row.user_id]);
    await recordVolunteerEvent({ volunteerId: row.id, kind: 'suspended', actorRole: 'admin', actorId: req.user.id, message: reason });
    ok(res, await enrich(await one('SELECT * FROM volunteers WHERE id = ?', [row.id])));
  });

  app.post('/api/admin/volunteers/:id/activate', authRequired, adminOnly, async (req, res) => {
    const row = await one('SELECT * FROM volunteers WHERE id = ?', [req.params.id]);
    if (!row) return fail(res, 404, 'Volunteer not found');
    if (row.status !== 'suspended') return fail(res, 400, 'Only a suspended volunteer can be activated');
    const reason = String(req.body?.reason || req.body?.note || '').trim();
    if (!reason) return fail(res, 400, 'Activation comment is required');
    await run(`UPDATE volunteers SET status = 'active', review_note = ?, reviewed_at = ?, reviewed_by = ? WHERE id = ?`, [reason, now(), req.user.id, row.id]);
    if (row.user_id) await run(`UPDATE users SET status = 'active' WHERE id = ?`, [row.user_id]);
    await recordVolunteerEvent({ volunteerId: row.id, kind: 'activated', actorRole: 'admin', actorId: req.user.id, message: reason });
    ok(res, await enrich(await one('SELECT * FROM volunteers WHERE id = ?', [row.id])));
  });

  app.get('/api/admin/volunteer-interests', authRequired, adminOnly, async (_req, res) => {
    ok(res, await many(
      `SELECT vi.*, v.name, v.email, v.volunteer_code, v.skills, v.city, v.region,
              vo.title_ar, vo.title_en, vo.region AS opportunity_region, vo.required_skills,
              o.name_ar AS org_name_ar, o.name_en AS org_name_en
       FROM volunteer_interests vi
       JOIN volunteers v ON v.id = vi.volunteer_id
       JOIN volunteer_opportunities vo ON vo.id = vi.opportunity_id
       LEFT JOIN organizations o ON o.id = vo.organization_id
       ORDER BY CASE vi.status WHEN 'pending' THEN 0 ELSE 1 END, vi.created_at DESC`
    ));
  });

  app.post('/api/admin/volunteer-interests/:id/grant', authRequired, adminOnly, async (req, res) => {
    const interest = await one('SELECT * FROM volunteer_interests WHERE id = ?', [req.params.id]);
    if (!interest) return fail(res, 404, 'Interest not found');
    if (interest.status === 'granted') return fail(res, 400, 'This interest is already granted');
    const volunteer = await one('SELECT * FROM volunteers WHERE id = ?', [interest.volunteer_id]);
    const opportunity = await one('SELECT * FROM volunteer_opportunities WHERE id = ?', [interest.opportunity_id]);
    if (!volunteer || !opportunity) return fail(res, 404, 'Volunteer work not found');
    const assignmentId = id('vas');
    await run(`UPDATE volunteer_interests SET status = 'granted', reviewed_at = ?, reviewed_by = ?, review_note = ? WHERE id = ?`,
      [now(), req.user.id, req.body?.note || null, interest.id]);
    const existing = await one(`SELECT id FROM volunteer_assignments WHERE volunteer_id = ? AND opportunity_id = ?`, [volunteer.id, opportunity.id]);
    if (!existing) {
      await run(
        `INSERT INTO volunteer_assignments (id, volunteer_id, opportunity_id, interest_id, status, granted_at, granted_by)
         VALUES (?, ?, ?, ?, 'granted', ?, ?)`,
        [assignmentId, volunteer.id, opportunity.id, interest.id, now(), req.user.id]
      );
    }
    if (!volunteer.organization_id && opportunity.organization_id) {
      const orgCode = await nextCode(opportunity.organization_id);
      await run(`UPDATE volunteers SET organization_id = ?, volunteer_code = ? WHERE id = ?`, [opportunity.organization_id, orgCode, volunteer.id]);
      if (volunteer.user_id) await run(`UPDATE users SET organization_id = ? WHERE id = ?`, [opportunity.organization_id, volunteer.user_id]);
    }
    const locale = volunteerLocale(volunteer);
    const title = locale === 'en' ? (opportunity.title_en || opportunity.title_ar) : (opportunity.title_ar || opportunity.title_en);
    const workPath = await volunteerPortalPath(volunteer, '/volunteer/work');
    await sendVolunteerMail(sendMail, volunteer.email, volunteerWorkGrantedEmail({
      volunteerName: volunteer.name,
      workTitle: title,
      loginUrl: appUrl ? appUrl(workPath) : workPath,
      locale
    }), volunteer.id);
    if (volunteer.user_id) await notify(volunteer.user_id, locale === 'en' ? 'Volunteer work granted' : 'تم منح عمل تطوعي', title, workPath);
    await recordVolunteerEvent({ volunteerId: volunteer.id, kind: 'work_granted', actorRole: 'admin', actorId: req.user.id, message: title });
    await audit({ actorId: req.user.id, action: 'admin.volunteer.grant', entity: 'volunteer_interest', entityId: interest.id });
    ok(res, await one('SELECT * FROM volunteer_assignments WHERE volunteer_id = ? AND opportunity_id = ?', [volunteer.id, opportunity.id]));
  });

  app.post('/api/admin/volunteer-interests/:id/decline', authRequired, adminOnly, async (req, res) => {
    const interest = await one('SELECT * FROM volunteer_interests WHERE id = ?', [req.params.id]);
    if (!interest) return fail(res, 404, 'Interest not found');
    const reason = String(req.body?.reason || '').trim();
    if (!reason) return fail(res, 400, 'Decline reason is required');
    await run(`UPDATE volunteer_interests SET status = 'declined', reviewed_at = ?, reviewed_by = ?, review_note = ? WHERE id = ?`,
      [now(), req.user.id, reason, interest.id]);
    const volunteer = await one('SELECT * FROM volunteers WHERE id = ?', [interest.volunteer_id]);
    if (volunteer?.user_id) await notify(volunteer.user_id, 'Volunteer interest declined', reason, await volunteerPortalPath(volunteer, '/volunteer/opportunities'));
    await recordVolunteerEvent({ volunteerId: interest.volunteer_id, kind: 'interest_declined', actorRole: 'admin', actorId: req.user.id, message: reason });
    ok(res, await one('SELECT * FROM volunteer_interests WHERE id = ?', [interest.id]));
  });

  app.get('/api/admin/volunteer-submissions', authRequired, adminOnly, async (_req, res) => {
    ok(res, await many(
      `SELECT vs.*, v.name, v.email, v.volunteer_code, vo.title_ar, vo.title_en, va.status AS assignment_status
       FROM volunteer_submissions vs
       JOIN volunteers v ON v.id = vs.volunteer_id
       JOIN volunteer_opportunities vo ON vo.id = vs.opportunity_id
       JOIN volunteer_assignments va ON va.id = vs.assignment_id
       ORDER BY CASE vs.status WHEN 'submitted' THEN 0 ELSE 1 END, vs.submitted_at DESC`
    ));
  });

  app.post('/api/admin/volunteer-submissions/:id/recognize', authRequired, adminOnly, async (req, res) => {
    const submission = await one('SELECT * FROM volunteer_submissions WHERE id = ?', [req.params.id]);
    if (!submission) return fail(res, 404, 'Submission not found');
    if (submission.status === 'verified') return fail(res, 400, 'This work is already recognised');
    const volunteer = await one('SELECT * FROM volunteers WHERE id = ?', [submission.volunteer_id]);
    const opportunity = await one('SELECT * FROM volunteer_opportunities WHERE id = ?', [submission.opportunity_id]);
    const t = now();
    await run(`UPDATE volunteer_submissions SET status = 'verified', verified_at = ?, verified_by = ?, review_note = ? WHERE id = ?`,
      [t, req.user.id, req.body?.note || null, submission.id]);
    await run(`UPDATE volunteer_assignments SET status = 'recognized' WHERE id = ?`, [submission.assignment_id]);
    await run(
      `UPDATE volunteer_logs SET verified = TRUE
       WHERE volunteer_id = ? AND activity = ? AND logged_at = ?`,
      [submission.volunteer_id, submission.activity, submission.submitted_at]
    );
    const recId = id('vrc');
    const titleAr = req.body?.title_ar || `اعتراف بإنجاز: ${opportunity?.title_ar || submission.activity}`;
    const titleEn = req.body?.title_en || `Recognition for ${opportunity?.title_en || opportunity?.title_ar || submission.activity}`;
    await run(
      `INSERT INTO volunteer_recognitions (id, volunteer_id, assignment_id, submission_id, title_ar, title_en, hours, note, issued_at, issued_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [recId, submission.volunteer_id, submission.assignment_id, submission.id, titleAr, titleEn, submission.hours, req.body?.note || submission.activity, t, req.user.id]
    );
    const locale = volunteerLocale(volunteer);
    const title = locale === 'en' ? titleEn : titleAr;
    const recognitionPath = await volunteerPortalPath(volunteer, '/volunteer/recognition');
    await sendVolunteerMail(sendMail, volunteer?.email, volunteerRecognitionEmail({
      volunteerName: volunteer?.name,
      title,
      hours: submission.hours,
      loginUrl: appUrl ? appUrl(recognitionPath) : recognitionPath,
      locale
    }), volunteer?.id);
    if (volunteer?.user_id) await notify(volunteer.user_id, locale === 'en' ? 'Volunteer work recognised' : 'تم الاعتراف بالعمل التطوعي', title, recognitionPath);
    await recordVolunteerEvent({ volunteerId: submission.volunteer_id, kind: 'recognized', actorRole: 'admin', actorId: req.user.id, message: title });
    await audit({ actorId: req.user.id, action: 'admin.volunteer.recognize', entity: 'volunteer_submission', entityId: submission.id });
    ok(res, await one('SELECT * FROM volunteer_recognitions WHERE id = ?', [recId]));
  });

  app.post('/api/admin/volunteer-submissions/:id/return', authRequired, adminOnly, async (req, res) => {
    const submission = await one('SELECT * FROM volunteer_submissions WHERE id = ?', [req.params.id]);
    if (!submission) return fail(res, 404, 'Submission not found');
    const reason = String(req.body?.reason || '').trim();
    if (!reason) return fail(res, 400, 'Return reason is required');
    await run(`UPDATE volunteer_submissions SET status = 'returned', review_note = ?, verified_at = ?, verified_by = ? WHERE id = ?`,
      [reason, now(), req.user.id, submission.id]);
    await run(`UPDATE volunteer_assignments SET status = 'returned' WHERE id = ?`, [submission.assignment_id]);
    const volunteer = await one('SELECT * FROM volunteers WHERE id = ?', [submission.volunteer_id]);
    if (volunteer?.user_id) await notify(volunteer.user_id, 'Volunteer work returned', reason, await volunteerPortalPath(volunteer, '/volunteer/work'));
    ok(res, await one('SELECT * FROM volunteer_submissions WHERE id = ?', [submission.id]));
  });

  app.get('/api/admin/volunteer-recognitions', authRequired, adminOnly, async (_req, res) => {
    ok(res, await many(
      `SELECT vr.*, v.name, v.volunteer_code, v.email
       FROM volunteer_recognitions vr JOIN volunteers v ON v.id = vr.volunteer_id
       ORDER BY vr.issued_at DESC`
    ));
  });

  app.get('/api/public/volunteer-opportunities', optionalAuth || ((_req, _res, next) => next()), async (req, res) => {
    const volunteer = req.user ? await participantVolunteer(req.user) : null;
    const rows = await publicOpportunityRows();
    ok(res, await Promise.all(rows.map((row) => decorateOpportunity(row, volunteer))));
  });

  app.get('/api/public/volunteer-opportunities/:id', optionalAuth || ((_req, _res, next) => next()), async (req, res) => {
    const rows = await publicOpportunityRows();
    const row = rows.find((item) => item.id === req.params.id) || await one(
      `SELECT vo.*, p.name_ar, p.name_en, p.code, p.status AS project_status, p.city AS project_city, p.summary_ar, p.summary_en,
              o.name_ar AS org_name_ar, o.name_en AS org_name_en,
              (SELECT COUNT(*) FROM volunteer_interests vi WHERE vi.opportunity_id = vo.id) AS interest_count,
              (SELECT COUNT(*) FROM volunteer_assignments va WHERE va.opportunity_id = vo.id) AS granted_count
       FROM volunteer_opportunities vo
       LEFT JOIN projects p ON p.id = vo.project_id
       LEFT JOIN organizations o ON o.id = vo.organization_id
       WHERE vo.id = ?`,
      [req.params.id]
    );
    if (!row) return fail(res, 404, 'Volunteer opportunity not found');
    const volunteer = req.user ? await participantVolunteer(req.user) : null;
    ok(res, {
      ...(await decorateOpportunity(row, volunteer)),
      can_participate: Boolean(req.user && PARTICIPANT_ROLES.includes(req.user.role)),
      signed_in_role: req.user?.role || null
    });
  });

  app.get('/api/volunteer/opportunities', authRequired, requireRoles('volunteer', 'org_admin', 'org_member', 'super_admin'), async (req, res) => {
    const volunteer = await participantVolunteer(req.user);
    const rows = await publicOpportunityRows();
    if (!volunteer) return ok(res, rows.map((row) => ({ ...row, interest_count: Number(row.interest_count || 0), granted_count: Number(row.granted_count || 0), interest: null })));
    const interests = await many(`SELECT * FROM volunteer_interests WHERE volunteer_id = ?`, [volunteer.id]);
    const byOpp = Object.fromEntries(interests.map((row) => [row.opportunity_id, row]));
    ok(res, rows.map((row) => ({ ...row, interest_count: Number(row.interest_count || 0), granted_count: Number(row.granted_count || 0), interest: byOpp[row.id] || null })));
  });

  app.post('/api/volunteer/opportunities/:id/interest', authRequired, participant, async (req, res) => {
    const volunteer = await participantVolunteer(req.user, { create: true });
    if (!volunteer || volunteer.status !== 'active') return fail(res, 403, 'Volunteer account is not active');
    const opportunity = await one(`SELECT * FROM volunteer_opportunities WHERE id = ? AND status = 'open'`, [req.params.id]);
    if (!opportunity) return fail(res, 404, 'Volunteer opportunity is not open');
    const existing = await one(`SELECT * FROM volunteer_interests WHERE volunteer_id = ? AND opportunity_id = ?`, [volunteer.id, opportunity.id]);
    if (existing) return fail(res, 409, 'Interest already submitted');
    const interestId = id('vin');
    await run(
      `INSERT INTO volunteer_interests (id, volunteer_id, opportunity_id, message, status, created_at)
       VALUES (?, ?, ?, ?, 'pending', ?)`,
      [interestId, volunteer.id, opportunity.id, String(req.body?.message || '').trim(), now()]
    );
    if (notifyAdmins) {
      await notifyAdmins('اهتمام متطوع بعمل', `${volunteer.name} · ${opportunity.title_ar}`, '/admin/volunteers?tab=interests', {
        kind: 'volunteer',
        name: volunteer.name,
        email: volunteer.email,
        details: opportunity.title_en || opportunity.title_ar,
        relatedType: 'volunteer',
        relatedId: volunteer.id
      });
    }
    await recordVolunteerEvent({ volunteerId: volunteer.id, kind: 'interest', actorRole: req.user.role, actorId: req.user.id, message: opportunity.title_ar });
    ok(res, await one('SELECT * FROM volunteer_interests WHERE id = ?', [interestId]));
  });

  app.get('/api/volunteer/work', authRequired, participant, async (req, res) => {
    const volunteer = await participantVolunteer(req.user);
    if (!volunteer) return ok(res, { interests: [], assignments: [] });
    ok(res, {
      interests: await many(
        `SELECT vi.*, vo.title_ar, vo.title_en, vo.region, vo.starts_at
         FROM volunteer_interests vi JOIN volunteer_opportunities vo ON vo.id = vi.opportunity_id
         WHERE vi.volunteer_id = ? ORDER BY vi.created_at DESC`,
        [volunteer.id]
      ),
      assignments: await many(
        `SELECT va.*, vo.title_ar, vo.title_en, vo.description, vo.region, vo.starts_at, vo.ends_at, vo.project_id,
                vs.id AS submission_id, vs.hours, vs.activity, vs.notes, vs.submitted_at, vs.status AS submission_status, vs.review_note
         FROM volunteer_assignments va
         JOIN volunteer_opportunities vo ON vo.id = va.opportunity_id
         LEFT JOIN volunteer_submissions vs ON vs.assignment_id = va.id
         WHERE va.volunteer_id = ?
         ORDER BY va.granted_at DESC`,
        [volunteer.id]
      )
    });
  });

  app.post('/api/volunteer/assignments/:id/submit', authRequired, participant, async (req, res) => {
    const volunteer = await participantVolunteer(req.user);
    if (!volunteer) return fail(res, 403, 'Volunteer profile not found');
    const assignment = await one(`SELECT * FROM volunteer_assignments WHERE id = ? AND volunteer_id = ?`, [req.params.id, volunteer.id]);
    if (!assignment) return fail(res, 404, 'Granted work not found');
    if (!['granted', 'returned'].includes(assignment.status)) return fail(res, 400, 'This work cannot be submitted now');
    const hours = Number(req.body?.hours || 0);
    const activity = String(req.body?.activity || '').trim();
    if (!activity) return fail(res, 400, 'Describe the work completed');
    if (!(hours > 0)) return fail(res, 400, 'Hours must be greater than zero');
    const opportunity = await one('SELECT * FROM volunteer_opportunities WHERE id = ?', [assignment.opportunity_id]);
    const submittedAt = now();
    const submissionId = id('vsb');
    await run(
      `INSERT INTO volunteer_submissions (id, assignment_id, volunteer_id, opportunity_id, hours, activity, notes, submitted_at, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'submitted')`,
      [submissionId, assignment.id, volunteer.id, assignment.opportunity_id, hours, activity, req.body?.notes || '', submittedAt]
    );
    await run(`UPDATE volunteer_assignments SET status = 'submitted' WHERE id = ?`, [assignment.id]);
    await run(
      `INSERT INTO volunteer_logs (id, volunteer_id, project_id, hours, activity, logged_at, verified)
       VALUES (?, ?, ?, ?, ?, ?, FALSE)`,
      [id('vl'), volunteer.id, opportunity?.project_id || null, hours, activity, submittedAt]
    );
    await run('UPDATE volunteers SET hours_total = hours_total + ? WHERE id = ?', [hours, volunteer.id]);
    if (notifyAdmins) {
      await notifyAdmins('عمل تطوعي بانتظار الاعتراف', `${volunteer.name} · ${activity}`, '/admin/volunteers?tab=submissions', {
        kind: 'volunteer',
        name: volunteer.name,
        email: volunteer.email,
        details: `${activity} · ${hours}h · ${submittedAt}`,
        relatedType: 'volunteer',
        relatedId: volunteer.id
      });
    }
    await recordVolunteerEvent({ volunteerId: volunteer.id, kind: 'work_submitted', actorRole: req.user.role, actorId: req.user.id, message: `${activity} · ${submittedAt}` });
    ok(res, await one('SELECT * FROM volunteer_submissions WHERE id = ?', [submissionId]));
  });

  app.get('/api/volunteer/recognitions', authRequired, participant, async (req, res) => {
    const volunteer = await participantVolunteer(req.user);
    if (!volunteer) return ok(res, []);
    ok(res, await many(`SELECT * FROM volunteer_recognitions WHERE volunteer_id = ? ORDER BY issued_at DESC`, [volunteer.id]));
  });

  app.get('/api/volunteers', authRequired, async (req, res) => {
    if (req.user.role === 'volunteer') {
      return ok(res, await many('SELECT * FROM volunteers WHERE user_id = ?', [req.user.id]));
    }
    const params = [];
    const adminAll = req.user.role === 'super_admin' && !req.query.org;
    const col = (name) => (adminAll ? `v.${name}` : name);
    let sql = adminAll
      ? `SELECT v.*, o.name_ar AS org_name_ar, o.name_en AS org_name_en FROM volunteers v LEFT JOIN organizations o ON o.id = v.organization_id WHERE TRUE`
      : `SELECT * FROM volunteers WHERE organization_id = ?`;
    if (!adminAll) params.push(orgIdOf(req));
    const q = String(req.query.q || '').trim();
    if (q) {
      sql += ` AND (${col('name')} ILIKE ? OR COALESCE(${col('volunteer_code')},'') ILIKE ? OR COALESCE(${col('email')},'') ILIKE ? OR COALESCE(${col('skills')},'') ILIKE ?)`;
      const like = `%${q}%`;
      params.push(like, like, like, like);
    }
    if (req.query.skill) {
      sql += ` AND COALESCE(${col('skills')}, '') ILIKE ?`;
      params.push(`%${req.query.skill}%`);
    }
    if (req.query.region) {
      sql += ` AND (COALESCE(${col('region')}, '') ILIKE ? OR COALESCE(${col('city')}, '') ILIKE ?)`;
      params.push(`%${req.query.region}%`, `%${req.query.region}%`);
    }
    if (req.query.availability) {
      sql += ` AND COALESCE(${col('availability')}, '') ILIKE ?`;
      params.push(`%${req.query.availability}%`);
    }
    if (req.query.status && req.query.status !== 'all') {
      sql += ` AND ${col('status')} = ?`;
      params.push(req.query.status);
    }
    sql += adminAll ? ` ORDER BY v.name` : ` ORDER BY name`;
    const rows = await many(sql, params);
    ok(res, await Promise.all(rows.map(enrich)));
  });

  app.post('/api/volunteers', authRequired, staff, async (req, res) => {
    const b = req.body || {};
    const first = String(b.first_name || '').trim();
    const last = String(b.last_name || '').trim();
    const name = String(b.name || `${first} ${last}`).trim();
    if (!name) return fail(res, 400, 'Volunteer name is required');
    const orgId = orgIdOf(req);
    const vid = id('vol');
    const names = splitName(name);
    await run(
      `INSERT INTO volunteers (id, organization_id, volunteer_code, name, first_name, middle_name, last_name, email, phone, skills, interests, availability, region, city, status, hours_total)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', 0)`,
      [vid, orgId, await nextCode(orgId), name, b.first_name || names.first_name, b.middle_name || '', b.last_name || names.last_name, b.email || '', b.phone || b.mobile || '', b.skills || '', b.interests || '', b.availability || '', b.region || '', b.city || '']
    );
    ok(res, await enrich(await one('SELECT * FROM volunteers WHERE id = ?', [vid])));
  });

  app.get('/api/volunteers/hours', authRequired, staff, async (req, res) => {
    const orgSql = req.user.role === 'super_admin' ? 'TRUE' : 'v.organization_id = ?';
    const params = req.user.role === 'super_admin' ? [] : [orgIdOf(req)];
    ok(res, await many(
      `SELECT vl.*, v.name, v.volunteer_code, p.name_ar, p.name_en
       FROM volunteer_logs vl
       JOIN volunteers v ON v.id = vl.volunteer_id
       LEFT JOIN projects p ON p.id = vl.project_id
       WHERE ${orgSql} AND vl.verified = FALSE
       ORDER BY vl.logged_at DESC`,
      params
    ));
  });

  app.get('/api/volunteers/opportunities', authRequired, staff, async (req, res) => {
    const orgId = req.user.role === 'super_admin' ? null : orgIdOf(req);
    const rows = orgId
      ? await many(
        `SELECT vo.*, p.name_ar, p.name_en, p.code
         FROM volunteer_opportunities vo LEFT JOIN projects p ON p.id = vo.project_id
         WHERE vo.organization_id = ? ORDER BY vo.created_at DESC`,
        [orgId]
      )
      : await many(
        `SELECT vo.*, p.name_ar, p.name_en, p.code
         FROM volunteer_opportunities vo LEFT JOIN projects p ON p.id = vo.project_id
         ORDER BY vo.created_at DESC`
      );
    ok(res, rows);
  });

  app.post('/api/volunteers/opportunities', authRequired, staff, async (req, res) => {
    const b = req.body || {};
    if (!b.title_ar) return fail(res, 400, 'Opportunity title is required');
    const oid = id('vop');
    await run(
      `INSERT INTO volunteer_opportunities (id, organization_id, project_id, title_ar, title_en, description, region, city, required_volunteers, required_skills, status, starts_at, ends_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [oid, orgIdOf(req), b.project_id || null, b.title_ar, b.title_en || b.title_ar, b.description || '', b.region || '', b.city || '', Number(b.required_volunteers || 1), b.required_skills || '', b.status || 'open', b.starts_at || null, b.ends_at || null]
    );
    ok(res, await one('SELECT * FROM volunteer_opportunities WHERE id = ?', [oid]));
  });

  app.get('/api/volunteers/:id', authRequired, async (req, res) => {
    const row = await one('SELECT * FROM volunteers WHERE id = ?', [req.params.id]);
    if (!row) return fail(res, 404, 'Volunteer not found');
    if (req.user.role !== 'super_admin' && req.user.role !== 'volunteer' && row.organization_id !== req.user.organization_id) {
      return fail(res, 403, 'Forbidden');
    }
    if (req.user.role === 'volunteer' && row.user_id !== req.user.id) return fail(res, 403, 'Forbidden');
    const detail = await enrich(row);
    ok(res, {
      ...detail,
      logs: await many(
        `SELECT vl.*, p.name_ar, p.name_en FROM volunteer_logs vl LEFT JOIN projects p ON p.id = vl.project_id
         WHERE vl.volunteer_id = ? ORDER BY vl.logged_at DESC`,
        [row.id]
      )
    });
  });
}
