import React, { useEffect } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useDemo } from './data/DemoContext';
import { Card } from './components/ui';
import { LogoMark } from './components/Logo';
import { Login } from './pages/Login';
import Landing from './pages/Landing';
import { AppShell } from './components/AppShell';
import { Dashboard } from './pages/Dashboard';
import { MyRoom } from './pages/student/MyRoom';
import { Complaints } from './pages/Complaints';
import { ComplaintDetail } from './pages/ComplaintDetail';
import { Approvals } from './pages/warden/Approvals';
import { Residents } from './pages/warden/Residents';
import { Rooms } from './pages/admin/Rooms';
import { People } from './pages/admin/People';
import { Reports } from './pages/admin/Reports';
import { Notifications } from './pages/Notifications';
import { Profile } from './pages/Profile';

export function NotFound() {
  const { currentUser } = useDemo();
  const location = useLocation();

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        padding: 24,
        background: 'var(--bg)',
      }}
    >
      <Card style={{ maxWidth: 440, width: '100%', textAlign: 'center', padding: 34 }}>
        <div style={{ display: 'grid', placeItems: 'center', marginBottom: 14 }}>
          <span
            className="brand-mark"
            style={{ background: 'var(--forest)', color: '#f6f1e7', width: 46, height: 46 }}
          >
            <LogoMark size={30} />
          </span>
        </div>
        <div className="eyebrow">404 · wrong corridor</div>
        <h1 style={{ fontSize: '1.7rem', marginTop: 4 }}>This page is not on the floor plan.</h1>
        <p className="small muted" style={{ marginTop: 8 }}>
          <span className="mono">{location.pathname}</span> does not match any room in the demo.
        </p>
        <div className="row" style={{ justifyContent: 'center', marginTop: 18, gap: 8 }}>
          <Link className="btn btn-primary btn-sm" to={currentUser ? '/app' : '/'}>
            {currentUser ? 'Back to dashboard' : 'Back to sign in'}
          </Link>
        </div>
      </Card>
    </div>
  );
}

/* ------------------------------ guards ------------------------------- */

function Protected({ children }) {
  const { currentUser } = useDemo();
  if (!currentUser) return <Navigate to="/" replace />;
  return children;
}

function RoleGate({ roles, children }) {
  const { currentUser } = useDemo();
  if (!currentUser) return <Navigate to="/" replace />;
  if (!roles.includes(currentUser.role)) return <Navigate to="/app" replace />;
  return children;
}

/* ---------------------------- scroll + title -------------------------- */

const TITLES = [
  ['/app/approvals', 'Approvals'],
  ['/app/complaints', 'Complaints'],
  ['/app/residents', 'Residents'],
  ['/app/rooms', 'Rooms'],
  ['/app/people', 'People'],
  ['/app/reports', 'Reports'],
  ['/app/notifications', 'Notifications'],
  ['/app/profile', 'Profile'],
  ['/app/room', 'My room'],
  ['/app', 'Dashboard'],
  ['/login', 'Sign in'],
  ['/', 'Hostel Hub'],
];

function RouteEffects() {
  const location = useLocation();

  useEffect(() => {
    // Only reset scroll inside the /app shell — the landing manages its own
    // scroll via Lenis and must not be interrupted
    if (location.pathname.startsWith('/app')) {
      window.scrollTo(0, 0);
    }
  }, [location.pathname]);

  useEffect(() => {
    const match = TITLES.find(([prefix]) =>
      prefix === '/' ? location.pathname === '/' : location.pathname.startsWith(prefix)
    );
    document.title = match ? `${match[1]} · Hostel Hub` : 'Hostel Hub';
  }, [location.pathname]);

  return null;
}

/* ------------------------------- routes ------------------------------- */

export default function App() {
  return (
    <>
      <RouteEffects />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route
          path="/app"
          element={
            <Protected>
              <AppShell />
            </Protected>
          }
        >
          <Route index element={<Dashboard />} />
          <Route
            path="room"
            element={
              <RoleGate roles={['student']}>
                <MyRoom />
              </RoleGate>
            }
          />
          <Route
            path="approvals"
            element={
              <RoleGate roles={['warden']}>
                <Approvals />
              </RoleGate>
            }
          />
          <Route
            path="residents"
            element={
              <RoleGate roles={['warden']}>
                <Residents />
              </RoleGate>
            }
          />
          <Route path="complaints" element={<Complaints />} />
          <Route path="complaints/:id" element={<ComplaintDetail />} />
          <Route
            path="rooms"
            element={
              <RoleGate roles={['warden', 'admin']}>
                <Rooms />
              </RoleGate>
            }
          />
          <Route
            path="people"
            element={
              <RoleGate roles={['admin']}>
                <People />
              </RoleGate>
            }
          />
          <Route
            path="reports"
            element={
              <RoleGate roles={['admin']}>
                <Reports />
              </RoleGate>
            }
          />
          <Route path="notifications" element={<Notifications />} />
          <Route path="profile" element={<Profile />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}
