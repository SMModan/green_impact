import { Field, Status, money } from './ui.jsx';
import { useI18n } from './i18n.jsx';
import { BidKpiFields } from './BidKpiFields.jsx';

export function emptyBidPack(existing = null) {
  return {
    profile_confirmed: Boolean(existing?.profile_confirmed),
    experience_text: existing?.experience_text || '',
    technical_proposal: existing?.technical_proposal || existing?.methodology || '',
    financial_proposal: existing?.financial_proposal || '',
    amount_sar: existing?.amount_sar || '',
    duration_days: existing?.duration_days || 30,
    cr_copy: null,
    experience_file: null,
    technical_file: null,
    financial_file: null,
    kpi_answers: existing?.kpi_answers || []
  };
}

function sampleFile(name, text) {
  return new File([text], name, { type: 'text/plain' });
}

export function fillSampleBidPack() {
  return {
    profile_confirmed: true,
    experience_text: '1. Riyadh school courtyard planting, 2024, 1,200 native trees.\n2. Eastern Province irrigation upgrade, 2025, 18 solar stations.\n3. Community park rehabilitation, 2023, 4.5 hectares.',
    technical_proposal: 'Supply and plant native species, install drip irrigation, and monitor survival for 12 months with monthly field reports.',
    financial_proposal: 'Materials 280,000 SAR, labour 95,000 SAR, irrigation 70,000 SAR, monitoring 25,000 SAR. Total 470,000 SAR excluding VAT.',
    amount_sar: '470000',
    duration_days: 90,
    cr_copy: sampleFile('cr-copy.txt', 'Commercial registration copy for sample bid.'),
    experience_file: sampleFile('experience-projects.txt', 'Relevant experience project list for sample bid.'),
    technical_file: sampleFile('technical-proposal.txt', 'Technical proposal for sample bid.'),
    financial_file: sampleFile('financial-proposal.txt', 'Financial proposal for sample bid.')
  };
}

export function bidPackFormData(pack) {
  const body = new FormData();
  body.append('profile_confirmed', pack.profile_confirmed ? 'true' : 'false');
  body.append('experience_text', pack.experience_text || '');
  body.append('technical_proposal', pack.technical_proposal || '');
  body.append('financial_proposal', pack.financial_proposal || '');
  body.append('amount_sar', pack.amount_sar || '');
  body.append('duration_days', pack.duration_days || '');
  body.append('methodology', pack.technical_proposal || '');
  if (pack.cr_copy) body.append('cr_copy', pack.cr_copy);
  if (pack.experience_file) body.append('experience_file', pack.experience_file);
  if (pack.technical_file) body.append('technical_file', pack.technical_file);
  if (pack.financial_file) body.append('financial_file', pack.financial_file);
  if (pack.kpi_answers) {
    body.append('kpi_answers', JSON.stringify(pack.kpi_answers.map((row) => ({
      kpi_item_id: row.kpi_item_id,
      selected: Boolean(row.selected),
      answer_text: row.selected ? (row.answer_text || '') : '',
      document_path: row.selected ? (row.document_path || '') : ''
    }))));
    for (const row of pack.kpi_answers) {
      if (row.selected && row.file) body.append(`kpi_file_${row.kpi_item_id}`, row.file);
    }
  }
  return body;
}

function profileParts(profile) {
  const provider = profile?.provider || profile || {};
  return {
    provider,
    sectors: profile?.sectors || provider.sectors || [],
    regions: profile?.regions || provider.regions || [],
    licenses: profile?.licenses || provider.licenses || [],
    users: profile?.users || provider.users || []
  };
}

function FileLink({ href, label }) {
  if (!href) return null;
  return <a className="bid-file" href={href} target="_blank" rel="noreferrer">{label}</a>;
}

export function ProviderProfileCard({ profile }) {
  const { n, t } = useI18n();
  const { provider, sectors, regions, licenses, users } = profileParts(profile);
  if (!provider?.name_ar && !provider?.name_en && !provider?.cr_number) {
    return <p className="muted">{n('لا يتوفر ملف مزوّد مرتبط بهذا العرض.', 'No linked provider profile is available for this bid.')}</p>;
  }
  return (
    <div className="bid-profile">
      <div className="bid-profile-head">
        <div>
          <b>{n(provider.name_ar, provider.name_en)}</b>
          <p className="muted small">{n(provider.name_en, provider.name_ar)}</p>
        </div>
        {provider.verification_status && <Status value={provider.verification_status} />}
      </div>
      <div className="detail-grid">
        <div><span className="muted small">{t('arabicName')}</span><b>{provider.name_ar || '—'}</b></div>
        <div><span className="muted small">{t('englishName')}</span><b>{provider.name_en || '—'}</b></div>
        <div><span className="muted small">{t('crNumber')}</span><b>{provider.cr_number || '—'}</b></div>
        <div><span className="muted small">{t('city')}</span><b>{provider.city || '—'}</b></div>
        <div><span className="muted small">{t('contactEmail')}</span><b dir="ltr">{provider.email || '—'}</b></div>
        <div><span className="muted small">{t('phone')}</span><b dir="ltr">{provider.phone || '—'}</b></div>
        <div><span className="muted small">{t('bio')}</span><b>{n(provider.bio_ar, provider.bio_en) || '—'}</b></div>
        <div><span className="muted small">{n('تاريخ التوثيق', 'Verified at')}</span><b>{provider.verified_at ? new Date(provider.verified_at).toLocaleDateString() : '—'}</b></div>
      </div>
      <div className="bid-profile-lists">
        <div>
          <h4>{t('sectorsServe')}</h4>
          {sectors.length ? <p>{sectors.map((sector) => n(sector.name_ar, sector.name_en)).join(' · ')}</p> : <p className="muted">{t('empty')}</p>}
        </div>
        <div>
          <h4>{t('regionsServe')}</h4>
          {provider.nationwide ? <p>{t('nationwide')}</p> : regions.length ? <p>{regions.map((region) => n(region.name_ar, region.name_en)).join(' · ')}</p> : <p className="muted">{t('empty')}</p>}
        </div>
        <div>
          <h4>{t('licenses')}</h4>
          {!licenses.length && <p className="muted">{n('لا توجد تراخيص مسجّلة.', 'No licences recorded.')}</p>}
          {licenses.map((lic) => (
            <div className="item-row" key={lic.id || `${lic.title}-${lic.license_no}`}>
              <span>
                {lic.title} · {lic.license_no || '—'}
                {lic.expires_at ? ` · ${lic.expires_at}` : ''}
                {lic.file_path ? <> · <a href={lic.file_path} target="_blank" rel="noreferrer">{n('المرفق', 'Attachment')}</a></> : null}
              </span>
              {lic.status && <Status value={lic.status} />}
            </div>
          ))}
        </div>
        {users.length > 0 && (
          <div>
            <h4>{n('حسابات التواصل', 'Contact accounts')}</h4>
            {users.map((user) => (
              <div className="item-row" key={user.id || user.email}>
                <span>{user.first_name} {user.last_name} · <span dir="ltr">{user.email}</span>{user.phone ? ` · ${user.phone}` : ''}</span>
                {user.status && <Status value={user.status} />}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function BidPackFields({ pack, setPack, profile, existing, kpis = [] }) {
  const { n } = useI18n();
  function set(key, value) {
    setPack((prev) => ({ ...prev, [key]: value }));
  }
  return (
    <div className="bid-pack">
      <div className="sample-fill">
        <button type="button" className="btn secondary" onClick={() => setPack((prev) => {
          const current = prev.kpi_answers || [];
          const anySelected = current.some((row) => row.selected);
          return {
            ...fillSampleBidPack(),
            kpi_answers: kpis.map((item) => {
              const row = current.find((entry) => entry.kpi_item_id === item.id) || { kpi_item_id: item.id, answer_text: '' };
              const selected = anySelected ? Boolean(row.selected) : true;
              return { ...row, selected, answer_text: selected ? (row.answer_text || 'We will deliver and report this KPI monthly.') : '' };
            })
          };
        })}>
          {n('تعبئة بيانات تجريبية', 'Fill sample data')}
        </button>
      </div>
      <BidKpiFields kpis={kpis} answers={pack.kpi_answers || []} setAnswers={(updater) => setPack((prev) => ({ ...prev, kpi_answers: typeof updater === 'function' ? updater(prev.kpi_answers || []) : updater }))} />
      <section className="bid-section">
        <h3>1. {n('ملف مزوّد الخدمة', 'Service provider profile')}</h3>
        <ProviderProfileCard profile={profile} />
        <label className="provider-check">
          <input type="checkbox" checked={pack.profile_confirmed} onChange={(e) => set('profile_confirmed', e.target.checked)} />
          {n('أؤكد أن ملف المزوّد أعلاه صحيح ومرفق مع هذا العرض.', 'I confirm the provider profile above is correct and included with this bid.')}
        </label>
      </section>
      <section className="bid-section">
        <h3>2. {n('صورة السجل التجاري', 'CR copy')}</h3>
        {existing?.cr_copy_path && <p className="muted small"><a href={existing.cr_copy_path} target="_blank" rel="noreferrer">{n('الملف الحالي', 'Current file')}</a></p>}
        <Field label={n('رفع صورة السجل التجاري', 'Upload CR copy')}>
          <input type="file" accept=".pdf,image/*,.txt" onChange={(e) => set('cr_copy', e.target.files?.[0] || null)} />
        </Field>
      </section>
      <section className="bid-section">
        <h3>3. {n('قائمة مشاريع الخبرة ذات الصلة', 'Relevant experience projects list')}</h3>
        <Field label={n('المشاريع السابقة', 'Previous projects')}>
          <textarea value={pack.experience_text} onChange={(e) => set('experience_text', e.target.value)} required />
        </Field>
        <Field label={n('مرفق قائمة الخبرة (اختياري)', 'Experience attachment (optional)')}>
          <input type="file" accept=".pdf,image/*,.txt" onChange={(e) => set('experience_file', e.target.files?.[0] || null)} />
        </Field>
      </section>
      <section className="bid-section">
        <h3>4. {n('العرض الفني', 'Technical proposal')}</h3>
        <Field label={n('تفاصيل العرض الفني', 'Technical proposal details')}>
          <textarea value={pack.technical_proposal} onChange={(e) => set('technical_proposal', e.target.value)} required />
        </Field>
        {existing?.technical_path && <p className="muted small"><a href={existing.technical_path} target="_blank" rel="noreferrer">{n('الملف الحالي', 'Current file')}</a></p>}
        <Field label={n('رفع مستند العرض الفني', 'Upload technical proposal')}>
          <input type="file" accept=".pdf,image/*,.txt" onChange={(e) => set('technical_file', e.target.files?.[0] || null)} />
        </Field>
      </section>
      <section className="bid-section">
        <h3>5. {n('العرض المالي', 'Financial proposal')}</h3>
        <Field label={n('تفاصيل العرض المالي', 'Financial proposal details')}>
          <textarea value={pack.financial_proposal} onChange={(e) => set('financial_proposal', e.target.value)} required />
        </Field>
        {existing?.financial_path && <p className="muted small"><a href={existing.financial_path} target="_blank" rel="noreferrer">{n('الملف الحالي', 'Current file')}</a></p>}
        <Field label={n('رفع مستند العرض المالي', 'Upload financial proposal')}>
          <input type="file" accept=".pdf,image/*,.txt" onChange={(e) => set('financial_file', e.target.files?.[0] || null)} />
        </Field>
      </section>
      <section className="bid-section">
        <h3>6. {n('السعر المعروض بشكل منفصل', 'Price quoted separately')}</h3>
        <div className="grid grid-2">
          <Field label={n('السعر بالريال', 'Quoted price (SAR)')}>
            <input type="number" min="1" value={pack.amount_sar} onChange={(e) => set('amount_sar', e.target.value)} required />
          </Field>
          <Field label={n('المدة بالأيام', 'Duration days')}>
            <input type="number" min="1" value={pack.duration_days} onChange={(e) => set('duration_days', e.target.value)} />
          </Field>
        </div>
      </section>
    </div>
  );
}

export function BidPackSummary({ bid, hideFinancial = false }) {
  const { n, t } = useI18n();
  if (!bid) return null;
  const profile = bid.provider_profile || bid.profile_snapshot || bid;
  return (
    <div className="bid-pack-summary">
      <section className="bid-section">
        <h3>1. {n('ملف مزوّد الخدمة', 'Service provider profile')}</h3>
        <ProviderProfileCard profile={profile} />
        <p className="muted small">{bid.profile_confirmed ? n('أكّد المزوّد صحة هذا الملف عند التقديم.', 'The provider confirmed this profile when the bid was submitted.') : n('لم يتم تأكيد الملف.', 'Profile was not confirmed.')}</p>
      </section>
      <section className="bid-section">
        <h3>2. {n('صورة السجل التجاري', 'CR copy')}</h3>
        <FileLink href={bid.cr_copy_path} label={n('فتح صورة السجل التجاري', 'Open CR copy')} />
        {!bid.cr_copy_path && <p className="muted">{n('لا يوجد مرفق.', 'No file attached.')}</p>}
      </section>
      <section className="bid-section">
        <h3>3. {n('قائمة مشاريع الخبرة ذات الصلة', 'Relevant experience projects list')}</h3>
        <p className="bid-copy">{bid.experience_text || '—'}</p>
        <FileLink href={bid.experience_path} label={n('فتح مرفق الخبرة', 'Open experience file')} />
      </section>
      <section className="bid-section">
        <h3>4. {n('العرض الفني', 'Technical proposal')}</h3>
        <p className="bid-copy">{bid.technical_proposal || bid.methodology || '—'}</p>
        <FileLink href={bid.technical_path} label={n('فتح مستند العرض الفني', 'Open technical proposal')} />
      </section>
      <section className="bid-section">
        <h3>5. {n('العرض المالي', 'Financial proposal')}</h3>
        {hideFinancial ? <p className="muted">{n('يُراجع العرض المالي بعد اعتماد العرض الفني.', 'The financial proposal is reviewed after the technical proposal is marked Complied.')}</p> : (
          <>
            <p className="bid-copy">{bid.financial_proposal || '—'}</p>
            <FileLink href={bid.financial_path} label={n('فتح مستند العرض المالي', 'Open financial proposal')} />
          </>
        )}
      </section>
      <section className="bid-section">
        <h3>6. {n('السعر المعروض بشكل منفصل', 'Price quoted separately')}</h3>
        {hideFinancial ? <p className="muted">{n('السعر يظهر بعد استيفاء العرض الفني.', 'The quoted price appears after technical compliance.')}</p> : (
          <div className="detail-grid">
            <div><span className="muted small">{n('السعر بالريال', 'Quoted price (SAR)')}</span><b>{money(bid.amount_sar)}</b></div>
            <div><span className="muted small">{t('duration')}</span><b>{bid.duration_days || '—'} {n('يوماً', 'days')}</b></div>
          </div>
        )}
      </section>
    </div>
  );
}
