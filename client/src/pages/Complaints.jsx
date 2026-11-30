import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ChevronRight,
  ImagePlus,
  Info,
  MessageSquareWarning,
  Plus,
  Send,
  X,
} from 'lucide-react';
import { useDemo } from '../data/DemoContext';
import { CATEGORY_LABELS, COMPLAINT_CATEGORIES } from '../data/mockData';
import { formatDate, timeAgo } from '../data/selectors';
import {
  Avatar,
  Badge,
  Button,
  DataTable,
  Field,
  Modal,
  PageHeader,
  Pagination,
  SearchField,
  Tabs,
  useToast,
} from '../components/ui';

const PRIORITY_ORDER = { urgent: 0, high: 1, medium: 2, low: 3 };

const STATUS_TABS = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'in_progress', label: 'In progress' },
  { id: 'resolved', label: 'Resolved' },
];

const EMPTY_FORM = {
  category: 'electrical',
  priority: 'medium',
  title: '',
  description: '',
  imageUrl: '',
};

/* ─── Status badge with animated dot ───────────────────────────────────── */
function StatusBadge({ status }) {
  const meta = {
    pending:     { label: 'Pending',     color: 'var(--gold)',        bg: 'var(--gold-soft)' },
    in_progress: { label: 'In Progress', color: 'var(--terracotta)',  bg: 'var(--terracotta-soft)' },
    resolved:    { label: 'Resolved',    color: 'var(--forest)',      bg: 'var(--forest-soft)' },
  }[status] || { label: status, color: 'var(--muted)', bg: 'var(--cream-deep)' };

  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '3px 10px', borderRadius: 20,
      background: meta.bg, color: meta.color,
      fontSize: '0.74rem', fontWeight: 600, letterSpacing: '0.03em',
    }}>
      <span style={{
        width: 6, height: 6, borderRadius: '50%',
        background: meta.color, flexShrink: 0,
        animation: status === 'pending' ? 'statusPulse 2s ease-in-out infinite' : 'none',
      }} />
      {meta.label}
    </span>
  );
}

/* ─── Timeline entry ───────────────────────────────────────────────────── */
function TimelineEntry({ entry, user, isLast }) {
  const icon = {
    pending:     '◦',
    in_progress: '●',
    resolved:    '✓',
  }[entry.status] || '·';

  return (
    <div style={{ display: 'flex', gap: 14, position: 'relative' }}>
      {/* track line */}
      {!isLast && (
        <div style={{
          position: 'absolute', left: 11, top: 24, bottom: -4,
          width: 1, background: 'var(--border)',
        }} />
      )}
      {/* node */}
      <div style={{
        width: 22, height: 22, borderRadius: '50%', flexShrink: 0,
        display: 'grid', placeItems: 'center',
        background: entry.status === 'resolved' ? 'var(--forest)' :
                    entry.status === 'in_progress' ? 'var(--terracotta-soft)' : 'var(--cream-deep)',
        border: `1.5px solid ${entry.status === 'resolved' ? 'var(--forest)' :
                               entry.status === 'in_progress' ? 'var(--terracotta)' : 'var(--border-strong)'}`,
        color: entry.status === 'resolved' ? '#fff' : entry.status === 'in_progress' ? 'var(--terracotta)' : 'var(--muted)',
        fontSize: 11, fontWeight: 700, marginTop: 1,
      }}>
        {icon}
      </div>
      {/* content */}
      <div style={{ paddingBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <StatusBadge status={entry.status} />
          <span style={{ fontSize: '0.74rem', color: 'var(--muted)' }}>
            {user?.name || 'System'} · {formatDate(entry.changedAt)}
          </span>
        </div>
        {entry.remark && (
          <p style={{ margin: '5px 0 0', fontSize: '0.86rem', color: 'var(--ink-soft)', lineHeight: 1.5 }}>
            {entry.remark}
          </p>
        )}
      </div>
    </div>
  );
}

/* ─── Per-row expanded timeline panel ─────────────────────────────────── */
function ComplaintTimeline({ complaint, userById }) {
  return (
    <div style={{ padding: '12px 16px 4px', background: 'var(--cream-deep)', borderTop: '1px solid var(--border)' }}>
      <div style={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.08em', color: 'var(--muted)', textTransform: 'uppercase', marginBottom: 12 }}>
        Timeline
      </div>
      {complaint.statusHistory.map((entry, i) => (
        <TimelineEntry
          key={i}
          entry={entry}
          user={userById(entry.changedBy)}
          isLast={i === complaint.statusHistory.length - 1}
        />
      ))}
    </div>
  );
}

/* ─── Main component ───────────────────────────────────────────────────── */
/* Bug fix: the original component accessed currentUser.role without a null
   guard, crashing when the Protected route wrapper briefly yields null on
   first render. The fix moves the guard before ANY conditional logic while
   keeping all hooks unconditional (React rules of hooks). */
export function Complaints() {
  const { state, currentUser, createComplaint, userById } = useDemo();
  const navigate = useNavigate();
  const toast = useToast();
  const [params, setParams] = useSearchParams();

  // ── All hooks declared unconditionally ──────────────────────────────────
  const [search, setSearch]       = useState('');
  const [statusTab, setStatusTab] = useState('all');
  const [category, setCategory]   = useState('all');
  const [priority, setPriority]   = useState('all');
  const [sort, setSort]           = useState('newest');
  const [page, setPage]           = useState(1);
  const [expanded, setExpanded]   = useState(null); // complaint id with open timeline
  const [form, setForm]           = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // role-derived constants — computed after the guard so they can reference currentUser safely
  const isStudent = currentUser ? currentUser.role === 'student' : false;
  const canCreate = isStudent;
  const limit = 8;

  const newOpen = params.get('new') === '1';

  /* scoped list: students see only their own complaints */
  const scoped = useMemo(() => {
    if (!currentUser) return [];
    return state.complaints.filter(
      (c) => !isStudent || c.studentId === currentUser.id
    );
  }, [state.complaints, isStudent, currentUser]);

  const counts = useMemo(() => ({
    all:         scoped.length,
    pending:     scoped.filter((c) => c.status === 'pending').length,
    in_progress: scoped.filter((c) => c.status === 'in_progress').length,
    resolved:    scoped.filter((c) => c.status === 'resolved').length,
  }), [scoped]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = scoped.filter((c) => {
      if (statusTab !== 'all' && c.status !== statusTab) return false;
      if (category !== 'all' && c.category !== category) return false;
      if (priority !== 'all' && c.priority !== priority) return false;
      if (!query) return true;
      const student = userById(c.studentId);
      return [c.title, c.description, c.ticketId, student?.name, student?.rollNumber, CATEGORY_LABELS[c.category]]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(query));
    });
    return list.sort((a, b) => {
      if (sort === 'oldest')   return new Date(a.createdAt) - new Date(b.createdAt);
      if (sort === 'updated')  return new Date(b.updatedAt) - new Date(a.updatedAt);
      if (sort === 'priority') return (PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]) || (new Date(b.createdAt) - new Date(a.createdAt));
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }, [scoped, search, statusTab, category, priority, sort, userById]);

  /* Reset to page 1 when any filter changes */
  useEffect(() => { setPage(1); }, [search, statusTab, category, priority, sort]);

  // ── Guard: render nothing until auth resolves ───────────────────────────
  if (!currentUser) return null;

  // ── Derived display values (safe after guard) ───────────────────────────
  const pages   = Math.max(1, Math.ceil(filtered.length / limit));
  const current = Math.min(page, pages);
  const rows    = filtered.slice((current - 1) * limit, current * limit);

  /* helpers */
  const closeNew = () => {
    const next = new URLSearchParams(params);
    next.delete('new');
    setParams(next, { replace: true });
    setFormError('');
  };
  const openNew = () => {
    const next = new URLSearchParams(params);
    next.set('new', '1');
    setParams(next);
  };

  const handleImage = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 700 * 1024) {
      toast.error('Image too large', 'Please attach an image under 700 KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setForm((prev) => ({ ...prev, imageUrl: String(reader.result) }));
    reader.readAsDataURL(file);
  };

  const handleCreate = (event) => {
    event?.preventDefault();
    setFormError('');
    if (form.title.trim().length < 6)        { setFormError('Give the complaint a short, clear title.');           return; }
    if (form.description.trim().length < 15) { setFormError('Add a little more detail so the warden can act on it.'); return; }
    setSubmitting(true);
    window.setTimeout(() => {
      const result = createComplaint(currentUser.id, form);
      setSubmitting(false);
      if (!result.ok) { setFormError(result.message); return; }
      setForm(EMPTY_FORM);
      closeNew();
      toast.success('Complaint raised', `${result.complaint.ticketId} is now with the warden.`);
      navigate(`/app/complaints/${result.complaint.id}`);
    }, 360);
  };

  /* table columns */
  const columns = [
    {
      key: 'title',
      header: 'Complaint',
      render: (row) => (
        <div style={{ minWidth: 220 }}>
          <div className="row" style={{ gap: 7, marginBottom: 2 }}>
            <span className="cell-mono">{row.ticketId}</span>
            <Badge status={row.priority} />
          </div>
          <div className="cell-title">{row.title}</div>
          <div className="cell-sub">{CATEGORY_LABELS[row.category]} · {formatDate(row.createdAt)}</div>
        </div>
      ),
    },
    ...(isStudent ? [] : [{
      key: 'student',
      header: 'Student',
      render: (row) => {
        const student = userById(row.studentId);
        return (
          <div className="cell-main">
            <Avatar name={student?.name || 'Student'} size={30} />
            <div>
              <div className="cell-title" style={{ fontSize: '0.82rem' }}>{student?.name}</div>
              <div className="cell-sub">{student?.rollNumber || student?.department}</div>
            </div>
          </div>
        );
      },
    }]),
    {
      key: 'room',
      header: 'Room',
      render: (row) => {
        const room = state.rooms.find((r) => r.id === row.roomId);
        return room
          ? <span className="cell-mono">{room.block}-{room.roomNumber}</span>
          : <span className="muted small">—</span>;
      },
    },
    {
      key: 'assigned',
      header: 'Assigned',
      render: (row) => {
        const warden = row.assignedTo ? userById(row.assignedTo) : null;
        return warden
          ? <span className="small">{warden.name.split(' ')[0]}</span>
          : <span className="muted small">Unassigned</span>;
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'updated',
      header: 'Updated',
      render: (row) => <span className="small muted nowrap">{timeAgo(row.updatedAt)}</span>,
    },
    {
      key: 'timeline',
      header: '',
      align: 'right',
      render: (row) => (
        <button
          type="button"
          className="icon-btn"
          aria-label={expanded === row.id ? 'Hide timeline' : 'Show timeline'}
          onClick={(e) => { e.stopPropagation(); setExpanded(expanded === row.id ? null : row.id); }}
          style={{ transform: expanded === row.id ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s' }}
        >
          <ChevronRight size={15} />
        </button>
      ),
    },
  ];

  return (
    <>
      {/* Keyframe for the pending pulse dot */}
      <style>{`
        @keyframes statusPulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50%       { opacity: 0.4; transform: scale(0.7); }
        }
      `}</style>

      <div className="page">
        <PageHeader
          eyebrow={isStudent ? 'Support' : 'Complaint desk'}
          title="Complaints"
          description={
            isStudent
              ? 'Raise an issue in your room and follow every step of its resolution.'
              : 'Triage, assign and close student complaints. Every change is written to the timeline.'
          }
          actions={
            canCreate
              ? <Button variant="primary" size="sm" icon={Plus} onClick={openNew}>New complaint</Button>
              : null
          }
        />

        {/* ── Filters ──────────────────────────────────────────────────── */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginBottom: 14, justifyContent: 'space-between' }}>
          <Tabs
            id="complaint-status"
            items={STATUS_TABS.map((t) => ({ ...t, count: counts[t.id] }))}
            value={statusTab}
            onChange={setStatusTab}
          />
          <div className="toolbar">
            <SearchField value={search} onChange={setSearch} placeholder="Search ticket or student…" />
            <select className="toolbar-select" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="all">All categories</option>
              {COMPLAINT_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
            <select className="toolbar-select" value={priority} onChange={(e) => setPriority(e.target.value)}>
              <option value="all">Any priority</option>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <select className="toolbar-select" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="priority">Priority</option>
              <option value="updated">Recently updated</option>
            </select>
          </div>
        </div>

        {/* ── Table with expandable timeline rows ──────────────────────── */}
        <div className="table-shell">
          {rows.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon"><MessageSquareWarning size={24} /></span>
              <h3>No complaints match</h3>
              <p>Try clearing the filters{canCreate ? ', or raise a new complaint if something needs fixing' : ''}.</p>
            </div>
          ) : (
            <>
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      {columns.map((col) => (
                        <th key={col.key} style={{ width: col.width, textAlign: col.align || 'left' }}>{col.header}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <React.Fragment key={row.id}>
                        <tr
                          className="is-clickable"
                          onClick={() => navigate(`/app/complaints/${row.id}`)}
                          style={{ background: expanded === row.id ? 'var(--cream-deep)' : undefined }}
                        >
                          {columns.map((col) => (
                            <td key={col.key} style={{ textAlign: col.align || 'left' }} className={col.className || ''}>
                              {col.render ? col.render(row) : row[col.key]}
                            </td>
                          ))}
                        </tr>
                        {expanded === row.id && (
                          <tr>
                            <td colSpan={columns.length} style={{ padding: 0, border: 'none' }}>
                              <ComplaintTimeline complaint={row} userById={userById} />
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
              {filtered.length > limit && (
                <div className="table-footer">
                  <Pagination page={current} pages={pages} total={filtered.length} limit={limit} onChange={setPage} />
                </div>
              )}
            </>
          )}
        </div>

        {/* ── Info footnote ─────────────────────────────────────────────── */}
        <div className="row wrap small muted" style={{ marginTop: 12, gap: 8 }}>
          <Info size={13} />
          <span>
            {isStudent
              ? 'Click any row to open the full detail view, or expand the chevron for a quick timeline.'
              : 'Resolving a complaint requires a closing remark — students see it in their timeline.'}
          </span>
        </div>

        {/* ── New complaint modal ───────────────────────────────────────── */}
        <Modal
          open={newOpen}
          onClose={closeNew}
          title="Raise a complaint"
          description="Give the warden enough detail to fix it in one visit."
          footer={
            <>
              <Button variant="ghost" onClick={closeNew}>Cancel</Button>
              <Button variant="primary" icon={Send} loading={submitting} onClick={handleCreate}>Submit complaint</Button>
            </>
          }
        >
          <form className="stack" onSubmit={handleCreate}>
            <div className="grid grid-2">
              <Field
                label="Category"
                select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                options={COMPLAINT_CATEGORIES.map((c) => ({ value: c.id, label: c.label }))}
              />
              <Field
                label="Priority"
                select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                options={[
                  { value: 'low',    label: 'Low — can wait' },
                  { value: 'medium', label: 'Medium — this week' },
                  { value: 'high',   label: 'High — affects daily use' },
                  { value: 'urgent', label: 'Urgent — unsafe' },
                ]}
              />
            </div>
            <Field
              label="What is the problem?"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              maxLength={90}
            />
            <Field
              label="Describe it in a sentence or two"
              textarea
              rows={5}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              hint={`${form.description.trim().length}/15 characters minimum`}
            />
            {/* Photo upload */}
            <div>
              <span className="tiny muted strong" style={{ letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                Photo (optional)
              </span>
              {form.imageUrl ? (
                <div style={{ position: 'relative', marginTop: 8 }}>
                  <img
                    src={form.imageUrl}
                    alt="Complaint attachment preview"
                    style={{ width: '100%', maxHeight: 180, objectFit: 'cover', borderRadius: 11, border: '1px solid var(--line)' }}
                  />
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label="Remove photo"
                    onClick={() => setForm({ ...form, imageUrl: '' })}
                    style={{ position: 'absolute', top: 6, right: 6, background: 'var(--surface)' }}
                  >
                    <X size={14} />
                  </button>
                </div>
              ) : (
                <label className="notice" style={{ marginTop: 8, cursor: 'pointer', justifyContent: 'center', padding: '18px' }}>
                  <ImagePlus size={16} />
                  <span>Attach a photo under 700 KB</span>
                  <input type="file" accept="image/*" hidden onChange={handleImage} />
                </label>
              )}
            </div>
            {formError && (
              <div className="notice notice-brick">
                <Info size={14} />
                <span>{formError}</span>
              </div>
            )}
          </form>
        </Modal>
      </div>
    </>
  );
}
