const BASE = process.env.API_URL || 'http://127.0.0.1:4000';

async function req(path, { method = 'GET', token, body } = {}) {
  const headers = { ...(token ? { Authorization: `Bearer ${token}` } : {}) };
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  if (!isForm) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined
  });
  const json = await res.json();
  if (!res.ok || json.ok === false) {
    throw new Error(`${method} ${path} -> ${res.status} ${json.error || ''}`);
  }
  return json.data;
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function login(email, password) {
  const data = await req('/api/auth/login', { method: 'POST', body: { email, password } });
  if (data.token) return data;
  assert(data.mfaRequired && data.challenge, `login failed for ${email}`);
  const verified = await req('/api/auth/mfa/verify', { method: 'POST', body: { challenge: data.challenge, code: process.env.LOGIN_OTP || '232999' } });
  assert(verified.token, `mfa failed for ${email}`);
  return verified;
}

function bidForm() {
  const form = new FormData();
  form.set('amount_sar', '47000');
  form.set('duration_days', '20');
  form.set('methodology', 'E2E bid');
  form.set('profile_confirmed', 'true');
  form.set('experience_text', 'Delivered municipal planting packages in Riyadh.');
  form.set('technical_proposal', 'Native species, drip irrigation, and survival monitoring.');
  form.set('financial_proposal', 'Lump sum delivery against the published scope.');
  form.set('cr_copy', new Blob(['cr-copy'], { type: 'application/pdf' }), 'cr.pdf');
  form.set('experience_file', new Blob(['experience'], { type: 'application/pdf' }), 'experience.pdf');
  form.set('technical_file', new Blob(['technical'], { type: 'application/pdf' }), 'technical.pdf');
  form.set('financial_file', new Blob(['financial'], { type: 'application/pdf' }), 'financial.pdf');
  return form;
}

async function main() {
  const health = await req('/api/health');
  assert(health.status === 'up', 'health');

  const boot = await req('/api/public/bootstrap');
  assert(boot.sectors.length === 9, '9 sectors');
  const cms = await req('/api/public/cms');
  assert(cms.payload?.home?.slides?.length >= 1, 'cms homepage slides');
  assert(cms.payload?.header?.menus?.length >= 1, 'cms header menus');
  assert(boot.stats.references === 15, '15 references');
  assert(boot.stats.compliance === 51, '51 compliance');

  const plants = await req('/api/public/plants');
  assert(plants.length >= 15, 'plants');
  const calc = await req('/api/public/calculator', { method: 'POST', body: { plant_id: 'plt_04', quantity: 1000 } });
  assert(calc.carbon_tco2e_year > 0, 'calculator');

  const tenders = await req('/api/public/tenders');
  assert(tenders.length >= 1, 'public tenders');

  const admin = await login('alsubaie1419@gmail.com', 'Subaie@2030');
  const adminCms = await req('/api/admin/cms', { token: admin.token });
  assert(adminCms.payload?.site?.brand?.en, 'admin cms');
  const dash = await req('/api/dashboard', { token: admin.token });
  assert(dash.users >= 9, 'admin dashboard');
  const pending = await req('/api/admin/providers', { token: admin.token });
  assert(Array.isArray(pending), 'admin providers');

  const client = await login('client@greenimpact.sa', 'Client@2030');
  const stamp = Date.now().toString().slice(-6);
  const program = await req('/api/programs', {
    method: 'POST',
    token: client.token,
    body: { code: `E2E-${stamp}`, name_ar: 'برنامج اختبار', name_en: 'E2E program', program_type: 'AFFORESTATION', start_date: '2027-01-01', end_date: '2027-12-31' }
  });
  assert(program.approval_status === 'pending', 'program waits for approval');
  const pendingPrograms = await req('/api/programs', { token: admin.token });
  assert(pendingPrograms.some((row) => row.id === program.id && row.approval_status === 'pending'), 'admin sees pending program');
  await req(`/api/admin/programs/${program.id}/approve`, { method: 'POST', token: admin.token, body: {} });

  const project = await req('/api/projects', {
    method: 'POST',
    token: client.token,
    body: { name_ar: 'مشروع اختبار', name_en: 'Test project', budget_sar: 100000, sector_ids: ['sec_aff'], program_id: program.id, code: `P${stamp}` }
  });
  assert(project.approval_status === 'pending', 'project waits for approval');
  const pendingProjects = await req('/api/projects', { token: admin.token });
  assert(pendingProjects.some((row) => row.id === project.id && row.approval_status === 'pending'), 'admin sees pending project');
  await req(`/api/admin/projects/${project.id}/approve`, { method: 'POST', token: admin.token, body: {} });

  const finance = await req('/api/finance/overview', { token: admin.token });
  assert((finance.budgets || []).some((row) => row.project_id === project.id), 'approved project budget stored');

  const tender = await req(`/api/projects/${project.id}/tenders`, {
    method: 'POST',
    token: client.token,
    body: { title_ar: 'منافسة اختبار', title_en: 'Test tender', budget_sar: 50000, deadline: '2027-03-01', visibility: 'public', sector_id: 'sec_aff' }
  });

  const provider = await login('provider@greenimpact.sa', 'Provider@2030');
  const bid = await req(`/api/tenders/${tender.id}/bids`, {
    method: 'POST',
    token: provider.token,
    body: bidForm()
  });
  const award = await req(`/api/tenders/${tender.id}/award`, {
    method: 'POST',
    token: client.token,
    body: { bid_id: bid.id }
  });
  assert(award.contract_id, 'award creates contract');
  const draft = await req(`/api/contracts/${award.contract_id}`, { token: client.token });
  assert((draft.milestones || []).length >= 1, 'award stores a payable milestone');
  assert(draft.balanced, 'award milestone matches contract value');
  await req(`/api/contracts/${award.contract_id}/offer`, { method: 'POST', token: client.token, body: {} });
  await req(`/api/contracts/${award.contract_id}/accept`, { method: 'POST', token: provider.token, body: {} });

  const milestone = draft.milestones[0];
  await req(`/api/contracts/${award.contract_id}/milestones/${milestone.id}/submit`, {
    method: 'POST',
    token: provider.token,
    body: { note: 'Delivered the contracted planting package with site evidence.' }
  });
  await req(`/api/contracts/${award.contract_id}/milestones/${milestone.id}/accept`, {
    method: 'POST',
    token: client.token,
    body: {}
  });
  await req(`/api/contracts/${award.contract_id}/milestones/${milestone.id}/invoice`, {
    method: 'POST',
    token: provider.token,
    body: { tax_invoice_number: `TAX-${stamp}`, vat_registered: true, due_days: 30 }
  });
  const invoiced = await req(`/api/contracts/${award.contract_id}`, { token: client.token });
  const invoice = (invoiced.invoices || []).find((row) => row.milestone_id === milestone.id);
  assert(invoice?.id, 'provider invoice stored');
  await req(`/api/contracts/${award.contract_id}/invoices/${invoice.id}/pay`, {
    method: 'POST',
    token: client.token,
    body: { payment_reference: `PAY-${stamp}`, paid_at: '2026-12-22' }
  });

  const paidContract = await req(`/api/contracts/${award.contract_id}`, { token: provider.token });
  const paidInvoice = (paidContract.invoices || []).find((row) => row.id === invoice.id);
  assert(paidInvoice?.status === 'paid', 'provider sees paid invoice');
  const providerInvoices = await req('/api/invoices', { token: provider.token });
  assert(providerInvoices.some((row) => row.id === invoice.id && row.status === 'paid'), 'provider invoice list shows payment');
  const paidFinance = await req('/api/finance/overview', { token: admin.token });
  assert((paidFinance.payments || []).some((row) => row.invoice_id === invoice.id), 'payment ledger stored');
  assert((paidFinance.expenses || []).some((row) => row.number === invoice.number), 'project expense stored');

  const providerStamp = Date.now().toString().slice(-6);
  const providerEmail = `e2e.provider.${providerStamp}@greenimpact.sa`;
  const providerJoin = await req('/api/public/providers/join', {
    method: 'POST',
    body: {
      name: `E2E Provider ${providerStamp}`,
      name_en: `E2E Provider ${providerStamp}`,
      cr_number: `50${providerStamp}12`.slice(0, 10).padEnd(10, '3'),
      city: 'Riyadh',
      email: providerEmail,
      password: 'Provider@2030',
      sectors: ['sec_aff'],
      regions: ['reg_ruh'],
      licenses: [{ title: 'Commercial registration', license_no: `50${providerStamp}12`.slice(0, 10).padEnd(10, '3') }],
      locale: 'en'
    }
  });
  assert(providerJoin.pending && providerJoin.provider_id, 'provider signup pending');
  let pendingProviderLoginFailed = false;
  try { await login(providerEmail, 'Provider@2030'); } catch { pendingProviderLoginFailed = true; }
  assert(pendingProviderLoginFailed, 'pending provider cannot sign in');
  const pendingProviderRows = await req('/api/admin/providers', { token: admin.token });
  assert(pendingProviderRows.some((row) => row.id === providerJoin.provider_id && row.verification_status === 'pending'), 'admin sees pending provider');
  await req(`/api/admin/providers/${providerJoin.provider_id}/verify`, { method: 'POST', token: admin.token, body: { status: 'verified' } });
  const approvedProvider = await login(providerEmail, 'Provider@2030');
  assert(approvedProvider.user?.role === 'provider', 'approved provider can sign in');

  const volunteer = await login('volunteer@greenimpact.sa', 'Volunteer@2030');
  const vols = await req('/api/volunteers', { token: volunteer.token });
  assert(vols.length >= 1, 'volunteer portal');

  const volunteerStamp = Date.now();
  const volunteerEmail = `e2e.volunteer.${volunteerStamp}@greenimpact.sa`;
  const joined = await req('/api/public/volunteers/join', {
    method: 'POST',
    body: {
      first_name: 'E2E', last_name: 'Volunteer', email: volunteerEmail, password: 'Volunteer@2030',
      confirm: 'Volunteer@2030', phone: '0550002222', city: 'Riyadh', region: 'Riyadh',
      skills: 'planting', interests: 'community', availability: 'weekends', consent: true, locale: 'en'
    }
  });
  assert(joined.pending && joined.volunteer_id, 'volunteer signup pending');
  let pendingLoginFailed = false;
  try { await login(volunteerEmail, 'Volunteer@2030'); } catch { pendingLoginFailed = true; }
  assert(pendingLoginFailed, 'pending volunteer cannot sign in');
  const pendingVolunteers = await req('/api/admin/volunteers', { token: admin.token });
  assert(pendingVolunteers.some((row) => row.id === joined.volunteer_id && row.status === 'pending'), 'admin sees pending volunteer');
  await req(`/api/admin/volunteers/${joined.volunteer_id}/approve`, { method: 'POST', token: admin.token, body: {} });
  const approvedVolunteer = await login(volunteerEmail, 'Volunteer@2030');
  const opportunities = await req('/api/volunteer/opportunities', { token: approvedVolunteer.token });
  assert(opportunities.length >= 1, 'approved volunteer sees work');
  const interest = await req(`/api/volunteer/opportunities/${opportunities[0].id}/interest`, {
    method: 'POST', token: approvedVolunteer.token, body: { message: 'Ready to help' }
  });
  assert(interest.status === 'pending', 'interest submitted');
  const granted = await req(`/api/admin/volunteer-interests/${interest.id}/grant`, { method: 'POST', token: admin.token, body: {} });
  assert(granted.status === 'granted', 'work granted');
  const submission = await req(`/api/volunteer/assignments/${granted.id}/submit`, {
    method: 'POST', token: approvedVolunteer.token, body: { hours: 3, activity: 'Community planting', notes: 'Completed field work' }
  });
  assert(submission.submitted_at, 'work submitted with timestamp');
  const recognition = await req(`/api/admin/volunteer-submissions/${submission.id}/recognize`, { method: 'POST', token: admin.token, body: {} });
  assert(recognition.id, 'recognition issued');
  const recognitions = await req('/api/volunteer/recognitions', { token: approvedVolunteer.token });
  assert(recognitions.some((row) => row.id === recognition.id), 'volunteer sees recognition');

  const gov = await login('gov@greenimpact.sa', 'Gov@2030');
  const overview = await req('/api/government/overview', { token: gov.token });
  assert(overview.projects >= 1, 'government overview');

  const partner = await login('partner@greenimpact.sa', 'Partner@2030');
  const partners = await req('/api/partners', { token: partner.token });
  assert(Array.isArray(partners), 'partner portal');

  console.log('E2E passed');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
