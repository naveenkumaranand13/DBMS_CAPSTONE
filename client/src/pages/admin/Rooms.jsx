import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BedDouble,
  Building2,
  Info,
  Pencil,
  Plus,
  SearchX,
  Trash2,
  Wrench,
} from 'lucide-react';
import { useDemo } from '../../data/DemoContext';
import { occupancyTotals, roomOccupants } from '../../data/selectors';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  SearchField,
  useToast,
} from '../../components/ui';
import { RoomGrid } from '../../components/RoomCard';

const TYPES = [
  { value: 'single', label: 'Single · 1 bed' },
  { value: 'double', label: 'Double · 2 beds' },
  { value: 'triple', label: 'Triple · 3 beds' },
];

const EMPTY_FORM = {
  hostel: 'Aravali Hostel',
  block: 'A',
  floor: '1',
  roomNumber: '',
  type: 'double',
  status: 'available',
  amenities: 'Study desk, Wi-Fi',
  notes: '',
};

export function Rooms() {
  const { state, currentUser, addRoom, updateRoom, deleteRoom } = useDemo();
  const toast = useToast();
  const [params, setParams] = useSearchParams();

  const isAdmin = currentUser.role === 'admin';

  const [search, setSearch] = useState('');
  const [hostel, setHostel] = useState('all');
  const [block, setBlock] = useState('all');
  const [status, setStatus] = useState('all');
  const [type, setType] = useState('all');

  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const createOpen = params.get('new') === '1';
  const editingRoom = editingId ? state.rooms.find((room) => room.id === editingId) : null;
  const modalOpen = createOpen || Boolean(editingRoom);

  const hostels = [...new Set(state.rooms.map((room) => room.hostel))];
  const blocks = [...new Set(state.rooms.map((room) => room.block))].sort();
  const totals = occupancyTotals(state.rooms);

  useEffect(() => {
    if (createOpen && !editingId) {
      setForm({ ...EMPTY_FORM, hostel: hostels[0] || 'Aravali Hostel' });
      setFormError('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [createOpen]);

  const closeModal = () => {
    const next = new URLSearchParams(params);
    next.delete('new');
    setParams(next, { replace: true });
    setEditingId(null);
    setFormError('');
  };

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, hostel: hostels[0] || 'Aravali Hostel' });
    setFormError('');
    const next = new URLSearchParams(params);
    next.set('new', '1');
    setParams(next);
  };

  const openEdit = (room) => {
    setEditingId(room.id);
    setForm({
      hostel: room.hostel,
      block: room.block,
      floor: String(room.floor),
      roomNumber: room.roomNumber,
      type: room.type,
      status: room.status === 'maintenance' ? 'maintenance' : 'available',
      amenities: (room.amenities || []).join(', '),
      notes: room.notes || '',
    });
    setFormError('');
  };

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return state.rooms
      .filter((room) => {
        if (hostel !== 'all' && room.hostel !== hostel) return false;
        if (block !== 'all' && room.block !== block) return false;
        if (type !== 'all' && room.type !== type) return false;
        if (status !== 'all' && room.status !== status) return false;
        if (!query) return true;
        return [room.roomNumber, room.block, room.hostel, room.type, room.notes]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query));
      })
      .sort(
        (a, b) =>
          a.hostel.localeCompare(b.hostel) ||
          a.block.localeCompare(b.block) ||
          Number(a.roomNumber) - Number(b.roomNumber) ||
          a.roomNumber.localeCompare(b.roomNumber)
      );
  }, [state.rooms, search, hostel, block, type, status]);

  const handleSave = (event) => {
    event?.preventDefault();
    setFormError('');
    if (!form.roomNumber.trim()) {
      setFormError('Enter a room number.');
      return;
    }
    if (!form.block.trim()) {
      setFormError('Enter a block letter.');
      return;
    }
    if (!form.floor || Number(form.floor) < 1) {
      setFormError('Floor must be 1 or higher.');
      return;
    }

    const payload = {
      hostel: form.hostel,
      block: form.block.trim().toUpperCase(),
      floor: Number(form.floor),
      roomNumber: form.roomNumber.trim().toUpperCase(),
      type: form.type,
      status: form.status,
      amenities: form.amenities
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
      notes: form.notes.trim(),
    };

    setSaving(true);
    window.setTimeout(() => {
      const result = editingRoom ? updateRoom(editingRoom.id, payload) : addRoom(payload);
      setSaving(false);
      if (!result.ok) {
        setFormError(result.message);
        return;
      }
      toast.success(
        editingRoom ? 'Room updated' : 'Room added',
        `${payload.hostel.replace(' Hostel', '')} ${payload.block}-${payload.roomNumber} is ready.`
      );
      closeModal();
    }, 300);
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    setDeleting(true);
    window.setTimeout(() => {
      const result = deleteRoom(deleteTarget.id);
      setDeleting(false);
      setDeleteTarget(null);
      if (!result.ok) {
        toast.error('Could not delete room', result.message);
        return;
      }
      toast.success('Room deleted', 'The room was removed from the directory.');
    }, 300);
  };

  return (
    <div className="page">
      <PageHeader
        eyebrow="Directory"
        title="Rooms"
        description={
          isAdmin
            ? 'Add rooms, change their type and keep the bed map accurate. Capacity is derived from the room type.'
            : 'Every room across both hostels, with live occupancy and amenities.'
        }
        actions={
          isAdmin ? (
            <Button variant="primary" size="sm" icon={Plus} onClick={openCreate}>
              Add room
            </Button>
          ) : (
            <Badge tone="neutral">{totals.totalRooms} rooms</Badge>
          )
        }
      />

      <Card style={{ padding: 0, marginBottom: 16 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))',
          }}
        >
          {[
            { label: 'Rooms', value: totals.totalRooms, icon: Building2 },
            { label: 'Beds', value: totals.capacity, icon: BedDouble },
            { label: 'Occupied', value: totals.occupied, icon: BedDouble },
            { label: 'Vacant', value: totals.vacant, icon: BedDouble },
            { label: 'Maintenance', value: totals.maintenance, icon: Wrench },
          ].map((item, index) => (
            <div
              key={item.label}
              style={{
                padding: '14px 16px',
                borderLeft: index === 0 ? 'none' : '1px solid var(--line)',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <span className="section-icon" style={{ width: 28, height: 28 }}>
                <item.icon size={14} />
              </span>
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', lineHeight: 1.1 }}>
                  {item.value}
                </div>
                <div className="tiny muted">{item.label}</div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <div className="toolbar" style={{ marginBottom: 16 }}>
        <SearchField value={search} onChange={setSearch} placeholder="Search rooms, notes…" />
        <select className="toolbar-select" value={hostel} onChange={(event) => setHostel(event.target.value)}>
          <option value="all">All hostels</option>
          {hostels.map((item) => (
            <option key={item} value={item}>
              {item.replace(' Hostel', '')}
            </option>
          ))}
        </select>
        <select className="toolbar-select" value={block} onChange={(event) => setBlock(event.target.value)}>
          <option value="all">All blocks</option>
          {blocks.map((item) => (
            <option key={item} value={item}>
              Block {item}
            </option>
          ))}
        </select>
        <select className="toolbar-select" value={type} onChange={(event) => setType(event.target.value)}>
          <option value="all">Any type</option>
          <option value="single">Single</option>
          <option value="double">Double</option>
          <option value="triple">Triple</option>
        </select>
        <select className="toolbar-select" value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="all">Any status</option>
          <option value="available">Available</option>
          <option value="full">Full</option>
          <option value="maintenance">Maintenance</option>
        </select>
        <span className="tiny muted toolbar-end">{filtered.length} shown</span>
      </div>

      {filtered.length ? (
        <RoomGrid
          rooms={filtered}
          occupantsFor={(roomId) => roomOccupants(state, roomId)}
          onEdit={isAdmin ? openEdit : undefined}
          onDelete={isAdmin ? setDeleteTarget : undefined}
        />
      ) : (
        <Card>
          <EmptyState
            icon={SearchX}
            title="No rooms match"
            description="Clear a filter or add a new room to this block."
            action={
              isAdmin ? (
                <Button variant="primary" size="sm" icon={Plus} onClick={openCreate}>
                  Add room
                </Button>
              ) : null
            }
          />
        </Card>
      )}

      <div className="row wrap small muted" style={{ marginTop: 14, gap: 8 }}>
        <Info size={13} />
        <span>Tap any room card to flip it and see amenities, occupants and notes.</span>
      </div>

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editingRoom ? 'Edit room' : 'Add a room'}
        description={
          editingRoom
            ? 'Changing the type recalculates capacity. Occupied rooms cannot shrink below their occupants.'
            : 'Rooms are grouped by hostel, block and floor. The bed count follows the room type.'
        }
        footer={
          <>
            <Button variant="ghost" onClick={closeModal}>
              Cancel
            </Button>
            <Button variant="primary" icon={editingRoom ? Pencil : Plus} loading={saving} onClick={handleSave}>
              {editingRoom ? 'Save changes' : 'Create room'}
            </Button>
          </>
        }
      >
        <form className="stack" onSubmit={handleSave}>
          <div className="grid grid-2">
            <Field
              label="Hostel"
              select
              value={form.hostel}
              onChange={(event) => setForm({ ...form, hostel: event.target.value })}
              options={hostels.map((item) => ({ value: item, label: item }))}
            />
            <Field
              label="Block"
              value={form.block}
              onChange={(event) => setForm({ ...form, block: event.target.value.toUpperCase() })}
              maxLength={2}
            />
            <Field
              label="Floor"
              type="number"
              min="1"
              max="8"
              value={form.floor}
              onChange={(event) => setForm({ ...form, floor: event.target.value })}
            />
            <Field
              label="Room number"
              value={form.roomNumber}
              onChange={(event) => setForm({ ...form, roomNumber: event.target.value.toUpperCase() })}
              maxLength={5}
            />
            <Field
              label="Room type"
              select
              value={form.type}
              onChange={(event) => setForm({ ...form, type: event.target.value })}
              options={TYPES}
            />
            <Field
              label="Status"
              select
              value={form.status}
              onChange={(event) => setForm({ ...form, status: event.target.value })}
              options={[
                { value: 'available', label: 'Available / in use' },
                { value: 'maintenance', label: 'Maintenance (no allotments)' },
              ]}
              hint="Occupied and full are calculated automatically."
            />
          </div>
          <Field
            label="Amenities (comma separated)"
            value={form.amenities}
            onChange={(event) => setForm({ ...form, amenities: event.target.value })}
            hint="Study desk, Wi-Fi, attached bathroom…"
          />
          <Field
            label="Notes"
            textarea
            rows={3}
            value={form.notes}
            onChange={(event) => setForm({ ...form, notes: event.target.value })}
          />
          {formError ? (
            <div className="notice notice-brick">
              <Info size={14} />
              <span>{formError}</span>
            </div>
          ) : null}
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title={`Delete ${deleteTarget?.block}-${deleteTarget?.roomNumber}?`}
        description="Only empty rooms can be deleted. Complaints linked to this room will keep their history."
        confirmLabel="Delete room"
      />
    </div>
  );
}
