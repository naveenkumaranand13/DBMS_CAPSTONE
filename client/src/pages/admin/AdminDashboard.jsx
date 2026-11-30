import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  BedDouble,
  Building2,
  FileBarChart,
  MessageSquareWarning,
  Plus,
  ShieldCheck,
  TrendingUp,
  Users,
  Wrench,
} from 'lucide-react';
import { useDemo } from '../../data/DemoContext';
import {
  categoryBreakdown,
  monthlyTrend,
  occupancyByBlock,
  occupancyTotals,
  timeAgo,
} from '../../data/selectors';
import {
  Avatar,
  Badge,
  Button,
  Card,
  SectionHeader,
  StatCard,
} from '../../components/ui';
import { CategoryChart, TrendChart } from '../../components/charts';

export function AdminDashboard() {
  const { state, currentUser, userById, roomById } = useDemo();
  const navigate = useNavigate();
  const reduced = useReducedMotion();

  const totals = occupancyTotals(state.rooms);
  const blocks = occupancyByBlock(state.rooms);
  const students = state.users.filter((user) => user.role === 'student' && user.isActive);
  const wardens = state.users.filter((user) => user.role === 'warden' && user.isActive);
  const openComplaints = state.complaints.filter((item) => item.status !== 'resolved');
  const trend = monthlyTrend(state.complaints, 'createdAt', 6);
  const categories = categoryBreakdown(state.complaints);

  const recent = [...state.complaints]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5);

  const attention = state.rooms
    .filter((room) => room.status === 'maintenance' || room.occupiedBeds >= room.capacity)
    .slice(0, 4);

  const hostels = [...new Set(state.rooms.map((room) => room.hostel))];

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
            {totals.occupied} of {totals.capacity} beds are occupied across {hostels.length} hostels.{' '}
            {totals.vacant} beds are free and {openComplaints.length} complaints are still open.
          </p>
          <div className="hero-actions" style={{ marginTop: 16 }}>
            <Button variant="gold" size="sm" icon={Plus} onClick={() => navigate('/app/rooms?new=1')}>
              Add a room
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={FileBarChart}
              onClick={() => navigate('/app/reports')}
              style={{ background: 'rgba(255,255,255,0.06)', borderColor: 'rgba(239,233,219,0.22)', color: '#f1ecde' }}
            >
              Open reports
            </Button>
          </div>
        </div>
        <div className="hero-stat">
          <strong>{totals.rate}%</strong>
          <span>of beds occupied</span>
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
          label="Rooms"
          value={state.rooms.length}
          icon={Building2}
          tone="green"
          hint={`${hostels.length} hostels · ${totals.maintenance} in maintenance`}
        />
        <StatCard
          label="Beds free"
          value={totals.vacant}
          icon={BedDouble}
          tone="gold"
          hint={`${totals.capacity} beds in total`}
        />
        <StatCard
          label="Students"
          value={students.length}
          icon={Users}
          tone="terracotta"
          hint={`${wardens.length} warden${wardens.length === 1 ? '' : 's'} on duty`}
        />
        <StatCard
          label="Open complaints"
          value={openComplaints.length}
          icon={MessageSquareWarning}
          tone="brick"
          hint={`${state.complaints.length} raised all time`}
        />
      </div>

      <div className="grid grid-main" style={{ marginTop: 18 }}>
        <div className="stack">
          <Card>
            <SectionHeader
              icon={Building2}
              title="Occupancy by block"
              description="Where the beds are filling up."
              action={
                <Button variant="ghost" size="sm" iconRight={ArrowRight} onClick={() => navigate('/app/rooms')}>
                  Rooms
                </Button>
              }
            />
            <div className="stack">
              {blocks.map((block) => (
                <div key={block.label}>
                  <div className="row-between" style={{ marginBottom: 4 }}>
                    <span className="small strong">
                      {block.label}
                      <span className="tiny muted" style={{ marginLeft: 6, fontWeight: 400 }}>
                        {block.rooms} rooms
                      </span>
                    </span>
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
          </Card>

          <Card>
            <SectionHeader
              icon={TrendingUp}
              title="Complaint trend"
              description="Six-month view across both hostels."
            />
            <TrendChart data={trend} height={240} />
          </Card>

          <Card>
            <SectionHeader
              icon={MessageSquareWarning}
              title="Latest complaints"
              description="Newest tickets from students."
              action={
                <Button variant="ghost" size="sm" iconRight={ArrowRight} onClick={() => navigate('/app/complaints')}>
                  Open desk
                </Button>
              }
            />
            <div>
              {recent.map((complaint) => {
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
                    <div className="row" style={{ gap: 10, minWidth: 0 }}>
                      <Avatar name={student?.name || 'Student'} size={30} />
                      <div style={{ minWidth: 0 }}>
                        <div className="cell-title" style={{ fontSize: '0.82rem' }}>
                          {complaint.title}
                        </div>
                        <div className="tiny muted">
                          <span className="mono">{complaint.ticketId}</span> · {student?.name} ·{' '}
                          {room ? `${room.block}-${room.roomNumber}` : 'no room'} ·{' '}
                          {timeAgo(complaint.createdAt)}
                        </div>
                      </div>
                    </div>
                    <Badge status={complaint.status} />
                  </button>
                );
              })}
            </div>
          </Card>
        </div>

        <div className="stack">
          <Card>
            <SectionHeader icon={ShieldCheck} title="Hostel snapshot" />
            <div className="stack-sm">
              <div className="row-between small">
                <span className="muted">Occupied beds</span>
                <strong>{totals.occupied}</strong>
              </div>
              <div className="row-between small">
                <span className="muted">Vacant beds</span>
                <strong>{totals.vacant}</strong>
              </div>
              <div className="row-between small">
                <span className="muted">Maintenance rooms</span>
                <strong>{totals.maintenance}</strong>
              </div>
              <div className="row-between small">
                <span className="muted">Pending applications</span>
                <strong>{state.allotments.filter((item) => item.status === 'pending').length}</strong>
              </div>
              <div className="row-between small">
                <span className="muted">Room change requests</span>
                <strong>{state.roomChanges.filter((item) => item.status === 'pending').length}</strong>
              </div>
            </div>
            <div className="divider" style={{ margin: '14px 0' }} />
            <div className="tiny muted strong" style={{ letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 8 }}>
              Wardens on duty
            </div>
            <div className="stack-sm">
              {wardens.map((warden) => (
                <div key={warden.id} className="row" style={{ gap: 9 }}>
                  <Avatar name={warden.name} size={30} />
                  <div>
                    <div className="cell-title" style={{ fontSize: '0.82rem' }}>
                      {warden.name}
                    </div>
                    <div className="tiny muted">{warden.hostel || 'All hostels'}</div>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <SectionHeader icon={TrendingUp} title="What students report" description="All time, by category." />
            <CategoryChart data={categories} height={220} />
          </Card>

          <Card>
            <SectionHeader icon={Wrench} title="Rooms to watch" description="Full or under maintenance." />
            {attention.length ? (
              <div className="stack-sm">
                {attention.map((room) => (
                  <div key={room.id} className="row-between">
                    <div>
                      <div className="cell-title" style={{ fontSize: '0.82rem' }}>
                        {room.hostel.replace(' Hostel', '')} · {room.block}-{room.roomNumber}
                      </div>
                      <div className="tiny muted">
                        {room.occupiedBeds}/{room.capacity} beds · {room.type}
                      </div>
                    </div>
                    <Badge status={room.status} />
                  </div>
                ))}
              </div>
            ) : (
              <p className="small muted">Every room is healthy.</p>
            )}
          </Card>

          <Card>
            <SectionHeader icon={Plus} title="Quick actions" />
            <div className="stack-sm">
              <button type="button" className="action-row" onClick={() => navigate('/app/rooms?new=1')}>
                <span className="action-icon">
                  <Plus size={15} />
                </span>
                <span style={{ flex: 1 }}>
                  <strong>Add a room</strong>
                  <span>Grow a block or open a new floor</span>
                </span>
                <ArrowRight size={14} className="muted" />
              </button>
              <button type="button" className="action-row" onClick={() => navigate('/app/people')}>
                <span className="action-icon" style={{ color: 'var(--terracotta)' }}>
                  <Users size={15} />
                </span>
                <span style={{ flex: 1 }}>
                  <strong>Manage people</strong>
                  <span>Students, wardens and access</span>
                </span>
                <ArrowRight size={14} className="muted" />
              </button>
              <button type="button" className="action-row" onClick={() => navigate('/app/reports')}>
                <span className="action-icon" style={{ color: '#8a6215' }}>
                  <FileBarChart size={15} />
                </span>
                <span style={{ flex: 1 }}>
                  <strong>Monthly reports</strong>
                  <span>Occupancy, complaints and exports</span>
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
