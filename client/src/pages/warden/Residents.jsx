import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BedDouble,
  Info,
  Mail,
  MessageSquareWarning,
  Phone,
  SearchX,
  UserRound,
  Users,
} from 'lucide-react';
import { useDemo } from '../../data/DemoContext';
import {
  activeAllotment,
  roomOccupants,
  timeAgo,
} from '../../data/selectors';
import {
  Avatar,
  Badge,
  Button,
  Card,
  DataTable,
  EmptyState,
  Modal,
  PageHeader,
  Pagination,
  SearchField,
  StatCard,
} from '../../components/ui';

export function Residents() {
  const { state, userById, roomById } = useDemo();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [hostel, setHostel] = useState('all');
  const [unassignedOnly, setUnassignedOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState(null);

  const students = state.users.filter((user) => user.role === 'student');
  const limit = 8;

  const rowsData = useMemo(() => {
    const query = search.trim().toLowerCase();
    return students
      .map((student) => {
        const allotment = activeAllotment(state, student.id);
        const room = allotment ? roomById(allotment.roomId) : null;
        const open = state.complaints.filter(
          (complaint) => complaint.studentId === student.id && complaint.status !== 'resolved'
        );
        return { student, allotment, room, open };
      })
      .filter((row) => {
        if (unassignedOnly && row.room) return false;
        if (hostel !== 'all' && row.room?.hostel !== hostel) return false;
        if (!query) return true;
        return [
          row.student.name,
          row.student.rollNumber,
          row.student.department,
          row.student.email,
          row.room?.roomNumber,
          row.room?.block,
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query));
      })
      .sort((a, b) => a.student.name.localeCompare(b.student.name));
  }, [students, state, roomById, search, hostel, unassignedOnly]);

  const pages = Math.max(1, Math.ceil(rowsData.length / limit));
  const current = Math.min(page, pages);
  const rows = rowsData.slice((current - 1) * limit, current * limit);

  const allotted = students.filter((student) => activeAllotment(state, student.id)).length;
  const withOpen = new Set(
    state.complaints
      .filter((complaint) => complaint.status !== 'resolved')
      .map((complaint) => complaint.studentId)
  ).size;

  const selected = selectedId ? rowsData.find((row) => row.student.id === selectedId) : null;
  const selectedRoom = selected?.room;
  const roommates = selectedRoom
    ? roomOccupants(state, selectedRoom.id).filter(
        (occupant) => occupant.studentId !== selected?.student.id
      )
    : [];

  const columns = [
    {
      key: 'student',
      header: 'Student',
      render: (row) => (
        <div className="cell-main">
          <Avatar name={row.student.name} size={32} />
          <div>
            <div className="cell-title">{row.student.name}</div>
            <div className="cell-sub">{row.student.email}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'roll',
      header: 'Roll / department',
      render: (row) => (
        <>
          <div className="mono" style={{ fontSize: '0.76rem' }}>
            {row.student.rollNumber}
          </div>
          <div className="cell-sub">
            {row.student.department} · Year {row.student.year}
          </div>
        </>
      ),
    },
    {
      key: 'room',
      header: 'Room',
      render: (row) =>
        row.room ? (
          <div>
            <span className="cell-mono">
              {row.room.block}-{row.room.roomNumber}
            </span>
            <div className="cell-sub">
              {row.room.hostel.replace(' Hostel', '')} · Bed {row.allotment.bedNumber}
            </div>
          </div>
        ) : (
          <Badge tone="gold">Unassigned</Badge>
        ),
    },
    {
      key: 'open',
      header: 'Open tickets',
      render: (row) =>
        row.open.length ? (
          <Badge tone="terracotta">{row.open.length} open</Badge>
        ) : (
          <span className="muted small">None</span>
        ),
    },
    {
      key: 'phone',
      header: 'Contact',
      render: (row) => <span className="small muted">{row.student.phone || '—'}</span>,
    },
  ];

  return (
    <div className="page">
      <PageHeader
        eyebrow="Warden desk"
        title="Residents"
        description="Everyone living in the hostel, where they are, and what needs attention."
      />

      <div className="grid grid-4" style={{ marginBottom: 16 }}>
        <StatCard label="Residents" value={students.length} icon={Users} tone="green" hint="Active student accounts" />
        <StatCard label="Allotted" value={allotted} icon={BedDouble} tone="gold" hint="Students with a bed" />
        <StatCard
          label="Unassigned"
          value={students.length - allotted}
          icon={UserRound}
          tone="terracotta"
          hint="No active allotment"
        />
        <StatCard label="With open tickets" value={withOpen} icon={MessageSquareWarning} tone="brick" hint="Complaints in progress" />
      </div>

      <div className="toolbar" style={{ marginBottom: 14 }}>
        <SearchField value={search} onChange={setSearch} placeholder="Search residents, roll, room…" />
        <select
          className="toolbar-select"
          value={hostel}
          onChange={(event) => {
            setHostel(event.target.value);
            setPage(1);
          }}
        >
          <option value="all">All hostels</option>
          {[...new Set(state.rooms.map((room) => room.hostel))].map((item) => (
            <option key={item} value={item}>
              {item.replace(' Hostel', '')}
            </option>
          ))}
        </select>
        <label className="row small muted" style={{ gap: 6, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={unassignedOnly}
            onChange={(event) => {
              setUnassignedOnly(event.target.checked);
              setPage(1);
            }}
            style={{ accentColor: 'var(--forest)', width: 15, height: 15 }}
          />
          Only unassigned
        </label>
        <span className="tiny muted toolbar-end">{rowsData.length} residents</span>
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        onRowClick={(row) => setSelectedId(row.student.id)}
        emptyIcon={SearchX}
        emptyTitle="No residents match"
        emptyDescription="Clear the filters or check another hostel."
        footer={
          rowsData.length ? (
            <Pagination page={current} pages={pages} total={rowsData.length} limit={limit} onChange={setPage} />
          ) : null
        }
      />

      <div className="row wrap small muted" style={{ marginTop: 12, gap: 8 }}>
        <Info size={13} />
        <span>Click a resident to see their room, roommates and open complaints.</span>
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected?.student.name || 'Resident'}
        description={
          selected
            ? `${selected.student.rollNumber} · ${selected.student.department} · Year ${selected.student.year}`
            : ''
        }
        size="md"
      >
        {selected ? (
          <div className="stack">
            <div className="row" style={{ gap: 12 }}>
              <Avatar name={selected.student.name} size={48} />
              <div className="stack-sm" style={{ gap: 3 }}>
                <div className="row small" style={{ gap: 6 }}>
                  <Mail size={13} className="muted" /> {selected.student.email}
                </div>
                <div className="row small" style={{ gap: 6 }}>
                  <Phone size={13} className="muted" /> {selected.student.phone || 'No phone on record'}
                </div>
              </div>
            </div>

            <div className="divider" />

            {selected.room ? (
              <div className="stack-sm">
                <div className="row-between">
                  <span className="small strong">Room</span>
                  <Badge status={selected.room.status} />
                </div>
                <div className="notice notice-forest">
                  <BedDouble size={14} />
                  <span>
                    {selected.room.hostel}, {selected.room.block}-{selected.room.roomNumber} · Bed{' '}
                    {selected.allotment.bedNumber} of {selected.room.capacity} · {selected.room.type}
                  </span>
                </div>
                <div className="small muted">
                  Roommates:{' '}
                  {roommates.length
                    ? roommates.map((item) => item.student?.name).join(', ')
                    : 'none — single occupancy'}
                </div>
              </div>
            ) : (
              <div className="notice notice-gold">
                <UserRound size={14} />
                <span>No active allotment. This student is waiting for a room.</span>
              </div>
            )}

            <div className="divider" />

            <div>
              <div className="row-between" style={{ marginBottom: 6 }}>
                <span className="small strong">Open complaints</span>
                <Badge tone={selected.open.length ? 'terracotta' : 'green'}>
                  {selected.open.length} open
                </Badge>
              </div>
              {selected.open.length ? (
                <div className="stack-sm">
                  {selected.open.slice(0, 3).map((complaint) => (
                    <button
                      key={complaint.id}
                      type="button"
                      className="list-row"
                      style={{ textAlign: 'left', background: 'transparent' }}
                      onClick={() => {
                        setSelectedId(null);
                        navigate(`/app/complaints/${complaint.id}`);
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div className="cell-title" style={{ fontSize: '0.81rem' }}>
                          {complaint.title}
                        </div>
                        <div className="tiny muted">
                          <span className="mono">{complaint.ticketId}</span> · {timeAgo(complaint.createdAt)}
                        </div>
                      </div>
                      <Badge status={complaint.status} />
                    </button>
                  ))}
                </div>
              ) : (
                <p className="small muted">No open complaints.</p>
              )}
            </div>

            <Button
              variant="secondary"
              size="sm"
              icon={MessageSquareWarning}
              onClick={() => {
                setSelectedId(null);
                navigate('/app/complaints');
              }}
              style={{ alignSelf: 'flex-start' }}
            >
              Open complaint desk
            </Button>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
