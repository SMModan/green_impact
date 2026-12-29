import { useI18n } from './i18n.jsx';
import { Status, money } from './ui.jsx';

function day(value) {
  return value ? String(value).slice(0, 10) : '—';
}

function partyLines(party, n) {
  if (!party) return [];
  return [
    n(party.name_ar, party.name_en),
    party.cr_number ? `${n('السجل التجاري', 'CR')}: ${party.cr_number}` : '',
    party.vat_number ? `${n('الرقم الضريبي', 'VAT no.')}: ${party.vat_number}` : '',
    party.city || '',
    party.email || '',
    party.phone || ''
  ].filter(Boolean);
}

export default function InvoiceDocument({ invoice, actions }) {
  const { n, t } = useI18n();
  if (!invoice) return null;
  const seller = invoice.seller || invoice.provider || {};
  const buyer = invoice.buyer || invoice.organization || {};
  const line = invoice.lines?.[0] || {};
  return (
    <div className="invoice-sheet" id="invoice-print">
      <div className="invoice-sheet-head">
        <div className="invoice-brand">
          {seller.logo_path ? <img src={seller.logo_path} alt="" /> : <div className="invoice-logo-fallback">{(seller.name_en || seller.name_ar || 'GI').slice(0, 2)}</div>}
          <div>
            <div className="invoice-kicker">{t('taxInvoice')}</div>
            <h2>{n(seller.name_ar, seller.name_en) || t('provider')}</h2>
            <p className="muted small">{partyLines(seller, n).slice(1).join(' · ')}</p>
          </div>
        </div>
        <div className="invoice-meta">
          <Status value={invoice.status} />
          <b>{invoice.number}</b>
          <span>{t('taxInvoiceNumber')}: {invoice.tax_invoice_number || '—'}</span>
          <span>{t('issuedOn')}: {day(invoice.issued_at || invoice.issued_on)}</span>
          <span>{t('dueOn')}: {day(invoice.due_at || invoice.due_on)}</span>
        </div>
      </div>

      <div className="invoice-parties">
        <div>
          <div className="invoice-kicker">{t('seller')}</div>
          {partyLines(seller, n).map((lineText) => <div key={lineText}>{lineText}</div>)}
        </div>
        <div>
          <div className="invoice-kicker">{t('billTo')}</div>
          {partyLines(buyer, n).map((lineText) => <div key={lineText}>{lineText}</div>)}
        </div>
        <div>
          <div className="invoice-kicker">{t('serviceNature')}</div>
          <div>{n(invoice.nature_ar, invoice.nature_en) || '—'}</div>
          <div className="muted small">{t(invoice.kind) === invoice.kind ? invoice.kind : t(invoice.kind)}</div>
          {invoice.project && <div className="muted small">{invoice.project.code} · {n(invoice.project.name_ar, invoice.project.name_en)}</div>}
          {invoice.contract && <div className="muted small">{invoice.contract.contract_number || invoice.contract.title}</div>}
        </div>
      </div>

      <table className="invoice-lines">
        <thead>
          <tr>
            <th>{t('description')}</th>
            <th>{t('serviceNature')}</th>
            <th>{t('quantity')}</th>
            <th>{t('amount')}</th>
            <th>{t('vat')}</th>
            <th>{t('total')}</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <b>{n(line.description_ar, line.description_en) || invoice.description || '—'}</b>
              {invoice.description && invoice.description !== n(line.description_ar, line.description_en) && <div className="muted small">{invoice.description}</div>}
              {invoice.milestone && <div className="muted small">{t('milestones')}: {n(invoice.milestone.title_ar, invoice.milestone.title_en)}</div>}
              {invoice.service && <div className="muted small">{t('services')}: {n(invoice.service.name_ar, invoice.service.name_en)}</div>}
            </td>
            <td>{n(line.nature_ar, line.nature_en) || n(invoice.nature_ar, invoice.nature_en) || '—'}</td>
            <td>{line.quantity || 1}</td>
            <td>{money(invoice.amount_sar)}</td>
            <td>{money(invoice.vat_sar)}</td>
            <td><b>{money(invoice.total_sar)}</b></td>
          </tr>
        </tbody>
      </table>

      <div className="invoice-totals">
        <div><span>{t('subtotal')}</span><b>{money(invoice.amount_sar)}</b></div>
        <div><span>{t('vat')} 15%</span><b>{money(invoice.vat_sar)}</b></div>
        <div className="invoice-grand"><span>{t('totalDue')}</span><b>{money(invoice.total_sar)}</b></div>
      </div>

      {(invoice.review_comment || invoice.rejection_reason || invoice.expected_amount_sar != null) && (
        <div className="invoice-paybox">
          <div>
            <div className="invoice-kicker">{t('invoiceComment')}</div>
            {invoice.expected_amount_sar != null && <div>{t('expectedAmount')}: {money(invoice.expected_amount_sar)}</div>}
            <div>{invoice.rejection_reason || invoice.review_comment}</div>
          </div>
        </div>
      )}

      <div className="invoice-paybox">
        <div>
          <div className="invoice-kicker">{t('payments')}</div>
          <div>{t('status')}: {invoice.status}</div>
          <div>{t('paymentReference')}: {invoice.payment_reference || invoice.payment_ref || '—'}</div>
          <div>{t('paidOn')}: {day(invoice.paid_at || invoice.paid_on)}</div>
        </div>
        <div className="invoice-actions">
          <button type="button" className="btn secondary" onClick={() => window.print()}>{t('printInvoice')}</button>
          {actions}
        </div>
      </div>
    </div>
  );
}
