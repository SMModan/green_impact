import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { del, get } from '../api';
import { useI18n } from '../i18n.jsx';
import { DirectoryView, Head, Modal, Status, useLoad, useToast } from '../ui.jsx';
import { CmsContentBar } from './CmsAdmin.jsx';

export default function BlogAdminPage() {
  const { t, n } = useI18n();
  const toast = useToast();
  const nav = useNavigate();
  const { data, reload, loading, error } = useLoad(() => get('/api/admin/blog'), []);
  const [current, setCurrent] = useState(null);

  async function remove() {
    try {
      await del(`/api/admin/blog/${current.id}`);
      toast(t('toastBlogDeleted'));
      setCurrent(null);
      reload();
    } catch (err) {
      toast(err.message, 'err');
    }
  }

  return (
    <>
      <CmsContentBar section="blog" />
      <Head title={t('blog')} hint={t('blogPageBuilderHint')} action={<button className="btn" type="button" onClick={() => nav('/admin/cms/blog/new')}>{t('addBlogPost')}</button>} />
      {error && <div className="alert">{error}</div>}
      <DirectoryView
        storageKey="gi_blog_view"
        loading={loading}
        rows={(data || []).map((row) => ({ ...row, name: n(row.title_ar, row.title_en) }))}
        emptyText={t('empty')}
        onRowClick={(row) => nav(`/admin/cms/blog/${row.id}`)}
        columns={[
          { key: 'name', label: t('name') },
          { key: 'status', label: t('status'), render: (row) => <Status value={row.status || 'published'} /> },
          { key: 'published_at', label: t('createdAt') },
          { key: 'actions', label: t('actions'), render: (row) => (
            <div className="admin-actions">
              <button className="btn secondary" type="button" onClick={() => nav(`/admin/cms/blog/${row.id}`)}>{t('blogOpenBuilder')}</button>
              <button className="btn secondary" type="button" onClick={() => setCurrent(row)}>{t('delete')}</button>
            </div>
          ) }
        ]}
      />
      {current && (
        <Modal title={t('delete')} onClose={() => setCurrent(null)}>
          <p>{t('confirmDelete')}</p>
          <div className="row">
            <button className="btn danger" type="button" onClick={remove}>{t('delete')}</button>
            <button className="btn secondary" type="button" onClick={() => setCurrent(null)}>{t('close')}</button>
          </div>
        </Modal>
      )}
    </>
  );
}
