import { useI18n } from './i18n.jsx';
import { Modal, Status } from './ui.jsx';

export function deliveryBlockers(detail) {
  const tasks = (detail?.tasks || []).filter((task) => ['open', 'in_progress'].includes(task.status) && task.title !== 'Confirm project completion after delivery');
  const milestones = (detail?.milestones || []).filter((item) => !['accepted', 'invoiced', 'paid'].includes(item.status));
  return { tasks, milestones, blocked: tasks.length > 0 || milestones.length > 0 };
}

export default function CompleteProjectDialog({ project, detail, busy, onClose, onConfirm, onAskProvider }) {
  const { t, n } = useI18n();
  const blockers = deliveryBlockers(detail);
  const name = n(project?.name_ar, project?.name_en) || project?.code || '';
  if (blockers.blocked) {
    return (
      <Modal title={t('completeOpenWorkFirst')} onClose={onClose} wide>
        <p>{t('askProviderToComplete')}</p>
        {blockers.milestones.length > 0 && (
          <div style={{ marginTop: 12 }}>
            <h3>{t('milestones')}</h3>
            {blockers.milestones.map((item) => (
              <div className="between" key={item.id} style={{ marginBottom: 8 }}>
                <span>{n(item.title_ar, item.title_en)}<div className="muted small">{item.start_date || '—'} → {item.due_date || '—'}</div></span>
                <Status value={item.status} />
              </div>
            ))}
          </div>
        )}
        {blockers.tasks.length > 0 && (
          <div style={{ marginTop: 12 }}>
            <h3>{t('tasks')}</h3>
            {blockers.tasks.map((task) => (
              <div className="between" key={task.id} style={{ marginBottom: 8 }}>
                <span>{task.title}<div className="muted small">{task.start_date || '—'} → {task.end_date || task.due_date || '—'}</div></span>
                <Status value={task.status} />
              </div>
            ))}
          </div>
        )}
        <div className="row" style={{ marginTop: 16, justifyContent: 'flex-end' }}>
          <button className="btn secondary" type="button" onClick={onClose}>{t('close')}</button>
          <button className="btn" type="button" disabled={busy} onClick={onAskProvider}>{t('askProvider')}</button>
        </div>
      </Modal>
    );
  }
  return (
    <Modal title={t('completeProject')} onClose={onClose}>
      <p>{t('confirmCompleteProject')}</p>
      {name && <p className="muted">{name}</p>}
      <div className="row" style={{ marginTop: 16, justifyContent: 'flex-end' }}>
        <button className="btn secondary" type="button" onClick={onClose}>{t('cancel')}</button>
        <button className="btn" type="button" disabled={busy} onClick={onConfirm}>{t('completeProject')}</button>
      </div>
    </Modal>
  );
}
