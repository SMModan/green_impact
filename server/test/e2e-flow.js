const BASE = 'http://127.0.0.1:4000';
const stamp = Date.now().toString().slice(-6);
const results = [];

function record(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
}

async function api(path, { method = 'GET', token, body, form } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload = body;
  if (form) payload = form;
  else if (body) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const res = await fetch(`${BASE}${path}`, { method, headers, body: payload });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    const err = new Error(data.error || `${method} ${path} failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data.data;
}

async function login(email, password) {
  const first = await api('/api/auth/login', { method: 'POST', body: { email, password } });
  if (first.mfaRequired) {
    return api('/api/auth/mfa/verify', { method: 'POST', body: { challenge: first.challenge, code: '232999' } });
  }
  return first;
}

function bidForm() {
  const form = new FormData();
  form.append('profile_confirmed', 'true');
  form.append('experience_text', 'Riyadh school courtyard planting, 2024.');
  form.append('technical_proposal', 'Plant native trees and monitor survival.');
  form.append('financial_proposal', 'Total 180000 SAR.');
  form.append('amount_sar', '180000');
  form.append('duration_days', '60');
  form.append('cr_copy', new Blob(['CR copy'], { type: 'text/plain' }), 'cr.txt');
  form.append('experience_file', new Blob(['Experience'], { type: 'text/plain' }), 'experience.txt');
  form.append('technical_file', new Blob(['Technical'], { type: 'text/plain' }), 'technical.txt');
  form.append('financial_file', new Blob(['Financial'], { type: 'text/plain' }), 'financial.txt');
  return form;
}

async function main() {
  const health = await api('/api/health');
  record('API health', health.status === 'up');

  const admin = await login('alsubaie1419@gmail.com', 'Subaie@2030');
  record('Super admin login', Boolean(admin.token), admin.user?.role);

  const orgEmail = `flow.org.${stamp}@greenimpact.sa`;
  const orgPass = 'FlowOrg@2030';
  const registered = await api('/api/auth/register', {
    method: 'POST',
    body: {
      email: orgEmail,
      password: orgPass,
      confirm: orgPass,
      first_name: 'Flow',
      last_name: 'Org',
      org_name: `Flow Org ${stamp}`,
      org_type: 'nonprofit',
      plan_id: 'plan_basic',
      consent: true,
      locale: 'en'
    }
  });
  record('Organisation website registration', registered.pending === true, registered.organization_id);

  let pendingLoginBlocked = false;
  try {
    await login(orgEmail, orgPass);
  } catch (err) {
    pendingLoginBlocked = /awaiting approval/i.test(err.message);
  }
  record('Pending organisation cannot log in', pendingLoginBlocked);

  const pendingOrgs = await api('/api/admin/organizations', { token: admin.token });
  record('Organisation request visible to super admin', pendingOrgs.some((org) => org.id === registered.organization_id && org.status === 'pending'));

  await api(`/api/admin/organizations/${registered.organization_id}/approve`, { method: 'POST', token: admin.token, body: {} });
  const org = await login(orgEmail, orgPass);
  record('Approved organisation can log in', org.user?.role === 'org_admin');

  const providerEmail = `flow.provider.${stamp}@greenimpact.sa`;
  const providerPass = 'FlowProv@2030';
  const providerJoin = await api('/api/public/providers/join', {
    method: 'POST',
    body: {
      name: `Flow Provider ${stamp}`,
      name_en: `Flow Provider ${stamp}`,
      cr_number: `40${stamp}12`.slice(0, 10).padEnd(10, '1'),
      city: 'Riyadh',
      email: providerEmail,
      contact_email: providerEmail,
      phone: '0550001111',
      first_name: 'Flow',
      last_name: 'Provider',
      password: providerPass,
      sectors: ['sec_aff'],
      regions: ['reg_ruh'],
      nationwide: false,
      locale: 'en',
      licenses: [{ title: 'Commercial registration', license_no: `40${stamp}12`.slice(0, 10).padEnd(10, '1'), expires_at: '2028-12-31' }]
    }
  });
  record('Provider website registration', Boolean(providerJoin.pending && providerJoin.provider_id), providerJoin.provider_id);

  let pendingProviderLoginBlocked = false;
  try { await login(providerEmail, providerPass); } catch { pendingProviderLoginBlocked = true; }
  record('Pending provider cannot log in', pendingProviderLoginBlocked);

  const pendingProviders = await api('/api/admin/providers', { token: admin.token });
  record('Provider request visible to super admin', pendingProviders.some((row) => row.id === providerJoin.provider_id && row.verification_status === 'pending'));

  await api(`/api/admin/providers/${providerJoin.provider_id}/verify`, { method: 'POST', token: admin.token, body: { status: 'verified' } });
  const provider = await login(providerEmail, providerPass);
  record('Verified provider can log in', provider.user?.role === 'provider');

  const program = await api('/api/programs', {
    method: 'POST',
    token: org.token,
    body: {
      code: `FLW-${stamp}`,
      name_ar: `برنامج التدفق ${stamp}`,
      name_en: `Flow program ${stamp}`,
      description_ar: 'برنامج اختبار',
      description_en: 'Flow test program',
      program_type: 'AFFORESTATION',
      start_date: '2027-01-01',
      end_date: '2027-12-31'
    }
  });
  record('Organisation submits program', program.approval_status === 'pending', program.id);
  const pendingPrograms = await api('/api/programs', { token: admin.token });
  record('Program request visible to super admin', pendingPrograms.some((row) => row.id === program.id && row.approval_status === 'pending'));
  await api(`/api/admin/programs/${program.id}/approve`, { method: 'POST', token: admin.token, body: {} });

  const project = await api('/api/projects', {
    method: 'POST',
    token: org.token,
    body: {
      code: `FLP-${stamp}`,
      program_id: program.id,
      name_ar: `مشروع التدفق ${stamp}`,
      name_en: `Flow project ${stamp}`,
      description: 'End to end flow project',
      city: 'Riyadh',
      start_date: '2027-02-01',
      end_date: '2027-11-01',
      budget_sar: 180000
    }
  });
  record('Organisation submits project', project.approval_status === 'pending', project.id);
  const pendingProjects = await api('/api/projects', { token: admin.token });
  record('Project request visible to super admin', pendingProjects.some((row) => row.id === project.id && row.approval_status === 'pending'));

  const publicBefore = await api('/api/public/projects');
  record('Unapproved project hidden from website', !publicBefore.some((row) => row.id === project.id));

  await api(`/api/admin/projects/${project.id}/approve`, { method: 'POST', token: admin.token, body: {} });
  const publicAfter = await api('/api/public/projects');
  record('Approved project stored on website', publicAfter.some((row) => row.id === project.id));

  const tender = await api(`/api/projects/${project.id}/tenders`, {
    method: 'POST',
    token: org.token,
    body: { title_ar: `منافسة التدفق ${stamp}`, title_en: `Flow tender ${stamp}`, budget_sar: 180000, deadline: '2027-03-01', visibility: 'public' }
  });
  record('Organisation posts tender on approved project', tender.status === 'open', tender.id);

  const opportunities = await api('/api/tenders', { token: provider.token });
  record('Verified provider sees matching tender', opportunities.some((row) => row.id === tender.id));

  const bid = await api(`/api/tenders/${tender.id}/bids`, { method: 'POST', token: provider.token, form: bidForm() });
  record('Provider submits bid with required details', bid.status === 'submitted', bid.id);

  const tenderDetail = await api(`/api/tenders/${tender.id}`, { token: org.token });
  const reviewed = (tenderDetail.bids || []).find((row) => row.id === bid.id);
  record('Organisation can review bid details', Boolean(reviewed?.provider_profile && reviewed.technical_proposal && reviewed.amount_sar));

  await api(`/api/bids/${bid.id}/messages`, { method: 'POST', token: provider.token, body: { body: 'Please confirm the site access window.' } });
  await api(`/api/bids/${bid.id}/messages`, { method: 'POST', token: org.token, body: { body: 'Site access is available from March.' } });
  const thread = await api(`/api/bids/${bid.id}/messages`, { token: provider.token });
  record('Provider and organisation can comment on the bid', thread.length >= 2, `${thread.length} messages`);

  const secondProviderEmail = `flow.provider2.${stamp}@greenimpact.sa`;
  const secondJoin = await api('/api/public/providers/join', {
    method: 'POST',
    body: {
      name: `Flow Provider B ${stamp}`,
      cr_number: `41${stamp}12`.slice(0, 10).padEnd(10, '2'),
      city: 'Riyadh',
      email: secondProviderEmail,
      password: providerPass,
      sectors: ['sec_aff'],
      regions: ['reg_ruh'],
      locale: 'en',
      licenses: [{ title: 'Commercial registration', license_no: `41${stamp}12`.slice(0, 10).padEnd(10, '2') }]
    }
  });
  await api(`/api/admin/providers/${secondJoin.provider_id}/verify`, { method: 'POST', token: admin.token, body: { status: 'verified' } });
  const secondProvider = await login(secondProviderEmail, providerPass);
  const secondBid = await api(`/api/tenders/${tender.id}/bids`, { method: 'POST', token: secondProvider.token, form: bidForm() });

  let declineWithoutReason = false;
  try {
    await api(`/api/bids/${secondBid.id}/decline`, { method: 'POST', token: org.token, body: {} });
  } catch (err) {
    declineWithoutReason = /reason is required/i.test(err.message);
  }
  record('Bid decline requires a reason', declineWithoutReason);

  await api(`/api/bids/${secondBid.id}/decline`, { method: 'POST', token: org.token, body: { reason: 'Price is above the approved budget.' } });
  const declined = await api('/api/provider/bids', { token: secondProvider.token });
  const declinedRow = declined.find((row) => row.id === secondBid.id);
  record('Provider sees declined bid and reason', declinedRow?.status === 'declined' && /budget/i.test(declinedRow.org_response || ''), declinedRow?.org_response);

  const award = await api(`/api/tenders/${tender.id}/award`, { method: 'POST', token: org.token, body: { bid_id: bid.id } });
  record('Organisation awards the selected bid', Boolean(award.contract_id), award.contract_id);

  const awardedBids = await api('/api/provider/bids', { token: provider.token });
  record('Winning provider sees awarded status', awardedBids.some((row) => row.id === bid.id && row.status === 'awarded'));

  const projectAfterAward = await api(`/api/projects/${project.id}`, { token: org.token });
  record('Award starts project tasks', (projectAfterAward.tasks || []).length >= 3, `${(projectAfterAward.tasks || []).length} tasks`);

  const task = await api(`/api/projects/${project.id}/tasks`, {
    method: 'POST',
    token: org.token,
    body: {
      title: 'District planting survey',
      district: 'Al-Muzahimiyah',
      start_date: '2027-03-01',
      end_date: '2027-03-20',
      description: 'Survey planting pits in the district before delivery.'
    }
  });
  record('Task stores district and dates', task.district === 'Al-Muzahimiyah' && task.start_date === '2027-03-01' && task.end_date === '2027-03-20');

  const updated = await api(`/api/tasks/${task.id}`, { method: 'PATCH', token: org.token, body: { status: 'in_progress' } });
  record('Task status can be updated', updated.status === 'in_progress');

  const adminTasks = await api('/api/my-work', { token: admin.token });
  record('Super admin can see complete task list', adminTasks.some((row) => row.id === task.id && row.status === 'in_progress'));

  const failed = results.filter((row) => !row.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  if (failed.length) process.exit(1);
}

main().catch((err) => {
  console.error('FLOW ERROR', err.message);
  process.exit(1);
});
