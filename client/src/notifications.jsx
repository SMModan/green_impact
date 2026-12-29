import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, X } from 'lucide-react';
import { get, post } from './api';
import { useI18n } from './i18n.jsx';
import { Empty, Head, Skeleton, Tip, useLoad } from './ui.jsx';

const TYPE_LABELS = {
  EVIDENCE_SUBMITTED: ['دليل بانتظار التوثيق', 'Evidence awaiting verification'],
  TENDER_CLOSED: ['أُغلق باب العروض', 'Tender bidding closed'],
  TENDER_INTEREST: ['اهتمام بمنافسة', 'Tender interest'],
  TENDER_UPDATE: ['تحديث منافسة', 'Tender update'],
  VOLUNTEER_HOURS: ['ساعات تطوع', 'Volunteer hours'],
  PROVIDER_REVIEW: ['مراجعة مزوّد', 'Provider review'],
  REGISTRATION: ['تسجيل جديد', 'New registration'],
  INBOX_ITEM: ['وارد جديد', 'New inbox item'],
  TASK_ASSIGNED: ['مهمة مسندة', 'Task assigned'],
  BID_SUBMITTED: ['عرض جديد', 'New bid'],
  TENDER_AWARDED: ['تمت الترسية', 'Tender awarded'],
  IMPACT_REPORT_APPROVED: ['تقرير أثر معتمد', 'Impact report approved'],
  GENERAL: ['إشعار', 'Notification']
};

const NOTICE_TEXT = {
  'طلب تسجيل جهة جديد': ['طلب تسجيل جهة جديد', 'New organisation registration request'],
  'New organisation registration request': ['طلب تسجيل جهة جديد', 'New organisation registration request'],
  'طلب تسجيل مزوّد جديد': ['طلب تسجيل مزوّد جديد', 'New service provider registration request'],
  'New service provider registration request': ['طلب تسجيل مزوّد جديد', 'New service provider registration request'],
  'اهتمام جديد بمنافسة': ['اهتمام جديد بمنافسة', 'New tender interest'],
  'New tender interest': ['اهتمام جديد بمنافسة', 'New tender interest'],
  'طلب عرض توضيحي جديد': ['طلب عرض توضيحي جديد', 'New walkthrough request'],
  'New walkthrough request': ['طلب عرض توضيحي جديد', 'New walkthrough request'],
  'رد جهة على طلب معلومات': ['رد جهة على طلب معلومات', 'Organisation replied to an information request'],
  'Organisation replied to an information request': ['رد جهة على طلب معلومات', 'Organisation replied to an information request'],
  'تم توثيق منشأتك': ['تم توثيق منشأتك', 'Your organisation has been verified'],
  'Your organisation has been verified': ['تم توثيق منشأتك', 'Your organisation has been verified'],
  'رُفض طلب التوثيق': ['رُفض طلب التوثيق', 'Verification request rejected'],
  'Verification request rejected': ['رُفض طلب التوثيق', 'Verification request rejected'],
  'رُفض ترخيص': ['رُفض ترخيص', 'Licence rejected'],
  'Licence rejected': ['رُفض ترخيص', 'Licence rejected'],
  'سُددت الفاتورة': ['سُددت الفاتورة', 'Invoice paid'],
  'Invoice paid': ['سُددت الفاتورة', 'Invoice paid'],
  'طلب اعتماد مشروع': ['طلب اعتماد مشروع', 'Project awaiting approval'],
  'Project awaiting approval': ['طلب اعتماد مشروع', 'Project awaiting approval'],
  'منافسة مطابقة لقطاعك': ['منافسة مطابقة لقطاعك', 'Tender matching your sector'],
  'Tender matching your sector': ['منافسة مطابقة لقطاعك', 'Tender matching your sector'],
  'دعوة خاصة لتقديم عرض': ['دعوة خاصة لتقديم عرض', 'Private invitation to submit a bid'],
  'Private invitation to submit a bid': ['دعوة خاصة لتقديم عرض', 'Private invitation to submit a bid'],
  'عرض جديد على منافسة': ['عرض جديد على منافسة', 'New bid on a tender'],
  'New bid on a tender': ['عرض جديد على منافسة', 'New bid on a tender'],
  'تم رفض العرض': ['تم رفض العرض', 'Bid declined'],
  'Bid declined': ['تم رفض العرض', 'Bid declined'],
  'رسالة من الجهة حول عرضك': ['رسالة من الجهة حول عرضك', 'Message from the organisation about your bid'],
  'Message from the organisation about your bid': ['رسالة من الجهة حول عرضك', 'Message from the organisation about your bid'],
  'رسالة من مزوّد الخدمة': ['رسالة من مزوّد الخدمة', 'Message from the service provider'],
  'Message from the service provider': ['رسالة من مزوّد الخدمة', 'Message from the service provider'],
  'يرجى الرد على عرض مزوّد الخدمة': ['يرجى الرد على عرض مزوّد الخدمة', 'Please respond to the service provider bid'],
  'Please respond to the service provider bid': ['يرجى الرد على عرض مزوّد الخدمة', 'Please respond to the service provider bid'],
  'تمت ترسية المنافسة': ['تمت ترسية المنافسة', 'Tender awarded'],
  'Tender awarded': ['تمت ترسية المنافسة', 'Tender awarded'],
  'بدأت مهام المشروع بعد الترسية': ['بدأت مهام المشروع بعد الترسية', 'Project tasks started after award'],
  'أُرسلت اتفاقية المشروع إلى المزوّد': ['أُرسلت اتفاقية المشروع إلى المزوّد', 'Project agreement sent to the provider'],
  'Project agreement sent to the provider': ['أُرسلت اتفاقية المشروع إلى المزوّد', 'Project agreement sent to the provider'],
  'Project tasks started after award': ['بدأت مهام المشروع بعد الترسية', 'Project tasks started after award'],
  'طلب تحقق مزوّد جاهز للمراجعة': ['طلب تحقق مزوّد جاهز للمراجعة', 'Provider verification ready for review'],
  'Provider verification ready for review': ['طلب تحقق مزوّد جاهز للمراجعة', 'Provider verification ready for review'],
  'تم اعتماد المشروع': ['تم اعتماد المشروع', 'Project approved'],
  'Project approved': ['تم اعتماد المشروع', 'Project approved'],
  'رُفض المشروع': ['رُفض المشروع', 'Project rejected'],
  'Project rejected': ['رُفض المشروع', 'Project rejected'],
  'عقد بانتظار موافقتكم': ['عقد بانتظار موافقتكم', 'Contract awaiting your approval'],
  'دليل جديد من المزوّد': ['دليل جديد من المزوّد', 'New evidence from the provider'],
  'دليل جديد من مسؤول المنصة': ['دليل جديد من مسؤول المنصة', 'New evidence from the platform admin'],
  'New evidence from the provider': ['دليل جديد من المزوّد', 'New evidence from the provider'],
  'Contract awaiting your approval': ['عقد بانتظار موافقتكم', 'Contract awaiting your approval'],
  'وافق المزوّد على العقد': ['وافق المزوّد على العقد', 'Provider approved the contract'],
  'Provider approved the contract': ['وافق المزوّد على العقد', 'Provider approved the contract'],
  'معلم بانتظار المراجعة': ['معلم بانتظار المراجعة', 'Milestone awaiting review'],
  'Milestone awaiting review': ['معلم بانتظار المراجعة', 'Milestone awaiting review'],
  'قُبل المعلم': ['قُبل المعلم', 'Milestone accepted'],
  'Milestone accepted': ['قُبل المعلم', 'Milestone accepted'],
  'أُعيد المعلم للتصحيح': ['أُعيد المعلم للتصحيح', 'Milestone returned for correction'],
  'Milestone returned for correction': ['أُعيد المعلم للتصحيح', 'Milestone returned for correction'],
  'فاتورة معلم للسداد': ['فاتورة معلم للسداد', 'Milestone invoice ready for payment'],
  'Milestone invoice ready for payment': ['فاتورة معلم للسداد', 'Milestone invoice ready for payment'],
  'طلب اعتماد برنامج': ['طلب اعتماد برنامج', 'Program awaiting approval'],
  'Program awaiting approval': ['طلب اعتماد برنامج', 'Program awaiting approval'],
  'تم اعتماد البرنامج': ['تم اعتماد البرنامج', 'Program approved'],
  'Program approved': ['تم اعتماد البرنامج', 'Program approved'],
  'رُفض البرنامج': ['رُفض البرنامج', 'Program rejected'],
  'Program rejected': ['رُفض البرنامج', 'Program rejected'],
  'تم إيقاف حساب الجهة': ['تم إيقاف حساب الجهة', 'Organisation account suspended'],
  'Organisation account suspended': ['تم إيقاف حساب الجهة', 'Organisation account suspended'],
  'تم تفعيل حساب الجهة': ['تم تفعيل حساب الجهة', 'Organisation account activated'],
  'Organisation account activated': ['تم تفعيل حساب الجهة', 'Organisation account activated'],
  'Provider awaiting verification': ['مزوّد بانتظار التوثيق', 'Provider awaiting verification'],
  'مزوّد بانتظار التوثيق': ['مزوّد بانتظار التوثيق', 'Provider awaiting verification'],
  'Overdue tasks': ['مهام متأخرة', 'Overdue tasks'],
  'مهام متأخرة': ['مهام متأخرة', 'Overdue tasks'],
  'New inbox items': ['عناصر وارد جديدة', 'New inbox items'],
  'عناصر وارد جديدة': ['عناصر وارد جديدة', 'New inbox items'],
  'Open disputes': ['اعتراضات مفتوحة', 'Open disputes'],
  'اعتراضات مفتوحة': ['اعتراضات مفتوحة', 'Open disputes'],
  'يمكنك الآن استلام المنافسات المطابقة وتقديم العروض.': ['يمكنك الآن استلام المنافسات المطابقة وتقديم العروض.', 'You can now receive matching tenders and submit bids.']
};

function localizeNotice(value, locale) {
  if (!value) return value;
  const row = NOTICE_TEXT[value];
  if (row) return locale === 'en' ? row[1] : row[0];
  const overdue = String(value).match(/^(\d+) tasks are past due$/);
  if (overdue) return locale === 'en' ? value : `${overdue[1]} مهام تجاوزت موعدها`;
  const overdueAr = String(value).match(/^(\d+) مهام تجاوزت موعدها$/);
  if (overdueAr) return locale === 'en' ? `${overdueAr[1]} tasks are past due` : value;
  const inbox = String(value).match(/^(\d+) requests need review$/);
  if (inbox) return locale === 'en' ? value : `${inbox[1]} طلبات تحتاج مراجعة`;
  const inboxAr = String(value).match(/^(\d+) طلبات تحتاج مراجعة$/);
  if (inboxAr) return locale === 'en' ? `${inboxAr[1]} requests need review` : value;
  const disputes = String(value).match(/^(\d+) objections need mediation$/);
  if (disputes) return locale === 'en' ? value : `${disputes[1]} اعتراضات تحتاج وساطة`;
  const disputesAr = String(value).match(/^(\d+) اعتراضات تحتاج وساطة$/);
  if (disputesAr) return locale === 'en' ? `${disputesAr[1]} objections need mediation` : value;
  return value;
}

function formatWhen(value, locale) {
  if (!value) return '—';
  return new Date(value).toLocaleString(locale === 'ar' ? 'ar-SA' : 'en-US', {
    dateStyle: 'medium',
    timeStyle: 'short'
  });
}

function typeLabel(type, n) {
  const row = TYPE_LABELS[type] || TYPE_LABELS.GENERAL;
  return n(row[0], row[1]);
}

function NotificationList({ items, locale, n, onOpen, compact = false, emptyText }) {
  if (!items.length) {
    return <p className="notif-empty">{emptyText || n('لا توجد إشعارات.', 'No notifications.')}</p>;
  }
  return (
    <ul className={`notif-list${compact ? ' compact' : ''}`}>
      {items.map((item) => (
        <li key={item.id} className={!item.read_at ? 'unread' : ''}>
          <button type="button" className="notif-item" onClick={() => onOpen(item)}>
            <p className="notif-type">{typeLabel(item.type, n)}</p>
            <p className="notif-title">{localizeNotice(item.title, locale)}</p>
            {item.body && <p className="notif-body">{localizeNotice(item.body, locale)}</p>}
            <p className="notif-meta">
              <span>{formatWhen(item.created_at, locale)}</span>
              {item.href && <span className="notif-open">{n('فتح', 'Open')}</span>}
            </p>
          </button>
        </li>
      ))}
    </ul>
  );
}

function NotificationTabs({ items, locale, n, onOpen, compact = false }) {
  const unread = items.filter((item) => !item.read_at);
  const read = items.filter((item) => item.read_at);
  const [tab, setTab] = useState(unread.length ? 'unread' : 'read');
  useEffect(() => {
    if (tab === 'unread' && !unread.length && read.length) setTab('read');
  }, [tab, unread.length, read.length]);
  const shown = tab === 'unread' ? unread : read;
  return (
    <div className={`notif-panel${compact ? ' compact' : ''}`}>
      <div className="notif-tabs" role="tablist" aria-label={n('الإشعارات', 'Notifications')}>
        <button type="button" role="tab" aria-selected={tab === 'unread'} className={tab === 'unread' ? 'active' : ''} onClick={() => setTab('unread')}>
          {n('غير مقروء', 'Unread')}
          <span>{unread.length}</span>
        </button>
        <button type="button" role="tab" aria-selected={tab === 'read'} className={tab === 'read' ? 'active' : ''} onClick={() => setTab('read')}>
          {n('مقروء', 'Read')}
          <span>{read.length}</span>
        </button>
      </div>
      <NotificationList
        items={shown}
        locale={locale}
        n={n}
        onOpen={onOpen}
        compact={compact}
        emptyText={tab === 'unread' ? n('لا توجد إشعارات غير مقروءة.', 'No unread notifications.') : n('لا توجد إشعارات مقروءة.', 'No read notifications.')}
      />
    </div>
  );
}

export function NotificationBell({ home }) {
  const { t, n, locale } = useI18n();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const notices = useLoad(() => get('/api/notifications'), []);
  const unread = (notices.data || []).filter((item) => !item.read_at).length;
  const items = notices.data || [];

  function closeModal() {
    if (!open || leaving) return;
    setLeaving(true);
    window.setTimeout(() => {
      setOpen(false);
      setLeaving(false);
    }, 180);
  }

  useEffect(() => {
    if (!open) return undefined;
    function onKey(e) {
      if (e.key === 'Escape') closeModal();
    }
    window.addEventListener('keydown', onKey);
    const prevBody = document.body.style.overflow;
    const prevHtml = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevBody;
      document.documentElement.style.overflow = prevHtml;
    };
  }, [open, leaving]);

  async function markAllRead() {
    await post('/api/notifications/read-all');
    notices.reload();
  }

  async function openItem(item) {
    if (!item.read_at) await post(`/api/notifications/${item.id}/read`);
    closeModal();
    notices.reload();
    if (item.href) nav(item.href);
  }

  return (
    <>
      <Tip text={t('notifications')} side="bottom">
        <button className={`icon-btn bell${unread > 0 ? ' has-unread' : ''}`} type="button" onClick={() => { setLeaving(false); setOpen(true); notices.reload(); }} aria-label={t('notifications')}>
          <Bell size={16} />
          {unread > 0 && <span className="dot" />}
        </button>
      </Tip>
      {open && (
        <div className={`modal-backdrop notif-backdrop${leaving ? ' leaving' : ''}`} onClick={closeModal}>
          <div className={`card notif-modal${leaving ? ' leaving' : ''}`} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={t('notifications')}>
            <div className="notif-modal-head">
              <h2>{t('notifications')}</h2>
              <button type="button" className="notif-close" onClick={closeModal} aria-label={t('close')}>
                <X size={18} />
              </button>
            </div>
            <div className="notif-toolbar">
              <Link to={`${home}/notifications`} onClick={closeModal}>{t('notifications')}</Link>
              {unread > 0 && (
                <button type="button" className="notif-mark" onClick={markAllRead}>{n('تعليم الكل كمقروء', 'Mark all as read')}</button>
              )}
            </div>
            {notices.loading ? <div className="notif-empty"><Skeleton rows={1} /></div> : (
              <NotificationTabs items={items} locale={locale} n={n} onOpen={openItem} compact />
            )}
          </div>
        </div>
      )}
    </>
  );
}

export function NotificationsPage() {
  const { t, n, locale } = useI18n();
  const nav = useNavigate();
  const { data, reload, loading } = useLoad(() => get('/api/notifications'), []);
  const unread = (data || []).filter((item) => !item.read_at).length;

  async function openItem(item) {
    if (!item.read_at) await post(`/api/notifications/${item.id}/read`);
    reload();
    if (item.href) nav(item.href);
  }

  async function markAllRead() {
    await post('/api/notifications/read-all');
    reload();
  }

  return (
    <>
      <Head
        title={n('مركز الإشعارات', 'Notification center')}
        action={unread > 0 ? <button type="button" className="btn secondary" onClick={markAllRead}>{t('markRead')}</button> : null}
      />
      {loading ? <Skeleton /> : !(data || []).length ? <Empty text={n('لا توجد إشعارات.', 'No notifications.')} /> : (
        <div className="card notif-center">
          <NotificationTabs items={data || []} locale={locale} n={n} onOpen={openItem} />
        </div>
      )}
    </>
  );
}
