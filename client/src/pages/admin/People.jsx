import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Info,
  Pencil,
  Plus,
  SearchX,
  ShieldCheck,
  UserCheck,
  UserRound,
  UserX,
  Users,
} from 'lucide-react';
import { useDemo } from '../../data/DemoContext';
import { activeAllotment, formatDate } from '../../data/selectors';
import {
  Avatar,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  Field,
  Modal,
  PageHeader,
  Pagination,
  SearchField,
  Tabs,
  useToast,
} from '../../components/ui';

const EMPTY_FORM = {
  role: 'student',
  name: '',
  email: '',
  password: 'Student@123',
  rollNumber: '',
  department: '',
  year: '1',
  phone: '',
  hostel: 'Aravali Hostel',
};

const YEAR_OPTIONS = [1, 2, 3, 4, 5].map((year) => ({ value: String(year), label: `Year ${year}` }));

export function People() {
  const { state, currentUser, addUser, updateUser, toggleUserActive } = useDemo();
  const toast = useToast();

  const [tab, setTab] = useState('students');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [sort, setSort] = useState('name');
  const [page, setPage] = useState(1);

  const [modal, setModal] = useState(null); // { mode, user }
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [toggleTarget, setToggleTarget] = useState(null);
  const [toggling, setToggling] = useState(false);

  const limit = 8;

  const students = state.users.filter((user) => user.role === 'student');
  const wardens = state.users.filter((user) => user.role === 'warden');
  const hostels = [...new Set(state.rooms.map((room) => room.hostel))];

  const scoped = tab === 'students' ? students : wardens;

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = scoped.filter((user) => {
      if (status === 'active' && !user.isActive) return false;
      if (status === 'inactive' && user.isActive) return false;
      if (!query) return true;
      return [user.name, user.email, user.rollNumber, user.department, user.phone]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query));
    });
    return list.sort((a, b) => {
      if (sort === 'year') return (b.year || 0) - (a.year || 0) || a.name.localeCompare(b.name);
      if (sort === 'status') return Number(b.isActive) - Number(a.isActive) || a.name.localeCompare(b.name);
      return a.name.localeCompare(b.name);
    });
  }, [scoped, search, status, sort]);

  useEffect(() => {
    setPage(1);
  }, [tab, search, status, sort]);

  const pages = Math.max(1, Math.ceil(filtered.length / limit));
  const current = Math.min(page, pages);
  const rows = filtered.slice((current - 1) * limit, current * limit);

  const openCreate = () => {
    setModal({ mode: 'create', user: null });
    setForm({ ...EMPTY_FORM, role: tab === 'students' ? 'student' : 'warden' });
    setFormError('');
  };

  const openEdit = (user) => {
    setModal({ mode: 'edit', user });
    setForm({
      role: user.role,
      name: user.name,
      email: user.email,
      password: '',
      rollNumber: user.rollNumber || '',
      department: user.department || '',
      year: String(user.year || 1),
      phone: user.phone || '',
      hostel: user.hostel || hostels[0] || 'Aravali Hostel',
    });
    setFormError('');
  };

  const closeModal = () => {
    setModal(null);
    setFormError('');
  };

  const handleSave = (event) => {
    event?.preventDefault();
    setFormError('');

    if (form.name.trim().length < 2) {
      setFormError('Enter the full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setFormError('Enter a valid email address.');
      return;
    }
    if (modal?.mode === 'create' && (!form.password || form.password.length < 6)) {
      setFormError('Set a password of at least 6 characters.');
      return;
    }
    if (form.role === 'student' && !form.rollNumber.trim()) {
      setFormError('Students need a roll number.');
      return;
    }

    const payload = {
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      role: form.role,
      rollNumber: form.role === 'student' ? form.rollNumber.trim().toUpperCase() : '',
      department: form.department.trim(),
      year: form.role === 'student' ? Number(form.year) : undefined,
      phone: form.phone.trim(),
      hostel: form.role === 'warden' ? form.hostel : '',
      ...(modal?.mode === 'create' ? { password: form.password } : {}),
    };

    setSaving(true);
    window.setTimeout(() => {
      const result =
        modal?.mode === 'edit' ? updateUser(modal.user.id, payload) : addUser(payload);
      setSaving(false);
      if (!result.ok) {
        setFormError(result.message);
        return;
      }
      toast.success(
        modal?.mode === 'edit' ? 'Profile updated' : 'Account created',
        modal?.mode === 'edit'
          ? `${payload.name}'s details are saved.`
          : `${payload.name} can now sign in with the password you set.`
      );
      closeModal();
    }, 320);
  };

  const confirmToggle = () => {
    if (!toggleTarget) return;
    setToggling(true);
    window.setTimeout(() => {
      const result = toggleUserActive(toggleTarget.id);
      setToggling(false);
      if (!result.ok) {
        toast.error('Could not update access', result.message);
      } else {
        toast.info(
          toggleTarget.isActive ? 'Account deactivated' : 'Account reactivated',
          `${toggleTarget.name} ${toggleTarget.isActive ? 'can no longer sign in' : 'can sign in again'}.`
        );
      }
      setToggleTarget(null);
    }, 260);
  };

  const columns = [
    {
      key: 'name',
      header: tab === 'students' ? 'Student' : 'Warden',
      render: (user) => (
        <div className="cell-main">
          <Avatar name={user.name} size={32} />
          <div>
            <div className="cell-title">{user.name}</div>
            <div className="cell-sub">{user.email}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'identity',
      header: tab === 'students' ? 'Roll / department' : 'Department',
      render: (user) =>
        tab === 'students' ? (
          <>
            <div className="mono" style={{ fontSize: '0.76rem' }}>
              {user.rollNumber || '—'}
            </div>
            <div className="cell-sub">
              {user.department || '—'} · Year {user.year || '—'}
            </div>
          </>
        ) : (
          <>
            <div style={{ fontSize: '0.82rem' }}>{user.department || 'Student Welfare'}</div>
            <div className="cell-sub">{user.hostel || 'All hostels'}</div>
          </>
        ),
    },
    {
      key: 'room',
      header: tab === 'students' ? 'Room' : 'Phone',
      render: (user) => {
        if (tab === 'wardens') return <span className="small">{user.phone || '—'}</span>;
        const allotment = activeAllotment(state, user.id);
        const room = allotment ? state.rooms.find((item) => item.id === allotment.roomId) : null;
        return room ? (
          <div>
            <span className="cell-mono">
              {room.block}-{room.roomNumber}
            </span>
            <div className="cell-sub">Bed {allotment.bedNumber}</div>
          </div>
        ) : (
          <Badge tone="gold">Unassigned</Badge>
        );
      },
    },
    {
      key: 'joined',
      header: 'Contact',
      render: (user) => <span className="small muted">{user.phone || '—'}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (user) => (
        <Badge tone={user.isActive ? 'green' : 'neutral'}>{user.isActive ? 'Active' : 'Inactive'}</Badge>
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (user) => (
        <div className="row-actions" onClick={(event) => event.stopPropagation()}>
          <button
            type="button"
            className="icon-btn"
            aria-label={`Edit ${user.name}`}
            title="Edit"
            onClick={() => openEdit(user)}
          >
            <Pencil size={14} />
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label={user.isActive ? `Deactivate ${user.name}` : `Reactivate ${user.name}`}
            title={user.isActive ? 'Deactivate' : 'Reactivate'}
            onClick={() => setToggleTarget(user)}
            disabled={user.id === currentUser.id}
          >
            {user.isActive ? <UserX size={14} /> : <UserCheck size={14} />}
          </button>
        </div>
      ),
    },
  ];

  const activeStudents = students.filter((user) => user.isActive).length;

  return (
    <div className="page">
      <PageHeader
        eyebrow="Administration"
        title="People"
        description="Students and wardens, their rooms, and who can sign in."
        actions={
          <Button variant="primary" size="sm" icon={Plus} onClick={openCreate}>
            Add {tab === 'students' ? 'student' : 'warden'}
          </Button>
        }
      />

      <div className="grid grid-3" style={{ marginBottom: 16 }}>
        <Card style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 18px' }}>
          <span className="section-icon" style={{ width: 34, height: 34 }}>
            <Users size={16} />
          </span>
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', lineHeight: 1.1 }}>
              {students.length}
            </div>
            <div className="tiny muted">students · {activeStudents} active</div>
          </div>
        </Card>
        <Card style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 18px' }}>
          <span className="section-icon" style={{ width: 34, height: 34, background: 'var(--gold-soft)', color: '#8a6215' }}>
            <ShieldCheck size={16} />
          </span>
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', lineHeight: 1.1 }}>
              {wardens.length}
            </div>
            <div className="tiny muted">wardens on duty</div>
          </div>
        </Card>
        <Card style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 18px' }}>
          <span className="section-icon" style={{ width: 34, height: 34, background: 'var(--terracotta-soft)', color: '#9d4c2b' }}>
            <UserRound size={16} />
          </span>
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', lineHeight: 1.1 }}>
              {students.filter((user) => activeAllotment(state, user.id)).length}
            </div>
            <div className="tiny muted">students with a room</div>
          </div>
        </Card>
      </div>

      <div className="row-between" style={{ marginBottom: 14 }}>
        <Tabs
          id="people-tabs"
          value={tab}
          onChange={setTab}
          items={[
            { id: 'students', label: 'Students', count: students.length },
            { id: 'wardens', label: 'Wardens', count: wardens.length },
          ]}
        />
        <div className="toolbar">
          <SearchField value={search} onChange={setSearch} placeholder="Search name, roll, email…" />
          <select className="toolbar-select" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="all">Any status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
          <select className="toolbar-select" value={sort} onChange={(event) => setSort(event.target.value)}>
            <option value="name">Name A–Z</option>
            <option value="year">Year</option>
            <option value="status">Status</option>
          </select>
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        onRowClick={openEdit}
        emptyIcon={SearchX}
        emptyTitle="Nobody matches"
        emptyDescription="Try a different search, or add a new account."
        footer={
          filtered.length ? (
            <Pagination page={current} pages={pages} total={filtered.length} limit={limit} onChange={setPage} />
          ) : null
        }
      />

      <div className="row wrap small muted" style={{ marginTop: 12, gap: 8 }}>
        <Info size={13} />
        <span>
          Deactivating an account blocks sign-in but keeps the room and complaint history intact.
        </span>
      </div>

      <Modal
        open={Boolean(modal)}
        onClose={closeModal}
        title={modal?.mode === 'edit' ? 'Edit account' : `Add ${form.role === 'warden' ? 'warden' : 'student'}`}
        description={
          modal?.mode === 'edit'
            ? 'Update contact details, roll number or department.'
            : 'The account can sign in as soon as it is created.'
        }
        footer={
          <>
            <Button variant="ghost" onClick={closeModal}>
              Cancel
            </Button>
            <Button variant="primary" icon={CheckCircle2} loading={saving} onClick={handleSave}>
              {modal?.mode === 'edit' ? 'Save changes' : 'Create account'}
            </Button>
          </>
        }
      >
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
            {modal?.mode === 'create' ? (
              <Field
                label="Temporary password"
                value={form.password}
                onChange={(event) => setForm({ ...form, password: event.target.value })}
                hint="At least 6 characters. Share it with the person."
              />
            ) : (
              <Field
                label="Role"
                value={form.role === 'warden' ? 'Warden' : 'Student'}
                disabled
                hint="Roles are fixed after creation in this demo."
              />
            )}
            <Field
              label="Phone"
              value={form.phone}
              onChange={(event) => setForm({ ...form, phone: event.target.value })}
            />
            {form.role === 'student' ? (
              <>
                <Field
                  label="Roll number"
                  value={form.rollNumber}
                  onChange={(event) => setForm({ ...form, rollNumber: event.target.value.toUpperCase() })}
                />
                <Field
                  label="Department"
                  value={form.department}
                  onChange={(event) => setForm({ ...form, department: event.target.value })}
                />
                <Field
                  label="Year"
                  select
                  value={form.year}
                  onChange={(event) => setForm({ ...form, year: event.target.value })}
                  options={YEAR_OPTIONS}
                />
              </>
            ) : (
              <>
                <Field
                  label="Department"
                  value={form.department}
                  onChange={(event) => setForm({ ...form, department: event.target.value })}
                />
                <Field
                  label="Assigned hostel"
                  select
                  value={form.hostel}
                  onChange={(event) => setForm({ ...form, hostel: event.target.value })}
                  options={hostels.map((item) => ({ value: item, label: item }))}
                />
              </>
            )}
          </div>
          {formError ? (
            <div className="notice notice-brick">
              <Info size={14} />
              <span>{formError}</span>
            </div>
          ) : null}
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        onClose={() => setToggleTarget(null)}
        onConfirm={confirmToggle}
        loading={toggling}
        title={toggleTarget?.isActive ? 'Deactivate account?' : 'Reactivate account?'}
        description={
          toggleTarget?.isActive
            ? `${toggleTarget?.name} will not be able to sign in. Their room and history are kept.`
            : `${toggleTarget?.name} will be able to sign in again.`
        }
        confirmLabel={toggleTarget?.isActive ? 'Deactivate' : 'Reactivate'}
        tone={toggleTarget?.isActive ? 'danger' : 'primary'}
      />
    </div>
  );
}
