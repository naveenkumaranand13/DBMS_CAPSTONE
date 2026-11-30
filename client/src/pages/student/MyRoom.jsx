import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  BedDouble,
  CalendarDays,
  ClipboardList,
  DoorOpen,
  Home,
  Info,
  LogOut,
  MapPin,
  Plus,
  Send,
  Sparkles,
  Users,
  Wifi,
} from 'lucide-react';
import { useDemo } from '../../data/DemoContext';
import {
  activeAllotment,
  activeRoomChange,
  formatDate,
  latestRejectedAllotment,
  pendingAllotment,
  roomOccupants,
  timeAgo,
} from '../../data/selectors';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  SectionHeader,
  Segmented,
  useToast,
} from '../../components/ui';
import { RoomGrid } from '../../components/RoomCard';

const HOSTELS = ['Aravali Hostel', 'Nilgiri Hostel'];
const TYPES = [
  { value: 'single', label: 'Single · 1 bed' },
  { value: 'double', label: 'Double · 2 beds' },
  { value: 'triple', label: 'Triple · 3 beds' },
];
const TYPE_LABELS = { single: 'Single', double: 'Double', triple: 'Triple' };

export function MyRoom() {
  const {
    state,
    currentUser,
    roomById,
    applyForRoom,
    cancelAllotment,
    vacateAllotment,
    createRoomChange,
    cancelRoomChange,
  } = useDemo();
  const toast = useToast();
  const reduced = useReducedMotion();
  const [params, setParams] = useSearchParams();

  const [hostelFilter, setHostelFilter] = useState('all');
  const [vacateOpen, setVacateOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const [applyForm, setApplyForm] = useState({
    hostel: 'Aravali Hostel',
    block: '',
    floor: '',
    type: 'double',
    note: '',
  });
  const [applyError, setApplyError] = useState('');

  const [changeForm, setChangeForm] = useState({ hostel: '', type: '', reason: '' });
  const [changeError, setChangeError] = useState('');

  const allotment = activeAllotment(state, currentUser.id);
  const pending = pendingAllotment(state, currentUser.id);
  const rejected = latestRejectedAllotment(state, currentUser.id);
  const change = activeRoomChange(state, currentUser.id);
  const room = allotment ? roomById(allotment.roomId) : null;
  const occupants = room ? roomOccupants(state, room.id) : [];
  const roommates = occupants.filter((item) => item.studentId !== currentUser.id);

  const myAllotments = state.allotments
    .filter((item) => item.studentId === currentUser.id)
    .sort((a, b) => new Date(b.appliedAt) - new Date(a.appliedAt));
  const myChanges = state.roomChanges
    .filter((item) => item.studentId === currentUser.id)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const availableRooms = useMemo(
    () =>
      state.rooms
        .filter(
          (item) =>
            item.status !== 'maintenance' &&
            item.occupiedBeds < item.capacity &&
            item.id !== room?.id &&
            (hostelFilter === 'all' || item.hostel === hostelFilter)
        )
        .sort(
          (a, b) =>
            a.hostel.localeCompare(b.hostel) ||
            a.block.localeCompare(b.block) ||
            a.roomNumber.localeCompare(b.roomNumber)
        ),
    [state.rooms, room, hostelFilter]
  );

  const closeParam = (key) => {
    const next = new URLSearchParams(params);
    next.delete(key);
    setParams(next, { replace: true });
  };

  const openParam = (key) => {
    const next = new URLSearchParams(params);
    next.set(key, '1');
    setParams(next);
  };

  const handleApply = (event) => {
    event.preventDefault();
    setApplyError('');
    const result = applyForRoom(
      currentUser.id,
      {
        hostel: applyForm.hostel,
        block: applyForm.block || undefined,
        floor: applyForm.floor || undefined,
        type: applyForm.type,
      },
      applyForm.note
    );
    if (!result.ok) {
      setApplyError(result.message);
      return;
    }
    closeParam('apply');
    toast.success('Application sent', 'The warden has been notified and will review it shortly.');
  };

  const handleChange = (event) => {
    event.preventDefault();
    setChangeError('');
    if (!changeForm.reason.trim()) {
      setChangeError('Please explain why you need a change.');
      return;
    }
    const result = createRoomChange(
      currentUser.id,
      changeForm.reason,
      {
        hostel: changeForm.hostel || undefined,
        type: changeForm.type || undefined,
      }
    );
    if (!result.ok) {
      setChangeError(result.message);
      return;
    }
    closeParam('change');
    setChangeForm({ hostel: '', type: '', reason: '' });
    toast.success('Request submitted', 'The warden will review your room change request.');
  };

  const handleVacate = () => {
    if (!allotment) return;
    setBusy(true);
    window.setTimeout(() => {
      const result = vacateAllotment(allotment.id);
      setBusy(false);
      setVacateOpen(false);
      if (!result.ok) {
        toast.error('Could not vacate', result.message);
        return;
      }
      toast.success('Room vacated', 'The bed is now free for another student.');
    }, 320);
  };

  const withdraw = () => {
    if (!pending) return;
    const result = cancelAllotment(pending.id);
    if (result.ok) toast.info('Application withdrawn', 'You can apply again whenever you are ready.');
    else toast.error('Could not withdraw', result.message);
  };

  const withdrawChange = () => {
    if (!change) return;
    const result = cancelRoomChange(change.id);
    if (result.ok) toast.info('Change request withdrawn');
    else toast.error('Could not withdraw', result.message);
  };

  return (
    <div className="page">
      <PageHeader
        eyebrow="Residence"
        title="My room"
        description="Your bed, your roommates, and everything else that is free right now."
        actions={
          room ? (
            <>
              <Button variant="secondary" size="sm" icon={LogOut} onClick={() => setVacateOpen(true)}>
                Vacate
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon={ClipboardList}
                onClick={() => openParam('change')}
                disabled={Boolean(change)}
              >
                {change ? 'Change pending' : 'Request change'}
              </Button>
            </>
          ) : (
            <Button variant="primary" size="sm" icon={Plus} onClick={() => openParam('apply')}>
              Apply for a room
            </Button>
          )
        }
      />

      {room ? (
        <motion.div
          className="grid grid-main"
          initial={reduced ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        >
          <Card style={{ padding: 0, overflow: 'hidden' }}>
            <div
              style={{
                background: 'var(--sidebar-bg)',
                color: '#f4efe2',
                padding: '22px 24px',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              <div className="hero-eyebrow">Allotted room</div>
              <div
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '2.4rem',
                  lineHeight: 1.05,
                  letterSpacing: '-0.03em',
                  marginTop: 6,
                }}
              >
                {room.block}-{room.roomNumber}
              </div>
              <div style={{ color: '#b9c4b7', fontSize: '0.85rem', marginTop: 4 }}>
                {room.hostel} · Block {room.block} · Floor {room.floor} · {TYPE_LABELS[room.type]} sharing
              </div>
              <div className="row wrap" style={{ marginTop: 12, gap: 6 }}>
                <Badge status={room.status} />
                <Badge tone="neutral" dot={false}>
                  Bed {allotment.bedNumber} of {room.capacity}
                </Badge>
                <Badge tone="gold" dot={false}>
                  Since {formatDate(allotment.appliedAt, { year: undefined })}
                </Badge>
              </div>
              <svg
                aria-hidden="true"
                viewBox="0 0 200 200"
                style={{ position: 'absolute', right: -40, top: -40, width: 200, height: 200, opacity: 0.16 }}
              >
                <circle cx="100" cy="100" r="78" stroke="#e9dfc9" strokeWidth="1" fill="none" />
                <circle cx="100" cy="100" r="52" stroke="#d9a441" strokeWidth="1" fill="none" strokeDasharray="3 5" />
                <circle cx="100" cy="22" r="4" fill="#d9a441" />
              </svg>
            </div>

            <div style={{ padding: '20px 24px 24px' }}>
              <div className="detail-list">
                <div className="detail-item">
                  <span>Your bed</span>
                  <strong>
                    Bed {allotment.bedNumber} · {room.type}
                  </strong>
                </div>
                <div className="detail-item">
                  <span>Academic year</span>
                  <strong>{allotment.academicYear}</strong>
                </div>
                <div className="detail-item">
                  <span>Allotted on</span>
                  <strong>{formatDate(allotment.reviewedAt || allotment.appliedAt)}</strong>
                </div>
                <div className="detail-item">
                  <span>Allotted by</span>
                  <strong>{state.users.find((user) => user.id === allotment.reviewedBy)?.name || 'Warden'}</strong>
                </div>
              </div>

              <div className="divider" style={{ margin: '18px 0' }} />

              <div className="row-between" style={{ marginBottom: 10 }}>
                <span className="tiny muted strong" style={{ letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                  Bed map
                </span>
                <span className="tiny muted">
                  {room.occupiedBeds} of {room.capacity} occupied
                </span>
              </div>
              <div className="bed-strip">
                {Array.from({ length: room.capacity }, (_, index) => index + 1).map((bed) => {
                  const occupant = occupants.find((item) => item.bedNumber === bed);
                  const isMine = bed === allotment.bedNumber;
                  return (
                    <span
                      key={bed}
                      className={`bed-cell ${occupant ? 'is-filled' : ''} ${isMine ? 'is-selected' : ''}`}
                      style={{ height: 40, flexDirection: 'column', gap: 1, fontSize: '0.58rem' }}
                    >
                      <strong style={{ fontSize: '0.66rem' }}>B{bed}</strong>
                      <span style={{ opacity: 0.75 }}>{isMine ? 'You' : occupant?.student?.name.split(' ')[0] || 'Free'}</span>
                    </span>
                  );
                })}
              </div>

              <div className="row wrap" style={{ marginTop: 16, gap: 6 }}>
                {(room.amenities || []).map((amenity) => (
                  <span key={amenity} className="amenity">
                    {amenity}
                  </span>
                ))}
              </div>

              {room.notes ? (
                <div className="notice" style={{ marginTop: 14 }}>
                  <Info size={14} />
                  <span>{room.notes}</span>
                </div>
              ) : null}

              {change ? (
                <div className="notice notice-gold" style={{ marginTop: 14 }}>
                  <ClipboardList size={14} />
                  <span>
                    Room change request pending since {timeAgo(change.createdAt)}. “{change.reason}”
                  </span>
                </div>
              ) : null}
            </div>
          </Card>

          <div className="stack">
            <Card>
              <SectionHeader icon={Users} title="Roommates" description="People sharing this room." />
              <div className="stack-sm">
                {occupants.map((occupant) => (
                  <div key={occupant.id} className="row" style={{ gap: 10 }}>
                    <span
                      className="bed-cell"
                      style={{ width: 30, height: 30, flex: 'none', borderRadius: 8 }}
                    >
                      {occupant.bedNumber}
                    </span>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div className="cell-title" style={{ fontSize: '0.83rem' }}>
                        {occupant.student?.name}
                        {occupant.studentId === currentUser.id ? ' · you' : ''}
                      </div>
                      <div className="tiny muted">
                        {occupant.student?.department} · Year {occupant.student?.year}
                      </div>
                    </div>
                    <Badge tone="neutral" dot={false}>
                      B{occupant.bedNumber}
                    </Badge>
                  </div>
                ))}
              </div>
            </Card>

            <Card>
              <SectionHeader icon={MapPin} title="On this floor" description="Handy things nearby." />
              <div className="stack-sm small">
                <div className="row" style={{ gap: 8 }}>
                  <Wifi size={14} className="muted" /> Wi-Fi access point by the stairwell
                </div>
                <div className="row" style={{ gap: 8 }}>
                  <Home size={14} className="muted" /> Common room, floor {room.floor}
                </div>
                <div className="row" style={{ gap: 8 }}>
                  <DoorOpen size={14} className="muted" /> Warden office, ground floor
                </div>
                <div className="row" style={{ gap: 8 }}>
                  <CalendarDays size={14} className="muted" /> Quiet hours from 11 pm
                </div>
              </div>
            </Card>

            <Card>
              <SectionHeader icon={ClipboardList} title="Your stay" />
              <div className="stack-sm">
                <div className="row-between small">
                  <span className="muted">Requests raised</span>
                  <strong>{myChanges.length}</strong>
                </div>
                <div className="row-between small">
                  <span className="muted">Allotments on record</span>
                  <strong>{myAllotments.length}</strong>
                </div>
                <div className="row-between small">
                  <span className="muted">Room status</span>
                  <Badge status={room.status} />
                </div>
              </div>
            </Card>
          </div>
        </motion.div>
      ) : (
        <div className="grid grid-main">
          <Card>
            <SectionHeader
              icon={BedDouble}
              title={pending ? 'Application in review' : rejected ? 'Your last application' : 'No room allotted yet'}
              description={
                pending
                  ? 'The warden is matching your preferences to a free bed.'
                  : 'Send your preferences and the warden will allot the best match.'
              }
            />
            {pending ? (
              <div className="stack-sm">
                <div className="detail-list">
                  <div className="detail-item">
                    <span>Preferred hostel</span>
                    <strong>{pending.preferences?.hostel || 'Any'}</strong>
                  </div>
                  <div className="detail-item">
                    <span>Room type</span>
                    <strong>{TYPE_LABELS[pending.preferences?.type] || 'Any'}</strong>
                  </div>
                  <div className="detail-item">
                    <span>Floor</span>
                    <strong>{pending.preferences?.floor || 'Any'}</strong>
                  </div>
                  <div className="detail-item">
                    <span>Submitted</span>
                    <strong>{timeAgo(pending.appliedAt)}</strong>
                  </div>
                </div>
                {pending.note ? <div className="remark-box">{pending.note}</div> : null}
                <div className="row wrap">
                  <Button variant="ghost" size="sm" onClick={withdraw}>
                    Withdraw application
                  </Button>
                </div>
              </div>
            ) : (
              <div className="stack">
                {rejected ? (
                  <div className="notice notice-brick">
                    <Info size={15} />
                    <span>
                      <strong>Declined {formatDate(rejected.reviewedAt)}.</strong> {rejected.remark}
                    </span>
                  </div>
                ) : null}
                <p className="small muted">
                  Applications are reviewed in the order they arrive. You can list a hostel, block,
                  floor and room type — the warden assigns the exact bed.
                </p>
                <Button variant="primary" icon={Plus} onClick={() => openParam('apply')} style={{ alignSelf: 'flex-start' }}>
                  Start an application
                </Button>
              </div>
            )}
          </Card>

          <Card>
            <SectionHeader icon={ClipboardList} title="Application history" />
            {myAllotments.length ? (
              <div className="stack-sm">
                {myAllotments.map((item) => (
                  <div key={item.id} className="list-row" style={{ alignItems: 'flex-start' }}>
                    <div>
                      <div className="cell-title" style={{ fontSize: '0.82rem' }}>
                        {item.preferences?.hostel || 'Any hostel'} ·{' '}
                        {TYPE_LABELS[item.preferences?.type] || 'Any type'}
                      </div>
                      <div className="tiny muted">
                        Applied {formatDate(item.appliedAt)}
                        {item.roomId
                          ? ` · ${state.rooms.find((entry) => entry.id === item.roomId)?.block}-${
                              state.rooms.find((entry) => entry.id === item.roomId)?.roomNumber
                            }`
                          : ''}
                      </div>
                      {item.remark ? <div className="tiny muted" style={{ marginTop: 3 }}>{item.remark}</div> : null}
                    </div>
                    <Badge status={item.status} />
                  </div>
                ))}
              </div>
            ) : (
              <p className="small muted">No applications yet.</p>
            )}
          </Card>
        </div>
      )}

      {myChanges.length ? (
        <Card style={{ marginTop: 18 }}>
          <SectionHeader
            icon={ClipboardList}
            title="Room change requests"
            description="Requests to move to a different room."
            action={
              change ? (
                <Button variant="ghost" size="sm" onClick={withdrawChange}>
                  Withdraw pending
                </Button>
              ) : null
            }
          />
          <div className="stack-sm">
            {myChanges.map((request) => {
              const from = roomById(request.fromRoomId);
              const to = request.toRoomId ? roomById(request.toRoomId) : null;
              return (
                <div key={request.id} className="list-row" style={{ alignItems: 'flex-start' }}>
                  <div style={{ minWidth: 0 }}>
                    <div className="cell-title" style={{ fontSize: '0.83rem' }}>
                      {from ? `${from.block}-${from.roomNumber}` : 'Current room'} →{' '}
                      {to ? `${to.block}-${to.roomNumber}` : 'warden to assign'}
                    </div>
                    <div className="tiny muted" style={{ marginTop: 2, maxWidth: '70ch' }}>
                      {request.reason}
                    </div>
                    {request.reviewRemark ? (
                      <div className="tiny" style={{ color: 'var(--text-soft)', marginTop: 4 }}>
                        Warden: {request.reviewRemark}
                      </div>
                    ) : null}
                    <div className="tiny muted" style={{ marginTop: 3 }}>
                      {formatDate(request.createdAt)} · {request.status}
                    </div>
                  </div>
                  <Badge status={request.status} />
                </div>
              );
            })}
          </div>
        </Card>
      ) : null}

      <div style={{ marginTop: 22 }}>
        <SectionHeader
          icon={Sparkles}
          title="Available rooms right now"
          description="Tap a card to see amenities, occupants and notes. Mention a room in your application note if you have a preference."
          action={
            <Segmented
              id="room-filter"
              value={hostelFilter}
              onChange={setHostelFilter}
              options={[
                { value: 'all', label: 'All' },
                { value: 'Aravali Hostel', label: 'Aravali' },
                { value: 'Nilgiri Hostel', label: 'Nilgiri' },
              ]}
            />
          }
        />
        {availableRooms.length ? (
          <RoomGrid
            rooms={availableRooms}
            occupantsFor={(roomId) => roomOccupants(state, roomId)}
          />
        ) : (
          <Card>
            <EmptyState
              icon={BedDouble}
              title="No free beds in this filter"
              description="Try another hostel, or check back after the next allotment round."
            />
          </Card>
        )}
      </div>

      <Modal
        open={params.get('apply') === '1'}
        onClose={() => closeParam('apply')}
        title="Apply for a room"
        description="Tell the warden what suits you. The exact bed is assigned on approval."
        footer={
          <>
            <Button variant="ghost" onClick={() => closeParam('apply')}>
              Cancel
            </Button>
            <Button variant="primary" icon={Send} onClick={handleApply}>
              Send application
            </Button>
          </>
        }
      >
        <form className="stack" onSubmit={handleApply}>
          <div className="grid grid-2">
            <Field
              label="Preferred hostel"
              select
              value={applyForm.hostel}
              onChange={(event) => setApplyForm({ ...applyForm, hostel: event.target.value })}
              options={HOSTELS.map((hostel) => ({ value: hostel, label: hostel }))}
            />
            <Field
              label="Room type"
              select
              value={applyForm.type}
              onChange={(event) => setApplyForm({ ...applyForm, type: event.target.value })}
              options={TYPES}
            />
            <Field
              label="Block (optional)"
              value={applyForm.block}
              onChange={(event) => setApplyForm({ ...applyForm, block: event.target.value.toUpperCase() })}
              maxLength={2}
            />
            <Field
              label="Floor (optional)"
              type="number"
              min="1"
              max="6"
              value={applyForm.floor}
              onChange={(event) => setApplyForm({ ...applyForm, floor: event.target.value })}
            />
          </div>
          <Field
            label="Anything the warden should know?"
            textarea
            value={applyForm.note}
            onChange={(event) => setApplyForm({ ...applyForm, note: event.target.value })}
            hint="Optional. Early labs, accessibility needs, a preferred roommate…"
          />
          {applyError ? (
            <div className="notice notice-brick">
              <Info size={14} />
              <span>{applyError}</span>
            </div>
          ) : null}
        </form>
      </Modal>

      <Modal
        open={params.get('change') === '1'}
        onClose={() => closeParam('change')}
        title="Request a room change"
        description="The warden will find a free bed that matches your reason."
        footer={
          <>
            <Button variant="ghost" onClick={() => closeParam('change')}>
              Cancel
            </Button>
            <Button variant="primary" icon={Send} onClick={handleChange}>
              Submit request
            </Button>
          </>
        }
      >
        <form className="stack" onSubmit={handleChange}>
          <div className="grid grid-2">
            <Field
              label="Preferred hostel (optional)"
              select
              value={changeForm.hostel}
              onChange={(event) => setChangeForm({ ...changeForm, hostel: event.target.value })}
              options={HOSTELS.map((hostel) => ({ value: hostel, label: hostel }))}
            />
            <Field
              label="Preferred type (optional)"
              select
              value={changeForm.type}
              onChange={(event) => setChangeForm({ ...changeForm, type: event.target.value })}
              options={TYPES}
            />
          </div>
          <Field
            label="Why do you need a change?"
            textarea
            rows={5}
            value={changeForm.reason}
            onChange={(event) => setChangeForm({ ...changeForm, reason: event.target.value })}
            error={changeError}
            hint="Be specific — the warden uses this to prioritise requests."
          />
          <div className="notice notice-gold">
            <Info size={14} />
            <span>
              If approved, your current bed is released automatically and a new allotment is created.
            </span>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={vacateOpen}
        onClose={() => setVacateOpen(false)}
        onConfirm={handleVacate}
        loading={busy}
        title="Vacate your room?"
        description="Your bed will be released immediately and any pending room change request will be cancelled."
        confirmLabel="Vacate room"
      />
    </div>
  );
}
