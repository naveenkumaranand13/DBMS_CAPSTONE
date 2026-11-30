import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Bell,
  BedDouble,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  DoorOpen,
  MessageSquareWarning,
  Plus,
  Sparkles,
  Users,
} from 'lucide-react';
import { useDemo } from '../../data/DemoContext';
import {
  activeAllotment,
  activeRoomChange,
  formatDate,
  latestRejectedAllotment,
  monthlyTrend,
  pendingAllotment,
  roomOccupants,
  timeAgo,
} from '../../data/selectors';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  SectionHeader,
  StatCard,
} from '../../components/ui';
import { MiniTrend } from '../../components/charts';

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

export function StudentDashboard() {
  const { state, currentUser, unreadCount } = useDemo();
  const navigate = useNavigate();
  const reduced = useReducedMotion();

  const allotment = activeAllotment(state, currentUser.id);
  const pending = pendingAllotment(state, currentUser.id);
  const rejected = latestRejectedAllotment(state, currentUser.id);
  const change = activeRoomChange(state, currentUser.id);
  const room = allotment ? state.rooms.find((item) => item.id === allotment.roomId) : null;
  const occupants = room ? roomOccupants(state, room.id) : [];
  const roommates = occupants.filter((item) => item.studentId !== currentUser.id);

  const mine = state.complaints.filter((complaint) => complaint.studentId === currentUser.id);
  const open = mine.filter((complaint) => complaint.status !== 'resolved');
  const resolved = mine.filter((complaint) => complaint.status === 'resolved');
  const trend = monthlyTrend(mine, 'createdAt', 6);
  const daysInRoom = allotment
    ? Math.max(1, Math.round((Date.now() - new Date(allotment.appliedAt).getTime()) / 86400000))
    : 0;

  const updates = state.notifications
    .filter((notification) => notification.userId === currentUser.id)
    .slice(0, 4);

  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const headline = room
    ? `You're settled in ${room.hostel.replace(' Hostel', '')}, ${room.block}-${room.roomNumber}.`
    : pending
      ? 'Your room application is with the warden.'
      : rejected
        ? 'Your last application was declined.'
        : 'You have not applied for a room yet.';

  return (
    <div className="page">
      <motion.section
        className="hero"
        initial={reduced ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="hero-text">
          <div className="hero-eyebrow">{today}</div>
          <h1>
            {greeting()}, {currentUser.name.split(' ')[0]}.
          </h1>
          <p>{headline}</p>
          <div className="hero-actions" style={{ marginTop: 16 }}>
            <Button variant="gold" size="sm" icon={BedDouble} onClick={() => navigate('/app/room')}>
              My room
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={Plus}
              onClick={() => navigate('/app/complaints?new=1')}
              style={{ background: 'rgba(255,255,255,0.06)', borderColor: 'rgba(239,233,219,0.22)', color: '#f1ecde' }}
            >
              Raise a complaint
            </Button>
          </div>
        </div>
        <div className="hero-stat">
          <strong>{open.length}</strong>
          <span>open {open.length === 1 ? 'request' : 'requests'}</span>
        </div>
        <svg className="hero-orbit" viewBox="0 0 160 160" fill="none" aria-hidden="true">
          <circle cx="80" cy="80" r="58" stroke="#e9dfc9" strokeOpacity="0.28" strokeDasharray="2 6" />
          <circle cx="80" cy="22" r="4" fill="#d9a441" />
          <circle cx="126" cy="108" r="3" fill="#c4623a" />
          <circle cx="32" cy="100" r="2.5" fill="#e9dfc9" />
        </svg>
      </motion.section>

      <div className="grid grid-4" style={{ marginTop: 18 }}>
        <StatCard
          label="Open complaints"
          value={open.length}
          icon={MessageSquareWarning}
          tone="gold"
          hint={open.length ? 'Being looked at by the warden' : 'All clear right now'}
        />
        <StatCard
          label="Resolved"
          value={resolved.length}
          icon={CheckCircle2}
          tone="green"
          hint="Closed with a remark"
        />
        <StatCard
          label="Unread updates"
          value={unreadCount}
          icon={Bell}
          tone="terracotta"
          hint="Allotment and complaint news"
        />
        <StatCard
          label="Days in room"
          value={daysInRoom}
          icon={CalendarDays}
          tone="olive"
          hint={room ? `${room.hostel.replace(' Hostel', '')} · ${room.block}-${room.roomNumber}` : 'No room allotted yet'}
        />
      </div>

      <div className="grid grid-main" style={{ marginTop: 18 }}>
        <div className="stack">
          <Card>
            <SectionHeader
              icon={DoorOpen}
              title="Your room"
              description="The bed you hold this academic year."
              action={
                room ? (
                  <Button variant="ghost" size="sm" iconRight={ArrowRight} onClick={() => navigate('/app/room')}>
                    Open
                  </Button>
                ) : null
              }
            />

            {room ? (
              <>
                <div
                  style={{
                    display: 'flex',
                    gap: 18,
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    background: 'var(--surface-2)',
                    border: '1px solid var(--line)',
                    borderRadius: 14,
                    padding: '16px 18px',
                  }}
                >
                  <div style={{ minWidth: 120 }}>
                    <div
                      style={{
                        fontFamily: 'var(--font-display)',
                        fontSize: '2.1rem',
                        lineHeight: 1,
                        letterSpacing: '-0.03em',
                      }}
                    >
                      {room.block}-{room.roomNumber}
                    </div>
                    <div className="small muted" style={{ marginTop: 4 }}>
                      {room.hostel} · Floor {room.floor}
                    </div>
                    <div className="row wrap" style={{ marginTop: 8, gap: 5 }}>
                      <Badge status={room.status} />
                      <Badge tone="neutral" dot={false}>
                        {room.type}
                      </Badge>
                    </div>
                  </div>

                  <div style={{ flex: 1, minWidth: 180 }}>
                    <div className="tiny muted" style={{ marginBottom: 5 }}>
                      Bed {allotment.bedNumber} of {room.capacity}
                    </div>
                    <div className="bed-strip">
                      {Array.from({ length: room.capacity }, (_, index) => index + 1).map((bed) => {
                        const occupant = occupants.find((item) => item.bedNumber === bed);
                        const isMine = bed === allotment.bedNumber;
                        return (
                          <span
                            key={bed}
                            className={`bed-cell ${occupant ? 'is-filled' : ''} ${isMine ? 'is-selected' : ''}`}
                            title={occupant?.student?.name || 'Free bed'}
                            style={{ height: 34 }}
                          >
                            {isMine ? 'You' : occupant ? occupant.student?.name.split(' ')[0] : `B${bed}`}
                          </span>
                        );
                      })}
                    </div>
                    <div className="row" style={{ marginTop: 10, gap: 6 }}>
                      {roommates.length ? (
                        <>
                          <Avatar name={roommates[0].student?.name || 'Student'} size={22} />
                          <span className="tiny muted">
                            Sharing with{' '}
                            {roommates.map((item) => item.student?.name.split(' ')[0]).join(', ')}
                          </span>
                        </>
                      ) : (
                        <span className="tiny muted">You have this room to yourself.</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="row wrap" style={{ marginTop: 12, gap: 8 }}>
                  <Button variant="secondary" size="sm" icon={BedDouble} onClick={() => navigate('/app/room')}>
                    View room &amp; amenities
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={ClipboardList}
                    onClick={() => navigate('/app/room?change=1')}
                  >
                    Request a change
                  </Button>
                  {change ? (
                    <Badge tone="gold">Change request pending</Badge>
                  ) : null}
                </div>
              </>
            ) : pending ? (
              <div className="stack-sm">
                <div className="notice notice-gold">
                  <ClipboardList size={15} />
                  <span>
                    Your application for <strong>{pending.preferences?.hostel || 'a room'}</strong> is
                    waiting for the warden. Submitted {timeAgo(pending.appliedAt)}.
                  </span>
                </div>
                <Button variant="secondary" size="sm" icon={BedDouble} onClick={() => navigate('/app/room')}>
                  View application
                </Button>
              </div>
            ) : rejected ? (
              <div className="stack-sm">
                <div className="notice notice-brick">
                  <MessageSquareWarning size={15} />
                  <span>
                    Your last application was declined. {rejected.remark}
                  </span>
                </div>
                <Button variant="primary" size="sm" icon={Plus} onClick={() => navigate('/app/room?apply=1')}>
                  Apply again
                </Button>
              </div>
            ) : (
              <EmptyState
                icon={BedDouble}
                title="No room yet"
                description="Send a preference and the warden will allot a matching bed."
                action={
                  <Button variant="primary" size="sm" icon={Plus} onClick={() => navigate('/app/room?apply=1')}>
                    Apply for a room
                  </Button>
                }
              />
            )}
          </Card>

          <Card>
            <SectionHeader
              icon={MessageSquareWarning}
              title="Your complaints"
              description="Every ticket you have raised, newest first."
              action={
                <Button variant="ghost" size="sm" iconRight={ArrowRight} onClick={() => navigate('/app/complaints')}>
                  All
                </Button>
              }
            />
            {mine.length ? (
              <div>
                {[...mine]
                  .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
                  .slice(0, 4)
                  .map((complaint) => (
                    <Link
                      key={complaint.id}
                      to={`/app/complaints/${complaint.id}`}
                      className="list-row"
                      style={{ color: 'inherit' }}
                    >
                      <div className="row" style={{ gap: 10, minWidth: 0 }}>
                        <span className="notif-icon type-complaint" style={{ width: 30, height: 30 }}>
                          <MessageSquareWarning size={14} />
                        </span>
                        <div style={{ minWidth: 0 }}>
                          <div className="cell-title" style={{ fontSize: '0.83rem' }}>
                            {complaint.title}
                          </div>
                          <div className="tiny muted">
                            <span className="mono">{complaint.ticketId}</span> · {formatDate(complaint.createdAt)}
                          </div>
                        </div>
                      </div>
                      <Badge status={complaint.status} />
                    </Link>
                  ))}
              </div>
            ) : (
              <EmptyState
                icon={Sparkles}
                title="No complaints raised"
                description="If something in your room needs fixing, the warden is one message away."
              />
            )}
          </Card>
        </div>

        <div className="stack">
          <Card>
            <SectionHeader icon={Plus} title="Quick actions" />
            <div className="stack-sm">
              <button type="button" className="action-row" onClick={() => navigate('/app/room?apply=1')}>
                <span className="action-icon">
                  <BedDouble size={15} />
                </span>
                <span style={{ flex: 1 }}>
                  <strong>{room ? 'Request a room change' : 'Apply for a room'}</strong>
                  <span>{room ? 'Ask to move to another block' : 'Send your preferences'}</span>
                </span>
                <ArrowRight size={14} className="muted" />
              </button>
              <button type="button" className="action-row" onClick={() => navigate('/app/complaints?new=1')}>
                <span className="action-icon" style={{ color: 'var(--terracotta)' }}>
                  <MessageSquareWarning size={15} />
                </span>
                <span style={{ flex: 1 }}>
                  <strong>Raise a complaint</strong>
                  <span>Electrical, plumbing, internet…</span>
                </span>
                <ArrowRight size={14} className="muted" />
              </button>
              <button type="button" className="action-row" onClick={() => navigate('/app/notifications')}>
                <span className="action-icon" style={{ color: '#8a6215' }}>
                  <Bell size={15} />
                </span>
                <span style={{ flex: 1 }}>
                  <strong>Read your updates</strong>
                  <span>{unreadCount ? `${unreadCount} unread notifications` : 'You are all caught up'}</span>
                </span>
                <ArrowRight size={14} className="muted" />
              </button>
            </div>
          </Card>

          <Card>
            <SectionHeader icon={Users} title="Who is around" description="Your roommates this year." />
            {roommates.length ? (
              <div className="stack-sm">
                {roommates.map((item) => (
                  <div key={item.id} className="row" style={{ gap: 10 }}>
                    <Avatar name={item.student?.name || 'Student'} size={32} />
                    <div style={{ minWidth: 0 }}>
                      <div className="cell-title" style={{ fontSize: '0.82rem' }}>
                        {item.student?.name}
                      </div>
                      <div className="tiny muted">
                        {item.student?.department} · Year {item.student?.year} · Bed {item.bedNumber}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="small muted">No roommates right now.</p>
            )}
            <div className="divider" style={{ margin: '14px 0' }} />
            <div className="row-between">
              <span className="tiny muted">Complaint activity</span>
              <span className="tiny mono muted">last 6 months</span>
            </div>
            <MiniTrend data={trend} />
          </Card>

          <Card>
            <SectionHeader
              icon={Bell}
              title="Recent updates"
              action={
                <Button variant="ghost" size="sm" onClick={() => navigate('/app/notifications')}>
                  Open
                </Button>
              }
            />
            {updates.length ? (
              <div>
                {updates.map((notification) => (
                  <Link
                    key={notification.id}
                    to={notification.link || '/app/notifications'}
                    className="list-row"
                    style={{ color: 'inherit', alignItems: 'flex-start' }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div className="cell-title" style={{ fontSize: '0.8rem' }}>
                        {notification.title}
                      </div>
                      <div className="tiny muted" style={{ lineHeight: 1.4 }}>
                        {notification.message}
                      </div>
                      <div className="tiny muted" style={{ marginTop: 3 }}>
                        {timeAgo(notification.createdAt)}
                      </div>
                    </div>
                    {!notification.isRead ? <span className="notif-unread-dot" /> : null}
                  </Link>
                ))}
              </div>
            ) : (
              <p className="small muted">Nothing new.</p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
