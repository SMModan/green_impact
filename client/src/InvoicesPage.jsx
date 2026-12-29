import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { del, get, patch, post } from './api';
import { useAuth } from './auth.jsx';
import { useI18n } from './i18n.jsx';
import InvoiceDocument from './InvoiceDocument.jsx';
import { DirectoryView, Field, Head, Modal, Status, money, useLoad, useToast } from './ui.jsx';

function totalOf(inv) {
  return Number(inv.total_sar ?? (Number(inv.amount_sar || 0) + Number(inv.vat_sar || 0)));
}

const emptyForm = {
  kind: 'service',
  contract_id: '',
  milestone_id: '',
  service_id: '',
  nature: '',
  description: '',
  amount_sar: '',
  tax_invoice_number: '',
  vat_registered: true,
  due_days: 30
};

export default function InvoicesPage({ mode = 'org', embedded = false, financeFilters = null }) {
  const { n, t } = useI18n();
  const { user } = useAuth();
  const toast = useToast();
  const admin = mode === 'admin' || user?.role === 'super_admin';
  const provider = mode === 'provider' || user?.role === 'provider';
  const canPay = user?.role === 'org_admin' || user?.role === 'super_admin';
  const canReview = ['org_admin', 'org_member', 'super_admin'].includes(user?.role);
  const { data, reload, loading } = useLoad(() => get('/api/invoices'), []);
  const options = useLoad(() => (provider ? get('/api/invoices/options') : Promise.resolve(null)), [provider]);
  const [filter, setFilter] = useState('all');
  const [detail, setDetail] = useState(null);
  const [payForm, setPayForm] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [review, setReview] = useState(null);
  const [chat, setChat] = useState('');
  const [updateForm, setUpdateForm] = useState(null);
  const rows = data || [];
  const visible = useMemo(() => rows.filter((inv) => filter === 'all' || inv.status === filter), [rows, filter]);
  const pendingRows = rows.filter((inv) => ['issued', 'overdue', 'returned'].includes(inv.status));
  const outstanding = pendingRows.reduce((sum, inv) => sum + totalOf(inv), 0);
  const paid = rows.filter((inv) => inv.status === 'paid').reduce((sum, inv) => sum + totalOf(inv), 0);
  const contracts = options.data?.contracts || [];
  const selected = contracts.find((row) => row.id === form.contract_id) || null;
  const billable = (selected?.milestones || []).filter((row) => row.billable);
  const invoiceContracts = contracts.filter((row) => ['offered', 'active'].includes(row.status));

  useEffect(() => {
    if (!adding || form.contract_id || !invoiceContracts[0]) return;
    const contract = invoiceContracts[0];
    const firstBillable = (contract.milestones || []).find((row) => row.billable);
    setForm((prev) => ({
      ...prev,
      kind: firstBillable ? 'milestone' : 'service',
      contract_id: contract.id,
      milestone_id: firstBillable?.id || '',
      nature: n(contract.nature_ar, contract.nature_en),
      description: firstBillable ? n(firstBillable.title_ar, firstBillable.title_en) : (contract.title || ''),
      amount_sar: firstBillable?.amount_sar || contract.value_sar || ''
    }));
  }, [adding, form.contract_id, invoiceContracts, n]);

  async function openInvoice(inv) {
    const full = await get(`/api/invoices/${inv.id}`);
    setDetail(full);
    setChat('');
    setUpdateForm(['returned', 'rejected'].includes(full.status) ? {
      amount_sar: full.expected_amount_sar || full.amount_sar,
      tax_invoice_number: full.tax_invoice_number || '',
      description: full.description || '',
      nature: n(full.nature_ar, full.nature_en) || '',
      comment: ''
    } : null);
  }

  async function payInvoice(e) {
    e.preventDefault();
    try {
      if (admin) await patch(`/api/admin/invoices/${payForm.id}`, { status: 'paid', payment_reference: payForm.payment_reference });
      else await post(`/api/invoices/${payForm.id}/pay`, { payment_reference: payForm.payment_reference, paid_at: payForm.paid_at });
      toast(t('toastInvoicePaid'));
      setPayForm(null);
      setDetail(null);
      reload();
    } catch (err) { toast(err.message, 'err'); }
  }

  function chooseContract(contractId) {
    const contract = contracts.find((row) => row.id === contractId);
    const firstBillable = (contract?.milestones || []).find((row) => row.billable);
    setForm({
      ...form,
      contract_id: contractId,
      milestone_id: firstBillable?.id || '',
      nature: n(contract?.nature_ar, contract?.nature_en) || form.nature,
      description: firstBillable ? n(firstBillable.title_ar, firstBillable.title_en) : (contract?.title || ''),
      amount_sar: firstBillable ? firstBillable.amount_sar : form.amount_sar,
      kind: firstBillable ? 'milestone' : 'service'
    });
  }

  function fillSampleInvoice() {
    const contract = invoiceContracts.find((row) => row.id === form.contract_id) || invoiceContracts[0];
    if (!contract) return;
    const firstBillable = (contract.milestones || []).find((row) => row.billable);
    const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    setForm({
      kind: firstBillable ? 'milestone' : 'service',
      contract_id: contract.id,
      milestone_id: firstBillable?.id || '',
      service_id: '',
      nature: n(contract.nature_ar, contract.nature_en) || n('التشجير والغطاء النباتي', 'Afforestation and vegetation'),
      description: firstBillable
        ? (firstBillable.description || n(firstBillable.title_ar, firstBillable.title_en))
        : (contract.title || n('خدمات التشجير والري حسب نطاق العقد.', 'Planting and irrigation services as awarded.')),
      amount_sar: firstBillable?.amount_sar || contract.value_sar || 1000,
      tax_invoice_number: `TAX-${stamp}-${String(Math.floor(Math.random() * 900) + 100)}`,
      vat_registered: true,
      due_days: 30
    });
  }

  async function createInvoice(e) {
    e.preventDefault();
    try {
      const created = await post('/api/invoices', {
        ...form,
        nature_ar: form.nature,
        nature_en: form.nature
      });
      toast(t('toastInvoiceCreated'));
      setAdding(false);
      setForm(emptyForm);
      reload();
      options.reload();
      setDetail(created);
    } catch (err) { toast(err.message, 'err'); }
  }

  const blockers = options.data?.blockers || [];

  return (
    <>
      {!embedded && (
        <Head
          title={t('invoices')}
          hint={t('invoiceBoardHint')}
          action={provider ? <button className="btn" type="button" onClick={() => { setForm(emptyForm); setAdding(true); }}>{t('addInvoice')}</button> : null}
        />
      )}
      {embedded && <p className="muted" style={{ marginBottom: 12 }}>{t('invoiceBoardHint')}</p>}
      <div className="cc-grid" style={{ marginBottom: 16 }}>
        <div className="cc-card"><div className="muted">{t('invoices')}</div><b>{rows.length}</b></div>
        <div className="cc-card"><div className="muted">{t('pendingAmount')}</div><b>{money(outstanding)}</b><small className="muted">{pendingRows.length} {t('invoices')}</small></div>
        <div className="cc-card"><div className="muted">{t('paid')}</div><b>{money(paid)}</b></div>
      </div>
      <div className="task-board-filters">
        {['all', 'issued', 'returned', 'rejected', 'overdue', 'paid'].map((key) => (
          <button key={key} type="button" className={filter === key ? 'active' : ''} onClick={() => setFilter(key)}>
            {key === 'all' ? t('all') : t(key)}
          </button>
        ))}
      </div>
      <DirectoryView
        storageKey={`gi_invoice_view_${mode}`}
        loading={loading}
        rows={visible}
        emptyText={provider ? t('noInvoicesYet') : t('empty')}
        onRowClick={openInvoice}
        columns={[
          { key: 'number', label: t('number') },
          { key: 'party', label: provider ? t('organisation') : t('provider'), render: (inv) => provider ? n(inv.org_name_ar, inv.org_name_en) : (n(inv.provider_name_ar, inv.provider_name_en) || n(inv.seller?.name_ar, inv.seller?.name_en) || '—') },
          { key: 'nature', label: t('serviceNature'), render: (inv) => n(inv.nature_ar, inv.nature_en) || '—' },
          { key: 'kind', label: t('kind'), render: (inv) => t(inv.kind) === inv.kind ? inv.kind : t(inv.kind) },
          { key: 'amount', label: t('amount'), render: (inv) => money(totalOf(inv)) },
          { key: 'due', label: t('dueOn'), render: (inv) => inv.due_on || String(inv.due_at || '').slice(0, 10) || '—' },
          { key: 'status', label: t('status'), render: (inv) => <Status value={inv.status} /> },
          { key: 'actions', label: t('actions'), render: (inv) => (
            <div className="admin-actions">
              <button className="btn secondary" type="button" onClick={(e) => { e.stopPropagation(); openInvoice(inv); }}>{t('viewInvoice')}</button>
              {canPay && ['issued', 'overdue'].includes(inv.status) && (
                <button className="btn" type="button" onClick={(e) => { e.stopPropagation(); setPayForm({ id: inv.id, payment_reference: inv.number, paid_at: new Date().toISOString().slice(0, 10) }); }}>{t('pay')}</button>
              )}
              {canReview && ['issued', 'overdue', 'returned'].includes(inv.status) && (
                <button className="btn secondary" type="button" onClick={(e) => { e.stopPropagation(); setReview({ id: inv.id, action: 'return', comment: '' }); }}>{t('requestCorrection')}</button>
              )}
              {canReview && inv.status !== 'paid' && inv.status !== 'rejected' && (
                <button className="btn danger" type="button" onClick={(e) => { e.stopPropagation(); setReview({ id: inv.id, action: 'reject', comment: '' }); }}>{t('rejectInvoice')}</button>
              )}
              {admin && <button className="btn danger" type="button" onClick={(e) => { e.stopPropagation(); setRemoving(inv); }}>{t('delete')}</button>}
            </div>
          ) }
        ]}
      />
      {detail && (
        <Modal title={detail.number || t('viewInvoice')} onClose={() => setDetail(null)} wide>
          <InvoiceDocument
            invoice={detail}
            actions={(
              <>
                {canPay && ['issued', 'overdue'].includes(detail.status) && (
                  <button className="btn" type="button" onClick={() => setPayForm({ id: detail.id, payment_reference: detail.number, paid_at: new Date().toISOString().slice(0, 10) })}>{t('pay')}</button>
                )}
                {canReview && ['issued', 'overdue', 'returned'].includes(detail.status) && (
                  <button className="btn secondary" type="button" onClick={() => setReview({ id: detail.id, action: 'return', comment: '' })}>{t('requestCorrection')}</button>
                )}
                {canReview && detail.status !== 'paid' && detail.status !== 'rejected' && (
                  <button className="btn danger" type="button" onClick={() => setReview({ id: detail.id, action: 'reject', comment: '' })}>{t('rejectInvoice')}</button>
                )}
              </>
            )}
          />
          {provider && ['returned', 'rejected'].includes(detail.status) && updateForm && (
            <form className="grid" style={{ marginTop: 16 }} onSubmit={async (e) => {
              e.preventDefault();
              try {
                const updated = await patch(`/api/invoices/${detail.id}`, { ...updateForm, nature_ar: updateForm.nature, nature_en: updateForm.nature, vat_registered: true });
                toast(t('toastInvoiceUpdated'));
                setDetail(updated);
                setUpdateForm(null);
                reload();
              } catch (err) { toast(err.message, 'err'); }
            }}>
              <h3>{t('updateInvoice')}</h3>
              <Field label={t('amount')}><input required type="number" min="0.01" step="0.01" value={updateForm.amount_sar} onChange={(e) => setUpdateForm({ ...updateForm, amount_sar: e.target.value })} /></Field>
              <Field label={t('taxInvoiceNumber')}><input required value={updateForm.tax_invoice_number} onChange={(e) => setUpdateForm({ ...updateForm, tax_invoice_number: e.target.value })} /></Field>
              <Field label={t('serviceNature')}><input value={updateForm.nature} onChange={(e) => setUpdateForm({ ...updateForm, nature: e.target.value })} /></Field>
              <Field label={t('description')}><textarea value={updateForm.description} onChange={(e) => setUpdateForm({ ...updateForm, description: e.target.value })} /></Field>
              <Field label={t('invoiceComment')}><textarea value={updateForm.comment} onChange={(e) => setUpdateForm({ ...updateForm, comment: e.target.value })} /></Field>
              <button className="btn">{t('updateInvoice')}</button>
            </form>
          )}
          <div className="org-chat" style={{ marginTop: 16 }}>
            <div className="invoice-kicker">{t('invoiceChat')}</div>
            <div className="org-chat-thread">
              {(detail.messages || []).length ? detail.messages.map((msg) => (
                <article key={msg.id} className={`org-chat-msg ${msg.sender_role === 'org' ? 'org' : 'admin'}`}>
                  <header>
                    <b>{msg.sender_role === 'provider' ? t('provider') : msg.sender_role === 'admin' ? t('platformAdmin') : t('organisation')}</b>
                    <span>{String(msg.created_at || '').slice(0, 16).replace('T', ' ')}</span>
                  </header>
                  <p>{msg.body}</p>
                </article>
              )) : <p className="muted">{t('invoiceChat')}</p>}
            </div>
            {detail.status !== 'paid' && (
              <form className="org-chat-composer" onSubmit={async (e) => {
                e.preventDefault();
                if (!chat.trim()) return;
                try {
                  const updated = await post(`/api/invoices/${detail.id}/messages`, { body: chat.trim() });
                  toast(t('toastInvoiceMessageSent'));
                  setDetail(updated);
                  setChat('');
                  reload();
                } catch (err) { toast(err.message, 'err'); }
              }}>
                <textarea value={chat} onChange={(e) => setChat(e.target.value)} required />
                <button className="btn">{t('sendMessage')}</button>
              </form>
            )}
          </div>
        </Modal>
      )}
      {review && (
        <Modal title={review.action === 'reject' ? t('rejectInvoice') : t('requestCorrection')} onClose={() => setReview(null)}>
          <form className="grid" onSubmit={async (e) => {
            e.preventDefault();
            try {
              const path = review.action === 'reject' ? `/api/invoices/${review.id}/reject` : `/api/invoices/${review.id}/return`;
              const updated = await post(path, { comment: review.comment });
              toast(review.action === 'reject' ? t('toastInvoiceRejected') : t('toastInvoiceReturned'));
              setReview(null);
              setDetail(updated);
              reload();
            } catch (err) { toast(err.message, 'err'); }
          }}>
            <p className="muted">{t('invoiceReviewHint')}</p>
            <Field label={t('invoiceComment')}><textarea required value={review.comment} onChange={(e) => setReview({ ...review, comment: e.target.value })} /></Field>
            <button className={review.action === 'reject' ? 'btn danger' : 'btn'}>{review.action === 'reject' ? t('rejectInvoice') : t('requestCorrection')}</button>
          </form>
        </Modal>
      )}
      {payForm && (
        <Modal title={t('recordPayment')} onClose={() => setPayForm(null)}>
          <form className="grid" onSubmit={payInvoice}>
            <Field label={t('paymentReference')}><input required value={payForm.payment_reference} onChange={(e) => setPayForm({ ...payForm, payment_reference: e.target.value })} /></Field>
            <Field label={t('paidOn')}><input required type="date" value={payForm.paid_at} onChange={(e) => setPayForm({ ...payForm, paid_at: e.target.value })} /></Field>
            <button className="btn">{t('pay')}</button>
          </form>
        </Modal>
      )}
      {adding && (
        <Modal title={t('addInvoice')} onClose={() => setAdding(false)}>
          {options.loading ? (
            <p className="muted">{t('invoiceBoardHint')}</p>
          ) : !invoiceContracts.length ? (
            <div className="grid">
              <p>{t('invoiceNeedContract')}</p>
              {contracts.filter((row) => row.id).map((row) => (
                <Link key={row.id} className="btn" to={`/provider/contracts/${row.id}`}>{t('openContract')} {row.contract_number || row.title}</Link>
              ))}
            </div>
          ) : (
            <form className="grid" onSubmit={createInvoice}>
              <div className="row" style={{ justifyContent: 'flex-end' }}>
                <button type="button" className="btn secondary" onClick={fillSampleInvoice}>{t('fillSample')}</button>
              </div>
              <Field label={t('contracts')}>
                <select required value={form.contract_id} onChange={(e) => chooseContract(e.target.value)}>
                  <option value="">{t('contracts')}</option>
                  {invoiceContracts.map((contract) => (
                    <option key={contract.id} value={contract.id}>{contract.contract_number || contract.title} · {n(contract.organization?.name_ar, contract.organization?.name_en)}</option>
                  ))}
                </select>
              </Field>
              <Field label={t('kind')}>
                <select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value, milestone_id: e.target.value === 'milestone' ? (billable[0]?.id || '') : '' })}>
                  <option value="service">{t('service')}</option>
                  <option value="milestone" disabled={!billable.length}>{t('milestone')}</option>
                </select>
              </Field>
              {form.kind === 'milestone' && (
                <Field label={t('milestone')}>
                  <select required value={form.milestone_id} onChange={(e) => {
                    const milestone = billable.find((row) => row.id === e.target.value);
                    setForm({ ...form, milestone_id: e.target.value, amount_sar: milestone?.amount_sar || '', description: milestone ? n(milestone.title_ar, milestone.title_en) : form.description });
                  }}>
                    <option value="">{t('milestone')}</option>
                    {billable.map((milestone) => <option key={milestone.id} value={milestone.id}>{n(milestone.title_ar, milestone.title_en)} · {money(milestone.amount_sar)}</option>)}
                  </select>
                </Field>
              )}
              {form.kind === 'service' && (
                <>
                  <Field label={t('services')}>
                    <select value={form.service_id} onChange={(e) => {
                      const service = (options.data?.services || []).find((row) => row.id === e.target.value);
                      setForm({
                        ...form,
                        service_id: e.target.value,
                        description: service ? n(service.summary_ar, service.summary_en) || n(service.name_ar, service.name_en) : form.description,
                        amount_sar: service?.price_sar || form.amount_sar,
                        nature: service?.category || form.nature
                      });
                    }}>
                      <option value="">{t('services')}</option>
                      {(options.data?.services || []).map((service) => <option key={service.id} value={service.id}>{n(service.name_ar, service.name_en)}</option>)}
                    </select>
                  </Field>
                  <Field label={t('amount')}><input required type="number" min="0.01" step="0.01" value={form.amount_sar} onChange={(e) => setForm({ ...form, amount_sar: e.target.value })} /></Field>
                </>
              )}
              <Field label={t('serviceNature')}><input required value={form.nature} onChange={(e) => setForm({ ...form, nature: e.target.value })} /></Field>
              <Field label={t('description')}><textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
              <Field label={t('taxInvoiceNumber')}><input required value={form.tax_invoice_number} onChange={(e) => setForm({ ...form, tax_invoice_number: e.target.value })} /></Field>
              <Field label={t('dueDays')}><input type="number" min="0" value={form.due_days} onChange={(e) => setForm({ ...form, due_days: e.target.value })} /></Field>
              <label className="consent"><input type="checkbox" checked={form.vat_registered !== false} onChange={(e) => setForm({ ...form, vat_registered: e.target.checked })} /> {t('vatRegistered')}</label>
              {!billable.length && <p className="muted small">{t('invoiceNeedCompletedMilestone')}</p>}
              <button className="btn">{t('addInvoice')}</button>
            </form>
          )}
        </Modal>
      )}
      {removing && (
        <Modal title={t('delete')} onClose={() => setRemoving(null)}>
          <p>{t('delete')} {removing.number}?</p>
          <div className="row">
            <button className="btn secondary" type="button" onClick={() => setRemoving(null)}>{t('cancel')}</button>
            <button className="btn danger" type="button" onClick={async () => {
              await del(`/api/admin/invoices/${removing.id}`);
              toast(t('toastInvoiceDeleted'));
              setRemoving(null);
              reload();
            }}>{t('delete')}</button>
          </div>
        </Modal>
      )}
    </>
  );
}
