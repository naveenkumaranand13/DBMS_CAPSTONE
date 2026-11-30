import { CATEGORY_LABELS } from './mockData';

export const formatDate = (iso, options = {}) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...options,
  });
};

export const formatDateTime = (iso) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
};

export const timeAgo = (iso) => {
  if (!iso) return '—';
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(iso, { year: undefined });
};

export const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

export const roomLabel = (room) =>
  room ? `${room.hostel.replace(' Hostel', '')} · ${room.block}-${room.roomNumber}` : 'No room';

export const fullRoomLabel = (room) =>
  room ? `${room.hostel}, ${room.block}-${room.roomNumber}` : 'No room';

export const activeAllotment = (state, studentId) =>
  state.allotments.find(
    (item) => item.studentId === studentId && item.status === 'active'
  ) || null;

export const pendingAllotment = (state, studentId) =>
  state.allotments.find(
    (item) => item.studentId === studentId && item.status === 'pending'
  ) || null;

export const latestRejectedAllotment = (state, studentId) =>
  [...state.allotments]
    .filter((item) => item.studentId === studentId && item.status === 'rejected')
    .sort((a, b) => new Date(b.appliedAt) - new Date(a.appliedAt))[0] || null;

export const activeRoomChange = (state, studentId) =>
  state.roomChanges.find(
    (item) => item.studentId === studentId && item.status === 'pending'
  ) || null;

export const monthlyTrend = (items, dateKey = 'createdAt', months = 6) => {
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth() - (months - 1), 1);
  const buckets = Array.from({ length: months }, (_, index) => {
    const date = new Date(start.getFullYear(), start.getMonth() + index, 1);
    return {
      key: `${date.getFullYear()}-${date.getMonth()}`,
      month: date.toLocaleDateString('en-IN', { month: 'short' }),
      count: 0,
    };
  });

  const map = new Map(buckets.map((bucket) => [bucket.key, bucket]));

  items.forEach((item) => {
    const raw = item[dateKey];
    if (!raw) return;
    const date = new Date(raw);
    const key = `${date.getFullYear()}-${date.getMonth()}`;
    const bucket = map.get(key);
    if (bucket) bucket.count += 1;
  });

  return buckets;
};

export const categoryBreakdown = (complaints) => {
  const counts = {};
  complaints.forEach((complaint) => {
    counts[complaint.category] = (counts[complaint.category] || 0) + 1;
  });
  return Object.entries(counts)
    .map(([id, count]) => ({ id, label: CATEGORY_LABELS[id] || id, count }))
    .sort((a, b) => b.count - a.count);
};

export const statusBreakdown = (complaints) => {
  const order = ['pending', 'in_progress', 'resolved'];
  return order.map((status) => ({
    status,
    count: complaints.filter((complaint) => complaint.status === status).length,
  }));
};

export const priorityBreakdown = (complaints) => {
  const order = ['urgent', 'high', 'medium', 'low'];
  return order.map((priority) => ({
    priority,
    count: complaints.filter((complaint) => complaint.priority === priority).length,
  }));
};

export const occupancyByBlock = (rooms) => {
  const map = new Map();
  rooms.forEach((room) => {
    const key = `${room.hostel.replace(' Hostel', '')} ${room.block}`;
    if (!map.has(key)) {
      map.set(key, {
        label: key,
        hostel: room.hostel,
        block: room.block,
        capacity: 0,
        occupied: 0,
        rooms: 0,
      });
    }
    const entry = map.get(key);
    entry.capacity += room.capacity;
    entry.occupied += room.occupiedBeds;
    entry.rooms += 1;
  });
  return Array.from(map.values())
    .map((entry) => ({
      ...entry,
      vacant: Math.max(entry.capacity - entry.occupied, 0),
      rate: entry.capacity ? Math.round((entry.occupied / entry.capacity) * 100) : 0,
    }))
    .sort((a, b) => a.label.localeCompare(b.label));
};

export const occupancyTotals = (rooms) => {
  const capacity = rooms.reduce((sum, room) => sum + room.capacity, 0);
  const occupied = rooms.reduce((sum, room) => sum + room.occupiedBeds, 0);
  return {
    totalRooms: rooms.length,
    capacity,
    occupied,
    vacant: Math.max(capacity - occupied, 0),
    maintenance: rooms.filter((room) => room.status === 'maintenance').length,
    rate: capacity ? Math.round((occupied / capacity) * 100) : 0,
  };
};

export const averageResolutionDays = (complaints) => {
  const resolved = complaints.filter(
    (complaint) => complaint.status === 'resolved' && complaint.resolvedAt
  );
  if (!resolved.length) return 0;
  const total = resolved.reduce(
    (sum, complaint) =>
      sum +
      (new Date(complaint.resolvedAt).getTime() - new Date(complaint.createdAt).getTime()) /
        86400000,
    0
  );
  return Math.round((total / resolved.length) * 10) / 10;
};

export const roomOccupants = (state, roomId) =>
  state.allotments
    .filter((allotment) => allotment.roomId === roomId && allotment.status === 'active')
    .map((allotment) => ({
      ...allotment,
      student: state.users.find((user) => user.id === allotment.studentId),
    }));

export const getWardens = (users) =>
  users.filter((user) => user.role === 'warden' && user.isActive);

export const getStudents = (users) =>
  users.filter((user) => user.role === 'student');

export const sortNewest = (items, key = 'createdAt') =>
  [...items].sort((a, b) => new Date(b[key]) - new Date(a[key]));

export const downloadCsv = (filename, rows) => {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const escape = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
  const csv = [
    headers.join(','),
    ...rows.map((row) => headers.map((header) => escape(row[header])).join(',')),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

export const nextBedForRoom = (state, room, preferred) => {
  const used = new Set(
    state.allotments
      .filter((item) => item.roomId === room.id && item.status === 'active')
      .map((item) => item.bedNumber)
  );
  if (preferred && preferred <= room.capacity && !used.has(Number(preferred))) {
    return Number(preferred);
  }
  for (let bed = 1; bed <= room.capacity; bed += 1) {
    if (!used.has(bed)) return bed;
  }
  return null;
};
