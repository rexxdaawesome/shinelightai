import { HugeiconsIcon } from '@hugeicons/react';
import { Delete02Icon, PencilEdit02Icon, Settings02Icon, SidebarLeftIcon } from '@hugeicons/core-free-icons';
import Logo from './Logo.jsx';
import UsageBars from './UsageBars.jsx';
import { BRAND } from '../config/models.js';

function groupByDay(threads) {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const groups = [
    { label: 'Today', items: [] },
    { label: 'Previous 7 days', items: [] },
    { label: 'Older', items: [] }
  ];
  for (const t of threads) {
    if (t.updatedAt >= start) groups[0].items.push(t);
    else if (t.updatedAt >= start - 7 * 864e5) groups[1].items.push(t);
    else groups[2].items.push(t);
  }
  return groups.filter(g => g.items.length);
}

export default function Sidebar({
  mode,
  threads,
  currentId,
  busy,
  usage,
  now,
  onNew,
  onOpen,
  onDelete,
  onClose,
  onSettings,
  onUsage
}) {
  const groups = groupByDay(threads);
  const newLabel = mode === 'build' ? 'New build' : 'New chat';
  return (
    <aside className="sidebar" aria-label={mode === 'build' ? 'Builds' : 'Chats'}>
      <div className="sidebar__top">
        <span className="brand">
          <Logo size={22} animate />
          {BRAND}
        </span>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close sidebar" title="Close sidebar">
          <HugeiconsIcon icon={SidebarLeftIcon} size={19} strokeWidth={1.8} />
        </button>
      </div>

      <button type="button" className="side-action" onClick={onNew} disabled={busy}>
        <HugeiconsIcon icon={PencilEdit02Icon} size={17} strokeWidth={1.8} />
        {newLabel}
      </button>

      <nav className="thread-list">
        {groups.length === 0 ? (
          <p className="thread-list__empty">
            {mode === 'build' ? 'Your builds will be listed here.' : 'Your chats will be listed here.'}
          </p>
        ) : null}
        {groups.map(g => (
          <div key={g.label} className="thread-group">
            <p className="thread-group__label">{g.label}</p>
            {g.items.map(t => (
              <div key={t.id} className="thread-item" data-active={t.id === currentId ? '' : undefined}>
                <button
                  type="button"
                  className="thread-item__open"
                  onClick={() => onOpen(t.id)}
                  disabled={busy && t.id !== currentId}
                  aria-current={t.id === currentId ? 'page' : undefined}
                >
                  {t.title}
                </button>
                <button
                  type="button"
                  className="thread-item__delete"
                  aria-label={`Delete ${t.title}`}
                  title="Delete"
                  onClick={() => onDelete(t.id)}
                >
                  <HugeiconsIcon icon={Delete02Icon} size={15} strokeWidth={1.8} />
                </button>
              </div>
            ))}
          </div>
        ))}
      </nav>

      <button type="button" className="side-usage" onClick={onUsage} aria-label="Usage limits, open details">
        <UsageBars summary={usage} now={now} compact />
      </button>

      <button type="button" className="account" onClick={onSettings}>
        <span className="account__avatar" aria-hidden="true">Y</span>
        <span className="account__text">
          <span className="account__name">You</span>
          <span className="account__plan">Free plan</span>
        </span>
        <HugeiconsIcon icon={Settings02Icon} size={18} strokeWidth={1.8} />
      </button>
    </aside>
  );
}
