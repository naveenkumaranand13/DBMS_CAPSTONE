import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Info,
  MessageSquareWarning,
  Send,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { useDemo } from '../data/DemoContext';
import { CATEGORY_LABELS } from '../data/mockData';
import { formatDate, formatDateTime, getWardens, timeAgo } from '../data/selectors';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  SectionHeader,
  useToast,
} from '../components/ui';

const STATUS_ICON = {
  pending: MessageSquareWarning,
  in_progress: Wrench,
  resolved: CheckCircle2,
};

const STATUS_LABEL = {
  pending: 'Submitted',
  in_progress: 'Work started',
  resolved: 'Resolved',
};

export function ComplaintDetail() {
  const { id } = useParams();
  const { state, currentUser, userById, roomById, assignComplaint, updateComplaintStatus, addComplaintRemark } =
    useDemo();
  const navigate = useNavigate();
  const toast = useToast();
  const reduced = useReducedMotion();

  const complaint = state.complaints.find((item) => item.id === id);
  const [assignTo, setAssignTo] = useState('');
  const [remark, setRemark] = useState('');
  const [statusTarget, setStatusTarget] = useState(null);
  const [statusRemark, setStatusRemark] = useState('');
  const [statusError, setStatusError] = useState('');

  if (!complaint) {
    return (
      <div className="page page-narrow">
        <PageHeader eyebrow="Complaints" title="Complaint not found" />
        <Card>
          <EmptyState
            icon={MessageSquareWarning}
            title="This ticket does not exist"
            description="It may have been removed when the demo data was reset."
            action={
              <Button variant="primary" size="sm" icon={ArrowLeft} onClick={() => navigate('/app/complaints')}>
                Back to complaints
              </Button>
            }
          />
        </Card>
      </div>
    );
  }

  const student = userById(complaint.studentId);
  const room = complaint.roomId ? roomById(complaint.roomId) : null;
  const warden = complaint.assignedTo ? userById(complaint.assignedTo) : null;
  const wardens = getWardens(state.users);
  const canManage = currentUser.role === 'warden' || currentUser.role === 'admin';
  const isOwner = complaint.studentId === currentUser.id;

  const nextStatus =
    complaint.status === 'pending'
      ? 'in_progress'
      : complaint.status === 'in_progress'
        ? 'resolved'
        : null;

  const openStatusModal = (target) => {
    setStatusTarget(target);
    setStatusRemark(
      target === 'in_progress' ? 'The warden has started work on this complaint.' : ''
    );
    setStatusError('');
  };

  const handleStatus = () => {
    if (!statusTarget) return;
    if (statusTarget === 'resolved' && !statusRemark.trim()) {
      setStatusError('A closing remark is required so the student knows what was done.');
      return;
    }
    const result = updateComplaintStatus(complaint.id, statusTarget, statusRemark);
    if (!result.ok) {
      setStatusError(result.message);
      return;
    }
    toast.success(
      statusTarget === 'resolved' ? 'Complaint resolved' : 'Work started',
      statusTarget === 'resolved'
        ? `${complaint.ticketId} is closed and the student has been notified.`
        : `${complaint.ticketId} is now in progress.`
    );
    setStatusTarget(null);
    setStatusRemark('');
  };

  const handleAssign = () => {
    const target = assignTo || wardens[0]?.id;
    if (!target) {
      toast.error('No warden available', 'There is no active warden to assign this to.');
      return;
    }
    const result = assignComplaint(complaint.id, target);
    if (!result.ok) {
      toast.error('Could not assign', result.message);
      return;
    }
    toast.success('Complaint assigned', `${userById(target)?.name} now owns this ticket.`);
    setAssignTo('');
  };

  const handleRemark = (event) => {
    event.preventDefault();
    if (!remark.trim()) return;
    const result = addComplaintRemark(complaint.id, remark);
    if (!result.ok) {
      toast.error('Could not add remark', result.message);
      return;
    }
    setRemark('');
    toast.success('Remark added', 'The student can see it in the timeline.');
  };

  return (
    <div className="page page-narrow">
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        onClick={() => navigate('/app/complaints')}
        style={{ marginBottom: 14 }}
      >
        <ArrowLeft size={14} /> Back to complaints
      </button>

      <PageHeader
        eyebrow={<span className="mono">{complaint.ticketId}</span>}
        title={complaint.title}
        description={`${CATEGORY_LABELS[complaint.category]} · raised ${timeAgo(complaint.createdAt)} by ${
          isOwner ? 'you' : student?.name
        }`}
        actions={
          <>
            <Badge status={complaint.priority} />
            <Badge status={complaint.status} />
            {canManage && nextStatus ? (
              <Button variant="primary" size="sm" icon={nextStatus === 'resolved' ? CheckCircle2 : Wrench} onClick={() => openStatusModal(nextStatus)}>
                {nextStatus === 'resolved' ? 'Mark resolved' : 'Start work'}
              </Button>
            ) : null}
          </>
        }
      />

      <div className="grid grid-main">
        <div className="stack">
          <Card>
            <SectionHeader
              icon={MessageSquareWarning}
              title="What the student reported"
              description={formatDateTime(complaint.createdAt)}
            />
            <p style={{ fontSize: '0.9rem', lineHeight: 1.6, color: 'var(--text-soft)' }}>
              {complaint.description}
            </p>
            {complaint.imageUrl ? (
              <img
                src={complaint.imageUrl}
                alt="Attachment for this complaint"
                style={{
                  marginTop: 14,
                  width: '100%',
                  maxHeight: 320,
                  objectFit: 'cover',
                  borderRadius: 12,
                  border: '1px solid var(--line)',
                }}
              />
            ) : null}
            {complaint.status === 'resolved' ? (
              <div className="notice notice-forest" style={{ marginTop: 16 }}>
                <CheckCircle2 size={15} />
                <span>
                  <strong>Resolved {formatDate(complaint.resolvedAt)}.</strong> {complaint.wardenRemark}
                </span>
              </div>
            ) : complaint.wardenRemark ? (
              <div className="remark-box" style={{ marginTop: 16 }}>
                <span className="tiny muted strong" style={{ display: 'block', marginBottom: 4 }}>
                  Latest warden remark
                </span>
                {complaint.wardenRemark}
              </div>
            ) : null}
          </Card>

          <Card>
            <SectionHeader
              icon={Clock3}
              title="Timeline"
              description="Every status change, with who made it and when."
            />
            <motion.div
              className="timeline"
              initial={reduced ? false : 'hidden'}
              animate="show"
              variants={{ hidden: {}, show: { transition: { staggerChildren: 0.1 } } }}
            >
              {complaint.statusHistory.map((entry, index) => {
                const Icon = STATUS_ICON[entry.status] || Clock3;
                const isLast = index === complaint.statusHistory.length - 1;
                const actor = userById(entry.changedBy);
                return (
                  <motion.div
                    key={`${entry.status}-${entry.changedAt}-${index}`}
                    className="timeline-item"
                    variants={{
                      hidden: { opacity: 0, x: -8 },
                      show: { opacity: 1, x: 0 },
                    }}
                    transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <div className="timeline-rail">
                      <span className={`timeline-node ${isLast ? 'is-current' : 'is-done'}`}>
                        <Icon size={12} />
                      </span>
                      {!isLast ? <span className="timeline-line" /> : null}
                    </div>
                    <div className="timeline-content">
                      <div className="row-between" style={{ gap: 8 }}>
                        <strong>{STATUS_LABEL[entry.status] || entry.status}</strong>
                        <span className="tiny muted">{formatDateTime(entry.changedAt)}</span>
                      </div>
                      <p>{entry.remark}</p>
                      <div className="timeline-meta">
                        <Avatar name={actor?.name || 'System'} size={18} />
                        <span>{actor?.name || 'System'}</span>
                        <span>·</span>
                        <span style={{ textTransform: 'capitalize' }}>{actor?.role || 'system'}</span>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          </Card>
        </div>

        <div className="stack">
          <Card>
            <SectionHeader icon={ClipboardCheck} title="Ticket details" />
            <div className="stack-sm">
              <div className="row" style={{ gap: 10 }}>
                <Avatar name={student?.name || 'Student'} size={38} />
                <div>
                  <div className="cell-title" style={{ fontSize: '0.86rem' }}>
                    {student?.name}
                  </div>
                  <div className="tiny muted">
                    {student?.rollNumber} · {student?.department}
                  </div>
                </div>
              </div>
              <div className="divider" />
              <div className="row-between small">
                <span className="muted">Room</span>
                <strong>{room ? `${room.block}-${room.roomNumber}` : 'No room on record'}</strong>
              </div>
              <div className="row-between small">
                <span className="muted">Category</span>
                <strong>{CATEGORY_LABELS[complaint.category]}</strong>
              </div>
              <div className="row-between small">
                <span className="muted">Priority</span>
                <Badge status={complaint.priority} />
              </div>
              <div className="row-between small">
                <span className="muted">Assigned to</span>
                <strong>{warden?.name || 'Unassigned'}</strong>
              </div>
              <div className="row-between small">
                <span className="muted">Last update</span>
                <strong>{formatDate(complaint.updatedAt)}</strong>
              </div>
            </div>
          </Card>

          {canManage ? (
            <Card>
              <SectionHeader
                icon={UserCheck}
                title="Warden actions"
                description="Assign the ticket and keep the timeline current."
              />
              <div className="stack">
                <div className="stack-sm">
                  <Field
                    label="Assign to warden"
                    select
                    value={assignTo || complaint.assignedTo || wardens[0]?.id || ''}
                    onChange={(event) => setAssignTo(event.target.value)}
                    options={wardens.map((item) => ({ value: item.id, label: item.name }))}
                  />
                  <Button variant="secondary" size="sm" icon={UserCheck} onClick={handleAssign}>
                    {complaint.assignedTo ? 'Reassign ticket' : 'Assign ticket'}
                  </Button>
                </div>

                <div className="divider" />

                {nextStatus ? (
                  <Button
                    variant={nextStatus === 'resolved' ? 'primary' : 'secondary'}
                    size="sm"
                    icon={nextStatus === 'resolved' ? CheckCircle2 : Wrench}
                    onClick={() => openStatusModal(nextStatus)}
                  >
                    {nextStatus === 'resolved' ? 'Resolve with a remark' : 'Move to in progress'}
                  </Button>
                ) : (
                  <div className="notice notice-forest">
                    <CheckCircle2 size={14} />
                    <span>This ticket is closed. The timeline is read-only.</span>
                  </div>
                )}

                <div className="divider" />

                <form className="stack-sm" onSubmit={handleRemark}>
                  <Field
                    label="Add a remark without changing status"
                    textarea
                    rows={3}
                    value={remark}
                    onChange={(event) => setRemark(event.target.value)}
                  />
                  <Button
                    type="submit"
                    variant="ghost"
                    size="sm"
                    icon={Send}
                    disabled={!remark.trim()}
                    style={{ alignSelf: 'flex-start' }}
                  >
                    Post remark
                  </Button>
                </form>
              </div>
            </Card>
          ) : (
            <Card>
              <SectionHeader icon={Info} title="What happens next" />
              <div className="stack-sm small muted">
                <p>
                  The warden reviews your complaint, assigns it to the right person and updates the
                  status as work progresses.
                </p>
                <p>
                  You will receive a notification at each step. If you have more details, add them
                  to the original description when you speak to the warden.
                </p>
                <div className="notice notice-gold">
                  <Clock3 size={14} />
                  <span>Most complaints on this floor are picked up within a day.</span>
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>

      <Modal
        open={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        title={statusTarget === 'resolved' ? 'Resolve complaint' : 'Start work'}
        description={
          statusTarget === 'resolved'
            ? 'A closing remark is required and is shown to the student.'
            : 'Let the student know what is happening. This can be edited later.'
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setStatusTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              icon={statusTarget === 'resolved' ? CheckCircle2 : Wrench}
              onClick={handleStatus}
            >
              {statusTarget === 'resolved' ? 'Resolve complaint' : 'Mark in progress'}
            </Button>
          </>
        }
      >
        <div className="stack">
          <Field
            label={statusTarget === 'resolved' ? 'Closing remark' : 'Remark (optional)'}
            textarea
            rows={4}
            value={statusRemark}
            onChange={(event) => {
              setStatusRemark(event.target.value);
              setStatusError('');
            }}
            error={statusError}
            hint={
              statusTarget === 'resolved'
                ? 'Say what was fixed, and anything the student should watch for.'
                : 'For example: “Electrician visiting tomorrow morning.”'
            }
          />
          <div className="notice">
            <Info size={14} />
            <span>
              The student is notified immediately and the entry is appended to the timeline.
            </span>
          </div>
        </div>
      </Modal>
    </div>
  );
}
