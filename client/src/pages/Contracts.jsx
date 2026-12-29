import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { del, get, post } from '../api';
import { useAuth } from '../auth.jsx';
import { useI18n } from '../i18n.jsx';
import { DirectoryView, Empty, Field, Head, Modal, Skeleton, Status, money, useLoad, useToast } from '../ui.jsx';
import SignaturePad from '../SignaturePad.jsx';
import InvoiceDocument from '../InvoiceDocument.jsx';

function rootPath(mode) {
  if (mode === 'admin') return '/admin/contracts';
  if (mode === 'provider') return '/provider/contracts';
  return '/app/contracts';
}

function formatDate(value) {
  if (!value) return '—';
  return String(value).slice(0, 10);
}

function criterionLabel(value, n) {
  if (value === 'indicator') return n('بلوغ مستهدف مؤشر من قيم موثّقة', 'Indicator target reached from verified values');
  if (value === 'planting') return n('بلوغ عدد الأشجار المزروعة فعلياً', 'Trees actually planted reach the target');
  return n('دليل موثّق من سجل الأدلة', 'Verified evidence from the evidence registry');
}

export function ContractsPage({ mode = 'org' }) {
  const { n } = useI18n();
  const nav = useNavigate();
  const { user } = useAuth();
  const providerView = mode === 'provider' || user?.role === 'provider';
  const { data, loading, error } = useLoad(() => get('/api/contracts'), []);
  const rows = data || [];
  const root = rootPath(mode);

  return (
    <>
      <Head
        title={providerView || mode === 'admin' ? n('عقودي', 'My contracts') : n('عقود الخدمة', 'Service contracts')}
        hint={providerView
          ? n('العقود التي أُسندت إليكم: سلّموا المعالم، وتابعوا قبولها، وأصدروا فواتيرها.', 'Contracts awarded to you: deliver milestones, follow their acceptance and issue invoices.')
          : n('عقود ناتجة عن ترسية المنافسات. كل معلم يُقبل فقط حين يثبت أثره من بيانات المنصة، ثم يُفوتر ويُسدد ويُسجل مصروفاً في المشروع.', 'Contracts created when tenders are awarded. Each milestone is accepted only when its impact is proven by platform data, then invoiced, paid, and booked as a project expense.')}
      />
      {error && <div className="alert">{error}</div>}
      <DirectoryView
        storageKey={`gi_contract_view_${mode}`}
        loading={loading}
        rows={rows}
        emptyText={providerView ? n('لا توجد عقود بعد.', 'No contracts yet.') : n('لا توجد عقود بعد. يُنشأ العقد تلقائياً عند ترسية منافسة.', 'No contracts yet. A contract is created automatically when a tender is awarded.')}
        onRowClick={(row) => nav(`${root}/${row.id}`)}
        columns={[
          { key: 'contract_number', label: n('رقم العقد', 'Contract no.'), render: (row) => row.contract_number || '—' },
          { key: 'title', label: n('عنوان العقد', 'Contract'), render: (row) => <button className="ben-name" onClick={() => nav(`${root}/${row.id}`)}>{row.title}</button> },
          { key: 'party', label: providerView ? n('الجهة', 'Organization') : n('المزوّد', 'Provider'), render: (row) => providerView ? n(row.organization_name_ar, row.organization_name_en) : n(row.provider_name_ar, row.provider_name_en) },
          ...(mode === 'admin' ? [{ key: 'organization', label: n('الجهة', 'Organization'), render: (row) => n(row.organization_name_ar, row.organization_name_en) }] : []),
          { key: 'value', label: n('قيمة العقد', 'Contract value'), render: (row) => money(row.value_sar) },
          { key: 'paid', label: n('المسدد', 'Paid'), render: (row) => money(row.paid) },
          { key: 'status', label: n('الحالة', 'Status'), render: (row) => <Status value={row.status} /> },
          { key: 'actions', label: n('التفاصيل', 'Details'), render: (row) => <button className="btn secondary" onClick={() => nav(`${root}/${row.id}`)}>{n('عرض التفاصيل', 'View details')}</button> }
        ]}
      />
    </>
  );
}

export function ContractDetailPage({ mode = 'org' }) {
  const { id } = useParams();
  const { n } = useI18n();
  const toast = useToast();
  const root = rootPath(mode);
  const { data, reload, loading, error } = useLoad(() => get(`/api/contracts/${id}`), [id]);
  const [dialog, setDialog] = useState(null);
  const [form, setForm] = useState({});
  const [invoiceView, setInvoiceView] = useState(null);

  const can = data?.can || {};
  const party = can.isProvider
    ? n(data?.organization?.name_ar, data?.organization?.name_en)
    : n(data?.provider?.name_ar, data?.provider?.name_en);

  const rejected = useMemo(() => (data?.milestones || []).filter((row) => Number(row.rejection_count || 0) > 0), [data]);

  async function run(action) {
    try {
      await action();
      toast(n('تم حفظ تحديث العقد.', 'Contract update saved.'));
      setDialog(null);
      setForm({});
      reload();
    } catch (err) {
      toast(err.message, 'err');
    }
  }

  if (loading || !data) return <Skeleton rows={5} />;

  return (
    <>
      <Head
        title={data.title}
        hint={`${data.contract_number || ''}${data.project ? ` · ${n(data.project.name_ar, data.project.name_en)}` : ''}`}
        action={(
          <div className="row">
            {data.tender_id && <Link className="btn secondary" to={mode === 'provider' ? `/provider/opportunities/${data.tender_id}` : mode === 'admin' ? `/admin/tenders/${data.tender_id}` : `/app/tenders/${data.tender_id}`}>{n('المنافسة', 'Tender')}</Link>}
            <Status value={data.status} />
          </div>
        )}
      />
      {error && <div className="alert">{error}</div>}
      {data.status === 'draft' && can.isProvider && (
        <div className="card" style={{ marginBottom: 16 }}>
          <p>{n('العقد قيد إعداد الجهة. ستتمكنون من الموافقة عليه بعد إرساله.', 'The organisation is preparing this contract. You can accept it after it is sent.')}</p>
        </div>
      )}
      {data.status === 'terminated' && (
        <div className="alert">
          {n('أُنهي العقد', 'Contract terminated')}
          {data.termination_reason ? ` — ${data.termination_reason}` : ''}
        </div>
      )}
      <div className="grid grid-4" style={{ marginBottom: 16 }}>
        <div className="card kpi"><p className="muted">{n('قيمة العقد', 'Contract value')}</p><b dir="ltr">{money(data.value_sar)}</b></div>
        <div className="card kpi"><p className="muted">{n('المسدد', 'Paid')}</p><b dir="ltr">{money(data.paid)}</b></div>
        <div className="card kpi"><p className="muted">{can.isProvider ? n('الجهة', 'Organization') : n('المزوّد', 'Provider')}</p><b>{party || '—'}</b></div>
        <div className="card kpi"><p className="muted">{n('المدة', 'Period')}</p><b dir="ltr">{formatDate(data.starts_at)}</b><b dir="ltr">{formatDate(data.ends_at)}</b></div>
      </div>

      <div className="card">
        <div className="between" style={{ marginBottom: 12 }}>
          <div>
            <h3>{n('المعالم', 'Milestones')}</h3>
            {data.status === 'draft' && (
              <p className="muted small">{data.balanced ? n('مجموع المعالم يساوي قيمة العقد.', 'Milestones add up to the contract value.') : n(`المتبقي للتوزيع: ${money(data.remaining)}`, `Left to allocate: ${money(data.remaining)}`)}</p>
            )}
          </div>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            {data.status === 'draft' && can.manage && <button className="btn secondary" onClick={() => { setForm({ criterion: 'evidence', amount: data.remaining > 0 ? data.remaining : '' }); setDialog('milestone'); }}>{n('إضافة معلم', 'Add milestone')}</button>}
            {data.status === 'draft' && can.manage && data.balanced && <button className="btn" onClick={() => run(() => post(`/api/contracts/${id}/offer`))}>{n('إرسال العقد للمزوّد', 'Send contract to provider')}</button>}
            {data.status === 'offered' && (can.isProvider || can.platform) && <button className="btn" onClick={() => { setForm({ signature_name: data.provider?.signature_name || '', signature_data: data.provider?.signature_data || '' }); setDialog('sign'); }}>{n('الموافقة على العقد', 'Accept contract')}</button>}
            {can.side && ['active', 'offered'].includes(data.status) && <button className="btn secondary" onClick={() => { setForm({ category: 'mutual' }); setDialog('terminate'); }}>{n('إنهاء العقد', 'Terminate contract')}</button>}
          </div>
        </div>
        {!(data.milestones || []).length ? <p className="muted">{n('أضف معلماً لتوزيع قيمة العقد.', 'Add a milestone to allocate the contract value.')}</p> : (
          <ol className="contract-milestones">
            {data.milestones.map((milestone) => {
              const target = Number(milestone.target_value || 0);
              const measured = milestone.measured;
              const pct = target ? Math.min(100, Math.round((Number(measured || 0) / target) * 100)) : 0;
              return (
                <li key={milestone.id}>
                  <div className="between">
                    <div>
                      <b><span className="muted" dir="ltr">{milestone.sort_order}. </span>{n(milestone.title_ar, milestone.title_en)}</b>
                      <p className="muted small">
                        {money(milestone.amount_sar)}
                        {milestone.due_date ? ` · ${formatDate(milestone.due_date)}` : ''}
                        {` · ${criterionLabel(milestone.criterion, n)}`}
                      </p>
                    </div>
                    <Status value={milestone.status} />
                  </div>
                  {milestone.status === 'pending' && <p className="muted small">{n('قيد الانتظار يعني أن التسليم لم يبدأ بعد. يظهر زر التسليم بعد موافقة المزوّد على الاتفاقية.', 'Pending means delivery has not started. The deliver button appears after the provider accepts the agreement.')}</p>}
                  {milestone.criterion !== 'evidence' && milestone.target_value != null && (
                    <div className="contract-progress">
                      <div className="between small muted">
                        <span>{n('المُقاس الآن', 'Measured now')}: {measured == null ? '—' : measured}</span>
                        <span>{n('المستهدف', 'Target')}: {milestone.target_value}</span>
                      </div>
                      <div className="progress"><span style={{ width: `${pct}%` }} /></div>
                    </div>
                  )}
                  {milestone.submission_note && <p>{milestone.submission_note}</p>}
                  {milestone.status === 'returned' && milestone.rejection_reason && <p className="small" style={{ color: 'var(--danger)' }}>{n('سبب الإعادة', 'Returned because')}: {milestone.rejection_reason}</p>}
                  {milestone.blocker && <p className="muted small">{milestone.blocker === 'EVIDENCE_REQUIRED' ? n('اختر دليلاً من سجل الأدلة.', 'Choose evidence from the evidence registry.') : milestone.blocker === 'TARGET_NOT_REACHED' ? n('لم تبلغ بيانات المنصة المستهدف بعد.', 'Platform data has not reached the target yet.') : ''}</p>}
                  {milestone.invoice && ['invoiced', 'paid'].includes(milestone.status) && (
                    <div className="contract-invoice between">
                      <span>{n('الفاتورة', 'Invoice')} {milestone.invoice.number} · {milestone.invoice.tax_invoice_number || '—'} · {money(milestone.invoice.amount_sar)} + {n('ضريبة القيمة المضافة', 'VAT')} {money(milestone.invoice.vat_sar)} = <b>{money(milestone.invoice.total_sar)}</b></span>
                      {milestone.invoice.status === 'paid'
                        ? <span>{n('سُددت', 'Paid')} {formatDate(milestone.invoice.paid_at)}{milestone.invoice.payment_reference ? ` · ${milestone.invoice.payment_reference}` : ''}</span>
                        : <span>{n('تستحق', 'Due')} {formatDate(milestone.invoice.due_at)}</span>}
                      <button className="btn secondary" type="button" onClick={async () => setInvoiceView(await get(`/api/invoices/${milestone.invoice.id}`))}>{n('عرض الفاتورة', 'View invoice')}</button>
                    </div>
                  )}
                  <div className="row" style={{ flexWrap: 'wrap', marginTop: 8 }}>
                    {data.status === 'draft' && can.manage && <button className="btn secondary" onClick={() => run(() => del(`/api/contracts/${id}/milestones/${milestone.id}`))}>{n('حذف', 'Delete')}</button>}
                    {data.status === 'active' && can.deliver && ['pending', 'returned'].includes(milestone.status) && (
                      <button className="btn" onClick={() => { setForm({ milestoneId: milestone.id, note: '' }); setDialog('submit'); }}>{n('تسليم المعلم', 'Deliver milestone')}</button>
                    )}
                    {milestone.status === 'submitted' && can.manage && (
                      <>
                        <button className="btn" onClick={() => { setForm({ milestoneId: milestone.id, evidence_id: milestone.evidence_id || data.evidence?.[0]?.id || '' }); setDialog('accept'); }}>{n('قبول المعلم', 'Accept milestone')}</button>
                        <button className="btn secondary" onClick={() => { setForm({ milestoneId: milestone.id, reason: '' }); setDialog('reject'); }}>{n('إعادة للتصحيح', 'Return for correction')}</button>
                      </>
                    )}
                    {milestone.status === 'accepted' && can.deliver && (
                      <button className="btn" onClick={() => { setForm({ milestoneId: milestone.id, tax_invoice_number: '', vat_registered: true, due_days: 30 }); setDialog('invoice'); }}>{n('إصدار فاتورة المعلم', 'Issue milestone invoice')}</button>
                    )}
                    {milestone.status === 'invoiced' && milestone.invoice?.status === 'issued' && can.pay && (
                      <button className="btn" onClick={() => { setForm({ invoiceId: milestone.invoice.id, paid_at: formatDate(new Date().toISOString()), payment_reference: '' }); setDialog('pay'); }}>{n('تسجيل السداد', 'Record payment')}</button>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      {data.status !== 'draft' && (
        <div className="card" style={{ marginTop: 16 }}>
          <div className="between" style={{ marginBottom: 12 }}>
            <div>
              <h3>{n('الاعتراضات', 'Disputes')}</h3>
              <p className="muted small">{n('يُرد على الاعتراض بين الطرفين ثم يُصعَّد للمنصة عند الحاجة. قرار المنصة يُسجل في سجل المزوّد ولا يحرّك أي مبلغ.', 'A dispute between the parties is answered, then escalated to the platform if needed. The platform decision is recorded in the provider track record and moves no money.')}</p>
            </div>
            {can.side && <button className="btn secondary" onClick={() => { setForm({ subject: 'other', statement: '' }); setDialog('dispute'); }}>{n('رفع اعتراض', 'Raise a dispute')}</button>}
          </div>
          {!(data.disputes || []).length ? <p className="muted">{n('لا توجد اعتراضات على هذا العقد.', 'No disputes on this contract.')}</p> : data.disputes.map((dispute) => (
            <div className="contract-dispute" key={dispute.id}>
              <div className="between">
                <b>{dispute.subject} · {dispute.raised_by === 'provider' ? n('المزوّد', 'provider') : n('العميل', 'customer')}</b>
                <Status value={dispute.status} />
              </div>
              <p>{dispute.statement}</p>
              {dispute.response && <p className="muted">{n('الرد', 'Response')}: {dispute.response}</p>}
              {dispute.status === 'resolved' && <p><b>{dispute.outcome}</b>{dispute.decision ? ` — ${dispute.decision}` : ''}</p>}
              {can.side && dispute.status !== 'resolved' && (
                <div className="row" style={{ flexWrap: 'wrap' }}>
                  {dispute.raised_by !== can.side && dispute.status === 'open' && <button className="btn" onClick={() => { setForm({ disputeId: dispute.id, response: '' }); setDialog('respond'); }}>{n('الرد', 'Respond')}</button>}
                  {dispute.can_escalate && <button className="btn secondary" onClick={() => run(() => post(`/api/disputes/${dispute.id}/escalate`))}>{n('التصعيد إلى المنصة', 'Escalate to the platform')}</button>}
                  {dispute.raised_by === can.side && <button className="btn secondary" onClick={() => { setForm({ disputeId: dispute.id, decision: '' }); setDialog('withdraw'); }}>{n('سحب', 'Withdraw')}</button>}
                </div>
              )}
              {can.platform && dispute.status === 'escalated' && (
                <button className="btn" onClick={() => { setForm({ disputeId: dispute.id, outcome: 'settled', decision: '' }); setDialog('resolve'); }}>{n('تسجيل القرار', 'Record decision')}</button>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="card" style={{ marginTop: 16 }}>
        <h3>{n('الاتفاقية والتواقيع', 'Agreement and signatures')}</h3>
        <p>{data.agreement_text || n('لا يوجد نص اتفاقية.', 'No agreement text yet.')}</p>
        <div className="signature-preview">
          <div>
            <span className="muted small">{n('توقيع الجهة', 'Organisation signature')}</span>
            <b>{data.org_signature_name || '—'}</b>
            {data.org_signature_data ? <img src={data.org_signature_data} alt="" /> : <p className="muted small">{n('لم يُحفظ توقيع الجهة عند التسجيل.', 'No organisation signature was saved at registration.')}</p>}
          </div>
          <div>
            <span className="muted small">{n('توقيع المزوّد', 'Provider signature')}</span>
            <b>{data.provider_signature_name || '—'}</b>
            {data.provider_signature_data ? <img src={data.provider_signature_data} alt="" /> : <p className="muted small">{n('يوقّع المزوّد عند الموافقة على الاتفاقية.', 'The provider signs when accepting the agreement.')}</p>}
          </div>
        </div>
      </div>

      {data.project && !can.isProvider && (
        <p className="muted" style={{ marginTop: 16 }}>
          {n('المشروع', 'Project')}: <Link to={mode === 'admin' ? `/admin/projects/${data.project.id}` : `/app/projects/${data.project.id}`}>{n(data.project.name_ar, data.project.name_en)}</Link>
        </p>
      )}

      {dialog === 'sign' && (
        <Modal title={n('توقيع الاتفاقية', 'Sign the agreement')} onClose={() => setDialog(null)}>
          <form onSubmit={(e) => {
            e.preventDefault();
            if (!String(form.signature_name || '').trim() || !form.signature_data) return toast(n('يلزم التوقيع قبل الموافقة.', 'A signature is required before acceptance.'), 'err');
            run(() => post(`/api/contracts/${id}/accept`, { signature_name: form.signature_name, signature_data: form.signature_data }));
          }}>
            <Field label={`${n('اسم الموقّع', 'Signer name')} *`}><input required value={form.signature_name || ''} onChange={(e) => setForm({ ...form, signature_name: e.target.value })} /></Field>
            <SignaturePad value={form.signature_data} onChange={(signature_data) => setForm({ ...form, signature_data })} />
            <button className="btn">{n('الموافقة على العقد', 'Accept contract')}</button>
          </form>
        </Modal>
      )}
      {dialog === 'milestone' && (
        <Modal title={n('إضافة معلم', 'Add milestone')} onClose={() => setDialog(null)}>
          <form onSubmit={(e) => { e.preventDefault(); run(() => post(`/api/contracts/${id}/milestones`, form)); }}>
            <Field label={n('المعلم', 'Milestone')}><input required value={form.title || ''} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
            <Field label={n('قيمة العقد', 'Amount')}><input required type="number" min="0" value={form.amount || ''} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></Field>
            <Field label={n('تاريخ الاستحقاق', 'Due date')}><input type="date" value={form.due_date || ''} onChange={(e) => setForm({ ...form, due_date: e.target.value })} /></Field>
            <Field label={n('إثبات القبول', 'Acceptance proof')}>
              <select value={form.criterion || 'evidence'} onChange={(e) => setForm({ ...form, criterion: e.target.value })}>
                <option value="evidence">{criterionLabel('evidence', n)}</option>
                <option value="indicator">{criterionLabel('indicator', n)}</option>
                <option value="planting">{criterionLabel('planting', n)}</option>
              </select>
            </Field>
            {form.criterion === 'indicator' && (
              <Field label={n('المؤشر', 'Indicator')}>
                <select value={form.project_indicator_id || ''} onChange={(e) => setForm({ ...form, project_indicator_id: e.target.value })}>
                  <option value="">—</option>
                  {(data.indicators || []).map((row) => <option key={row.id} value={row.id}>{row.code} · {n(row.name_ar, row.name_en)}</option>)}
                </select>
              </Field>
            )}
            {form.criterion !== 'evidence' && <Field label={n('المستهدف', 'Target')}><input type="number" value={form.target_value || ''} onChange={(e) => setForm({ ...form, target_value: e.target.value })} /></Field>}
            <button className="btn">{n('إضافة معلم', 'Add milestone')}</button>
          </form>
        </Modal>
      )}

      {dialog === 'submit' && (
        <Modal title={n('تسليم المعلم', 'Deliver milestone')} onClose={() => setDialog(null)}>
          <form onSubmit={(e) => { e.preventDefault(); run(() => post(`/api/contracts/${id}/milestones/${form.milestoneId}/submit`, { note: form.note })); }}>
            <Field label={n('ما الذي سُلّم', 'What was delivered')}><textarea required value={form.note || ''} onChange={(e) => setForm({ ...form, note: e.target.value })} /></Field>
            <p className="muted small">{n('يُقبل المعلم فقط إن أثبتت بيانات المنصة معيار قبوله.', 'The milestone is accepted only if platform data proves its criterion.')}</p>
            <button className="btn">{n('تسليم المعلم', 'Deliver milestone')}</button>
          </form>
        </Modal>
      )}

      {dialog === 'accept' && (
        <Modal title={n('قبول المعلم', 'Accept milestone')} onClose={() => setDialog(null)}>
          <form onSubmit={(e) => { e.preventDefault(); run(() => post(`/api/contracts/${id}/milestones/${form.milestoneId}/accept`, { evidence_id: form.evidence_id || null })); }}>
            <Field label={n('الدليل', 'Evidence')}>
              <select value={form.evidence_id || ''} onChange={(e) => setForm({ ...form, evidence_id: e.target.value })}>
                <option value="">—</option>
                {(data.evidence || []).map((row) => <option key={row.id} value={row.id}>{row.title}</option>)}
              </select>
            </Field>
            <button className="btn">{n('قبول المعلم', 'Accept milestone')}</button>
          </form>
        </Modal>
      )}

      {dialog === 'reject' && (
        <Modal title={n('إعادة للتصحيح', 'Return for correction')} onClose={() => setDialog(null)}>
          <form onSubmit={(e) => { e.preventDefault(); run(() => post(`/api/contracts/${id}/milestones/${form.milestoneId}/reject`, { reason: form.reason })); }}>
            <Field label={n('سبب الإعادة', 'Reason')}><textarea required value={form.reason || ''} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></Field>
            <button className="btn">{n('إعادة للتصحيح', 'Return for correction')}</button>
          </form>
        </Modal>
      )}

      {invoiceView && (
        <Modal title={invoiceView.number || n('عرض الفاتورة', 'View invoice')} onClose={() => setInvoiceView(null)} wide>
          <InvoiceDocument invoice={invoiceView} />
        </Modal>
      )}

      {dialog === 'invoice' && (
        <Modal title={n('إصدار فاتورة المعلم', 'Issue milestone invoice')} onClose={() => setDialog(null)}>
          <form onSubmit={(e) => { e.preventDefault(); run(() => post(`/api/contracts/${id}/milestones/${form.milestoneId}/invoice`, form)); }}>
            <Field label={n('رقم الفاتورة الضريبية من نظامكم', 'Tax invoice number from your system')}><input required value={form.tax_invoice_number || ''} onChange={(e) => setForm({ ...form, tax_invoice_number: e.target.value })} /></Field>
            <label className="consent"><input type="checkbox" checked={form.vat_registered !== false} onChange={(e) => setForm({ ...form, vat_registered: e.target.checked })} /> {n('مسجلون في ضريبة القيمة المضافة (15%)', 'VAT registered (15%)')}</label>
            <Field label={n('مهلة السداد بالأيام', 'Payment term (days)')}><input type="number" min="0" value={form.due_days ?? 30} onChange={(e) => setForm({ ...form, due_days: e.target.value })} /></Field>
            <button className="btn">{n('إصدار فاتورة المعلم', 'Issue milestone invoice')}</button>
          </form>
        </Modal>
      )}

      {dialog === 'pay' && (
        <Modal title={n('تسجيل السداد', 'Record payment')} onClose={() => setDialog(null)}>
          <form onSubmit={(e) => { e.preventDefault(); run(() => post(`/api/contracts/${id}/invoices/${form.invoiceId}/pay`, form)); }}>
            <Field label={n('تاريخ السداد', 'Payment date')}><input required type="date" value={form.paid_at || ''} onChange={(e) => setForm({ ...form, paid_at: e.target.value })} /></Field>
            <Field label={n('مرجع التحويل', 'Transfer reference')}><input required value={form.payment_reference || ''} onChange={(e) => setForm({ ...form, payment_reference: e.target.value })} /></Field>
            <button className="btn">{n('تسجيل السداد', 'Record payment')}</button>
          </form>
        </Modal>
      )}

      {dialog === 'terminate' && (
        <Modal title={n('إنهاء العقد', 'Terminate contract')} onClose={() => setDialog(null)}>
          <form onSubmit={(e) => { e.preventDefault(); run(() => post(`/api/contracts/${id}/terminate`, form)); }}>
            <Field label={n('سبب الإنهاء', 'Reason for termination')}>
              <select value={form.category || 'mutual'} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {can.side !== 'provider' && <option value="provider_performance">{n('تقصير المزوّد في التنفيذ', 'Provider under-performance')}</option>}
                {can.side !== 'customer' && <option value="customer_nonpayment">{n('عدم سداد العميل', 'Customer non-payment')}</option>}
                <option value="mutual">{n('باتفاق الطرفين', 'Mutual agreement')}</option>
                <option value="force_majeure">{n('قوة قاهرة', 'Force majeure')}</option>
              </select>
            </Field>
            <Field label={n('تفاصيل الإنهاء', 'Termination details')}><textarea required value={form.reason || ''} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></Field>
            <button className="btn">{n('إنهاء العقد', 'Terminate contract')}</button>
          </form>
        </Modal>
      )}

      {dialog === 'dispute' && (
        <Modal title={n('رفع اعتراض', 'Raise a dispute')} onClose={() => setDialog(null)}>
          <form onSubmit={(e) => { e.preventDefault(); run(() => post(`/api/contracts/${id}/disputes`, form)); }}>
            <Field label={n('الموضوع', 'Subject')}>
              <select value={form.subject || 'other'} onChange={(e) => setForm({ ...form, subject: e.target.value })}>
                {can.isProvider && rejected.length > 0 && <option value="milestone_rejection">{n('رفض معلم', 'Milestone rejection')}</option>}
                {data.status === 'terminated' && <option value="termination">{n('الإنهاء', 'Termination')}</option>}
                <option value="payment">{n('السداد', 'Payment')}</option>
                <option value="other">{n('أخرى', 'Other')}</option>
              </select>
            </Field>
            {form.subject === 'milestone_rejection' && (
              <Field label={n('المعلم', 'Milestone')}>
                <select value={form.milestone_id || ''} onChange={(e) => setForm({ ...form, milestone_id: e.target.value })}>
                  <option value="">—</option>
                  {rejected.map((row) => <option key={row.id} value={row.id}>{row.title_ar}</option>)}
                </select>
              </Field>
            )}
            <Field label={n('البيان', 'Statement')}><textarea required minLength={20} value={form.statement || ''} onChange={(e) => setForm({ ...form, statement: e.target.value })} /></Field>
            <button className="btn">{n('رفع اعتراض', 'Raise a dispute')}</button>
          </form>
        </Modal>
      )}

      {dialog === 'respond' && (
        <Modal title={n('الرد', 'Respond')} onClose={() => setDialog(null)}>
          <form onSubmit={(e) => { e.preventDefault(); run(() => post(`/api/disputes/${form.disputeId}/respond`, { response: form.response })); }}>
            <Field label={n('الرد', 'Response')}><textarea required value={form.response || ''} onChange={(e) => setForm({ ...form, response: e.target.value })} /></Field>
            <button className="btn">{n('الرد', 'Respond')}</button>
          </form>
        </Modal>
      )}

      {dialog === 'withdraw' && (
        <Modal title={n('سحب', 'Withdraw')} onClose={() => setDialog(null)}>
          <form onSubmit={(e) => { e.preventDefault(); run(() => post(`/api/disputes/${form.disputeId}/withdraw`, { decision: form.decision })); }}>
            <Field label={n('ما الذي تم الاتفاق عليه؟', 'What was agreed?')}><textarea required value={form.decision || ''} onChange={(e) => setForm({ ...form, decision: e.target.value })} /></Field>
            <button className="btn">{n('سحب', 'Withdraw')}</button>
          </form>
        </Modal>
      )}

      {dialog === 'resolve' && (
        <Modal title={n('تسجيل القرار', 'Record decision')} onClose={() => setDialog(null)}>
          <form onSubmit={(e) => { e.preventDefault(); run(() => post(`/api/disputes/${form.disputeId}/resolve`, form)); }}>
            <Field label={n('النتيجة', 'Outcome')}>
              <select value={form.outcome || 'settled'} onChange={(e) => setForm({ ...form, outcome: e.target.value })}>
                <option value="for_provider">{n('لصالح المزوّد', 'For the provider')}</option>
                <option value="for_customer">{n('لصالح العميل', 'For the customer')}</option>
                <option value="settled">{n('تسوية بين الطرفين', 'Settled between the parties')}</option>
              </select>
            </Field>
            <Field label={n('الأسباب', 'Reasons')}><textarea required value={form.decision || ''} onChange={(e) => setForm({ ...form, decision: e.target.value })} /></Field>
            <button className="btn">{n('تسجيل القرار', 'Record decision')}</button>
          </form>
        </Modal>
      )}
    </>
  );
}
