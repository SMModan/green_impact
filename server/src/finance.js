import { one, many, run, now, id } from './db.js';

function money(value) {
  return Math.round(Number(value || 0) * 100) / 100;
}

function dateOnly(value) {
  return String(value || now()).slice(0, 10);
}

function paidTimestamp(value) {
  const text = String(value || '').trim();
  if (!text) return now();
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return `${text}T12:00:00.000Z`;
  return text;
}

export async function ensureProjectBudget(project) {
  if (!project?.id) return null;
  const existing = await one('SELECT * FROM budgets WHERE project_id = ?', [project.id]);
  if (existing) return existing;
  const budgetId = id('bdg');
  const year = String(project.start_date || now()).slice(0, 4);
  await run(
    `INSERT INTO budgets (id, organization_id, project_id, name, fiscal_year, currency, total_approved, status, created_at)
     VALUES (?, ?, ?, ?, ?, 'SAR', ?, 'approved', ?)`,
    [budgetId, project.organization_id, project.id, project.name_ar || project.name_en || project.code || 'Project budget', year, Number(project.budget_sar || 0), now()]
  );
  return one('SELECT * FROM budgets WHERE id = ?', [budgetId]);
}

export async function ensureAwardMilestone(contract) {
  if (!contract?.id) return null;
  const existing = await one('SELECT id FROM milestones WHERE contract_id = ? LIMIT 1', [contract.id]);
  if (existing) return existing;
  const milestoneId = id('ms');
  await run(
    `INSERT INTO milestones (id, project_id, contract_id, title_ar, title_en, due_date, amount_sar, status, criterion, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', 'evidence', 1)`,
    [milestoneId, contract.project_id, contract.id, 'تسليم نطاق العقد', 'Contract delivery', null, Number(contract.value_sar || 0)]
  );
  return one('SELECT * FROM milestones WHERE id = ?', [milestoneId]);
}

export async function recordInvoicePayment({ invoice, reference, paidAt, method = 'bank_transfer' }) {
  if (!invoice?.id) return null;
  const paidAtValue = paidTimestamp(paidAt || invoice.paid_at || now());
  const paymentReference = String(reference || invoice.payment_reference || invoice.number || invoice.id).trim();
  const amount = money(Number(invoice.amount_sar || 0) + Number(invoice.vat_sar || 0));

  await run(
    `UPDATE invoices SET status = 'paid', paid_at = ?, payment_reference = COALESCE(?, payment_reference) WHERE id = ?`,
    [paidAtValue, paymentReference, invoice.id]
  );

  if (invoice.milestone_id) {
    await run(`UPDATE milestones SET status = 'paid' WHERE id = ?`, [invoice.milestone_id]);
  }

  const existingPayment = await one('SELECT * FROM payments WHERE invoice_id = ?', [invoice.id]);
  if (!existingPayment) {
    await run(
      `INSERT INTO payments (id, organization_id, invoice_id, reference, amount_sar, currency, paid_at, method, created_at)
       VALUES (?, ?, ?, ?, ?, 'SAR', ?, ?, ?)`,
      [id('pay'), invoice.organization_id || null, invoice.id, paymentReference, amount, dateOnly(paidAtValue), method || 'bank_transfer', now()]
    );
  }

  if (invoice.contract_id || invoice.provider_id) {
    const contract = invoice.contract_id ? await one('SELECT * FROM contracts WHERE id = ?', [invoice.contract_id]) : null;
    const provider = invoice.provider_id ? await one('SELECT name_ar, name_en FROM providers WHERE id = ?', [invoice.provider_id]) : null;
    const expenseNumber = invoice.number || invoice.id;
    const existingExpense = await one('SELECT id FROM expenses WHERE number = ?', [expenseNumber]);
    if (!existingExpense) {
      await run(
        `INSERT INTO expenses (id, organization_id, project_id, number, expense_date, vendor_name, description, amount_sar, tax_amount, currency, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'SAR', 'recorded', ?)`,
        [
          id('exp'),
          invoice.organization_id || contract?.organization_id || null,
          contract?.project_id || null,
          expenseNumber,
          dateOnly(paidAtValue),
          provider?.name_en || provider?.name_ar || '',
          `Payment for invoice ${invoice.number || invoice.id}`,
          Number(invoice.amount_sar || 0),
          Number(invoice.vat_sar || 0),
          now()
        ]
      );
    }

    if (contract) {
      const total = await one('SELECT COUNT(*) AS c FROM milestones WHERE contract_id = ?', [contract.id]);
      const open = await one(`SELECT COUNT(*) AS c FROM milestones WHERE contract_id = ? AND status != 'paid'`, [contract.id]);
      if (Number(total?.c || 0) > 0 && Number(open?.c || 0) === 0 && contract.status === 'active') {
        await run(`UPDATE contracts SET status = 'completed' WHERE id = ?`, [contract.id]);
      }
    }
  }

  return one('SELECT * FROM invoices WHERE id = ?', [invoice.id]);
}

export function invoiceTotal(invoice) {
  return money(Number(invoice?.amount_sar || 0) + Number(invoice?.vat_sar || 0));
}

export function expenseTotal(expense) {
  return money(Number(expense?.amount_sar || 0) + Number(expense?.tax_amount || 0));
}

const PENDING_INVOICE_STATUSES = new Set(['issued', 'overdue', 'returned']);

export async function buildFinanceOverview({ organizationId = null, superAdmin = false } = {}) {
  const orgFilter = organizationId ? 'WHERE organization_id = ?' : '';
  const params = organizationId ? [organizationId] : [];
  const invoices = await many(`SELECT * FROM invoices ${orgFilter} ORDER BY issued_at DESC`, params);
  const budgets = await many(`SELECT * FROM budgets ${orgFilter} ORDER BY created_at DESC`, params);
  const expenses = await many(`SELECT * FROM expenses ${orgFilter} ORDER BY created_at DESC`, params);
  const revenues = await many(`SELECT * FROM revenues ${orgFilter} ORDER BY created_at DESC`, params);
  const payments = await many(
    `SELECT p.*, i.number AS invoice_number, i.status AS invoice_status, i.kind AS invoice_kind,
            i.amount_sar AS invoice_amount_sar, i.vat_sar AS invoice_vat_sar, i.payment_reference,
            i.provider_id, i.contract_id, i.milestone_id,
            c.project_id AS contract_project_id, m.project_id AS milestone_project_id,
            pr.name_ar AS provider_name_ar, pr.name_en AS provider_name_en,
            o.name_ar AS org_name_ar, o.name_en AS org_name_en
     FROM payments p
     LEFT JOIN invoices i ON i.id = p.invoice_id
     LEFT JOIN contracts c ON c.id = i.contract_id
     LEFT JOIN milestones m ON m.id = i.milestone_id
     LEFT JOIN providers pr ON pr.id = i.provider_id
     LEFT JOIN organizations o ON o.id = p.organization_id
     ${organizationId ? 'WHERE p.organization_id = ?' : ''}
     ORDER BY p.created_at DESC`,
    params
  );
  const purchases = await many(
    `SELECT pr.*, pj.name_ar AS project_name_ar, pj.name_en AS project_name_en, pj.code AS project_code
     FROM purchase_requests pr
     LEFT JOIN projects pj ON pj.id = pr.project_id
     ${organizationId ? 'WHERE pr.organization_id = ?' : ''}
     ORDER BY pr.created_at DESC`,
    params
  );
  const assets = await many(
    `SELECT a.*, pj.name_ar AS project_name_ar, pj.name_en AS project_name_en, pj.code AS project_code
     FROM assets a
     LEFT JOIN projects pj ON pj.id = a.project_id
     ${organizationId ? 'WHERE a.organization_id = ?' : ''}
     ORDER BY a.created_at DESC`,
    params
  );
  const inventory = await many(`SELECT * FROM inventory_items ${orgFilter} ORDER BY created_at DESC`, params);
  const projectBudgets = await many(`SELECT id, organization_id, budget_sar FROM projects ${organizationId ? 'WHERE organization_id = ?' : ''}`, params);
  const directory = await financeDirectory(organizationId);
  stampFinanceRows(invoices, directory);
  stampFinanceRows(budgets, directory);
  stampFinanceRows(expenses, directory);
  stampFinanceRows(revenues, directory);
  stampFinanceRows(payments, directory);
  stampFinanceRows(purchases, directory);
  stampFinanceRows(assets, directory);
  stampFinanceRows(inventory, directory);

  const pendingInvoices = invoices.filter((row) => PENDING_INVOICE_STATUSES.has(row.status));
  const overdueInvoices = invoices.filter((row) => row.status === 'overdue');
  const paidInvoices = invoices.filter((row) => row.status === 'paid');
  const expenseNumbers = new Set(expenses.map((row) => row.number).filter(Boolean));
  const paidWithoutExpense = paidInvoices.filter((row) => !expenseNumbers.has(row.number));

  const approved = money(
    budgets.reduce((sum, row) => sum + Number(row.total_approved || 0), 0)
    || projectBudgets.reduce((sum, row) => sum + Number(row.budget_sar || 0), 0)
  );
  const spent = money(
    expenses.reduce((sum, row) => sum + expenseTotal(row), 0)
    + paidWithoutExpense.reduce((sum, row) => sum + invoiceTotal(row), 0)
  );
  const paidTotal = money(paidInvoices.reduce((sum, row) => sum + invoiceTotal(row), 0));
  const pendingAmount = money(pendingInvoices.reduce((sum, row) => sum + invoiceTotal(row), 0));
  const overdueAmount = money(overdueInvoices.reduce((sum, row) => sum + invoiceTotal(row), 0));
  const confirmedRevenue = money(
    revenues.filter((row) => row.status === 'confirmed').reduce((sum, row) => sum + Number(row.amount_sar || 0), 0)
    + (superAdmin ? paidInvoices.filter((row) => row.kind === 'plan').reduce((sum, row) => sum + invoiceTotal(row), 0) : 0)
  );
  const cashIn = money(
    revenues.reduce((sum, row) => sum + Number(row.amount_sar || 0), 0)
    + (superAdmin ? paidInvoices.filter((row) => row.kind === 'plan').reduce((sum, row) => sum + invoiceTotal(row), 0) : 0)
  );
  const cashOut = money(
    payments.reduce((sum, row) => sum + Number(row.amount_sar || 0), 0) || spent
  );
  const planInvoices = superAdmin ? paidInvoices.filter((row) => row.kind === 'plan') : [];
  const cashMovements = [
    ...revenues.map((row) => ({
      id: `in-rev-${row.id}`,
      source_id: row.id,
      direction: 'inflow',
      source: 'revenue',
      movement_date: dateOnly(row.revenue_date || row.created_at),
      reference: row.revenue_type || row.id,
      description: row.description || '',
      party: row.revenue_type || '',
      amount_sar: money(row.amount_sar),
      status: row.status,
      organization_id: row.organization_id || null,
      project_id: row.project_id || null,
      provider_id: row.provider_id || null,
      org_name_ar: row.org_name_ar || '',
      org_name_en: row.org_name_en || '',
      project_name_ar: row.project_name_ar || '',
      project_name_en: row.project_name_en || '',
      provider_name_ar: row.provider_name_ar || '',
      provider_name_en: row.provider_name_en || ''
    })),
    ...planInvoices.map((row) => ({
      id: `in-inv-${row.id}`,
      source_id: row.id,
      invoice_id: row.id,
      direction: 'inflow',
      source: 'invoice',
      movement_date: dateOnly(row.paid_at || row.issued_at),
      reference: row.number,
      invoice_number: row.number,
      description: row.kind,
      party: row.number,
      amount_sar: invoiceTotal(row),
      status: row.status,
      organization_id: row.organization_id || null,
      project_id: row.project_id || null,
      provider_id: row.provider_id || null,
      org_name_ar: row.org_name_ar || '',
      org_name_en: row.org_name_en || '',
      project_name_ar: row.project_name_ar || '',
      project_name_en: row.project_name_en || '',
      provider_name_ar: row.provider_name_ar || '',
      provider_name_en: row.provider_name_en || ''
    })),
    ...(payments.length
      ? payments.map((row) => ({
        id: `out-pay-${row.id}`,
        source_id: row.id,
        invoice_id: row.invoice_id || null,
        direction: 'outflow',
        source: 'payment',
        movement_date: dateOnly(row.paid_at || row.created_at),
        reference: row.reference || row.invoice_number || row.id,
        invoice_number: row.invoice_number || '',
        description: row.invoice_number || row.reference || '',
        party: row.provider_name_en || row.provider_name_ar || row.org_name_en || row.org_name_ar || '',
        party_ar: row.provider_name_ar || row.org_name_ar || '',
        party_en: row.provider_name_en || row.org_name_en || '',
        amount_sar: money(row.amount_sar),
        status: row.invoice_status || 'paid',
        method: row.method || '',
        organization_id: row.organization_id || null,
        project_id: row.project_id || null,
        provider_id: row.provider_id || null,
        org_name_ar: row.org_name_ar || '',
        org_name_en: row.org_name_en || '',
        project_name_ar: row.project_name_ar || '',
        project_name_en: row.project_name_en || '',
        provider_name_ar: row.provider_name_ar || '',
        provider_name_en: row.provider_name_en || ''
      }))
      : [
        ...expenses.map((row) => ({
          id: `out-exp-${row.id}`,
          source_id: row.id,
          direction: 'outflow',
          source: 'expense',
          movement_date: dateOnly(row.expense_date || row.created_at),
          reference: row.number || row.id,
          description: row.description || '',
          party: row.vendor_name || '',
          amount_sar: expenseTotal(row),
          status: row.status,
          organization_id: row.organization_id || null,
          project_id: row.project_id || null,
          provider_id: row.provider_id || null,
          org_name_ar: row.org_name_ar || '',
          org_name_en: row.org_name_en || '',
          project_name_ar: row.project_name_ar || '',
          project_name_en: row.project_name_en || '',
          provider_name_ar: row.provider_name_ar || row.vendor_name || '',
          provider_name_en: row.provider_name_en || row.vendor_name || ''
        })),
        ...paidWithoutExpense.map((row) => ({
          id: `out-inv-${row.id}`,
          source_id: row.id,
          invoice_id: row.id,
          direction: 'outflow',
          source: 'invoice',
          movement_date: dateOnly(row.paid_at || row.issued_at),
          reference: row.number,
          invoice_number: row.number,
          description: row.kind,
          party: row.number,
          amount_sar: invoiceTotal(row),
          status: row.status,
          organization_id: row.organization_id || null,
          project_id: row.project_id || null,
          provider_id: row.provider_id || null,
          org_name_ar: row.org_name_ar || '',
          org_name_en: row.org_name_en || '',
          project_name_ar: row.project_name_ar || '',
          project_name_en: row.project_name_en || '',
          provider_name_ar: row.provider_name_ar || '',
          provider_name_en: row.provider_name_en || ''
        }))
      ])
  ].sort((a, b) => String(b.movement_date || '').localeCompare(String(a.movement_date || '')));

  return {
    approved_budget: approved,
    actual_expenses: spent,
    utilization: approved ? Math.round((spent / approved) * 1000) / 10 : 0,
    confirmed_revenue: confirmedRevenue,
    outstanding_invoices: pendingInvoices.length,
    outstanding_amount: pendingAmount,
    pending_amount: pendingAmount,
    overdue_invoices: overdueInvoices.length,
    overdue_amount: overdueAmount,
    paid_amount: paidTotal,
    expenses_awaiting: expenses.filter((row) => row.status === 'pending').length,
    purchases_awaiting: purchases.filter((row) => row.status === 'pending').length,
    remaining_budget: money(approved - spent),
    net_position: money(confirmedRevenue - spent),
    cash_in: cashIn,
    cash_out: cashOut,
    cash_movements: cashMovements,
    invoices: invoices.map((row) => ({ ...row, total_sar: invoiceTotal(row) })),
    budgets,
    expenses: expenses.map((row) => ({ ...row, total_sar: expenseTotal(row) })),
    revenues,
    payments,
    purchases,
    assets,
    inventory,
    project_budgets: projectBudgets,
    filter_options: {
      organizations: directory.organizations,
      projects: directory.projects,
      providers: directory.providers
    }
  };
}

async function financeDirectory(organizationId) {
  const params = organizationId ? [organizationId] : [];
  const organizations = await many(
    `SELECT id, name_ar, name_en FROM organizations ${organizationId ? 'WHERE id = ?' : ''} ORDER BY name_en, name_ar`,
    params
  );
  const projects = await many(
    `SELECT id, organization_id, code, name_ar, name_en FROM projects ${organizationId ? 'WHERE organization_id = ?' : ''} ORDER BY name_en, name_ar`,
    params
  );
  const providers = await many('SELECT id, name_ar, name_en FROM providers ORDER BY name_en, name_ar');
  const contracts = await many(
    `SELECT id, project_id, provider_id, organization_id FROM contracts ${organizationId ? 'WHERE organization_id = ?' : ''}`,
    params
  );
  const milestones = await many('SELECT id, project_id FROM milestones');
  return {
    organizations,
    projects,
    providers,
    organizationsById: new Map(organizations.map((row) => [row.id, row])),
    projectsById: new Map(projects.map((row) => [row.id, row])),
    providersById: new Map(providers.map((row) => [row.id, row])),
    contractsById: new Map(contracts.map((row) => [row.id, row])),
    milestonesById: new Map(milestones.map((row) => [row.id, row]))
  };
}

function stampFinanceRows(rows, directory) {
  for (const row of rows || []) {
    const contract = row.contract_id ? directory.contractsById.get(row.contract_id) : null;
    const milestone = row.milestone_id ? directory.milestonesById.get(row.milestone_id) : null;
    row.project_id = row.project_id || row.contract_project_id || row.milestone_project_id || contract?.project_id || milestone?.project_id || null;
    row.provider_id = row.provider_id || contract?.provider_id || null;
    if (!row.provider_id && row.vendor_name) {
      const vendor = String(row.vendor_name).trim().toLowerCase();
      const matched = directory.providers.find((provider) => [provider.name_en, provider.name_ar].some((name) => String(name || '').trim().toLowerCase() === vendor));
      if (matched) row.provider_id = matched.id;
    }
    const organization = row.organization_id ? directory.organizationsById.get(row.organization_id) : null;
    const project = row.project_id ? directory.projectsById.get(row.project_id) : null;
    const provider = row.provider_id ? directory.providersById.get(row.provider_id) : null;
    row.org_name_ar = row.org_name_ar || organization?.name_ar || '';
    row.org_name_en = row.org_name_en || organization?.name_en || '';
    row.project_name_ar = row.project_name_ar || project?.name_ar || '';
    row.project_name_en = row.project_name_en || project?.name_en || '';
    row.project_code = row.project_code || project?.code || '';
    row.provider_name_ar = row.provider_name_ar || provider?.name_ar || '';
    row.provider_name_en = row.provider_name_en || provider?.name_en || '';
  }
}

export async function ensureFinanceLedger() {
  const paid = await many(`SELECT * FROM invoices WHERE status = 'paid'`);
  for (const invoice of paid) {
    await recordInvoicePayment({
      invoice,
      reference: invoice.payment_reference || invoice.number,
      paidAt: invoice.paid_at,
      method: 'bank_transfer'
    });
  }

  const approvedProjects = await many(`SELECT * FROM projects WHERE COALESCE(approval_status, 'approved') = 'approved'`);
  for (const project of approvedProjects) {
    await ensureProjectBudget(project);
  }

  const contracts = await many(`SELECT * FROM contracts`);
  for (const contract of contracts) {
    await ensureAwardMilestone(contract);
  }
}
