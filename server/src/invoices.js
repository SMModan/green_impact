import fs from 'node:fs';
import path from 'node:path';
import { one, many, run, now, id, audit, notify, UPLOAD_DIR } from './db.js';
import { appUrl, organisationLocale, organisationRecipients, sendMail } from './mail.js';
import { invoiceIssuedEmail, invoicePaidEmail, invoiceReviewEmail, normalizeLocale } from './mailTemplates.js';

const VAT_RATE = 0.15;
const PLATFORM_VAT = '300000000000003';

function money(value) {
  return Math.round(Number(value || 0) * 100) / 100;
}

function day(value) {
  return value ? String(value).slice(0, 10) : null;
}

function escapeXml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function initials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'GI';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
}

const LOGO_MARKS = {
  prv_nursery: { bg: '#0f6b3c', accent: '#d7f3e3', mark: 'seedling' },
  prv_land: { bg: '#1f5f3a', accent: '#f3e2b3', mark: 'hills' },
  prv_water: { bg: '#0f5f78', accent: '#d4eef6', mark: 'drop' },
  prv_waste: { bg: '#3d6b4f', accent: '#e4f0d8', mark: 'recycle' },
  prv_survey: { bg: '#3d4f6b', accent: '#e4eaf4', mark: 'compass' },
  prv_pending: { bg: '#8a6a1f', accent: '#f6ecd2', mark: 'drop' }
};

function markSvg(kind, accent) {
  if (kind === 'seedling') {
    return `<path d="M64 86c0-18 10-30 24-36-2 16-10 26-24 32zm0 0c0-18-10-30-24-36 2 16 10 26 24 32z" fill="${accent}"/><rect x="61" y="84" width="6" height="18" rx="2" fill="${accent}"/>`;
  }
  if (kind === 'hills') {
    return `<path d="M28 92 52 52l16 22 12-16 20 34H28z" fill="${accent}"/>`;
  }
  if (kind === 'drop') {
    return `<path d="M64 34c14 18 22 28 22 40a22 22 0 1 1-44 0c0-12 8-22 22-40z" fill="${accent}"/>`;
  }
  if (kind === 'recycle') {
    return `<path d="M64 38 78 62H50L64 38zm-22 28 14 24H28l14-24zm44 0 14 24H72l14-24z" fill="${accent}"/>`;
  }
  if (kind === 'compass') {
    return `<circle cx="64" cy="64" r="22" fill="none" stroke="${accent}" stroke-width="6"/><path d="M64 46v36M46 64h36" stroke="${accent}" stroke-width="4"/>`;
  }
  return `<circle cx="64" cy="64" r="18" fill="${accent}"/>`;
}

function logoSvg(provider) {
  const style = LOGO_MARKS[provider.id] || { bg: '#00723f', accent: '#eaf6f0', mark: 'leaf' };
  const label = initials(provider.name_en || provider.name_ar);
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 128 128" role="img" aria-label="${escapeXml(provider.name_en || provider.name_ar)}">
  <rect width="128" height="128" rx="28" fill="${style.bg}"/>
  ${markSvg(style.mark, style.accent)}
  <text x="64" y="116" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" font-weight="700" fill="#ffffff">${escapeXml(label)}</text>
</svg>`;
}

function vatFromCr(cr) {
  const digits = String(cr || '').replace(/\D/g, '').padStart(10, '0').slice(-10);
  return `3${digits}00003`;
}

function canView(user, invoice) {
  if (!user || !invoice) return false;
  if (user.role === 'super_admin' || user.role === 'platform_staff') return true;
  if (user.role === 'provider') return invoice.provider_id === user.provider_id;
  return invoice.organization_id === user.organization_id;
}

function displayStatus(invoice) {
  if (['paid', 'returned', 'rejected'].includes(invoice.status)) return invoice.status;
  if (invoice.status === 'issued' && invoice.due_at && String(invoice.due_at).slice(0, 10) < day(now())) return 'overdue';
  return invoice.status;
}

function actorRole(user) {
  if (user.role === 'provider') return 'provider';
  if (user.role === 'super_admin') return 'admin';
  return 'org';
}

function canReview(user, invoice) {
  if (!user || !invoice) return false;
  if (user.role === 'super_admin' || user.role === 'platform_staff') return true;
  return ['org_admin', 'org_member'].includes(user.role) && invoice.organization_id === user.organization_id;
}

async function sectorsFor(kind, idValue) {
  if (!idValue) return [];
  if (kind === 'project') {
    return many(`SELECT s.name_ar, s.name_en FROM project_sectors ps JOIN sectors s ON s.id = ps.sector_id WHERE ps.project_id = ?`, [idValue]);
  }
  return many(`SELECT s.name_ar, s.name_en FROM provider_sectors ps JOIN sectors s ON s.id = ps.sector_id WHERE ps.provider_id = ?`, [idValue]);
}

function joinNames(rows, key) {
  return (rows || []).map((row) => row[key]).filter(Boolean).join(' · ');
}

async function enrichInvoice(row) {
  if (!row) return null;
  const [organization, provider, contract, milestone, project, service, payment, plan] = await Promise.all([
    row.organization_id ? one('SELECT id, name_ar, name_en, cr_number, vat_number, city, email, phone, type FROM organizations WHERE id = ?', [row.organization_id]) : null,
    row.provider_id ? one('SELECT id, name_ar, name_en, cr_number, vat_number, city, email, phone, logo_path, bio_ar, bio_en FROM providers WHERE id = ?', [row.provider_id]) : null,
    row.contract_id ? one('SELECT id, contract_number, title, value_sar, starts_at, ends_at, project_id FROM contracts WHERE id = ?', [row.contract_id]) : null,
    row.milestone_id ? one('SELECT id, title_ar, title_en, description, start_date, due_date, amount_sar, status, project_id FROM milestones WHERE id = ?', [row.milestone_id]) : null,
    null,
    row.service_id ? one('SELECT * FROM service_catalog WHERE id = ?', [row.service_id]) : null,
    one(`SELECT * FROM payments WHERE invoice_id = ? ORDER BY created_at DESC LIMIT 1`, [row.id]),
    row.subscription_id ? one(`SELECT s.*, p.name_ar AS plan_name_ar, p.name_en AS plan_name_en, p.code AS plan_code, p.billing
         FROM subscriptions s JOIN plans p ON p.id = s.plan_id WHERE s.id = ?`, [row.subscription_id]) : null
  ]);
  const projectId = contract?.project_id || milestone?.project_id || null;
  const projectRow = projectId ? await one('SELECT id, code, name_ar, name_en FROM projects WHERE id = ?', [projectId]) : null;
  const projectSectors = await sectorsFor('project', projectId);
  const providerSectors = await sectorsFor('provider', row.provider_id);
  const natureAr = row.nature_ar || joinNames(projectSectors, 'name_ar') || joinNames(providerSectors, 'name_ar') || service?.category || (row.kind === 'plan' ? 'اشتراك المنصة' : '');
  const natureEn = row.nature_en || joinNames(projectSectors, 'name_en') || joinNames(providerSectors, 'name_en') || service?.category || (row.kind === 'plan' ? 'Platform subscription' : '');
  const description = row.description
    || milestone?.description
    || service?.summary_en
    || service?.name_en
    || milestone?.title_en
    || contract?.title
    || plan?.plan_name_en
    || '';
  const amount = money(row.amount_sar);
  const vat = money(row.vat_sar);
  const seller = provider ? {
    kind: 'provider',
    id: provider.id,
    name_ar: provider.name_ar,
    name_en: provider.name_en,
    cr_number: provider.cr_number,
    vat_number: provider.vat_number,
    city: provider.city,
    email: provider.email,
    phone: provider.phone,
    logo_path: provider.logo_path,
    sectors: providerSectors
  } : {
    kind: 'platform',
    id: 'org_platform',
    name_ar: 'الأثر الأخضر',
    name_en: 'GreenImpact',
    cr_number: '1010000001',
    vat_number: PLATFORM_VAT,
    city: 'الرياض',
    email: 'ops@greenimpact.sa',
    phone: '',
    logo_path: '/brand/smart-responsibility.png',
    sectors: []
  };
  const line = {
    description_ar: milestone?.title_ar || service?.name_ar || plan?.plan_name_ar || row.description || contract?.title || row.number,
    description_en: milestone?.title_en || service?.name_en || plan?.plan_name_en || row.description || contract?.title || row.number,
    nature_ar: natureAr,
    nature_en: natureEn,
    detail: description,
    quantity: 1,
    amount_sar: amount,
    vat_sar: vat,
    total_sar: money(amount + vat)
  };
  return {
    ...row,
    status: displayStatus(row),
    stored_status: row.status,
    amount_sar: amount,
    vat_sar: vat,
    total_sar: money(amount + vat),
    issued_on: day(row.issued_at),
    due_on: day(row.due_at),
    paid_on: day(row.paid_at || payment?.paid_at),
    payment_reference: row.payment_reference || payment?.reference || null,
    payment_method: payment?.method || null,
    organization,
    provider,
    seller,
    buyer: organization,
    contract,
    milestone,
    project: projectRow,
    service,
    plan,
    nature_ar: natureAr,
    nature_en: natureEn,
    description,
    lines: [line],
    messages: await many(
      `SELECT m.*, u.first_name, u.last_name
       FROM invoice_messages m LEFT JOIN users u ON u.id = m.sender_id
       WHERE m.invoice_id = ? ORDER BY m.created_at`,
      [row.id]
    ),
    org_name_ar: organization?.name_ar,
    org_name_en: organization?.name_en,
    provider_name_ar: provider?.name_ar,
    provider_name_en: provider?.name_en
  };
}

export async function listInvoices(user) {
  let rows = [];
  if (user.role === 'provider') rows = await many('SELECT * FROM invoices WHERE provider_id = ? ORDER BY issued_at DESC', [user.provider_id]);
  else if (user.role === 'super_admin' || user.role === 'platform_staff') rows = await many('SELECT * FROM invoices ORDER BY issued_at DESC');
  else rows = await many('SELECT * FROM invoices WHERE organization_id = ? ORDER BY issued_at DESC', [user.organization_id]);
  const items = [];
  for (const row of rows) items.push(await enrichInvoice(row));
  return items;
}

export async function loadInvoice(user, invoiceId) {
  const row = await one('SELECT * FROM invoices WHERE id = ?', [invoiceId]);
  if (!row) return { error: 404 };
  if (!canView(user, row)) return { error: 403 };
  return { invoice: await enrichInvoice(row) };
}

export async function invoiceNatureForMilestone(milestone, contract) {
  const projectSectors = await sectorsFor('project', milestone?.project_id || contract?.project_id);
  const providerSectors = await sectorsFor('provider', contract?.provider_id);
  return {
    nature_ar: joinNames(projectSectors, 'name_ar') || joinNames(providerSectors, 'name_ar') || 'خدمات بيئية',
    nature_en: joinNames(projectSectors, 'name_en') || joinNames(providerSectors, 'name_en') || 'Environmental services',
    description: milestone?.description || milestone?.title_en || contract?.title || ''
  };
}

async function writeProviderLogo(provider) {
  const dir = path.join(UPLOAD_DIR, 'logos');
  fs.mkdirSync(dir, { recursive: true });
  const filename = `${provider.id}.svg`;
  const filePath = path.join(dir, filename);
  if (!fs.existsSync(filePath) || String(provider.logo_path || '').includes('/logos/')) {
    fs.writeFileSync(filePath, logoSvg(provider), 'utf8');
  }
  return `/uploads/logos/${filename}`;
}

export async function ensureInvoiceBranding() {
  const platform = await one(`SELECT id FROM organizations WHERE id = 'org_platform'`);
  if (platform) {
    await run(`UPDATE organizations SET vat_number = COALESCE(vat_number, ?) WHERE id = 'org_platform'`, [PLATFORM_VAT]);
  }
  await run(`UPDATE organizations SET vat_number = COALESCE(vat_number, ?) WHERE id = 'org_client'`, ['300403000112203']);

  const providers = await many('SELECT * FROM providers');
  for (const provider of providers) {
    const logoPath = provider.logo_path && !String(provider.logo_path).includes('/logos/')
      ? provider.logo_path
      : await writeProviderLogo(provider);
    await run(
      `UPDATE providers SET logo_path = ?, vat_number = COALESCE(vat_number, ?) WHERE id = ?`,
      [logoPath, vatFromCr(provider.cr_number), provider.id]
    );
  }

  const invoices = await many('SELECT * FROM invoices');
  for (const invoice of invoices) {
    const vat = Number(invoice.vat_sar || 0) > 0 ? money(invoice.vat_sar) : money(Number(invoice.amount_sar || 0) * VAT_RATE);
    const dueAt = invoice.due_at || (invoice.issued_at ? new Date(new Date(invoice.issued_at).getTime() + 30 * 86400000).toISOString() : null);
    const taxNumber = invoice.tax_invoice_number || invoice.number;
    let natureAr = invoice.nature_ar;
    let natureEn = invoice.nature_en;
    let description = invoice.description;
    let serviceId = invoice.service_id;
    if (invoice.kind === 'milestone' && invoice.milestone_id) {
      const milestone = await one('SELECT * FROM milestones WHERE id = ?', [invoice.milestone_id]);
      const contract = invoice.contract_id ? await one('SELECT * FROM contracts WHERE id = ?', [invoice.contract_id]) : null;
      const nature = await invoiceNatureForMilestone(milestone, contract);
      natureAr = natureAr || nature.nature_ar;
      natureEn = natureEn || nature.nature_en;
      description = description || nature.description;
    } else if (invoice.kind === 'service') {
      const service = serviceId
        ? await one('SELECT * FROM service_catalog WHERE id = ?', [serviceId])
        : await one(`SELECT * FROM service_catalog ORDER BY price_sar DESC LIMIT 1`);
      serviceId = serviceId || service?.id || null;
      natureAr = natureAr || (service?.category === 'sroi' ? 'قياس الأثر' : service?.category === 'esg' ? 'الاستدامة' : 'خدمات المنصة');
      natureEn = natureEn || (service?.category === 'sroi' ? 'Impact measurement' : service?.category === 'esg' ? 'Sustainability' : 'Platform services');
      description = description || service?.summary_en || service?.name_en || 'Professional service';
    } else if (invoice.kind === 'plan') {
      natureAr = natureAr || 'اشتراك المنصة';
      natureEn = natureEn || 'Platform subscription';
      description = description || 'GreenImpact organisation subscription';
    }
    await run(
      `UPDATE invoices SET vat_sar = ?, due_at = COALESCE(due_at, ?), tax_invoice_number = COALESCE(tax_invoice_number, ?),
              nature_ar = ?, nature_en = ?, description = ?, service_id = COALESCE(service_id, ?)
       WHERE id = ?`,
      [vat, dueAt, taxNumber, natureAr, natureEn, description, serviceId, invoice.id]
    );
    if (invoice.status === 'paid') {
      const total = money(Number(invoice.amount_sar || 0) + vat);
      await run(`UPDATE payments SET amount_sar = ? WHERE invoice_id = ?`, [total, invoice.id]);
      await run(`UPDATE expenses SET tax_amount = ? WHERE number = ?`, [vat, invoice.number]);
    }
  }

  const sample = await one(`SELECT id FROM invoices WHERE number = 'INV-SVC-001'`);
  if (!sample) {
    const service = await one(`SELECT * FROM service_catalog WHERE id = 'svc_sroi'`) || await one('SELECT * FROM service_catalog LIMIT 1');
    if (service) {
      const amount = money(service.price_sar || 45000);
      const vat = money(amount * VAT_RATE);
      await run(
        `INSERT INTO invoices (id, organization_id, number, kind, amount_sar, vat_sar, tax_invoice_number, status, issued_at, due_at, service_id, nature_ar, nature_en, description)
         VALUES (?, 'org_client', 'INV-SVC-001', 'service', ?, ?, 'TAX-SVC-001', 'issued', ?, ?, ?, ?, ?, ?)`,
        [id('invc'), amount, vat, now(), new Date(Date.now() + 30 * 86400000).toISOString(), service.id,
          'قياس الأثر', 'Impact measurement', service.summary_en || service.name_en]
      );
    }
  }
}

async function invoiceOptions(user) {
  if (user.role !== 'provider' || !user.provider_id) return { contracts: [], services: [], blockers: [] };
  const contracts = await many(
    `SELECT DISTINCT c.* FROM contracts c
     WHERE c.provider_id = ?
        OR c.tender_id IN (SELECT tender_id FROM bids WHERE provider_id = ? AND status = 'awarded')
     ORDER BY c.created_at DESC`,
    [user.provider_id, user.provider_id]
  );
  const services = await many('SELECT * FROM service_catalog ORDER BY name_en');
  const items = [];
  const blockers = [];
  for (const contract of contracts) {
    const organization = await one('SELECT id, name_ar, name_en FROM organizations WHERE id = ?', [contract.organization_id]);
    const milestones = await many('SELECT * FROM milestones WHERE contract_id = ? ORDER BY sort_order, due_date', [contract.id]);
    const invoices = await many('SELECT milestone_id FROM invoices WHERE contract_id = ?', [contract.id]);
    const invoiced = new Set(invoices.map((row) => row.milestone_id).filter(Boolean));
    const nature = await invoiceNatureForMilestone(milestones[0] || {}, contract);
    items.push({
      id: contract.id,
      contract_number: contract.contract_number,
      title: contract.title,
      status: contract.status,
      value_sar: contract.value_sar,
      organization,
      nature_ar: nature.nature_ar,
      nature_en: nature.nature_en,
      milestones: milestones.map((milestone) => ({
        id: milestone.id,
        title_ar: milestone.title_ar,
        title_en: milestone.title_en,
        description: milestone.description,
        amount_sar: milestone.amount_sar,
        status: milestone.status,
        project_indicator_id: milestone.project_indicator_id || null,
        billable: ['offered', 'active'].includes(contract.status) && milestone.status === 'accepted' && !invoiced.has(milestone.id)
      }))
    });
    if (!['offered', 'active', 'completed'].includes(contract.status)) {
      blockers.push({ code: 'contract_unavailable', contract_id: contract.id, contract_number: contract.contract_number, title: contract.title });
    }
  }
  if (!contracts.length) blockers.push({ code: 'no_contract' });
  return { contracts: items, services, blockers };
}

async function nextInvoiceNumber(kind) {
  const prefix = kind === 'service' ? 'INV-S' : 'INV-C';
  const count = await one('SELECT COUNT(*) AS c FROM invoices WHERE kind = ?', [kind]);
  return `${prefix}-${new Date().getFullYear()}-${String(Number(count?.c || 0) + 1).padStart(4, '0')}`;
}

async function createProviderInvoice(user, body) {
  if (user.role !== 'provider' || !user.provider_id) {
    const err = new Error('Forbidden');
    err.status = 403;
    throw err;
  }
  const kind = body?.kind === 'service' ? 'service' : 'milestone';
  const tax = String(body?.tax_invoice_number || '').trim();
  if (!tax) {
    const err = new Error('Tax invoice number is required');
    err.status = 400;
    throw err;
  }
  const contract = await one(
    `SELECT * FROM contracts
     WHERE id = ? AND (provider_id = ? OR tender_id IN (SELECT tender_id FROM bids WHERE provider_id = ? AND status = 'awarded'))`,
    [body?.contract_id, user.provider_id, user.provider_id]
  );
  if (!contract) {
    const err = new Error('Select a contract awarded to you');
    err.status = 400;
    throw err;
  }
  if (!['offered', 'active'].includes(contract.status)) {
    const err = new Error('An invoice can be issued after the project is awarded');
    err.status = 400;
    throw err;
  }
  const vatRegistered = body?.vat_registered !== false;
  const dueDays = Number(body?.due_days ?? 30);
  const dueAt = new Date(Date.now() + dueDays * 86400000).toISOString();
  const nature = await invoiceNatureForMilestone({}, contract);
  let natureAr = String(body?.nature_ar || body?.nature || nature.nature_ar).trim();
  let natureEn = String(body?.nature_en || body?.nature || nature.nature_en).trim();
  let amount = 0;
  let milestoneId = null;
  let description = String(body?.description || '').trim();
  let serviceId = body?.service_id || null;

  if (kind === 'milestone') {
    const milestone = await one('SELECT * FROM milestones WHERE id = ? AND contract_id = ?', [body?.milestone_id, contract.id]);
    if (!milestone) {
      const err = new Error('Select a milestone');
      err.status = 400;
      throw err;
    }
    if (['invoiced', 'paid'].includes(milestone.status)) {
      const err = new Error('This milestone already has an invoice');
      err.status = 400;
      throw err;
    }
    if (milestone.status !== 'accepted') {
      const err = new Error('The KPI milestone must be completed before an invoice can be created');
      err.status = 400;
      throw err;
    }
    const existing = await one('SELECT id FROM invoices WHERE milestone_id = ?', [milestone.id]);
    if (existing) {
      const err = new Error('This milestone already has an invoice');
      err.status = 400;
      throw err;
    }
    amount = money(milestone.amount_sar || body?.amount_sar);
    if (!(amount > 0)) {
      const err = new Error('Invoice amount is required');
      err.status = 400;
      throw err;
    }
    milestoneId = milestone.id;
    description = description || milestone.description || milestone.title_en || contract.title;
    const milestoneNature = await invoiceNatureForMilestone(milestone, contract);
    natureAr = String(body?.nature_ar || body?.nature || milestoneNature.nature_ar).trim();
    natureEn = String(body?.nature_en || body?.nature || milestoneNature.nature_en).trim();
  } else {
    amount = money(body?.amount_sar);
    if (!(amount > 0)) {
      const err = new Error('Invoice amount is required');
      err.status = 400;
      throw err;
    }
    if (serviceId) {
      const service = await one('SELECT * FROM service_catalog WHERE id = ?', [serviceId]);
      description = description || service?.summary_en || service?.name_en || contract.title;
    } else {
      description = description || contract.title;
    }
  }

  const vat = vatRegistered ? money(amount * VAT_RATE) : 0;
  const invoiceId = id('invc');
  const number = await nextInvoiceNumber(kind);
  await run(
    `INSERT INTO invoices (id, organization_id, provider_id, contract_id, milestone_id, project_indicator_id, number, kind, amount_sar, vat_sar, tax_invoice_number, status, issued_at, due_at, nature_ar, nature_en, description, service_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'issued', ?, ?, ?, ?, ?, ?)`,
    [invoiceId, contract.organization_id, contract.provider_id, contract.id, milestoneId, milestoneId ? (await one('SELECT project_indicator_id FROM milestones WHERE id = ?', [milestoneId]))?.project_indicator_id || null : null, number, kind, amount, vat, tax, now(), dueAt, natureAr, natureEn, description, serviceId]
  );
  if (milestoneId) await run(`UPDATE milestones SET status = 'invoiced' WHERE id = ?`, [milestoneId]);
  await sendInvoiceIssuedNotice(invoiceId);
  await audit({ actorId: user.id, organizationId: contract.organization_id, action: 'invoice.issued', entity: 'invoice', entityId: invoiceId });
  return loadInvoice(user, invoiceId).then((result) => result.invoice);
}

async function organisationUsers(organizationId) {
  return many(`SELECT id, email, locale FROM users WHERE organization_id = ? AND status = 'active' AND role IN ('org_admin', 'org_member')`, [organizationId]);
}

async function providerUsers(providerId) {
  if (!providerId) return [];
  return many(`SELECT id, email, locale FROM users WHERE provider_id = ? AND status = 'active'`, [providerId]);
}

export async function sendInvoiceIssuedNotice(invoiceId) {
  const invoice = await one('SELECT * FROM invoices WHERE id = ?', [invoiceId]);
  if (!invoice?.organization_id) return;
  const organisation = await one('SELECT * FROM organizations WHERE id = ?', [invoice.organization_id]);
  const provider = invoice.provider_id ? await one('SELECT * FROM providers WHERE id = ?', [invoice.provider_id]) : null;
  const users = await organisationUsers(invoice.organization_id);
  for (const user of users) {
    await notify(user.id, 'فاتورة جديدة للسداد', invoice.number, '/app/invoices', 'INVOICE_ISSUED');
  }
  const locale = await organisationLocale(organisation || { id: invoice.organization_id });
  const recipients = organisation ? await organisationRecipients(organisation) : [];
  const content = invoiceIssuedEmail({
    locale,
    invoice,
    organisation,
    provider,
    actionUrl: appUrl('/app/invoices')
  });
  for (const to of recipients) {
    await sendMail({
      to,
      subject: content.subject,
      body: content.text,
      html: content.html,
      relatedType: 'invoice',
      relatedId: invoice.id
    });
  }
}

export async function sendInvoicePaidNotice(invoiceId) {
  const invoice = await one('SELECT * FROM invoices WHERE id = ?', [invoiceId]);
  if (!invoice?.provider_id) return;
  const organisation = invoice.organization_id ? await one('SELECT * FROM organizations WHERE id = ?', [invoice.organization_id]) : null;
  const provider = await one('SELECT * FROM providers WHERE id = ?', [invoice.provider_id]);
  const users = await providerUsers(invoice.provider_id);
  for (const user of users) {
    await notify(user.id, 'سُددت الفاتورة', invoice.number, '/provider/invoices', 'INVOICE_PAID');
  }
  const locale = normalizeLocale(users[0]?.locale || provider?.locale);
  const recipients = [...new Set([provider?.email, ...users.map((row) => row.email)].filter(Boolean).map((email) => String(email).trim().toLowerCase()))];
  const content = invoicePaidEmail({
    locale,
    invoice,
    organisation,
    provider,
    actionUrl: appUrl('/provider/invoices')
  });
  for (const to of recipients) {
    await sendMail({
      to,
      subject: content.subject,
      body: content.text,
      html: content.html,
      relatedType: 'invoice',
      relatedId: invoice.id
    });
  }
}

async function addInvoiceMessage(invoice, user, body) {
  const text = String(body || '').trim();
  if (!text) {
    const err = new Error('Message is required');
    err.status = 400;
    throw err;
  }
  await run(
    `INSERT INTO invoice_messages (id, invoice_id, sender_id, sender_role, body, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
    [id('imsg'), invoice.id, user.id, actorRole(user), text, now()]
  );
}

async function sendInvoiceReviewNotice(invoiceId, kind, comment, senderRole = 'org') {
  const invoice = await one('SELECT * FROM invoices WHERE id = ?', [invoiceId]);
  if (!invoice) return;
  const organisation = invoice.organization_id ? await one('SELECT * FROM organizations WHERE id = ?', [invoice.organization_id]) : null;
  const provider = invoice.provider_id ? await one('SELECT * FROM providers WHERE id = ?', [invoice.provider_id]) : null;
  const toProvider = kind === 'updated' ? false : senderRole !== 'provider';
  const users = toProvider ? await providerUsers(invoice.provider_id) : await organisationUsers(invoice.organization_id);
  const title = kind === 'rejected' ? 'رُفضت الفاتورة' : kind === 'updated' ? 'حُدّثت الفاتورة' : kind === 'message' ? 'رسالة جديدة على الفاتورة' : 'طُلب تصحيح الفاتورة';
  const link = toProvider ? '/provider/invoices' : '/app/invoices';
  for (const user of users) await notify(user.id, title, `${invoice.number}${comment ? ` · ${comment}` : ''}`, link, 'INVOICE_REVIEW');
  if (kind === 'message') return;
  const locale = toProvider
    ? normalizeLocale(users[0]?.locale || provider?.locale)
    : await organisationLocale(organisation || { id: invoice.organization_id });
  const recipients = toProvider
    ? [...new Set([provider?.email, ...users.map((row) => row.email)].filter(Boolean).map((email) => String(email).trim().toLowerCase()))]
    : (organisation ? await organisationRecipients(organisation) : []);
  const content = invoiceReviewEmail({
    locale,
    invoice,
    organisation,
    provider,
    actionUrl: appUrl(link),
    kind,
    comment
  });
  for (const to of recipients) {
    await sendMail({ to, subject: content.subject, body: content.text, html: content.html, relatedType: 'invoice', relatedId: invoice.id });
  }
}

async function reviewInvoice(user, invoiceId, { status, comment, expectedAmount }) {
  const invoice = await one('SELECT * FROM invoices WHERE id = ?', [invoiceId]);
  if (!invoice) {
    const err = new Error('Invoice not found');
    err.status = 404;
    throw err;
  }
  if (!canReview(user, invoice)) {
    const err = new Error('Forbidden');
    err.status = 403;
    throw err;
  }
  if (invoice.status === 'paid') {
    const err = new Error('A paid invoice cannot be rejected or returned');
    err.status = 400;
    throw err;
  }
  const text = String(comment || '').trim();
  if (!text) {
    const err = new Error('A comment is required');
    err.status = 400;
    throw err;
  }
  await run(
    `UPDATE invoices SET status = ?, review_comment = ?, rejection_reason = ?, expected_amount_sar = ?, reviewed_at = ?, reviewed_by = ? WHERE id = ?`,
    [status, text, status === 'rejected' ? text : invoice.rejection_reason, expectedAmount == null || expectedAmount === '' ? invoice.expected_amount_sar : money(expectedAmount), now(), user.id, invoice.id]
  );
  await addInvoiceMessage(invoice, user, text);
  await sendInvoiceReviewNotice(invoice.id, status, text, actorRole(user));
  await audit({ actorId: user.id, organizationId: invoice.organization_id, action: `invoice.${status}`, entity: 'invoice', entityId: invoice.id, details: { comment: text, expectedAmount } });
  return (await loadInvoice(user, invoice.id)).invoice;
}

async function updateReturnedInvoice(user, invoiceId, body) {
  const invoice = await one('SELECT * FROM invoices WHERE id = ?', [invoiceId]);
  if (!invoice) {
    const err = new Error('Invoice not found');
    err.status = 404;
    throw err;
  }
  if (user.role !== 'provider' || invoice.provider_id !== user.provider_id) {
    const err = new Error('Forbidden');
    err.status = 403;
    throw err;
  }
  if (!['returned', 'rejected'].includes(invoice.status)) {
    const err = new Error('Only a returned or rejected invoice can be updated');
    err.status = 400;
    throw err;
  }
  const amount = money(body?.amount_sar ?? invoice.amount_sar);
  if (!(amount > 0)) {
    const err = new Error('Invoice amount is required');
    err.status = 400;
    throw err;
  }
  const vatRegistered = body?.vat_registered !== false;
  const vat = vatRegistered ? money(amount * VAT_RATE) : 0;
  const tax = String(body?.tax_invoice_number || invoice.tax_invoice_number || '').trim();
  if (!tax) {
    const err = new Error('Tax invoice number is required');
    err.status = 400;
    throw err;
  }
  await run(
    `UPDATE invoices SET amount_sar = ?, vat_sar = ?, tax_invoice_number = ?, description = COALESCE(?, description),
            nature_ar = COALESCE(?, nature_ar), nature_en = COALESCE(?, nature_en), status = 'issued', issued_at = ? WHERE id = ?`,
    [amount, vat, tax, body?.description || null, body?.nature_ar || body?.nature || null, body?.nature_en || body?.nature || null, now(), invoice.id]
  );
  const note = String(body?.comment || `Updated invoice amount to ${amount} SAR`).trim();
  await addInvoiceMessage(invoice, user, note);
  await sendInvoiceReviewNotice(invoice.id, 'updated', note, 'provider');
  await audit({ actorId: user.id, organizationId: invoice.organization_id, action: 'invoice.updated', entity: 'invoice', entityId: invoice.id, details: { amount, tax } });
  return (await loadInvoice(user, invoice.id)).invoice;
}

export function registerInvoices(app, { authRequired, requireRoles, ok, fail, logoUpload }) {
  app.get('/api/invoices', authRequired, async (req, res) => {
    ok(res, await listInvoices(req.user));
  });
  app.get('/api/invoices/options', authRequired, requireRoles('provider'), async (req, res) => {
    ok(res, await invoiceOptions(req.user));
  });
  app.post('/api/invoices', authRequired, requireRoles('provider'), async (req, res) => {
    try {
      ok(res, await createProviderInvoice(req.user, req.body || {}));
    } catch (err) {
      fail(res, err.status || 500, err.message || 'Could not create invoice');
    }
  });
  app.get('/api/invoices/:id', authRequired, async (req, res) => {
    const result = await loadInvoice(req.user, req.params.id);
    if (result.error === 404) return fail(res, 404, 'Invoice not found');
    if (result.error === 403) return fail(res, 403, 'Forbidden');
    ok(res, result.invoice);
  });
  app.post('/api/invoices/:id/reject', authRequired, async (req, res) => {
    try {
      ok(res, await reviewInvoice(req.user, req.params.id, { status: 'rejected', comment: req.body?.comment || req.body?.reason, expectedAmount: req.body?.expected_amount_sar }));
    } catch (err) {
      fail(res, err.status || 500, err.message || 'Could not reject invoice');
    }
  });
  app.post('/api/invoices/:id/return', authRequired, async (req, res) => {
    try {
      ok(res, await reviewInvoice(req.user, req.params.id, { status: 'returned', comment: req.body?.comment, expectedAmount: req.body?.expected_amount_sar }));
    } catch (err) {
      fail(res, err.status || 500, err.message || 'Could not return invoice');
    }
  });
  app.post('/api/invoices/:id/messages', authRequired, async (req, res) => {
    try {
      const result = await loadInvoice(req.user, req.params.id);
      if (result.error === 404) return fail(res, 404, 'Invoice not found');
      if (result.error === 403) return fail(res, 403, 'Forbidden');
      await addInvoiceMessage(result.invoice, req.user, req.body?.body || req.body?.comment);
      await sendInvoiceReviewNotice(req.params.id, 'message', req.body?.body || req.body?.comment, actorRole(req.user));
      ok(res, (await loadInvoice(req.user, req.params.id)).invoice);
    } catch (err) {
      fail(res, err.status || 500, err.message || 'Could not send message');
    }
  });
  app.patch('/api/invoices/:id', authRequired, requireRoles('provider'), async (req, res) => {
    try {
      ok(res, await updateReturnedInvoice(req.user, req.params.id, req.body || {}));
    } catch (err) {
      fail(res, err.status || 500, err.message || 'Could not update invoice');
    }
  });
  app.post('/api/provider/logo', authRequired, requireRoles('provider'), logoUpload.single('file'), async (req, res) => {
    const provider = await one('SELECT * FROM providers WHERE id = ?', [req.user.provider_id]);
    if (!provider) return fail(res, 404, 'Provider not found');
    if (!req.file) return fail(res, 400, 'Logo image is required');
    const logoPath = `/uploads/${req.file.filename}`;
    await run(`UPDATE providers SET logo_path = ?, updated_at = ? WHERE id = ?`, [logoPath, now(), provider.id]);
    ok(res, await one('SELECT * FROM providers WHERE id = ?', [provider.id]));
  });
}
