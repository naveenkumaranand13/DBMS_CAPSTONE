import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  ClipboardCheck,
  GraduationCap,
  KeyRound,
  Loader2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useDemo } from '../data/DemoContext';
import { DEMO_LOGINS } from '../data/mockData';
import { Button, Field, useToast } from '../components/ui';
import { LoginScene } from '../components/LoginScene';
import { LogoMark } from '../components/Logo';

const ROLE_ICONS = {
  admin: ShieldCheck,
  warden: ClipboardCheck,
  student: GraduationCap,
};

const ROLE_ORDER = ['student', 'warden', 'admin'];

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.08 } },
};

const rise = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] } },
};

export function Login() {
  const { currentUser, login, loginAs, state } = useDemo();
  const navigate = useNavigate();
  const toast = useToast();
  const reduced = useReducedMotion();

  const [email, setEmail] = useState(DEMO_LOGINS.student.email);
  const [password, setPassword] = useState(DEMO_LOGINS.student.password);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  if (currentUser) return <Navigate to="/app" replace />;

  const handleQuickLogin = (role) => {
    if (busy) return;
    setBusy(role);
    setError('');
    window.setTimeout(() => {
      const result = loginAs(role);
      setBusy(null);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      toast.success(
        `Welcome, ${result.user.name.split(' ')[0]}`,
        `Signed in as ${DEMO_LOGINS[role].label.toLowerCase()}.`
      );
      navigate('/app');
    }, 380);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (submitting) return;
    setError('');

    if (!email.trim() || !password) {
      setError('Enter both your email and password.');
      return;
    }

    setSubmitting(true);
    window.setTimeout(() => {
      const result = login(email, password);
      setSubmitting(false);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      toast.success('Signed in', `Welcome back, ${result.user.name.split(' ')[0]}.`);
      navigate('/app');
    }, 320);
  };

  const openCount = state.complaints.filter((item) => item.status !== 'resolved').length;
  const totalBeds = state.rooms.reduce((sum, room) => sum + room.capacity, 0);
  const occupiedBeds = state.rooms.reduce((sum, room) => sum + room.occupiedBeds, 0);

  return (
    <div className="login-page">
      <div className="login-grid">
        <motion.section
          className="login-art"
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6 }}
        >
          <div>
            <div className="login-art-brand">
              <span className="brand-mark" style={{ background: '#e9dfc9' }}>
                <LogoMark size={24} />
              </span>
              <span className="brand-text">
                <strong>Hostel Hub</strong>
                <span>Allotment &amp; care</span>
              </span>
            </div>

            <motion.div
              className="art-badge"
              style={{ marginTop: 26 }}
              initial={reduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15, duration: 0.4 }}
            >
              <span className="pulse" /> Residential life, sorted
            </motion.div>

            <motion.h1
              initial={reduced ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            >
              A calmer way to run <em>hostel life.</em>
            </motion.h1>

            <motion.p
              className="login-art-sub"
              initial={reduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.28, duration: 0.5 }}
            >
              Rooms, allotments and complaints in one warm, quiet place — for students,
              wardens and administrators.
            </motion.p>
          </div>

          <motion.div
            className="login-scene"
            initial={reduced ? false : { opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          >
            <LoginScene />
          </motion.div>

          <div className="login-art-foot">
            <div>
              <strong>{state.rooms.length}</strong>
              rooms across two hostels
            </div>
            <div>
              <strong>
                {occupiedBeds}/{totalBeds}
              </strong>
              beds occupied
            </div>
            <div>
              <strong>{openCount}</strong>
              complaints in the queue
            </div>
          </div>
        </motion.section>

        <motion.section
          className="login-panel"
          variants={stagger}
          initial={reduced ? false : 'hidden'}
          animate="show"
        >
          <motion.div variants={rise}>
            <div className="login-eyebrow">Welcome back</div>
            <h2>Sign in to your hostel</h2>
            <p>Pick a role to step straight into the demo, or use an account below.</p>
          </motion.div>

          <motion.div variants={rise}>
            <div className="role-grid">
              {ROLE_ORDER.map((role) => {
                const Icon = ROLE_ICONS[role];
                const demo = DEMO_LOGINS[role];
                const active = busy === role;
                return (
                  <motion.button
                    key={role}
                    type="button"
                    className={`role-card ${active ? 'is-active' : ''}`}
                    data-role={role}
                    onClick={() => handleQuickLogin(role)}
                    whileHover={reduced ? undefined : { y: -2 }}
                    whileTap={reduced ? undefined : { scale: 0.98 }}
                    aria-label={`Continue as ${demo.label}`}
                  >
                    <span className="role-icon">
                      {active ? <Loader2 size={15} className="spin" /> : <Icon size={15} />}
                    </span>
                    <strong>{demo.label}</strong>
                    <span>{demo.name.split(' ')[0]} · one click</span>
                  </motion.button>
                );
              })}
            </div>
            <p className="tiny muted" style={{ marginTop: 7 }}>
              No password needed for role sign-in. The seeded accounts are listed at the bottom.
            </p>
          </motion.div>

          <motion.div variants={rise} className="login-divider">
            or use an account
          </motion.div>

          <motion.form
            className="login-form"
            onSubmit={handleSubmit}
            variants={rise}
            animate={error ? { x: [0, -6, 6, -4, 4, 0] } : undefined}
            transition={{ duration: 0.36 }}
          >
            <Field
              label="Email address"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setError('');
              }}
            />
            <Field
              label="Password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setError('');
              }}
            />
            {error ? (
              <span className="login-error" role="alert">
                {error}
              </span>
            ) : null}
            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={submitting}
              iconRight={ArrowRight}
              style={{ width: '100%' }}
            >
              Sign in
            </Button>
          </motion.form>

          <motion.div variants={rise} className="login-hint">
            <Sparkles size={14} style={{ flex: 'none', marginTop: 2 }} />
            <span>
              Demo accounts — admin <code>admin@hostelhub.edu</code> / <code>Admin@123</code>,
              warden <code>warden@hostelhub.edu</code> / <code>Warden@123</code>, students{' '}
              <code>Student@123</code>.
            </span>
          </motion.div>

          <motion.div variants={rise} className="row small muted" style={{ gap: 6 }}>
            <KeyRound size={13} />
            <span>Front-end preview with seeded data. Nothing leaves your browser.</span>
          </motion.div>
        </motion.section>
      </div>
    </div>
  );
}
