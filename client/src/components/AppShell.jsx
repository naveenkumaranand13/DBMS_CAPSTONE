import React, { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeftRight,
  BedDouble,
  Bell,
  Building2,
  ClipboardCheck,
  FileBarChart,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareWarning,
  Moon,
  RotateCcw,
  Sun,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { useDemo } from '../data/DemoContext';
import { Avatar, Badge, Button, ConfirmDialog, IconButton, Modal, useToast } from './ui';
import { Logo } from './Logo';
import { ErrorBoundary } from './ErrorBoundary';

const ROLE_LABELS = { student: 'Student', warden: 'Warden', admin: 'Administrator' };

const ROLE_BLURBS = {
  student: 'Room, requests and complaints',
  warden: 'Approvals and complaint desk',
  admin: 'Rooms, people and reports',
};

const navFor = (role, counts) => {
  const shared = [
    { to: '/app/notifications', label: 'Notifications', icon: Bell, badge: counts.unread },
    { to: '/app/profile', label: 'Profile', icon: UserRound },
  ];

  if (role === 'student') {
    return [
      { to: '/app', label: 'Overview', icon: LayoutDashboard, end: true },
      { to: '/app/room', label: 'My room', icon: BedDouble },
      { to: '/app/complaints', label: 'Complaints', icon: MessageSquareWarning, badge: counts.openComplaints },
      ...shared,
    ];
  }

  if (role === 'warden') {
    return [
      { to: '/app', label: 'Overview', icon: LayoutDashboard, end: true },
      { to: '/app/approvals', label: 'Approvals', icon: ClipboardCheck, badge: counts.approvals },
      { to: '/app/complaints', label: 'Complaint desk', icon: MessageSquareWarning, badge: counts.openComplaints },
      { to: '/app/residents', label: 'Residents', icon: Users },
      { to: '/app/rooms', label: 'Rooms', icon: Building2 },
      ...shared,
    ];
  }

  return [
    { to: '/app', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/app/rooms', label: 'Rooms', icon: Building2 },
    { to: '/app/people', label: 'People', icon: Users },
    { to: '/app/complaints', label: 'Complaints', icon: MessageSquareWarning, badge: counts.openComplaints },
    { to: '/app/reports', label: 'Reports', icon: FileBarChart },
    ...shared,
  ];
};

const TITLES = [
  ['/app/approvals', 'Approvals'],
  ['/app/complaints/', 'Complaint detail'],
  ['/app/complaints', 'Complaints'],
  ['/app/residents', 'Residents'],
  ['/app/rooms', 'Rooms'],
  ['/app/people', 'People'],
  ['/app/reports', 'Reports'],
  ['/app/notifications', 'Notifications'],
  ['/app/profile', 'Profile'],
  ['/app/room', 'My room'],
  ['/app', 'Dashboard'],
];

const titleFor = (pathname) =>
  (TITLES.find(([prefix]) => pathname === prefix || pathname.startsWith(prefix)) || [
    '/app',
    'Dashboard',
  ])[1];

function NavItem({ item, onNavigate }) {
  const location = useLocation();
  const active = item.end
    ? location.pathname === item.to
    : location.pathname === item.to || location.pathname.startsWith(`${item.to}/`);

  return (
    <Link
      to={item.to}
      onClick={onNavigate}
      className={`nav-item ${active ? 'is-active' : ''}`}
      aria-current={active ? 'page' : undefined}
    >
      {active ? (
        <motion.span
          layoutId="sidebar-active-pill"
          className="nav-pill"
          transition={{ type: 'spring', stiffness: 420, damping: 36 }}
        />
      ) : null}
      <item.icon size={16} />
      <span>{item.label}</span>
      {item.badge ? <span className="nav-badge">{item.badge}</span> : null}
    </Link>
  );
}

export function AppShell() {
  const { currentUser, state, unreadCount, switchRole, logout, toggleTheme, resetDemo } = useDemo();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const reduced = useReducedMotion();
  const [drawer, setDrawer] = useState(false);
  const [roleModal, setRoleModal] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [switching, setSwitching] = useState(null);

  useEffect(() => {
    setDrawer(false);
  }, [location.pathname]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') setDrawer(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  if (!currentUser) return null;

  const approvals =
    state.allotments.filter((item) => item.status === 'pending').length +
    state.roomChanges.filter((item) => item.status === 'pending').length;

  const openComplaints = state.complaints.filter(
    (item) =>
      item.status !== 'resolved' &&
      (currentUser.role !== 'student' || item.studentId === currentUser.id)
  ).length;

  const nav = navFor(currentUser.role, {
    approvals,
    openComplaints,
    unread: unreadCount,
  });

  const handleRole = (role) => {
    setSwitching(role);
    window.setTimeout(() => {
      switchRole(role);
      setSwitching(null);
      setRoleModal(false);
      navigate('/app');
      toast.success(
        `Signed in as ${ROLE_LABELS[role]}`,
        `You are viewing the demo as ${role === 'admin' ? 'an administrator' : `a ${role}`}.`
      );
    }, 260);
  };

  const handleReset = () => {
    resetDemo();
    setResetOpen(false);
    toast.success('Demo data restored', 'Rooms, requests and complaints are back to their seeded state.');
  };

  return (
    <div className="app-shell">
      {drawer ? <div className="sidebar-scrim" onClick={() => setDrawer(false)} /> : null}

      <aside className={`sidebar ${drawer ? 'is-open' : ''}`}>
        <Logo />

        <div className="sidebar-section">Workspace</div>
        <nav className="sidebar-nav" aria-label="Primary">
          {nav.slice(0, currentUser.role === 'student' ? 3 : 5).map((item) => (
            <NavItem key={item.to} item={item} onNavigate={() => setDrawer(false)} />
          ))}
        </nav>

        <div className="sidebar-section">Account</div>
        <nav className="sidebar-nav" aria-label="Account">
          {nav.slice(currentUser.role === 'student' ? 3 : 5).map((item) => (
            <NavItem key={item.to} item={item} onNavigate={() => setDrawer(false)} />
          ))}
        </nav>

        <div className="sidebar-foot">
          <div className="sidebar-user">
            <Avatar name={currentUser.name} size={32} />
            <span className="sidebar-user-info">
              <strong>{currentUser.name}</strong>
              <span>{ROLE_LABELS[currentUser.role]}</span>
            </span>
            <IconButton
              label="Sign out"
              icon={LogOut}
              size={15}
              onClick={() => {
                logout();
                navigate('/');
              }}
            />
          </div>
          <div className="sidebar-tools">
            <button type="button" className="sidebar-tool" onClick={() => setRoleModal(true)}>
              <ArrowLeftRight size={13} /> Switch
            </button>
            <button type="button" className="sidebar-tool" onClick={toggleTheme}>
              {state.theme === 'dark' ? <Sun size={13} /> : <Moon size={13} />}
              {state.theme === 'dark' ? 'Light' : 'Dusk'}
            </button>
            <button type="button" className="sidebar-tool" onClick={() => setResetOpen(true)}>
              <RotateCcw size={13} /> Reset
            </button>
          </div>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <IconButton
            label="Open navigation"
            icon={drawer ? X : Menu}
            className="mobile-menu"
            onClick={() => setDrawer((open) => !open)}
          />
          <div className="topbar-crumb">
            <span>Hostel Hub</span>
            <span aria-hidden="true">/</span>
            <strong>{titleFor(location.pathname)}</strong>
          </div>
          <div className="topbar-spacer" />
          <div className="topbar-actions">
            <div className="topbar-bell">
              <IconButton
                label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
                icon={Bell}
                onClick={() => navigate('/app/notifications')}
              />
              {unreadCount ? <span className="bell-dot" /> : null}
            </div>
            <button
              type="button"
              className="icon-btn"
              aria-label="Switch demo role"
              title="Switch demo role"
              onClick={() => setRoleModal(true)}
            >
              <Avatar name={currentUser.name} size={28} />
            </button>
          </div>
        </header>

        {/*
          PAGE TRANSITION — why no mode="wait":
          mode="wait" withholds mounting the incoming page until the outgoing
          exit animation finishes (280 ms). If that animation is interrupted
          or the browser skips a frame, the new page never mounts → blank screen.
          Solution: drop mode="wait" so enter and exit run simultaneously
          (crossfade). The incoming page mounts immediately; both animate
          together. Content is always visible. Exit is opacity-only so it
          never affects layout. Duration kept to 220ms so it feels snappy.
        */}
        <AnimatePresence initial={false}>
          <motion.div
            key={location.pathname}
            initial={reduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? {} : { opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            style={{
              display: 'flex', flexDirection: 'column', flex: 1,
              /* position absolute during crossfade prevents layout shift */
              position: 'relative',
            }}
          >
            <ErrorBoundary key={location.pathname}>
              <Outlet />
            </ErrorBoundary>
          </motion.div>
        </AnimatePresence>
      </div>

      <Modal
        open={roleModal}
        onClose={() => setRoleModal(false)}
        title="Switch demo role"
        description="Jump between the three accounts without signing out."
      >
        <div className="stack-sm">
          {['student', 'warden', 'admin'].map((role) => {
            const user = state.users.find((item) => item.role === role && item.isActive);
            const active = currentUser.role === role;
            return (
              <motion.button
                key={role}
                type="button"
                className="role-card"
                data-role={role}
                whileTap={reduced ? undefined : { scale: 0.99 }}
                onClick={() => handleRole(role)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  padding: '12px 14px',
                  borderColor: active ? 'var(--forest)' : undefined,
                  opacity: switching && switching !== role ? 0.5 : 1,
                }}
              >
                <Avatar name={user?.name || role} size={34} />
                <span style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                  <strong style={{ fontSize: '0.86rem' }}>{user?.name}</strong>
                  <span style={{ fontSize: '0.72rem' }}>
                    {ROLE_LABELS[role]} · {ROLE_BLURBS[role]}
                  </span>
                </span>
                <span style={{ marginLeft: 'auto' }}>
                  {active ? (
                    <Badge tone="green">Current</Badge>
                  ) : (
                    <Badge tone="neutral" dot={false}>
                      Switch
                    </Badge>
                  )}
                </span>
              </motion.button>
            );
          })}
        </div>
      </Modal>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={handleReset}
        title="Reset demo data?"
        description="This restores the original rooms, allotments, complaints and notifications."
        confirmLabel="Reset everything"
      />
    </div>
  );
}
