import React, { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  BedDouble,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Info,
  MapPin,
  MessageSquareWarning,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react';
import { useDemo } from '../../data/DemoContext';
import {
  formatDate,
  nextBedForRoom,
  roomOccupants,
  timeAgo,
} from '../../data/selectors';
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
  Tabs,
  useToast,
} from '../../components/ui';

const TYPE_LABELS = { single: 'Single', double: 'Double', triple: 'Triple' };

export function Approvals() {
  const {
    state,
    userById,
    roomById,
    approveAllotment,
    rejectAllotment,
    approveRoomChange,
    rejectRoomChange,
  } = useDemo();
  const toast = useToast();
  const reduced = useReducedMotion();

  const [tab, setTab] = useState('allotments');
  const [approve, setApprove] = useState(null); // { type, item }
  const [reject, setReject] = useState(null); // { type, item }
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [selectedBed, setSelectedBed] = useState(null);
  const [remark, setRemark] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const pendingAllotments = state.allotments.filter((item) => item.status === 'pending');
  const pendingChanges = state.roomChanges.filter((item) => item.status === 'pending');

  const isChange = approve?.type === 'change' || reject?.type === 'change';

  const candidates = useMemo(() => {
    if (!approve) return [];
    const request = approve.item;
    const excludeRoomId = approve.type === 'change' ? request.fromRoomId : null;
    const preferences = request.preferences || {};

    const score = (room) => {
      let value = 0;
      if (preferences.hostel && room.hostel === preferences.hostel) value += 8;
      if (preferences.block && room.block === preferences.block) value += 4;
      if (preferences.type && room.type === preferences.type) value += 4;
      if (
        preferences.floor !== undefined &&
        preferences.floor !== '' &&
        Number(preferences.floor) === Number(room.floor)
      ) {
        value += 2;
      }
      return value;
    };

    return state.rooms
      .filter(
        (room) =>
          room.id !== excludeRoomId &&
          room.status !== 'maintenance' &&
          room.occupiedBeds < room.capacity
      )
      .sort(
        (a, b) =>
          score(b) - score(a) ||
          a.hostel.localeCompare(b.hostel) ||
          a.block.localeCompare(b.block) ||
          a.roomNumber.localeCompare(b.roomNumber)
      );
  }, [approve, state.rooms]);

  const selectedRoom = selectedRoomId
    ? state.rooms.find((room) => room.id === selectedRoomId)
    : null;

  const openApprove = (type, item) => {
    const excludeRoomId = type === 'change' ? item.fromRoomId : null;
    const first = state.rooms
      .filter(
        (room) =>
          room.id !== excludeRoomId &&
          room.status !== 'maintenance' &&
          room.occupiedBeds < room.capacity
      )
      .sort((a, b) => {
        const preferences = item.preferences || {};
        const score = (room) =>
          (preferences.hostel && room.hostel === preferences.hostel ? 8 : 0) +
          (preferences.block && room.block === preferences.block ? 4 : 0) +
          (preferences.type && room.type === preferences.type ? 4 : 0);
        return score(b) - score(a);
      })[0];

    setApprove({ type, item });
    setReject(null);
    setError('');
    setRemark('');
    setSelectedRoomId(first?.id || '');
    setSelectedBed(first ? nextBedForRoom(state, first) : null);
  };

  const openReject = (type, item) => {
    setReject({ type, item });
    setApprove(null);
    setRejectReason('');
    setError('');
  };

  const chooseRoom = (room) => {
    setSelectedRoomId(room.id);
    setSelectedBed(nextBedForRoom(state, room));
  };

  const handleApprove = () => {
    if (!approve) return;
    if (!selectedRoom || !selectedBed) {
      setError('Choose a room with a free bed.');
      return;
    }
    setBusy(true);
    window.setTimeout(() => {
      const result =
        approve.type === 'change'
          ? approveRoomChange(approve.item.id, {
              roomId: selectedRoom.id,
              bedNumber: selectedBed,
              remark,
            })
          : approveAllotment(approve.item.id, {
              roomId: selectedRoom.id,
              bedNumber: selectedBed,
              remark,
            });
      setBusy(false);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      toast.success(
        approve.type === 'change' ? 'Room change approved' : 'Room allotted',
        `${selectedRoom.hostel.replace(' Hostel', '')} ${selectedRoom.block}-${selectedRoom.roomNumber}, bed ${selectedBed}. The student has been notified.`
      );
      setApprove(null);
    }, 360);
  };

  const handleReject = () => {
    if (!reject) return;
    if (!rejectReason.trim()) {
      setError('Give the student a short reason.');
      return;
    }
    setBusy(true);
    window.setTimeout(() => {
      const result =
        reject.type === 'change'
          ? rejectRoomChange(reject.item.id, rejectReason)
          : rejectAllotment(reject.item.id, rejectReason);
      setBusy(false);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      toast.info('Request declined', 'The student can see your reason and apply again.');
      setReject(null);
    }, 320);
  };

  const decisions = [
    ...state.allotments
      .filter((item) => ['active', 'rejected', 'transferred', 'vacated'].includes(item.status) && item.reviewedAt)
      .map((item) => ({ type: 'allotment', item, at: item.reviewedAt })),
    ...state.roomChanges
      .filter((item) => ['approved', 'rejected'].includes(item.status) && item.reviewedAt)
      .map((item) => ({ type: 'change', item, at: item.reviewedAt })),
  ]
    .sort((a, b) => new Date(b.at) - new Date(a.at))
    .slice(0, 5);

  const renderRequest = (type, item) => {
    const student = userById(item.studentId);
    const from = type === 'change' ? roomById(item.fromRoomId) : null;
    const preferences = item.preferences || {};
    return (
      <motion.div
        key={item.id}
        initial={reduced ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      >
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap' }}>
            <div style={{ flex: '1 1 320px', padding: '18px 20px' }}>
              <div className="row" style={{ gap: 10, alignItems: 'flex-start' }}>
                <Avatar name={student?.name || 'Student'} size={38} />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className="row-between">
                    <div>
                      <div className="cell-title" style={{ fontSize: '0.9rem' }}>
                        {student?.name}
                      </div>
                      <div className="tiny muted">
                        {student?.rollNumber} · {student?.department} · Year {student?.year}
                      </div>
                    </div>
                    <Badge tone={type === 'change' ? 'terracotta' : 'gold'} dot={false}>
                      {type === 'change' ? 'Room change' : 'Allotment'}
                    </Badge>
                  </div>

                  <div className="detail-list" style={{ marginTop: 12, gap: '9px 18px' }}>
                    <div className="detail-item">
                      <span>Preferred hostel</span>
                      <strong>{preferences.hostel?.replace(' Hostel', '') || 'Any'}</strong>
                    </div>
                    <div className="detail-item">
                      <span>Room type</span>
                      <strong>{TYPE_LABELS[preferences.type] || 'Any'}</strong>
                    </div>
                    <div className="detail-item">
                      <span>{type === 'change' ? 'Current room' : 'Preferred floor'}</span>
                      <strong>
                        {type === 'change'
                          ? from
                            ? `${from.block}-${from.roomNumber}`
                            : '—'
                          : preferences.floor || 'Any'}
                      </strong>
                    </div>
                    <div className="detail-item">
                      <span>Requested</span>
                      <strong>{timeAgo(item.appliedAt || item.createdAt)}</strong>
                    </div>
                  </div>

                  {type === 'change' ? (
                    <div className="remark-box" style={{ marginTop: 10 }}>
                      {item.reason}
                    </div>
                  ) : item.note ? (
                    <div className="remark-box" style={{ marginTop: 10 }}>
                      {item.note}
                    </div>
                  ) : null}
                </div>
              </div>
            </div>

            <div
              style={{
                flex: '0 1 250px',
                borderLeft: '1px solid var(--line)',
                background: 'var(--surface-2)',
                padding: '18px 20px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                gap: 8,
              }}
            >
              <Button variant="primary" size="sm" icon={ThumbsUp} onClick={() => openApprove(type, item)}>
                Approve &amp; assign bed
              </Button>
              <Button variant="ghost" size="sm" icon={ThumbsDown} onClick={() => openReject(type, item)}>
                Decline with a reason
              </Button>
              <div className="tiny muted" style={{ textAlign: 'center', marginTop: 2 }}>
                {type === 'change'
                  ? 'Old bed is released automatically'
                  : 'Matching preferences shown first'}
              </div>
            </div>
          </div>
        </Card>
      </motion.div>
    );
  };

  const list = tab === 'allotments' ? pendingAllotments : pendingChanges;

  return (
    <div className="page">
      <PageHeader
        eyebrow="Warden desk"
        title="Approvals"
        description="Every room application and change request that is still waiting for a decision."
        actions={
          <div className="row" style={{ gap: 8 }}>
            <Badge tone="gold">{pendingAllotments.length} allotments</Badge>
            <Badge tone="terracotta">{pendingChanges.length} changes</Badge>
          </div>
        }
      />

      <div className="row-between" style={{ marginBottom: 16 }}>
        <Tabs
          id="approval-tabs"
          value={tab}
          onChange={setTab}
          items={[
            { id: 'allotments', label: 'Room applications', count: pendingAllotments.length },
            { id: 'changes', label: 'Room changes', count: pendingChanges.length },
          ]}
        />
        <span className="tiny muted row" style={{ gap: 5 }}>
          <Clock3 size={12} /> Oldest requests first
        </span>
      </div>

      {list.length ? (
        <div className="stack">
          {[...list]
            .sort(
              (a, b) =>
                new Date(a.appliedAt || a.createdAt) - new Date(b.appliedAt || b.createdAt)
            )
            .map((item) => renderRequest(tab === 'allotments' ? 'allotment' : 'change', item))}
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={CheckCircle2}
            title={tab === 'allotments' ? 'No applications waiting' : 'No room changes waiting'}
            description="New requests will appear here as soon as students submit them."
          />
        </Card>
      )}

      <div style={{ marginTop: 24 }}>
        <SectionHeader
          icon={ClipboardCheck}
          title="Recent decisions"
          description="The last few approvals and declines across both queues."
        />
        <Card style={{ padding: 0 }}>
          {decisions.map(({ type, item, at }) => {
            const student = userById(item.studentId);
            const room = item.roomId ? roomById(item.roomId) : null;
            return (
              <div key={`${type}-${item.id}`} className="notif-item" style={{ cursor: 'default' }}>
                <span className={`notif-icon type-${type === 'change' ? 'room_change' : 'allotment'}`}>
                  {type === 'change' ? <ArrowRight size={14} /> : <BedDouble size={14} />}
                </span>
                <div className="notif-body">
                  <div className="row-between">
                    <strong>
                      {student?.name}
                      <span className="tiny muted" style={{ marginLeft: 6, fontWeight: 400 }}>
                        {type === 'change' ? 'room change' : 'allotment'}
                        {room ? ` · ${room.block}-${room.roomNumber}` : ''}
                      </span>
                    </strong>
                    <Badge status={item.status} />
                  </div>
                  <p>{item.remark || item.reviewRemark || 'Reviewed by the warden.'}</p>
                  <div className="notif-meta">{formatDate(at)}</div>
                </div>
              </div>
            );
          })}
          {!decisions.length ? (
            <EmptyState icon={ClipboardCheck} title="No decisions yet" description="Approvals will be logged here." />
          ) : null}
        </Card>
      </div>

      <Modal
        open={Boolean(approve)}
        onClose={() => setApprove(null)}
        title={isChange ? 'Approve room change' : 'Approve application'}
        description={
          approve
            ? `${userById(approve.item.studentId)?.name} · ${
                isChange ? 'move to a new room' : 'allot a bed'
              }. Preferences are sorted first.`
            : ''
        }
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setApprove(null)}>
              Cancel
            </Button>
            <Button variant="primary" icon={CheckCircle2} loading={busy} onClick={handleApprove}>
              {isChange ? 'Approve move' : 'Allot bed'}
            </Button>
          </>
        }
      >
        {approve ? (
          <div className="stack">
            {isChange ? (
              <div className="notice notice-gold">
                <Info size={14} />
                <span>
                  Approving creates a new allotment, marks the old one transferred and frees the
                  previous bed.
                </span>
              </div>
            ) : null}

            <div>
              <div className="row-between" style={{ marginBottom: 8 }}>
                <span className="tiny muted strong" style={{ letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                  Available rooms
                </span>
                <span className="tiny muted">{candidates.length} with a free bed</span>
              </div>
              <div className="stack-sm" style={{ maxHeight: 230, overflowY: 'auto', paddingRight: 4 }}>
                {candidates.map((room) => {
                  const active = room.id === selectedRoomId;
                  const occupants = roomOccupants(state, room.id);
                  return (
                    <button
                      key={room.id}
                      type="button"
                      onClick={() => chooseRoom(room)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        textAlign: 'left',
                        width: '100%',
                        padding: '9px 12px',
                        borderRadius: 10,
                        border: `1px solid ${active ? 'var(--forest)' : 'var(--line)'}`,
                        background: active ? 'var(--forest-soft)' : 'var(--surface)',
                        cursor: 'pointer',
                      }}
                    >
                      <span
                        style={{
                          width: 16,
                          height: 16,
                          borderRadius: '50%',
                          border: `1.5px solid ${active ? 'var(--forest)' : 'var(--border-strong)'}`,
                          display: 'grid',
                          placeItems: 'center',
                          flex: 'none',
                        }}
                      >
                        {active ? (
                          <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--forest)' }} />
                        ) : null}
                      </span>
                      <span style={{ flex: 1 }}>
                        <strong style={{ fontSize: '0.83rem' }}>
                          {room.hostel.replace(' Hostel', '')} · {room.block}-{room.roomNumber}
                        </strong>
                        <span className="tiny muted" style={{ display: 'block' }}>
                          {TYPE_LABELS[room.type]} · Floor {room.floor} ·{' '}
                          {room.capacity - room.occupiedBeds} free
                          {occupants.length
                            ? ` · ${occupants.map((item) => item.student?.name.split(' ')[0]).join(', ')}`
                            : ''}
                        </span>
                      </span>
                      <Badge status={room.status} dot={false} />
                    </button>
                  );
                })}
                {!candidates.length ? (
                  <div className="notice notice-brick">
                    <MessageSquareWarning size={14} />
                    <span>No vacant room matches. Decline with a reason so the student can reapply.</span>
                  </div>
                ) : null}
              </div>
            </div>

            {selectedRoom ? (
              <div>
                <div className="row-between" style={{ marginBottom: 8 }}>
                  <span className="tiny muted strong" style={{ letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                    Assign bed
                  </span>
                  <span className="tiny muted">
                    {selectedRoom.block}-{selectedRoom.roomNumber} · {selectedRoom.capacity} beds
                  </span>
                </div>
                <div className="bed-strip">
                  {Array.from({ length: selectedRoom.capacity }, (_, index) => index + 1).map((bed) => {
                    const occupants = roomOccupants(state, selectedRoom.id);
                    const taken = occupants.some((item) => item.bedNumber === bed);
                    const active = bed === selectedBed;
                    return (
                      <button
                        key={bed}
                        type="button"
                        disabled={taken}
                        onClick={() => setSelectedBed(bed)}
                        className={`bed-cell ${taken ? 'is-filled' : ''} ${active ? 'is-selected' : ''}`}
                        style={{
                          height: 38,
                          cursor: taken ? 'not-allowed' : 'pointer',
                          flexDirection: 'column',
                          gap: 0,
                          fontSize: '0.6rem',
                        }}
                      >
                        <strong style={{ fontSize: '0.68rem' }}>B{bed}</strong>
                        <span>{taken ? 'taken' : active ? 'selected' : 'free'}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            <Field
              label="Remark for the student (optional)"
              textarea
              rows={3}
              value={remark}
              onChange={(event) => setRemark(event.target.value)}
              hint="For example: “Allotted near the quiet wing as requested.”"
            />

            {error ? (
              <div className="notice notice-brick">
                <MessageSquareWarning size={14} />
                <span>{error}</span>
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>

      <Modal
        open={Boolean(reject)}
        onClose={() => setReject(null)}
        title="Decline request"
        description="The student sees this reason in their notifications."
        footer={
          <>
            <Button variant="ghost" onClick={() => setReject(null)}>
              Cancel
            </Button>
            <Button variant="danger" icon={X} loading={busy} onClick={handleReject}>
              Decline request
            </Button>
          </>
        }
      >
        <div className="stack">
          <Field
            label="Reason for declining"
            textarea
            rows={4}
            value={rejectReason}
            onChange={(event) => {
              setRejectReason(event.target.value);
              setError('');
            }}
            error={error}
            hint="Be specific — for example, “All preferred rooms are full this round.”"
          />
          <div className="notice">
            <Info size={14} />
            <span>The student is notified immediately and can apply again later.</span>
          </div>
        </div>
      </Modal>
    </div>
  );
}
