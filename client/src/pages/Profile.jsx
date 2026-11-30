import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Info,
  LogOut,
  Moon,
  Save,
  ShieldCheck,
  Sun,
  UserRound,
} from 'lucide-react';
import { useDemo } from '../data/DemoContext';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Field,
  PageHeader,
  SectionHeader,
  Segmented,
  useToast,
} from '../components/ui';

const ROLE_LABEL = { student: 'Student', warden: 'Warden', admin: 'Administrator' };
const ROLE_DESCRIPTION = {
  student: 'Room, requests and complaints',
  warden: 'Approvals and the complaint desk',
  admin: 'Rooms, people and reports',
};

export function Profile() {
  const { state, currentUser, updateUser, switchRole, logout, toggleTheme } = useDemo();
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    department: '',
    rollNumber: '',
    year: '1',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!currentUser) return;
    setForm({
      name: currentUser.name || '',
      email: currentUser.email || '',
      phone: currentUser.phone || '',
      department: currentUser.department || '',
      rollNumber: currentUser.rollNumber || '',
      year: String(currentUser.year || 1),
    });
  }, [currentUser]);

  if (!currentUser) return null;

  const handleSave = (event) => {
    event.preventDefault();
    setError('');
    if (form.name.trim().length < 2) {
      setError('Enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    setSaving(true);
    window.setTimeout(() => {
      const result = updateUser(currentUser.id, {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        department: form.department.trim(),
        ...(currentUser.role === 'student'
          ? { rollNumber: form.rollNumber.trim().toUpperCase(), year: Number(form.year) }
          : {}),
      });
      setSaving(false);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      toast.success('Profile saved', 'Your details are updated across the demo.');
    }, 320);
  };

  const handleRoleSwitch = (role) => {
    if (role === currentUser.role) return;
    switchRole(role);
    toast.success(`Now viewing as ${ROLE_LABEL[role]}`, 'Demo data stays the same across roles.');
    navigate('/app');
  };

  return (
    <div className="page page-narrow">
      <PageHeader
        eyebrow="Account"
        title="Profile"
        description="Your details, appearance and demo access."
      />

      <div className="grid grid-main">
        <div className="stack">
          <Card>
            <div className="row" style={{ gap: 16, alignItems: 'flex-start', flexWrap: 'wrap' }}>
              <Avatar name={currentUser.name} size={68} />
              <div style={{ flex: 1, minWidth: 180 }}>
                <h2 style={{ fontSize: '1.4rem' }}>{currentUser.name}</h2>
                <div className="small muted" style={{ marginTop: 2 }}>
                  {currentUser.email}
                </div>
                <div className="row wrap" style={{ gap: 6, marginTop: 9 }}>
                  <Badge tone={currentUser.role === 'admin' ? 'gold' : currentUser.role === 'warden' ? 'green' : 'neutral'}>
                    {ROLE_LABEL[currentUser.role]}
                  </Badge>
                  <Badge tone="neutral" dot={false}>
                    {currentUser.isActive ? 'Active account' : 'Inactive'}
                  </Badge>
                  {currentUser.rollNumber ? (
                    <span className="cell-mono">{currentUser.rollNumber}</span>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="divider" style={{ margin: '18px 0' }} />

            <div className="detail-list">
              <div className="detail-item">
                <span>Department</span>
                <strong>{currentUser.department || '—'}</strong>
              </div>
              <div className="detail-item">
                <span>Phone</span>
                <strong>{currentUser.phone || '—'}</strong>
              </div>
              {currentUser.role === 'student' ? (
                <>
                  <div className="detail-item">
                    <span>Year</span>
                    <strong>Year {currentUser.year || '—'}</strong>
                  </div>
                  <div className="detail-item">
                    <span>Roll number</span>
                    <strong className="mono">{currentUser.rollNumber || '—'}</strong>
                  </div>
                </>
              ) : (
                <div className="detail-item">
                  <span>Assigned to</span>
                  <strong>{currentUser.hostel || 'All hostels'}</strong>
                </div>
              )}
            </div>
          </Card>

          <Card>
            <SectionHeader
              icon={UserRound}
              title="Edit details"
              description="Keep your contact information current so the hostel can reach you."
            />
            <form className="stack" onSubmit={handleSave}>
              <div className="grid grid-2">
                <Field
                  label="Full name"
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                />
                <Field
                  label="Email"
                  type="email"
                  value={form.email}
                  onChange={(event) => setForm({ ...form, email: event.target.value })}
                />
                <Field
                  label="Phone"
                  value={form.phone}
                  onChange={(event) => setForm({ ...form, phone: event.target.value })}
                />
                <Field
                  label="Department"
                  value={form.department}
                  onChange={(event) => setForm({ ...form, department: event.target.value })}
                />
                {currentUser.role === 'student' ? (
                  <>
                    <Field
                      label="Roll number"
                      value={form.rollNumber}
                      onChange={(event) => setForm({ ...form, rollNumber: event.target.value.toUpperCase() })}
                    />
                    <Field
                      label="Year"
                      select
                      value={form.year}
                      onChange={(event) => setForm({ ...form, year: event.target.value })}
                      options={[1, 2, 3, 4, 5].map((year) => ({
                        value: String(year),
                        label: `Year ${year}`,
                      }))}
                    />
                  </>
                ) : null}
              </div>
              {error ? (
                <div className="notice notice-brick">
                  <Info size={14} />
                  <span>{error}</span>
                </div>
              ) : null}
              <div className="row" style={{ justifyContent: 'flex-end' }}>
                <Button type="submit" variant="primary" icon={Save} loading={saving}>
                  Save changes
                </Button>
              </div>
            </form>
          </Card>
        </div>

        <div className="stack">
          <Card>
            <SectionHeader icon={Sun} title="Appearance" description="A warm light theme, or a dusk one." />
            <Segmented
              id="theme"
              value={state.theme}
              onChange={(value) => {
                if (value !== state.theme) toggleTheme();
              }}
              options={[
                { value: 'light', label: 'Daylight', icon: Sun },
                { value: 'dark', label: 'Dusk', icon: Moon },
              ]}
            />
            <p className="tiny muted" style={{ marginTop: 10 }}>
              Your choice is remembered in this browser.
            </p>
          </Card>

          <Card>
            <SectionHeader icon={ShieldCheck} title="Demo access" description="Try another role without signing out." />
            <div className="stack-sm">
              {['student', 'warden', 'admin'].map((role) => {
                const user = state.users.find((item) => item.role === role && item.isActive);
                const active = currentUser.role === role;
                return (
                  <button
                    key={role}
                    type="button"
                    className="action-row"
                    onClick={() => handleRoleSwitch(role)}
                    disabled={active}
                    style={{ opacity: active ? 0.65 : 1, cursor: active ? 'default' : 'pointer' }}
                  >
                    <Avatar name={user?.name || role} size={32} />
                    <span style={{ flex: 1 }}>
                      <strong>
                        {ROLE_LABEL[role]}
                        {active ? ' · current' : ''}
                      </strong>
                      <span>{ROLE_DESCRIPTION[role]}</span>
                    </span>
                    {active ? <CheckCircle2 size={15} style={{ color: 'var(--forest)' }} /> : <ArrowRight size={14} className="muted" />}
                  </button>
                );
              })}
            </div>
          </Card>

          <Card>
            <SectionHeader icon={LogOut} title="Session" />
            <div className="stack-sm">
              <div className="row-between small">
                <span className="muted">Signed in as</span>
                <strong>{currentUser.email}</strong>
              </div>
              <div className="row-between small">
                <span className="muted">Mode</span>
                <Badge tone="gold">Demo · no database</Badge>
              </div>
              <Button
                variant="secondary"
                size="sm"
                icon={LogOut}
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                style={{ marginTop: 4 }}
              >
                Sign out
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
