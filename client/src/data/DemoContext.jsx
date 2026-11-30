import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { createDemoData, DATA_VERSION } from './mockData';

const STORAGE_KEY = `hostelhub-demo-v${DATA_VERSION}`;

const DemoContext = createContext(null);

const nowIso = () => new Date().toISOString();

const makeId = (prefix) =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

const makeNotification = (userId, type, title, message, link) => ({
  id: makeId('n'),
  userId,
  type,
  title,
  message,
  link,
  isRead: false,
  createdAt: nowIso(),
});

const notificationsForRole = (users, role, type, title, message, link) =>
  users
    .filter((user) => user.role === role && user.isActive)
    .map((user) => makeNotification(user.id, type, title, message, link));

const adjustRoom = (rooms, roomId, delta) =>
  rooms.map((room) => {
    if (room.id !== roomId) return room;
    const occupiedBeds = Math.max(0, Math.min(room.capacity, room.occupiedBeds + delta));
    const status =
      room.status === 'maintenance'
        ? 'maintenance'
        : occupiedBeds >= room.capacity
          ? 'full'
          : 'available';
    return { ...room, occupiedBeds, status };
  });

const scoreRoom = (room, preferences = {}) => {
  let score = 0;
  if (preferences.hostel && room.hostel === preferences.hostel) score += 8;
  if (preferences.block && room.block === preferences.block) score += 4;
  if (
    preferences.floor !== undefined &&
    preferences.floor !== '' &&
    Number(room.floor) === Number(preferences.floor)
  ) {
    score += 2;
  }
  if (preferences.type && room.type === preferences.type) score += 4;
  return score;
};

const pickRoom = (rooms, preferences = {}, excludeRoomId = null) =>
  rooms
    .filter(
      (room) =>
        room.id !== excludeRoomId &&
        room.status !== 'maintenance' &&
        room.occupiedBeds < room.capacity
    )
    .sort(
      (a, b) =>
        scoreRoom(b, preferences) - scoreRoom(a, preferences) ||
        a.hostel.localeCompare(b.hostel) ||
        a.block.localeCompare(b.block) ||
        a.roomNumber.localeCompare(b.roomNumber)
    )[0] || null;

const nextFreeBed = (room, allotments, preferred) => {
  const used = new Set(
    allotments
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

const CAPACITY = { single: 1, double: 2, triple: 3 };

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.version === DATA_VERSION) return parsed;
    }
  } catch (error) {
    // corrupted storage - fall through to fresh demo data
  }
  return createDemoData();
}

export function DemoProvider({ children }) {
  const [state, setState] = useState(loadState);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  useEffect(() => {
    document.documentElement.dataset.theme = state.theme;
  }, [state.theme]);

  const currentUser = useMemo(
    () => state.users.find((user) => user.id === state.currentUserId) || null,
    [state.users, state.currentUserId]
  );

  const unreadCount = useMemo(
    () =>
      state.notifications.filter(
        (notification) => notification.userId === state.currentUserId && !notification.isRead
      ).length,
    [state.notifications, state.currentUserId]
  );

  const userById = (id) => state.users.find((user) => user.id === id) || null;
  const roomById = (id) => state.rooms.find((room) => room.id === id) || null;

  /* ------------------------------ auth ------------------------------ */

  const login = (email, password) => {
    const user = state.users.find(
      (item) => item.email.toLowerCase() === String(email).trim().toLowerCase()
    );
    if (!user || user.password !== password) {
      return { ok: false, message: 'Email or password is incorrect' };
    }
    if (!user.isActive) {
      return { ok: false, message: 'This account has been deactivated' };
    }
    setState((prev) => ({ ...prev, currentUserId: user.id }));
    return { ok: true, user };
  };

  const loginAs = (role) => {
    const user = state.users.find((item) => item.role === role && item.isActive);
    if (!user) return { ok: false, message: 'No demo account for this role' };
    setState((prev) => ({ ...prev, currentUserId: user.id }));
    return { ok: true, user };
  };

  const logout = () => setState((prev) => ({ ...prev, currentUserId: null }));

  const switchRole = (role) => loginAs(role);

  const toggleTheme = () =>
    setState((prev) => ({ ...prev, theme: prev.theme === 'light' ? 'dark' : 'light' }));

  const resetDemo = () => {
    const fresh = createDemoData();
    setState((prev) => ({
      ...fresh,
      currentUserId: prev.currentUserId,
      theme: prev.theme,
    }));
  };

  /* --------------------------- allotments --------------------------- */

  const applyForRoom = (studentId, preferences = {}, note = '') => {
    const existing = state.allotments.find(
      (item) =>
        item.studentId === studentId && ['pending', 'active'].includes(item.status)
    );
    if (existing) {
      return {
        ok: false,
        message:
          existing.status === 'active'
            ? 'You already have a room. Use a room change request instead.'
            : 'You already have a pending application.',
      };
    }

    const allotment = {
      id: makeId('a'),
      studentId,
      status: 'pending',
      preferences,
      note,
      appliedAt: nowIso(),
      academicYear: '2025-26',
      roomId: null,
      bedNumber: null,
    };

    const student = state.users.find((user) => user.id === studentId);

    setState((prev) => ({
      ...prev,
      allotments: [allotment, ...prev.allotments],
      notifications: [
        ...notificationsForRole(
          prev.users,
          'warden',
          'allotment',
          'New room application',
          `${student?.name || 'A student'} has applied for a room.`,
          '/app/approvals'
        ),
        ...prev.notifications,
      ],
    }));

    return { ok: true, allotment };
  };

  const approveAllotment = (id, options = {}) => {
    const allotment = state.allotments.find((item) => item.id === id);
    if (!allotment || allotment.status !== 'pending') {
      return { ok: false, message: 'This application is no longer pending.' };
    }

    const room = options.roomId
      ? state.rooms.find((item) => item.id === options.roomId)
      : pickRoom(state.rooms, allotment.preferences);

    if (!room || room.status === 'maintenance' || room.occupiedBeds >= room.capacity) {
      return { ok: false, message: 'No vacant bed matches this request.' };
    }

    const bed = nextFreeBed(room, state.allotments, options.bedNumber);
    if (!bed) return { ok: false, message: 'This room has no free bed.' };

    const reviewedAt = nowIso();

    setState((prev) => ({
      ...prev,
      allotments: prev.allotments.map((item) =>
        item.id === id
          ? {
              ...item,
              status: 'active',
              roomId: room.id,
              bedNumber: bed,
              reviewedBy: 'u-warden',
              reviewedAt,
              remark: options.remark || 'Allotted by warden',
            }
          : item
      ),
      rooms: adjustRoom(prev.rooms, room.id, 1),
      notifications: [
        makeNotification(
          allotment.studentId,
          'allotment',
          'Your room has been allotted',
          `You have been allotted ${room.hostel}, ${room.block}-${room.roomNumber}, bed ${bed}.`,
          '/app/allotment'
        ),
        ...prev.notifications,
      ],
    }));

    return { ok: true, room, bed };
  };

  const rejectAllotment = (id, reason) => {
    const allotment = state.allotments.find((item) => item.id === id);
    if (!allotment || allotment.status !== 'pending') {
      return { ok: false, message: 'This application is no longer pending.' };
    }
    if (!reason || !reason.trim()) {
      return { ok: false, message: 'Please give the student a reason.' };
    }

    setState((prev) => ({
      ...prev,
      allotments: prev.allotments.map((item) =>
        item.id === id
          ? {
              ...item,
              status: 'rejected',
              remark: reason.trim(),
              reviewedBy: 'u-warden',
              reviewedAt: nowIso(),
            }
          : item
      ),
      notifications: [
        makeNotification(
          allotment.studentId,
          'allotment',
          'Room application declined',
          `Your room application was declined: ${reason.trim()}`,
          '/app/allotment'
        ),
        ...prev.notifications,
      ],
    }));

    return { ok: true };
  };

  const cancelAllotment = (id) => {
    const allotment = state.allotments.find((item) => item.id === id);
    if (!allotment || allotment.status !== 'pending') {
      return { ok: false, message: 'Only pending applications can be withdrawn.' };
    }
    setState((prev) => ({
      ...prev,
      allotments: prev.allotments.map((item) =>
        item.id === id
          ? { ...item, status: 'cancelled', remark: 'Withdrawn by student' }
          : item
      ),
    }));
    return { ok: true };
  };

  const vacateAllotment = (id) => {
    const allotment = state.allotments.find((item) => item.id === id);
    if (!allotment || allotment.status !== 'active') {
      return { ok: false, message: 'Only an active allotment can be vacated.' };
    }

    setState((prev) => ({
      ...prev,
      allotments: prev.allotments.map((item) =>
        item.id === id
          ? {
              ...item,
              status: 'vacated',
              vacatedAt: nowIso(),
              remark: 'Vacated by student',
            }
          : item
      ),
      rooms: adjustRoom(prev.rooms, allotment.roomId, -1),
      roomChanges: prev.roomChanges.map((request) =>
        request.studentId === allotment.studentId && request.status === 'pending'
          ? {
              ...request,
              status: 'cancelled',
              reviewRemark: 'Cancelled automatically because the student vacated their room',
            }
          : request
      ),
      notifications: [
        ...notificationsForRole(
          prev.users,
          'warden',
          'allotment',
          'Room vacated',
          `${prev.users.find((user) => user.id === allotment.studentId)?.name || 'A student'} vacated their room.`,
          '/app/approvals'
        ),
        ...prev.notifications,
      ],
    }));

    return { ok: true };
  };

  /* -------------------------- room changes -------------------------- */

  const createRoomChange = (studentId, reason, preferences = {}) => {
    const active = state.allotments.find(
      (item) => item.studentId === studentId && item.status === 'active'
    );
    if (!active) {
      return { ok: false, message: 'You need an active room before requesting a change.' };
    }

    const pending = state.roomChanges.find(
      (item) => item.studentId === studentId && item.status === 'pending'
    );
    if (pending) {
      return { ok: false, message: 'You already have a pending room change request.' };
    }

    if (!reason || !reason.trim()) {
      return { ok: false, message: 'Please explain why you need a change.' };
    }

    const request = {
      id: makeId('rc'),
      studentId,
      allotmentId: active.id,
      fromRoomId: active.roomId,
      toRoomId: null,
      preferences,
      reason: reason.trim(),
      status: 'pending',
      createdAt: nowIso(),
      reviewedBy: null,
      reviewedAt: null,
      reviewRemark: '',
    };

    setState((prev) => ({
      ...prev,
      roomChanges: [request, ...prev.roomChanges],
      notifications: [
        ...notificationsForRole(
          prev.users,
          'warden',
          'room_change',
          'New room change request',
          `${prev.users.find((user) => user.id === studentId)?.name || 'A student'} has requested a room change.`,
          '/app/approvals'
        ),
        ...prev.notifications,
      ],
    }));

    return { ok: true, request };
  };

  const approveRoomChange = (id, options = {}) => {
    const request = state.roomChanges.find((item) => item.id === id);
    if (!request || request.status !== 'pending') {
      return { ok: false, message: 'This request is no longer pending.' };
    }

    const oldAllotment = state.allotments.find((item) => item.id === request.allotmentId);
    if (!oldAllotment || oldAllotment.status !== 'active') {
      return { ok: false, message: 'The original allotment is no longer active.' };
    }

    const room = options.roomId
      ? state.rooms.find((item) => item.id === options.roomId)
      : pickRoom(state.rooms, request.preferences, oldAllotment.roomId);

    if (!room || room.status === 'maintenance' || room.occupiedBeds >= room.capacity) {
      return { ok: false, message: 'No vacant bed matches this request.' };
    }

    const bed = nextFreeBed(room, state.allotments, options.bedNumber);
    if (!bed) return { ok: false, message: 'This room has no free bed.' };

    const reviewedAt = nowIso();
    const newAllotment = {
      id: makeId('a'),
      studentId: request.studentId,
      status: 'active',
      roomId: room.id,
      bedNumber: bed,
      preferences: request.preferences,
      appliedAt: reviewedAt,
      reviewedAt,
      reviewedBy: 'u-warden',
      academicYear: '2025-26',
      remark: `Room change: ${request.reason}`,
    };

    setState((prev) => ({
      ...prev,
      allotments: [
        ...prev.allotments.map((item) =>
          item.id === oldAllotment.id
            ? {
                ...item,
                status: 'transferred',
                vacatedAt: reviewedAt,
                remark: `Transferred to ${room.block}-${room.roomNumber}`,
              }
            : item
        ),
        newAllotment,
      ],
      rooms: adjustRoom(adjustRoom(prev.rooms, oldAllotment.roomId, -1), room.id, 1),
      roomChanges: prev.roomChanges.map((item) =>
        item.id === id
          ? {
              ...item,
              status: 'approved',
              toRoomId: room.id,
              newAllotmentId: newAllotment.id,
              reviewedBy: 'u-warden',
              reviewedAt,
              reviewRemark: options.remark || 'Approved by warden',
            }
          : item
      ),
      notifications: [
        makeNotification(
          request.studentId,
          'room_change',
          'Room change approved',
          `You have been moved to ${room.hostel}, ${room.block}-${room.roomNumber}, bed ${bed}.`,
          '/app/allotment'
        ),
        ...prev.notifications,
      ],
    }));

    return { ok: true, room, bed };
  };

  const rejectRoomChange = (id, remark) => {
    const request = state.roomChanges.find((item) => item.id === id);
    if (!request || request.status !== 'pending') {
      return { ok: false, message: 'This request is no longer pending.' };
    }
    if (!remark || !remark.trim()) {
      return { ok: false, message: 'Please explain the rejection.' };
    }

    setState((prev) => ({
      ...prev,
      roomChanges: prev.roomChanges.map((item) =>
        item.id === id
          ? {
              ...item,
              status: 'rejected',
              reviewRemark: remark.trim(),
              reviewedBy: 'u-warden',
              reviewedAt: nowIso(),
            }
          : item
      ),
      notifications: [
        makeNotification(
          request.studentId,
          'room_change',
          'Room change declined',
          `Your room change request was declined: ${remark.trim()}`,
          '/app/room-change'
        ),
        ...prev.notifications,
      ],
    }));

    return { ok: true };
  };

  const cancelRoomChange = (id) => {
    const request = state.roomChanges.find((item) => item.id === id);
    if (!request || request.status !== 'pending') {
      return { ok: false, message: 'Only pending requests can be withdrawn.' };
    }
    setState((prev) => ({
      ...prev,
      roomChanges: prev.roomChanges.map((item) =>
        item.id === id
          ? {
              ...item,
              status: 'cancelled',
              reviewRemark: 'Withdrawn by student',
            }
          : item
      ),
    }));
    return { ok: true };
  };

  /* --------------------------- complaints --------------------------- */

  const createComplaint = (studentId, data) => {
    const active = state.allotments.find(
      (item) => item.studentId === studentId && item.status === 'active'
    );
    const createdAt = nowIso();

    const complaint = {
      id: makeId('c'),
      ticketId: `CMP-${Math.random().toString(16).slice(2, 6).toUpperCase()}`,
      studentId,
      roomId: active?.roomId || null,
      category: data.category,
      priority: data.priority || 'medium',
      title: data.title.trim(),
      description: data.description.trim(),
      imageUrl: data.imageUrl || null,
      status: 'pending',
      assignedTo: null,
      wardenRemark: '',
      statusHistory: [
        {
          status: 'pending',
          remark: 'Complaint submitted',
          changedBy: studentId,
          changedAt: createdAt,
        },
      ],
      createdAt,
      updatedAt: createdAt,
      resolvedAt: null,
    };

    setState((prev) => ({
      ...prev,
      complaints: [complaint, ...prev.complaints],
      notifications: [
        ...notificationsForRole(
          prev.users,
          'warden',
          'complaint',
          `New ${complaint.priority} priority complaint`,
          `${prev.users.find((user) => user.id === studentId)?.name || 'A student'}: "${complaint.title}".`,
          `/app/complaints/${complaint.id}`
        ),
        ...prev.notifications,
      ],
    }));

    return { ok: true, complaint };
  };

  const assignComplaint = (id, wardenId) => {
    const complaint = state.complaints.find((item) => item.id === id);
    const warden = state.users.find((item) => item.id === wardenId && item.role === 'warden');
    if (!complaint) return { ok: false, message: 'Complaint not found.' };
    if (!warden) return { ok: false, message: 'Choose a warden.' };

    const changedAt = nowIso();
    setState((prev) => ({
      ...prev,
      complaints: prev.complaints.map((item) =>
        item.id === id
          ? {
              ...item,
              assignedTo: wardenId,
              updatedAt: changedAt,
              statusHistory: [
                ...item.statusHistory,
                {
                  status: item.status,
                  remark: `Assigned to ${warden.name}`,
                  changedBy: prev.currentUserId,
                  changedAt,
                },
              ],
            }
          : item
      ),
      notifications: [
        makeNotification(
          wardenId,
          'complaint',
          `Complaint ${complaint.ticketId} assigned to you`,
          `"${complaint.title}" needs your attention.`,
          `/app/complaints/${complaint.id}`
        ),
        makeNotification(
          complaint.studentId,
          'complaint',
          'Complaint assigned',
          `${warden.name} is now handling ${complaint.ticketId}.`,
          `/app/complaints/${complaint.id}`
        ),
        ...prev.notifications,
      ],
    }));

    return { ok: true };
  };

  const updateComplaintStatus = (id, status, remark = '') => {
    const complaint = state.complaints.find((item) => item.id === id);
    if (!complaint) return { ok: false, message: 'Complaint not found.' };
    if (complaint.status === status) {
      return { ok: false, message: 'This complaint already has that status.' };
    }
    if (status === 'resolved' && !remark.trim()) {
      return { ok: false, message: 'Add a closing remark before resolving.' };
    }

    const changedAt = nowIso();
    const nextRemark =
      remark.trim() ||
      (status === 'in_progress'
        ? 'Work has started on this complaint'
        : 'Complaint resolved');

    setState((prev) => ({
      ...prev,
      complaints: prev.complaints.map((item) =>
        item.id === id
          ? {
              ...item,
              status,
              wardenRemark: remark.trim() || item.wardenRemark,
              assignedTo: item.assignedTo || prev.currentUserId,
              resolvedAt: status === 'resolved' ? changedAt : item.resolvedAt,
              updatedAt: changedAt,
              statusHistory: [
                ...item.statusHistory,
                {
                  status,
                  remark: nextRemark,
                  changedBy: prev.currentUserId,
                  changedAt,
                },
              ],
            }
          : item
      ),
      notifications: [
        makeNotification(
          complaint.studentId,
          'complaint',
          status === 'resolved'
            ? `Complaint ${complaint.ticketId} resolved`
            : `Complaint ${complaint.ticketId} is in progress`,
          nextRemark,
          `/app/complaints/${complaint.id}`
        ),
        ...prev.notifications,
      ],
    }));

    return { ok: true };
  };

  const addComplaintRemark = (id, remark) => {
    const complaint = state.complaints.find((item) => item.id === id);
    if (!complaint) return { ok: false, message: 'Complaint not found.' };
    if (!remark.trim()) return { ok: false, message: 'Remark cannot be empty.' };

    const changedAt = nowIso();
    setState((prev) => ({
      ...prev,
      complaints: prev.complaints.map((item) =>
        item.id === id
          ? {
              ...item,
              wardenRemark: remark.trim(),
              assignedTo: item.assignedTo || prev.currentUserId,
              updatedAt: changedAt,
              statusHistory: [
                ...item.statusHistory,
                {
                  status: item.status,
                  remark: remark.trim(),
                  changedBy: prev.currentUserId,
                  changedAt,
                },
              ],
            }
          : item
      ),
      notifications: [
        makeNotification(
          complaint.studentId,
          'complaint',
          `Update on ${complaint.ticketId}`,
          remark.trim(),
          `/app/complaints/${complaint.id}`
        ),
        ...prev.notifications,
      ],
    }));

    return { ok: true };
  };

  /* ------------------------------ rooms ----------------------------- */

  const addRoom = (data) => {
    const duplicate = state.rooms.find(
      (room) =>
        room.hostel === data.hostel &&
        room.block === String(data.block).toUpperCase() &&
        room.roomNumber === String(data.roomNumber).toUpperCase()
    );
    if (duplicate) {
      return { ok: false, message: 'That room already exists in this block.' };
    }

    const room = {
      id: makeId('r'),
      hostel: data.hostel,
      block: String(data.block).toUpperCase(),
      floor: Number(data.floor),
      roomNumber: String(data.roomNumber).toUpperCase(),
      type: data.type,
      capacity: CAPACITY[data.type],
      occupiedBeds: 0,
      status: data.status === 'maintenance' ? 'maintenance' : 'available',
      amenities: data.amenities || [],
      notes: data.notes || '',
    };

    setState((prev) => ({ ...prev, rooms: [...prev.rooms, room] }));
    return { ok: true, room };
  };

  const updateRoom = (id, data) => {
    const existing = state.rooms.find((room) => room.id === id);
    if (!existing) return { ok: false, message: 'Room not found.' };

    const type = data.type || existing.type;
    const capacity = CAPACITY[type];
    if (capacity < existing.occupiedBeds) {
      return {
        ok: false,
        message: `This room has ${existing.occupiedBeds} occupants. Vacate them before changing the type.`,
      };
    }
    if (data.status === 'maintenance' && existing.occupiedBeds > 0) {
      return { ok: false, message: 'Move the occupants out before marking maintenance.' };
    }

    setState((prev) => ({
      ...prev,
      rooms: prev.rooms.map((room) => {
        if (room.id !== id) return room;
        const next = {
          ...room,
          ...data,
          block: data.block ? String(data.block).toUpperCase() : room.block,
          roomNumber: data.roomNumber
            ? String(data.roomNumber).toUpperCase()
            : room.roomNumber,
          floor: data.floor !== undefined ? Number(data.floor) : room.floor,
          type,
          capacity,
        };
        next.status =
          next.status === 'maintenance'
            ? 'maintenance'
            : next.occupiedBeds >= next.capacity
              ? 'full'
              : 'available';
        return next;
      }),
    }));

    return { ok: true };
  };

  const deleteRoom = (id) => {
    const room = state.rooms.find((item) => item.id === id);
    if (!room) return { ok: false, message: 'Room not found.' };
    if (room.occupiedBeds > 0) {
      return { ok: false, message: 'This room still has occupants.' };
    }

    setState((prev) => ({
      ...prev,
      rooms: prev.rooms.filter((item) => item.id !== id),
      complaints: prev.complaints.map((complaint) =>
        complaint.roomId === id ? { ...complaint, roomId: null } : complaint
      ),
    }));

    return { ok: true };
  };

  /* ------------------------------ users ----------------------------- */

  const addUser = (data) => {
    const duplicate = state.users.find(
      (user) => user.email.toLowerCase() === String(data.email).trim().toLowerCase()
    );
    if (duplicate) return { ok: false, message: 'An account with this email already exists.' };

    const user = {
      id: makeId('u'),
      name: data.name.trim(),
      email: data.email.trim().toLowerCase(),
      password: data.password || 'Student@123',
      role: data.role || 'student',
      phone: data.phone || '',
      department: data.department || '',
      year: data.year ? Number(data.year) : undefined,
      rollNumber: data.rollNumber || '',
      hostel: data.hostel || '',
      isActive: true,
    };

    setState((prev) => ({ ...prev, users: [...prev.users, user] }));
    return { ok: true, user };
  };

  const updateUser = (id, data) => {
    const existing = state.users.find((user) => user.id === id);
    if (!existing) return { ok: false, message: 'User not found.' };

    if (data.email) {
      const duplicate = state.users.find(
        (user) =>
          user.id !== id &&
          user.email.toLowerCase() === String(data.email).trim().toLowerCase()
      );
      if (duplicate) return { ok: false, message: 'That email is already in use.' };
    }

    setState((prev) => ({
      ...prev,
      users: prev.users.map((user) =>
        user.id === id
          ? {
              ...user,
              ...data,
              email: data.email ? data.email.trim().toLowerCase() : user.email,
              year: data.year ? Number(data.year) : user.year,
            }
          : user
      ),
    }));

    return { ok: true };
  };

  const toggleUserActive = (id) => {
    const user = state.users.find((item) => item.id === id);
    if (!user) return { ok: false, message: 'User not found.' };
    if (user.id === state.currentUserId) {
      return { ok: false, message: 'You cannot deactivate your own account.' };
    }
    setState((prev) => ({
      ...prev,
      users: prev.users.map((item) =>
        item.id === id ? { ...item, isActive: !item.isActive } : item
      ),
    }));
    return { ok: true };
  };

  /* -------------------------- notifications ------------------------- */

  const markNotificationRead = (id) =>
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((notification) =>
        notification.id === id ? { ...notification, isRead: true } : notification
      ),
    }));

  const markAllNotificationsRead = () =>
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((notification) =>
        notification.userId === prev.currentUserId
          ? { ...notification, isRead: true }
          : notification
      ),
    }));

  const deleteNotification = (id) =>
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.filter((notification) => notification.id !== id),
    }));

  const value = {
    state,
    currentUser,
    unreadCount,
    userById,
    roomById,
    login,
    loginAs,
    logout,
    switchRole,
    toggleTheme,
    resetDemo,
    applyForRoom,
    approveAllotment,
    rejectAllotment,
    cancelAllotment,
    vacateAllotment,
    createRoomChange,
    approveRoomChange,
    rejectRoomChange,
    cancelRoomChange,
    createComplaint,
    assignComplaint,
    updateComplaintStatus,
    addComplaintRemark,
    addRoom,
    updateRoom,
    deleteRoom,
    addUser,
    updateUser,
    toggleUserActive,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
  };

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemo() {
  const context = useContext(DemoContext);
  if (!context) throw new Error('useDemo must be used inside DemoProvider');
  return context;
}
