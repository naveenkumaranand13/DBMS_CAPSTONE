import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeftRight,
  Bell,
  BellOff,
  BedDouble,
  CheckCheck,
  Info,
  MessageSquareWarning,
  Trash2,
} from 'lucide-react';
import { useDemo } from '../data/DemoContext';
import { timeAgo } from '../data/selectors';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
  Tabs,
  useToast,
} from '../components/ui';

const TYPE_ICON = {
  allotment: BedDouble,
  complaint: MessageSquareWarning,
  room_change: ArrowLeftRight,
  system: Info,
};

const TYPE_LABEL = {
  allotment: 'Room',
  complaint: 'Complaint',
  room_change: 'Room change',
  system: 'System',
};

/** Older demo links pointed at paths that do not exist; normalise them. */
const normaliseLink = (link) => {
  if (!link) return '/app';
  if (link.startsWith('/app/room-change')) return '/app/room';
  if (link.startsWith('/app/allotment')) return '/app/room';
  return link;
};

export function Notifications() {
  const {
    state,
    currentUser,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
  } = useDemo();
  const navigate = useNavigate();
  const toast = useToast();
  const reduced = useReducedMotion();
  const [tab, setTab] = useState('all');

  const mine = useMemo(
    () =>
      state.notifications
        .filter((notification) => notification.userId === currentUser.id)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    [state.notifications, currentUser.id]
  );

  const unread = mine.filter((item) => !item.isRead);
  const list = tab === 'unread' ? unread : mine;

  const open = (notification) => {
    if (!notification.isRead) markNotificationRead(notification.id);
    navigate(normaliseLink(notification.link));
  };

  const handleDelete = (event, notification) => {
    event.stopPropagation();
    deleteNotification(notification.id);
    toast.info('Notification removed');
  };

  return (
    <div className="page page-narrow">
      <PageHeader
        eyebrow="Inbox"
        title="Notifications"
        description="Allotment decisions, complaint updates and room change news."
        actions={
          <Button
            variant="secondary"
            size="sm"
            icon={CheckCheck}
            onClick={() => {
              markAllNotificationsRead();
              toast.success('All caught up', 'Every notification is marked as read.');
            }}
            disabled={!unread.length}
          >
            Mark all read
          </Button>
        }
      />

      <div className="row-between" style={{ marginBottom: 14 }}>
        <Tabs
          id="notif-tabs"
          value={tab}
          onChange={setTab}
          items={[
            { id: 'all', label: 'All', count: mine.length },
            { id: 'unread', label: 'Unread', count: unread.length },
          ]}
        />
        {unread.length ? (
          <Badge tone="terracotta">{unread.length} new</Badge>
        ) : (
          <Badge tone="green">All read</Badge>
        )}
      </div>

      <Card style={{ padding: 0, overflow: 'hidden' }}>
        {list.length ? (
          <div className="notif-list">
            {list.map((notification, index) => {
              const Icon = TYPE_ICON[notification.type] || Bell;
              return (
                <motion.div
                  key={notification.id}
                  className={`notif-item ${notification.isRead ? '' : 'is-unread'}`}
                  initial={reduced ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(index * 0.035, 0.3), duration: 0.3 }}
                  onClick={() => open(notification)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') open(notification);
                  }}
                >
                  <span className={`notif-icon type-${notification.type}`}>
                    <Icon size={15} />
                  </span>
                  <div className="notif-body">
                    <div className="row-between" style={{ gap: 8 }}>
                      <strong>{notification.title}</strong>
                      <span className="tiny muted">{TYPE_LABEL[notification.type]}</span>
                    </div>
                    <p>{notification.message}</p>
                    <div className="notif-meta">{timeAgo(notification.createdAt)}</div>
                  </div>
                  {!notification.isRead ? <span className="notif-unread-dot" /> : null}
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label="Delete notification"
                    onClick={(event) => handleDelete(event, notification)}
                  >
                    <Trash2 size={14} />
                  </button>
                </motion.div>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={BellOff}
            title={tab === 'unread' ? 'No unread notifications' : 'Your inbox is empty'}
            description={
              tab === 'unread'
                ? 'You have read everything. New updates will appear here.'
                : 'Allotment and complaint updates will land here as they happen.'
            }
          />
        )}
      </Card>

      <div className="row wrap small muted" style={{ marginTop: 12, gap: 8 }}>
        <Info size={13} />
        <span>Notifications are generated automatically by actions in the demo.</span>
      </div>
    </div>
  );
}
