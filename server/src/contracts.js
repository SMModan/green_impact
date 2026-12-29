import { one, many, run, now, id, audit, notify } from './db.js';
import { recordInvoicePayment } from './finance.js';
import { invoiceNatureForMilestone, sendInvoiceIssuedNotice, sendInvoicePaidNotice } from './invoices.js';

const VAT_RATE = 0.15;

function money(n) {
  return Math.round(Number(n || 0) * 100) / 100;
}

function failError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

async function nextContractNumber() {
  const year = new Date().getFullYear();
  const row = await one(
    `SELECT contract_number FROM contracts WHERE contract_number LIKE ? ORDER BY contract_number DESC LIMIT 1`,
    [`CTR-${year}-%`]
  );
  const next = row?.contract_number ? Number(String(row.contract_number).split('-').pop()) + 1 : 1;
  return `CTR-${year}-${String(next).padStart(4, '0')}`;
}

function canAccess(user, contract) {
  if (!contract) return false;
  if (user.role === 'super_admin' || user.role === 'government') return true;
  if (user.role === 'provider') return contract.provider_id === user.provider_id;
  return contract.organization_id === user.organization_id;
}

function permissions(user, contract) {
  const isProvider = user.role === 'provider' && contract.provider_id === user.provider_id;
  const isCustomer = ['org_admin', 'org_member'].includes(user.role) && contract.organization_id === user.organization_id;
  const platform = user.role === 'super_admin';
  return {
    manage: isCustomer || platform,
    pay: user.role === 'org_admin' || platform,
    deliver: isProvider || platform,
    isProvider,
    platform,
    side: isProvider ? 'provider' : (isCustomer || platform) ? 'customer' : null
  };
}

async function paidAmount(contractId) {
  const row = await one(
    `SELECT COALESCE(SUM(amount_sar + COALESCE(vat_sar, 0)), 0) AS paid
     FROM invoices WHERE contract_id = ? AND status = 'paid'`,
    [contractId]
  );
  return money(row?.paid);
}

async function milestoneFacts(contract, milestone) {
  if (milestone.criterion === 'planting') {
    const row = await one(`SELECT COALESCE(SUM(planted_qty), 0) AS n FROM planting_lines WHERE project_id = ?`, [contract.project_id]);
    return { measured: Number(row?.n || 0) };
  }
  if (milestone.criterion === 'indicator' && milestone.project_indicator_id) {
    const row = await one(`SELECT current_value FROM project_indicators WHERE id = ?`, [milestone.project_indicator_id]);
    return { measured: row ? Number(row.current_value || 0) : null };
  }
  if (milestone.criterion === 'evidence') {
    const evidenceId = milestone.evidence_id;
    const evidence = evidenceId
      ? await one(`SELECT * FROM evidence WHERE id = ?`, [evidenceId])
      : await one(`SELECT * FROM evidence WHERE milestone_id = ? ORDER BY created_at DESC LIMIT 1`, [milestone.id]);
    return { evidence, evidenceStatus: evidence ? 'submitted' : null };
  }
  return {};
}

function acceptanceBlocker(milestone, facts) {
  if (milestone.status !== 'submitted') return 'NOT_SUBMITTED';
  if ((milestone.criterion || 'evidence') === 'evidence') {
    if (!facts.evidence) return 'EVIDENCE_REQUIRED';
    return null;
  }
  if (milestone.target_value == null) return 'NOT_CONFIGURED';
  if (facts.measured == null || Number(facts.measured) < Number(milestone.target_value)) return 'TARGET_NOT_REACHED';
  return null;
}

async function view(contractId, user) {
  const contract = await one('SELECT * FROM contracts WHERE id = ?', [contractId]);
  if (!contract) throw failError(404, 'Contract not found');
  if (!canAccess(user, contract)) throw failError(403, 'Forbidden');

  const [organization, provider, project, tender, milestones, invoices, disputes, evidence, indicators] = await Promise.all([
    one('SELECT id, name_ar, name_en FROM organizations WHERE id = ?', [contract.organization_id]),
    one('SELECT id, name_ar, name_en, signature_name, signature_data FROM providers WHERE id = ?', [contract.provider_id]),
    one('SELECT id, name_ar, name_en FROM projects WHERE id = ?', [contract.project_id]),
    contract.tender_id ? one('SELECT id, title_ar, title_en FROM tenders WHERE id = ?', [contract.tender_id]) : null,
    many('SELECT * FROM milestones WHERE contract_id = ? ORDER BY sort_order, due_date', [contract.id]),
    many('SELECT * FROM invoices WHERE contract_id = ? ORDER BY issued_at', [contract.id]),
    many('SELECT * FROM contract_disputes WHERE contract_id = ? ORDER BY created_at DESC', [contract.id]),
    many('SELECT * FROM evidence WHERE contract_id = ? OR project_id = ? ORDER BY created_at DESC', [contract.id, contract.project_id]),
    many(
      `SELECT pi.id, i.code, i.name_ar, i.name_en, pi.current_value, pi.target
       FROM project_indicators pi JOIN indicators i ON i.id = pi.indicator_id
       WHERE pi.project_id = ?`,
      [contract.project_id]
    )
  ]);

  const invoiceByMilestone = Object.fromEntries(invoices.filter((row) => row.milestone_id).map((row) => [row.milestone_id, row]));
  const detailed = [];
  for (const milestone of milestones) {
    const facts = await milestoneFacts(contract, milestone);
    const invoice = invoiceByMilestone[milestone.id] || null;
    detailed.push({
      ...milestone,
      criterion: milestone.criterion || 'evidence',
      measured: facts.measured ?? null,
      evidence_status: facts.evidenceStatus || null,
      evidence_id: milestone.evidence_id || facts.evidence?.id || null,
      blocker: milestone.status === 'submitted' ? acceptanceBlocker(milestone, facts) : null,
      invoice: invoice ? {
        ...invoice,
        total_sar: money(Number(invoice.amount_sar || 0) + Number(invoice.vat_sar || 0))
      } : null
    });
  }

  const allocated = detailed.reduce((sum, row) => sum + Number(row.amount_sar || 0), 0);
  const remaining = money(Number(contract.value_sar || 0) - allocated);
  const paid = await paidAmount(contract.id);
  const nowMs = Date.now();

  return {
    ...contract,
    organization,
    provider,
    project,
    tender,
    paid,
    remaining,
    balanced: remaining === 0 && detailed.length > 0,
    milestones: detailed,
    invoices,
    evidence,
    indicators,
    disputes: disputes.map((row) => ({
      ...row,
      can_escalate: row.status === 'responded' || (row.status === 'open' && (nowMs - new Date(row.created_at).getTime()) >= 7 * 86400000)
    })),
    can: permissions(user, contract)
  };
}

async function listFor(user) {
  let rows;
  if (user.role === 'provider') {
    rows = await many(`SELECT * FROM contracts WHERE provider_id = ? ORDER BY created_at DESC`, [user.provider_id]);
  } else if (user.role === 'super_admin' || user.role === 'government') {
    rows = await many('SELECT * FROM contracts ORDER BY created_at DESC');
  } else {
    rows = await many('SELECT * FROM contracts WHERE organization_id = ? ORDER BY created_at DESC', [user.organization_id]);
  }
  const result = [];
  for (const row of rows) {
    const [organization, provider, paid] = await Promise.all([
      one('SELECT name_ar, name_en FROM organizations WHERE id = ?', [row.organization_id]),
      one('SELECT name_ar, name_en FROM providers WHERE id = ?', [row.provider_id]),
      paidAmount(row.id)
    ]);
    result.push({
      ...row,
      organization_name_ar: organization?.name_ar,
      organization_name_en: organization?.name_en,
      provider_name_ar: provider?.name_ar,
      provider_name_en: provider?.name_en,
      paid
    });
  }
  return result;
}

async function loadContract(req) {
  const contract = await one('SELECT * FROM contracts WHERE id = ?', [req.params.id]);
  if (!contract) throw failError(404, 'Contract not found');
  if (!canAccess(req.user, contract)) throw failError(403, 'Forbidden');
  return contract;
}

async function notifyProvider(contract, title, body) {
  const user = await one('SELECT id FROM users WHERE provider_id = ?', [contract.provider_id]);
  await notify(user?.id, title, body, `/provider/contracts/${contract.id}`);
}

async function notifyCustomer(contract, title, body) {
  const user = await one(`SELECT id FROM users WHERE organization_id = ? AND role = 'org_admin' LIMIT 1`, [contract.organization_id]);
  await notify(user?.id, title, body, `/app/contracts/${contract.id}`);
}

export async function ensureContractData() {
  const rows = await many(`SELECT id FROM contracts WHERE contract_number IS NULL OR contract_number = '' ORDER BY created_at, id`);
  for (const row of rows) {
    await run('UPDATE contracts SET contract_number = ? WHERE id = ?', [await nextContractNumber(), row.id]);
  }
  await run(`UPDATE milestones SET criterion = 'evidence' WHERE criterion IS NULL OR criterion = ''`);
  await run(`UPDATE milestones SET status = 'paid' WHERE id = 'ms_01' AND status = 'accepted'`);
  await run(`UPDATE invoices SET vat_sar = COALESCE(vat_sar, 0), tax_invoice_number = COALESCE(tax_invoice_number, number) WHERE kind = 'milestone'`);
  await run(`DELETE FROM invoices WHERE kind = 'milestone' AND milestone_id IN (SELECT id FROM milestones WHERE status IN ('pending', 'submitted', 'returned'))`);
  await run(`UPDATE milestones SET status = 'invoiced' WHERE status = 'accepted' AND id IN (SELECT milestone_id FROM invoices WHERE kind = 'milestone' AND status = 'issued')`);
  if (!await one(`SELECT id FROM contract_disputes WHERE id = 'dsp_01'`)) {
    const objection = await one(`SELECT * FROM objections WHERE id = 'obj_01'`);
    if (objection) {
      await run(
        `INSERT INTO contract_disputes (id, contract_id, milestone_id, subject, raised_by, raised_by_user, statement, status, created_at)
         VALUES ('dsp_01', ?, ?, 'other', 'customer', ?, ?, 'open', ?)`,
        [objection.contract_id, objection.milestone_id, objection.raised_by, objection.reason, objection.created_at || now()]
      );
    }
  }
  if (!await one(`SELECT id FROM milestones WHERE contract_id = 'ctr_park' LIMIT 1`)) {
    await run(
      `INSERT INTO milestones (id, project_id, contract_id, title_ar, title_en, due_date, amount_sar, status, criterion, sort_order)
       VALUES ('ms_park_1', 'prj_park', 'ctr_park', 'تجهيز الموقع', 'Site preparation', '2027-01-15', 120000, 'pending', 'evidence', 1)`
    );
  }
}

export function registerContracts(app, { authRequired, ok, fail }) {
  const wrap = (handler) => async (req, res) => {
    try {
      await handler(req, res);
    } catch (err) {
      fail(res, err.status || 500, err.message || 'Server error');
    }
  };

  app.get('/api/contracts', authRequired, wrap(async (req, res) => {
    ok(res, await listFor(req.user));
  }));

  app.get('/api/contracts/:id', authRequired, wrap(async (req, res) => {
    ok(res, await view(req.params.id, req.user));
  }));

  app.post('/api/contracts/:id/milestones', authRequired, wrap(async (req, res) => {
    const contract = await loadContract(req);
    const can = permissions(req.user, contract);
    if (!can.manage) throw failError(403, 'Forbidden');
    if (contract.status !== 'draft') throw failError(400, 'A contract cannot be changed after it is sent.');
    const title = String(req.body?.title || '').trim();
    const amount = money(req.body?.amount);
    if (!title || amount < 0) throw failError(400, 'Milestone title and amount are required');
    const last = await one(`SELECT COALESCE(MAX(sort_order), 0) AS n FROM milestones WHERE contract_id = ?`, [contract.id]);
    const criterion = ['evidence', 'indicator', 'planting'].includes(req.body?.criterion) ? req.body.criterion : 'evidence';
    const msId = id('ms');
    await run(
      `INSERT INTO milestones (id, project_id, contract_id, title_ar, title_en, due_date, amount_sar, status, criterion, target_value, project_indicator_id, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?)`,
      [msId, contract.project_id, contract.id, title, title, req.body?.due_date || null, amount, criterion,
        criterion === 'evidence' ? null : Number(req.body?.target_value || 0),
        criterion === 'indicator' ? (req.body?.project_indicator_id || null) : null,
        Number(last?.n || 0) + 1]
    );
    await audit({ actorId: req.user.id, organizationId: contract.organization_id, action: 'contract.milestone.add', entity: 'milestone', entityId: msId });
    ok(res, await view(contract.id, req.user));
  }));

  app.delete('/api/contracts/:id/milestones/:milestoneId', authRequired, wrap(async (req, res) => {
    const contract = await loadContract(req);
    if (!permissions(req.user, contract).manage) throw failError(403, 'Forbidden');
    if (contract.status !== 'draft') throw failError(400, 'A contract cannot be changed after it is sent.');
    await run('DELETE FROM milestones WHERE id = ? AND contract_id = ?', [req.params.milestoneId, contract.id]);
    ok(res, await view(contract.id, req.user));
  }));

  app.post('/api/contracts/:id/offer', authRequired, wrap(async (req, res) => {
    const contract = await loadContract(req);
    if (!permissions(req.user, contract).manage) throw failError(403, 'Forbidden');
    if (contract.status !== 'draft') throw failError(400, 'A contract cannot be changed after it is sent.');
    const current = await view(contract.id, req.user);
    if (!current.balanced) throw failError(400, 'Milestones do not add up to the contract value.');
    await run(`UPDATE contracts SET status = 'offered', offered_at = ? WHERE id = ?`, [now(), contract.id]);
    await notifyProvider(contract, 'عقد بانتظار موافقتكم', contract.title);
    await audit({ actorId: req.user.id, organizationId: contract.organization_id, action: 'contract.offer', entity: 'contract', entityId: contract.id });
    ok(res, await view(contract.id, req.user));
  }));

  app.post('/api/contracts/:id/activate', authRequired, wrap(async (req, res) => {
    const contract = await loadContract(req);
    if (!permissions(req.user, contract).manage) throw failError(403, 'Forbidden');
    await run(`UPDATE contracts SET status = 'active', accepted_at = COALESCE(accepted_at, ?) WHERE id = ?`, [now(), contract.id]);
    ok(res, await one('SELECT * FROM contracts WHERE id = ?', [contract.id]));
  }));

  app.post('/api/contracts/:id/accept', authRequired, wrap(async (req, res) => {
    const contract = await loadContract(req);
    if (!permissions(req.user, contract).isProvider && req.user.role !== 'super_admin') throw failError(403, 'Forbidden');
    if (contract.status !== 'offered') throw failError(400, 'The contract is not awaiting your acceptance.');
    const provider = await one('SELECT signature_name, signature_data, signed_at FROM providers WHERE id = ?', [contract.provider_id]);
    const signatureName = String(req.body?.signature_name || provider?.signature_name || '').trim();
    const signatureData = String(req.body?.signature_data || provider?.signature_data || '');
    if (!signatureName || !signatureData.startsWith('data:image/')) throw failError(400, 'Signature is required');
    await run(`UPDATE contracts SET status = 'active', accepted_at = ?, provider_signature_name = ?, provider_signature_data = ?, provider_signed_at = ? WHERE id = ?`,
      [now(), signatureName, signatureData, now(), contract.id]);
    await notifyCustomer(contract, 'وافق المزوّد على العقد', contract.title);
    ok(res, await view(contract.id, req.user));
  }));

  app.post('/api/contracts/:id/terminate', authRequired, wrap(async (req, res) => {
    const contract = await loadContract(req);
    const can = permissions(req.user, contract);
    if (!can.side) throw failError(403, 'Forbidden');
    if (!['active', 'offered'].includes(contract.status)) throw failError(400, 'The contract cannot be terminated in its current state.');
    const category = req.body?.category;
    const reason = String(req.body?.reason || '').trim();
    if (!category || !reason) throw failError(400, 'Termination category and reason are required');
    if (can.side === 'provider' && category === 'provider_performance') throw failError(400, 'This party cannot choose this reason.');
    if (can.side === 'customer' && category === 'customer_nonpayment') throw failError(400, 'This party cannot choose this reason.');
    await run(
      `UPDATE contracts SET status = 'terminated', terminated_at = ?, terminated_by = ?, termination_category = ?, termination_reason = ? WHERE id = ?`,
      [now(), can.side, category, reason, contract.id]
    );
    ok(res, await view(contract.id, req.user));
  }));

  app.post('/api/contracts/:id/milestones/:milestoneId/submit', authRequired, wrap(async (req, res) => {
    const contract = await loadContract(req);
    if (!permissions(req.user, contract).deliver) throw failError(403, 'Forbidden');
    if (contract.status !== 'active') throw failError(400, 'The contract is not active.');
    const milestone = await one('SELECT * FROM milestones WHERE id = ? AND contract_id = ?', [req.params.milestoneId, contract.id]);
    if (!milestone) throw failError(404, 'Milestone not found');
    if (!['pending', 'returned'].includes(milestone.status)) throw failError(400, 'This milestone cannot be delivered in its current state.');
    const note = String(req.body?.note || req.body?.notes || '').trim();
    if (!note) throw failError(400, 'Describe what was delivered');
    await run(`UPDATE milestones SET status = 'submitted', submission_note = ? WHERE id = ?`, [note, milestone.id]);
    await run(
      `INSERT INTO evidence (id, organization_id, project_id, contract_id, milestone_id, title, kind, notes, submitted_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'report', ?, ?, ?)`,
      [id('evd'), contract.organization_id, contract.project_id, contract.id, milestone.id, 'دليل تسليم', note, req.user.id, now()]
    );
    await notifyCustomer(contract, 'معلم بانتظار المراجعة', milestone.title_ar);
    ok(res, await view(contract.id, req.user));
  }));

  app.post('/api/contracts/:id/milestones/:milestoneId/accept', authRequired, wrap(async (req, res) => {
    const contract = await loadContract(req);
    if (!permissions(req.user, contract).manage) throw failError(403, 'Forbidden');
    if (contract.status !== 'active') throw failError(400, 'The contract is not active.');
    const milestone = await one('SELECT * FROM milestones WHERE id = ? AND contract_id = ?', [req.params.milestoneId, contract.id]);
    if (!milestone) throw failError(404, 'Milestone not found');
    if (req.body?.evidence_id) await run('UPDATE milestones SET evidence_id = ? WHERE id = ?', [req.body.evidence_id, milestone.id]);
    const fresh = await one('SELECT * FROM milestones WHERE id = ?', [milestone.id]);
    const facts = await milestoneFacts(contract, fresh);
    const blocker = acceptanceBlocker(fresh, facts);
    if (blocker === 'EVIDENCE_REQUIRED') throw failError(400, 'Choose evidence from the evidence registry.');
    if (blocker === 'TARGET_NOT_REACHED') throw failError(400, 'Platform data has not reached the target yet.');
    if (blocker === 'NOT_CONFIGURED') throw failError(400, 'The acceptance criterion is incomplete.');
    if (blocker) throw failError(400, 'The milestone has not been delivered.');
    await run(`UPDATE milestones SET status = 'accepted', rejection_reason = NULL, evidence_id = COALESCE(?, evidence_id) WHERE id = ?`,
      [req.body?.evidence_id || facts.evidence?.id || null, milestone.id]);
    await notifyProvider(contract, 'قُبل المعلم', milestone.title_ar);
    ok(res, await view(contract.id, req.user));
  }));

  app.post('/api/contracts/:id/milestones/:milestoneId/reject', authRequired, wrap(async (req, res) => {
    const contract = await loadContract(req);
    if (!permissions(req.user, contract).manage) throw failError(403, 'Forbidden');
    const milestone = await one('SELECT * FROM milestones WHERE id = ? AND contract_id = ?', [req.params.milestoneId, contract.id]);
    if (!milestone) throw failError(404, 'Milestone not found');
    if (milestone.status !== 'submitted') throw failError(400, 'The milestone has not been delivered.');
    const reason = String(req.body?.reason || '').trim();
    if (!reason) throw failError(400, 'Write the reason for returning the milestone');
    await run(
      `UPDATE milestones SET status = 'returned', rejection_reason = ?, rejection_count = COALESCE(rejection_count, 0) + 1 WHERE id = ?`,
      [reason, milestone.id]
    );
    await notifyProvider(contract, 'أُعيد المعلم للتصحيح', reason);
    ok(res, await view(contract.id, req.user));
  }));

  app.post('/api/contracts/:id/milestones/:milestoneId/invoice', authRequired, wrap(async (req, res) => {
    const contract = await loadContract(req);
    if (!permissions(req.user, contract).deliver) throw failError(403, 'Forbidden');
    const milestone = await one('SELECT * FROM milestones WHERE id = ? AND contract_id = ?', [req.params.milestoneId, contract.id]);
    if (!milestone) throw failError(404, 'Milestone not found');
    if (milestone.status !== 'accepted') throw failError(400, 'An invoice can only be issued for an accepted milestone.');
    const tax = String(req.body?.tax_invoice_number || '').trim();
    if (!tax) throw failError(400, 'Tax invoice number is required');
    const vatRegistered = req.body?.vat_registered !== false;
    const amount = money(milestone.amount_sar);
    const vat = vatRegistered ? money(amount * VAT_RATE) : 0;
    const dueDays = Number(req.body?.due_days ?? 30);
    const count = await one(`SELECT COUNT(*) AS c FROM invoices WHERE kind = 'milestone'`);
    const number = `INV-C-${new Date().getFullYear()}-${String(Number(count?.c || 0) + 1).padStart(4, '0')}`;
    const nature = await invoiceNatureForMilestone(milestone, contract);
    const invoiceId = id('invc');
    await run(
      `INSERT INTO invoices (id, organization_id, provider_id, contract_id, milestone_id, number, kind, amount_sar, vat_sar, tax_invoice_number, status, issued_at, due_at, nature_ar, nature_en, description)
       VALUES (?, ?, ?, ?, ?, ?, 'milestone', ?, ?, ?, 'issued', ?, ?, ?, ?, ?)`,
      [invoiceId, contract.organization_id, contract.provider_id, contract.id, milestone.id, number, amount, vat, tax, now(),
        new Date(Date.now() + dueDays * 86400000).toISOString(), nature.nature_ar, nature.nature_en, nature.description]
    );
    await run(`UPDATE milestones SET status = 'invoiced' WHERE id = ?`, [milestone.id]);
    await sendInvoiceIssuedNotice(invoiceId);
    ok(res, await view(contract.id, req.user));
  }));

  app.post('/api/contracts/:id/invoices/:invoiceId/pay', authRequired, wrap(async (req, res) => {
    const contract = await loadContract(req);
    if (!permissions(req.user, contract).pay) throw failError(403, 'Forbidden');
    const invoice = await one('SELECT * FROM invoices WHERE id = ? AND contract_id = ?', [req.params.invoiceId, contract.id]);
    if (!invoice) throw failError(404, 'Invoice not found');
    if (invoice.status !== 'issued') throw failError(400, 'The invoice is not payable.');
    const paidAt = req.body?.paid_at || now();
    const reference = String(req.body?.payment_reference || '').trim();
    if (!reference) throw failError(400, 'Transfer reference is required');
    await recordInvoicePayment({ invoice, reference, paidAt, method: req.body?.method || 'bank_transfer' });
    await sendInvoicePaidNotice(invoice.id);
    ok(res, await view(contract.id, req.user));
  }));

  app.post('/api/contracts/:id/disputes', authRequired, wrap(async (req, res) => {
    const contract = await loadContract(req);
    const can = permissions(req.user, contract);
    if (!can.side) throw failError(403, 'Forbidden');
    if (contract.status === 'draft') throw failError(400, 'The contract is not active.');
    const subject = req.body?.subject || 'other';
    const statement = String(req.body?.statement || '').trim();
    if (statement.length < 20) throw failError(400, 'State the facts and supporting documents (at least 20 characters).');
    if (subject === 'termination' && contract.status !== 'terminated') throw failError(400, 'The contract has not been terminated.');
    const disputeId = id('dsp');
    await run(
      `INSERT INTO contract_disputes (id, contract_id, milestone_id, subject, raised_by, raised_by_user, statement, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'open', ?)`,
      [disputeId, contract.id, req.body?.milestone_id || null, subject, can.side, req.user.id, statement, now()]
    );
    ok(res, await view(contract.id, req.user));
  }));

  app.post('/api/disputes/:id/respond', authRequired, wrap(async (req, res) => {
    const dispute = await one('SELECT * FROM contract_disputes WHERE id = ?', [req.params.id]);
    if (!dispute) throw failError(404, 'Dispute not found');
    const contract = await one('SELECT * FROM contracts WHERE id = ?', [dispute.contract_id]);
    if (!canAccess(req.user, contract)) throw failError(403, 'Forbidden');
    const can = permissions(req.user, contract);
    if (!can.side || can.side === dispute.raised_by) throw failError(400, 'The other party responds.');
    if (dispute.status !== 'open') throw failError(400, 'The dispute is not awaiting a response.');
    const response = String(req.body?.response || '').trim();
    if (!response) throw failError(400, 'Write a response');
    await run(`UPDATE contract_disputes SET response = ?, responded_at = ?, status = 'responded' WHERE id = ?`, [response, now(), dispute.id]);
    ok(res, await view(contract.id, req.user));
  }));

  app.post('/api/disputes/:id/escalate', authRequired, wrap(async (req, res) => {
    const dispute = await one('SELECT * FROM contract_disputes WHERE id = ?', [req.params.id]);
    if (!dispute) throw failError(404, 'Dispute not found');
    const contract = await one('SELECT * FROM contracts WHERE id = ?', [dispute.contract_id]);
    if (!canAccess(req.user, contract)) throw failError(403, 'Forbidden');
    const age = Date.now() - new Date(dispute.created_at).getTime();
    if (!(dispute.status === 'responded' || (dispute.status === 'open' && age >= 7 * 86400000))) {
      throw failError(400, 'Escalation opens after a response or 7 days.');
    }
    await run(`UPDATE contract_disputes SET status = 'escalated', escalated_at = ? WHERE id = ?`, [now(), dispute.id]);
    ok(res, await view(contract.id, req.user));
  }));

  app.post('/api/disputes/:id/withdraw', authRequired, wrap(async (req, res) => {
    const dispute = await one('SELECT * FROM contract_disputes WHERE id = ?', [req.params.id]);
    if (!dispute) throw failError(404, 'Dispute not found');
    const contract = await one('SELECT * FROM contracts WHERE id = ?', [dispute.contract_id]);
    const can = permissions(req.user, contract);
    if (!can.side || can.side !== dispute.raised_by) throw failError(403, 'Forbidden');
    const decision = String(req.body?.decision || '').trim();
    if (!decision) throw failError(400, 'What was agreed?');
    await run(
      `UPDATE contract_disputes SET status = 'resolved', outcome = 'settled', decision = ?, resolved_at = ?, resolved_by = ? WHERE id = ?`,
      [decision, now(), req.user.id, dispute.id]
    );
    ok(res, await view(contract.id, req.user));
  }));

  app.post('/api/disputes/:id/resolve', authRequired, wrap(async (req, res) => {
    if (req.user.role !== 'super_admin') throw failError(403, 'Forbidden');
    const dispute = await one('SELECT * FROM contract_disputes WHERE id = ?', [req.params.id]);
    if (!dispute) throw failError(404, 'Dispute not found');
    if (dispute.status !== 'escalated') throw failError(400, 'The dispute is not escalated.');
    const outcome = req.body?.outcome;
    const decision = String(req.body?.decision || '').trim();
    if (!['for_provider', 'for_customer', 'settled'].includes(outcome) || !decision) throw failError(400, 'Outcome and reasons are required');
    await run(
      `UPDATE contract_disputes SET status = 'resolved', outcome = ?, decision = ?, resolved_at = ?, resolved_by = ? WHERE id = ?`,
      [outcome, decision, now(), req.user.id, dispute.id]
    );
    const contract = await one('SELECT * FROM contracts WHERE id = ?', [dispute.contract_id]);
    ok(res, await view(contract.id, req.user));
  }));

  // Backward-compatible milestone routes used by older screens and tests.
  app.post('/api/milestones/:id/submit', authRequired, wrap(async (req, res) => {
    const milestone = await one('SELECT * FROM milestones WHERE id = ?', [req.params.id]);
    if (!milestone?.contract_id) throw failError(404, 'Milestone not found');
    req.params.id = milestone.contract_id;
    req.params.milestoneId = milestone.id;
    req.body = { ...(req.body || {}), note: req.body?.notes || req.body?.note || 'Field evidence uploaded' };
    const contract = await loadContract(req);
    if (!permissions(req.user, contract).deliver) throw failError(403, 'Forbidden');
    await run(`UPDATE milestones SET status = 'submitted', submission_note = ? WHERE id = ?`, [req.body.note, milestone.id]);
    ok(res, await one('SELECT * FROM milestones WHERE id = ?', [milestone.id]));
  }));

  app.post('/api/milestones/:id/accept', authRequired, wrap(async (req, res) => {
    const milestone = await one('SELECT * FROM milestones WHERE id = ?', [req.params.id]);
    if (!milestone) throw failError(404, 'Milestone not found');
    await run(`UPDATE milestones SET status = 'accepted' WHERE id = ?`, [milestone.id]);
    ok(res, await one('SELECT * FROM milestones WHERE id = ?', [milestone.id]));
  }));

  app.post('/api/milestones/:id/return', authRequired, wrap(async (req, res) => {
    await run(`UPDATE milestones SET status = 'returned' WHERE id = ?`, [req.params.id]);
    ok(res, await one('SELECT * FROM milestones WHERE id = ?', [req.params.id]));
  }));

  app.post('/api/contracts/:id/objections', authRequired, wrap(async (req, res) => {
    const contract = await loadContract(req);
    const objId = id('obj');
    await run(`INSERT INTO objections (id, contract_id, milestone_id, raised_by, reason, status, created_at) VALUES (?, ?, ?, ?, ?, 'open', ?)`,
      [objId, contract.id, req.body?.milestone_id || null, req.user.id, req.body?.reason || '', now()]);
    ok(res, { id: objId });
  }));
}

export { nextContractNumber };
