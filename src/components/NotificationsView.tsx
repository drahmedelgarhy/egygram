import React, { useState } from 'react';
import type { NotificationCategory, NotificationItem } from '../types/social';
import { BellIcon, CheckCircleIcon, StarIcon, VerifiedBadge } from './Icons';

interface NotificationsViewProps {
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  onSelectNotification: (notification: NotificationItem) => void;
  onToggleFollowBack: (notificationId: string) => void;
}

const FILTER_TABS: { id: 'all' | NotificationCategory; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'social', label: 'التفاعلات والمتابعات' },
  { id: 'earnings', label: 'عوائد الإعلانات والنجوم' },
  { id: 'pages', label: 'الصفحات والقنوات' },
];

export const NotificationsView: React.FC<NotificationsViewProps> = ({
  notifications,
  onMarkAllRead,
  onSelectNotification,
  onToggleFollowBack,
}) => {
  const [filter, setFilter] = useState<'all' | NotificationCategory>('all');

  const unreadCount = notifications.filter((n) => !n.read).length;
  const visibleItems = notifications.filter((n) => filter === 'all' || n.category === filter);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Notifications Header Bar */}
      <div className="metric-card" style={{ padding: '16px 18px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
            marginBottom: 14,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <BellIcon size={22} active={unreadCount > 0} />
            <div>
              <h1 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>مركز الإشعارات والتنبيهات</h1>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                {unreadCount > 0
                  ? `لديك ${unreadCount} إشعارات غير مقروءة`
                  : 'كل الإشعارات مقروءة ومحدّثة'}
              </div>
            </div>
          </div>

          <button
            className="btn-secondary"
            style={{ fontSize: 13 }}
            onClick={onMarkAllRead}
            disabled={unreadCount === 0}
          >
            <CheckCircleIcon size={15} />
            <span>تحديد الكل كمقروء</span>
          </button>
        </div>

        {/* Filter Chips */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.id}
              className={`mood-chip ${filter === tab.id ? 'is-active' : ''}`}
              onClick={() => setFilter(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Notification Feed List */}
      <div className="notif-list">
        {visibleItems.length === 0 ? (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-secondary)', fontSize: 14 }}>
            لا توجد إشعارات في هذا التصنيف حالياً.
          </div>
        ) : (
          visibleItems.map((item) => (
            <div
              key={item.id}
              className={`notif-item ${!item.read ? 'is-unread' : ''}`}
              onClick={() => onSelectNotification(item)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') onSelectNotification(item);
              }}
            >
              <div style={{ position: 'relative', flexShrink: 0 }}>
                <img
                  src={item.avatar}
                  alt={item.title}
                  className="avatar-circle"
                  width={44}
                  height={44}
                  style={{ width: 44, height: 44 }}
                />
                {!item.read && <span className="notif-unread-dot" aria-label="غير مقروء" />}
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>
                    {item.title}
                  </span>
                  {item.actorHandle && <VerifiedBadge size={13} />}
                  {item.amountBadge && (
                    <span
                      className="tabular-nums"
                      style={{
                        fontSize: 12,
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: 999,
                        background: item.amountBadge.includes('★')
                          ? 'var(--accent-gold-soft)'
                          : 'var(--accent-green-soft)',
                        color: item.amountBadge.includes('★')
                          ? 'var(--accent-gold)'
                          : 'var(--accent-green)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      {item.amountBadge.includes('★') && <StarIcon size={11} />}
                      <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>{item.amountBadge}</span>
                    </span>
                  )}
                </div>

                <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.45, marginTop: 3 }}>
                  {item.detail}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                  {item.timeAgo} · اضغط للانتقال مباشرة
                </div>
              </div>

              {item.actorHandle && (
                <button
                  type="button"
                  className={item.isFollowingBack ? 'btn-secondary' : 'btn-primary'}
                  style={{ fontSize: 12, padding: '6px 12px', flexShrink: 0 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleFollowBack(item.id);
                  }}
                >
                  {item.isFollowingBack ? 'متابَع ✓' : 'ردّ المتابعة'}
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
