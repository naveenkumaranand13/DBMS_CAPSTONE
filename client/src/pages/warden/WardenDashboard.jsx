import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  BedDouble,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  MessageSquareWarning,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useDemo } from '../../data/DemoContext';
import {
  averageResolutionDays,
  categoryBreakdown,
  formatDate,
  monthlyTrend,
  occupancyByBlock,
  occupancyTotals,
  statusBreakdown,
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
import { CategoryChart, StatusDonut, TrendChart } from '../../components/charts';

const TYPE_LABELS = { single: 'Single', double: 'Double', triple: 'Triple' };

export function WardenDashboard() {
  const { state, currentUser, userById, roomById } = useDemo();
  const navigate = useNavigate();
  const reduced = useReducedMotion();

  const pendingAllotments = state.allotments.filter((item) => item.status === 'pending');
  const pendingChanges = state.roomChanges.filter((item) => item.status === 'pending');
  const pendingTotal = pendingAllotments.length + pendingChanges.length;

  const openComplaints = state.complaints.filter((item) => item.status !== 'resolved');
  const resolved = state.complaints.filter((item) => item.status === 'resolved');
  const urgent = [...openComplaints]
    .filter((item) => ['urgent', 'high'].includes(item.priority))
    .sort(
      (a, b) =>
        ['urgent', 'high', 'medium', 'low'].indexOf(a.priority) -
          ['urgent', 'high', 'medium', 'low'].indexOf(b.priority) ||
        new Date(a.createdAt) - new Date(b.createdAt)
    )
    .slice(0, 4);

  const totals = occupancyTotals(state.rooms);
  const blocks = occupancyByBlock(state.rooms);
  const trend = monthlyTrend(state.complaints, 'createdAt', 6);
  const categories = categoryBreakdown(state.complaints);
  const statuses = statusBreakdown(state.complaints);
  const avgDays = averageResolutionDays(state.complaints);

  const thisMonth = new Date().getMonth();
  const thisYear = new Date().getFullYear();
  const resolvedThisMonth = resolved.filter((item) => {
    const date = new Date(item.resolvedAt);
    return date.getMonth() === thisMonth && date.getFullYear() === thisYear;
  }).length;

  const queue = [
    ...pendingAllotments.map((item) => ({ kind: 'allotment', item })),
    ...pendingChanges.map((item) => ({ kind: 'change', item })),
  ].slice(0, 5);

  const greeting = (() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  })();

  return (
    <div className="page">
      <motion.section
        className="hero"
        initial={reduced ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="hero-text">
          <div className="hero-eyebrow">
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
          </div>
          <h1>
            {greeting}, {currentUser.name.split(' ')[0]}.
          </h1>
          <p>
            {pendingTotal
              ? `${pendingTotal} ${pendingTotal === 1 ? 'request is' : 'requests are'} waiting for your call, and ${openComplaints.length} complaints are open.`
              : 'The approval queue is clear. Complaints are the only thing on the desk.'}
          </p>
          <div className="hero-actions" style={{ marginTop: 16 }}>
            <Button variant="gold" size="sm" icon={ClipboardCheck} onClick={() => navigate('/app/approvals')}>
              Review approvals
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={MessageSquareWarning}
              onClick={() => navigate('/app/complaints')}
              style={{ background: 'rgba(255,255,255,0.06)', borderColor: 'rgba(239,233,219,0.22)', color: '#f1ecde' }}
            >
              Complaint desk
            </Button>
          </div>
        </div>
        <div className="hero-stat">
          <strong>{pendingTotal}</strong>
          <span>awaiting review</span>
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
          label="Pending approvals"
          value={pendingTotal}
          icon={ClipboardCheck}
          tone="gold"
          hint={`${pendingAllotments.length} rooms · ${pendingChanges.length} changes`}
        />
        <StatCard
          label="Open complaints"
          value={openComplaints.length}
          icon={MessageSquareWarning}
          tone="terracotta"
          hint={`${urgent.length} high priority`}
        />
        <StatCard
          label="Occupancy"
          value={totals.rate}
          suffix="%"
          icon={BedDouble}
          tone="green"
          hint={`${totals.occupied} of ${totals.capacity} beds taken`}
        />
        <StatCard
          label="Avg. resolution"
          value={avgDays}
          suffix=" days"
          decimals={1}
          icon={Clock3}
          tone="olive"
          hint={`${resolvedThisMonth} resolved this month`}
        />
      </div>

      <div className="grid grid-main" style={{ marginTop: 18 }}>
        <div className="stack">
          <Card>
            <SectionHeader
              icon={ClipboardCheck}
              title="Waiting on you"
              description="Room applications and change requests, oldest first."
              action={
                <Button variant="ghost" size="sm" iconRight={ArrowRight} onClick={() => navigate('/app/approvals')}>
                  Open queue
                </Button>
              }
            />
            {queue.length ? (
              <div>
                {queue.map(({ kind, item }) => {
                  const student = userById(item.studentId);
                  const from = kind === 'change' ? roomById(item.fromRoomId) : null;
                  return (
                    <button
                      key={`${kind}-${item.id}`}
                      type="button"
                      className="list-row"
                      style={{ width: '100%', background: 'transparent', border: 0, borderBottom: '1px solid var(--line)', cursor: 'pointer', textAlign: 'left' }}
                      onClick={() => navigate('/app/approvals')}
                    >
                      <div className="row" style={{ gap: 10, minWidth: 0 }}>
                        <Avatar name={student?.name || 'Student'} size={32} />
                        <div style={{ minWidth: 0 }}>
                          <div className="cell-title" style={{ fontSize: '0.83rem' }}>
                            {student?.name}
                            <span className="tiny muted" style={{ marginLeft: 6 }}>
                              {kind === 'change' ? 'wants a room change' : 'applied for a room'}
                            </span>
                          </div>
                          <div className="tiny muted">
                            {kind === 'change'
                              ? `${from ? `${from.block}-${from.roomNumber}` : 'Current room'} → ${
                                  item.preferences?.hostel?.replace(' Hostel', '') || 'any hostel'
                                } ${TYPE_LABELS[item.preferences?.type] || ''}`
                              : `${item.preferences?.hostel?.replace(' Hostel', '') || 'Any hostel'} · ${
                                  TYPE_LABELS[item.preferences?.type] || 'Any type'
                                }`}{' '}
                            · {timeAgo(item.appliedAt || item.createdAt)}
                          </div>
                        </div>
                      </div>
                      <Badge tone={kind === 'change' ? 'terracotta' : 'gold'} dot={false}>
                        {kind === 'change' ? 'Change' : 'Allotment'}
                      </Badge>
                    </button>
                  );
                })}
              </div>
            ) : (
              <EmptyState
                icon={CheckCircle2}
                title="Queue is clear"
                description="Every application and room change has been reviewed."
              />
            )}
          </Card>

          <Card>
            <SectionHeader
              icon={TrendingUp}
              title="Complaint trend"
              description="Tickets raised over the last six months."
              action={<span className="tiny mono muted">6 months</span>}
            />
            <TrendChart data={trend} height={230} />
          </Card>

          <Card>
            <SectionHeader
              icon={MessageSquareWarning}
              title="Needs attention"
              description="Urgent and high-priority tickets still open."
              action={
                <Button variant="ghost" size="sm" iconRight={ArrowRight} onClick={() => navigate('/app/complaints')}>
                  All complaints
                </Button>
              }
            />
            {urgent.length ? (
              <div>
                {urgent.map((complaint) => {
                  const student = userById(complaint.studentId);
                  const room = complaint.roomId ? roomById(complaint.roomId) : null;
                  return (
                    <button
                      key={complaint.id}
                      type="button"
                      className="list-row"
                      style={{ width: '100%', background: 'transparent', border: 0, borderBottom: '1px solid var(--line)', cursor: 'pointer', textAlign: 'left' }}
                      onClick={() => navigate(`/app/complaints/${complaint.id}`)}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div className="row" style={{ gap: 6, marginBottom: 2 }}>
                          <span className="cell-mono">{complaint.ticketId}</span>
                          <Badge status={complaint.priority} />
                        </div>
                        <div className="cell-title" style={{ fontSize: '0.83rem' }}>
                          {complaint.title}
                        </div>
                        <div className="tiny muted">
                          {student?.name} · {room ? `${room.block}-${room.roomNumber}` : 'no room'} ·{' '}
                          {timeAgo(complaint.createdAt)}
                        </div>
                      </div>
                      <Badge status={complaint.status} />
                    </button>
                  );
                })}
              </div>
            ) : (
              <EmptyState icon={CheckCircle2} title="Nothing urgent" description="No high-priority tickets are open." />
            )}
          </Card>
        </div>

        <div className="stack">
          <Card>
            <SectionHeader icon={Building2} title="Occupancy by block" description="Live bed count." />
            <div className="stack">
              {blocks.map((block) => (
                <div key={block.label}>
                  <div className="row-between" style={{ marginBottom: 4 }}>
                    <span className="small strong">{block.label}</span>
                    <span className="tiny muted">
                      {block.occupied}/{block.capacity} · {block.rate}%
                    </span>
                  </div>
                  <div className="progress-track">
                    <motion.span
                      className="progress-fill"
                      initial={reduced ? false : { width: 0 }}
                      animate={{ width: `${block.rate}%` }}
                      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                      style={{ background: block.rate > 80 ? 'var(--terracotta)' : 'var(--forest)' }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="divider" style={{ margin: '14px 0' }} />
            <div className="row-between">
              <span className="small muted">Maintenance rooms</span>
              <strong>{totals.maintenance}</strong>
            </div>
          </Card>

          <Card>
            <SectionHeader icon={MessageSquareWarning} title="Complaint mix" description="By current status." />
            <StatusDonut data={statuses} total={state.complaints.length} height={200} />
            <div className="chart-legend" style={{ justifyContent: 'center', marginTop: 6 }}>
              <span>
                <i className="legend-swatch" style={{ background: 'var(--gold)' }} /> Pending
              </span>
              <span>
                <i className="legend-swatch" style={{ background: 'var(--terracotta)' }} /> In progress
              </span>
              <span>
                <i className="legend-swatch" style={{ background: 'var(--forest)' }} /> Resolved
              </span>
            </div>
          </Card>

          <Card>
            <SectionHeader icon={TrendingUp} title="What students report" description="All time, by category." />
            <CategoryChart data={categories} height={220} />
          </Card>

          <Card>
            <SectionHeader icon={Users} title="Quick links" />
            <div className="stack-sm">
              <button type="button" className="action-row" onClick={() => navigate('/app/residents')}>
                <span className="action-icon">
                  <Users size={15} />
                </span>
                <span style={{ flex: 1 }}>
                  <strong>Residents</strong>
                  <span>Who lives where, and their contact details</span>
                </span>
                <ArrowRight size={14} className="muted" />
              </button>
              <button type="button" className="action-row" onClick={() => navigate('/app/rooms')}>
                <span className="action-icon" style={{ color: 'var(--terracotta)' }}>
                  <BedDouble size={15} />
                </span>
                <span style={{ flex: 1 }}>
                  <strong>Room directory</strong>
                  <span>Beds, amenities and occupancy</span>
                </span>
                <ArrowRight size={14} className="muted" />
              </button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
