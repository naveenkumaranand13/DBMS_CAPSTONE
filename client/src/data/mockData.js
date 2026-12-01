/**
 * Demo data for the Hostel Hub preview.
 * Mirrors the shape of the real REST API so the UI can be wired to the
 * backend later without changing page components.
 */

const now = new Date();

const isoDaysAgo = (days, hour = 10) => {
  const date = new Date(now);
  date.setDate(date.getDate() - days);
  date.setHours(hour, 15, 0, 0);
  return date.toISOString();
};

const isoMonthsAgo = (months, day = 12) => {
  const date = new Date(now);
  date.setDate(1);
  date.setMonth(date.getMonth() - months);
  date.setDate(Math.min(day, 28));
  date.setHours(10, 0, 0, 0);
  return date.toISOString();
};

const addDays = (iso, days) =>
  new Date(new Date(iso).getTime() + days * 86400000).toISOString();

const CAPACITY = { single: 1, double: 2, triple: 3 };

export const DEMO_LOGINS = {
  admin: {
    role: 'admin',
    label: 'Administrator',
    name: 'Raghav Menon',
    email: 'admin@hostelhub.edu',
    password: 'Admin@123',
    blurb: 'Rooms, people and reports',
  },
  warden: {
    role: 'warden',
    label: 'Warden',
    name: 'Meera Kulkarni',
    email: 'warden@hostelhub.edu',
    password: 'Warden@123',
    blurb: 'Approvals and complaints',
  },
  student: {
    role: 'student',
    label: 'Student',
    name: 'Aarav Sharma',
    email: 'aarav.sharma@hostelhub.edu',
    password: 'Student@123',
    blurb: 'Room, requests and complaints',
  },
};

export const COMPLAINT_CATEGORIES = [
  { id: 'electrical', label: 'Electrical' },
  { id: 'plumbing', label: 'Plumbing' },
  { id: 'internet', label: 'Internet' },
  { id: 'cleaning', label: 'Cleaning' },
  { id: 'furniture', label: 'Furniture' },
  { id: 'other', label: 'Other' },
];

export const CATEGORY_LABELS = Object.fromEntries(
  COMPLAINT_CATEGORIES.map((category) => [category.id, category.label])
);

const users = [
  {
    id: 'u-admin',
    name: 'Raghav Menon',
    email: 'admin@hostelhub.edu',
    password: 'Admin@123',
    role: 'admin',
    phone: '98100 11002',
    department: 'Hostel Administration',
    hostel: 'All hostels',
    isActive: true,
  },
  {
    id: 'u-warden',
    name: 'Meera Kulkarni',
    email: 'warden@hostelhub.edu',
    password: 'Warden@123',
    role: 'warden',
    phone: '98200 44319',
    department: 'Student Welfare',
    hostel: 'Aravali Hostel',
    isActive: true,
  },
  {
    id: 'u-1',
    name: 'Aarav Sharma',
    email: 'aarav.sharma@hostelhub.edu',
    password: 'Student@123',
    role: 'student',
    rollNumber: '2023CSE014',
    department: 'Computer Science',
    year: 3,
    phone: '98110 24561',
    isActive: true,
  },
  {
    id: 'u-2',
    name: 'Diya Patel',
    email: 'diya.patel@hostelhub.edu',
    password: 'Student@123',
    role: 'student',
    rollNumber: '2024ECE022',
    department: 'Electronics',
    year: 2,
    phone: '98201 33782',
    isActive: true,
  },
  {
    id: 'u-3',
    name: 'Kabir Nair',
    email: 'kabir.nair@hostelhub.edu',
    password: 'Student@123',
    role: 'student',
    rollNumber: '2022ME008',
    department: 'Mechanical',
    year: 4,
    phone: '99002 11453',
    isActive: true,
  },
  {
    id: 'u-4',
    name: 'Ananya Rao',
    email: 'ananya.rao@hostelhub.edu',
    password: 'Student@123',
    role: 'student',
    rollNumber: '2025CSE031',
    department: 'Computer Science',
    year: 1,
    phone: '97411 88204',
    isActive: true,
  },
  {
    id: 'u-5',
    name: 'Rohan Iyer',
    email: 'rohan.iyer@hostelhub.edu',
    password: 'Student@123',
    role: 'student',
    rollNumber: '2023CE019',
    department: 'Civil',
    year: 3,
    phone: '98450 62137',
    isActive: true,
  },
  {
    id: 'u-6',
    name: 'Ishita Bose',
    email: 'ishita.bose@hostelhub.edu',
    password: 'Student@123',
    role: 'student',
    rollNumber: '2024DS010',
    department: 'Design',
    year: 2,
    phone: '98311 44092',
    isActive: true,
  },
  {
    id: 'u-7',
    name: 'Vivaan Gupta',
    email: 'vivaan.gupta@hostelhub.edu',
    password: 'Student@123',
    role: 'student',
    rollNumber: '2025EEE006',
    department: 'Electrical',
    year: 1,
    phone: '97177 20938',
    isActive: true,
  },
  {
    id: 'u-8',
    name: 'Saanvi Deshmukh',
    email: 'saanvi.deshmukh@hostelhub.edu',
    password: 'Student@123',
    role: 'student',
    rollNumber: '2022CSE003',
    department: 'Computer Science',
    year: 4,
    phone: '98670 55104',
    isActive: true,
  },
  {
    id: 'u-9',
    name: 'Arjun Reddy',
    email: 'arjun.reddy@hostelhub.edu',
    password: 'Student@123',
    role: 'student',
    rollNumber: '2024CH012',
    department: 'Chemical',
    year: 2,
    phone: '99490 73216',
    isActive: true,
  },
  {
    id: 'u-10',
    name: 'Naina Joshi',
    email: 'naina.joshi@hostelhub.edu',
    password: 'Student@123',
    role: 'student',
    rollNumber: '2023AR007',
    department: 'Architecture',
    year: 3,
    phone: '98220 91475',
    isActive: true,
  },
];

const roomSeed = [
  { id: 'r-a-101', hostel: 'Aravali Hostel', block: 'A', floor: 1, roomNumber: '101', type: 'double' },
  { id: 'r-a-102', hostel: 'Aravali Hostel', block: 'A', floor: 1, roomNumber: '102', type: 'double' },
  { id: 'r-a-201', hostel: 'Aravali Hostel', block: 'A', floor: 2, roomNumber: '201', type: 'double' },
  { id: 'r-a-202', hostel: 'Aravali Hostel', block: 'A', floor: 2, roomNumber: '202', type: 'double' },
  { id: 'r-a-301', hostel: 'Aravali Hostel', block: 'A', floor: 3, roomNumber: '301', type: 'double' },
  { id: 'r-a-302', hostel: 'Aravali Hostel', block: 'A', floor: 3, roomNumber: '302', type: 'double' },
  { id: 'r-b-101', hostel: 'Aravali Hostel', block: 'B', floor: 1, roomNumber: '101', type: 'double' },
  { id: 'r-b-102', hostel: 'Aravali Hostel', block: 'B', floor: 1, roomNumber: '102', type: 'triple' },
  { id: 'r-b-201', hostel: 'Aravali Hostel', block: 'B', floor: 2, roomNumber: '201', type: 'double' },
  { id: 'r-b-202', hostel: 'Aravali Hostel', block: 'B', floor: 2, roomNumber: '202', type: 'triple' },
  { id: 'r-b-301', hostel: 'Aravali Hostel', block: 'B', floor: 3, roomNumber: '301', type: 'double' },
  { id: 'r-b-302', hostel: 'Aravali Hostel', block: 'B', floor: 3, roomNumber: '302', type: 'triple' },
  { id: 'r-c-101', hostel: 'Nilgiri Hostel', block: 'C', floor: 1, roomNumber: '101', type: 'single' },
  { id: 'r-c-102', hostel: 'Nilgiri Hostel', block: 'C', floor: 1, roomNumber: '102', type: 'double' },
  { id: 'r-c-201', hostel: 'Nilgiri Hostel', block: 'C', floor: 2, roomNumber: '201', type: 'single' },
  { id: 'r-c-202', hostel: 'Nilgiri Hostel', block: 'C', floor: 2, roomNumber: '202', type: 'double' },
  { id: 'r-c-301', hostel: 'Nilgiri Hostel', block: 'C', floor: 3, roomNumber: '301', type: 'single' },
  { id: 'r-c-302', hostel: 'Nilgiri Hostel', block: 'C', floor: 3, roomNumber: '302', type: 'double' },
];

const AMENITIES = {
  single: ['Study desk', 'Attached bathroom', 'Balcony', 'Wi-Fi'],
  double: ['Study desk', 'Ceiling fan', 'Shared bathroom', 'Wi-Fi'],
  triple: ['Bunk beds', 'Study desk', 'Shared bathroom', 'Wi-Fi'],
};

const rooms = roomSeed.map((room) => ({
  ...room,
  capacity: CAPACITY[room.type],
  occupiedBeds: 0,
  status: room.id === 'r-c-301' ? 'maintenance' : 'available',
  amenities: AMENITIES[room.type],
  notes:
    room.id === 'r-c-301'
      ? 'Bathroom retiling scheduled until the end of the month'
      : room.type === 'triple'
        ? 'Corner room with extra storage'
        : '',
}));

const activeSeed = [
  { id: 'a-1', studentId: 'u-1', roomId: 'r-a-101', bedNumber: 1, appliedAt: isoMonthsAgo(5, 8) },
  { id: 'a-2', studentId: 'u-2', roomId: 'r-a-101', bedNumber: 2, appliedAt: isoMonthsAgo(4, 19) },
  { id: 'a-3', studentId: 'u-3', roomId: 'r-a-102', bedNumber: 1, appliedAt: isoMonthsAgo(5, 9) },
  { id: 'a-4', studentId: 'u-4', roomId: 'r-b-201', bedNumber: 1, appliedAt: isoMonthsAgo(4, 2) },
  { id: 'a-5', studentId: 'u-5', roomId: 'r-b-201', bedNumber: 2, appliedAt: isoMonthsAgo(3, 14) },
  { id: 'a-6', studentId: 'u-6', roomId: 'r-c-101', bedNumber: 1, appliedAt: isoMonthsAgo(5, 11) },
  { id: 'a-7', studentId: 'u-7', roomId: 'r-c-102', bedNumber: 1, appliedAt: isoMonthsAgo(2, 6) },
  { id: 'a-8', studentId: 'u-10', roomId: 'r-c-102', bedNumber: 2, appliedAt: isoMonthsAgo(2, 21) },
];

const roomById = (id) => rooms.find((room) => room.id === id);

const activeAllotments = activeSeed.map((item) => {
  const room = roomById(item.roomId);
  return {
    ...item,
    status: 'active',
    preferences: { hostel: room.hostel, block: room.block, type: room.type },
    academicYear: '2025-26',
    reviewedBy: 'u-warden',
    reviewedAt: addDays(item.appliedAt, 2),
    remark: 'Allotted in the main round',
  };
});

activeAllotments.forEach((allotment) => {
  const room = roomById(allotment.roomId);
  room.occupiedBeds += 1;
});

rooms.forEach((room) => {
  if (room.status !== 'maintenance') {
    room.status = room.occupiedBeds >= room.capacity ? 'full' : 'available';
  }
});

const allotments = [
  ...activeAllotments,
  {
    id: 'a-9',
    studentId: 'u-8',
    status: 'pending',
    preferences: { hostel: 'Nilgiri Hostel', type: 'single', floor: 2 },
    note: 'I have an early lab every morning and would prefer a quieter floor.',
    appliedAt: isoDaysAgo(2),
    academicYear: '2025-26',
    roomId: null,
    bedNumber: null,
  },
  {
    id: 'a-10',
    studentId: 'u-9',
    status: 'rejected',
    preferences: { hostel: 'Aravali Hostel', block: 'B', type: 'double' },
    note: 'Requesting a room close to the sports complex.',
    appliedAt: isoDaysAgo(26),
    reviewedAt: isoDaysAgo(25),
    reviewedBy: 'u-warden',
    remark: 'All preferred rooms were filled in the first round. Please reapply next month.',
    academicYear: '2025-26',
    roomId: null,
    bedNumber: null,
  },
];

const roomChanges = [
  {
    id: 'rc-1',
    studentId: 'u-3',
    allotmentId: 'a-3',
    fromRoomId: 'r-a-102',
    toRoomId: null,
    preferences: { hostel: 'Nilgiri Hostel', type: 'single' },
    reason:
      'I have early morning labs and share a room with a late-night gamer. A single room on a quieter floor would help me keep up with my schedule.',
    status: 'pending',
    createdAt: isoDaysAgo(4, 16),
    reviewedBy: null,
    reviewedAt: null,
    reviewRemark: '',
  },
  {
    id: 'rc-2',
    studentId: 'u-5',
    allotmentId: 'a-5',
    fromRoomId: 'r-b-201',
    toRoomId: null,
    preferences: { block: 'B', type: 'double' },
    reason: 'I would like to move to the same room as my project partner.',
    status: 'rejected',
    createdAt: isoDaysAgo(18, 13),
    reviewedBy: 'u-warden',
    reviewedAt: isoDaysAgo(16, 13),
    reviewRemark:
      'No comparable double room is free this semester. Please try again in December.',
  },
];

const activeRoomOf = (studentId) => {
  const allotment = activeAllotments.find((item) => item.studentId === studentId);
  return allotment ? allotment.roomId : null;
};

const buildComplaint = ({
  id,
  ticketId,
  studentId,
  category,
  priority,
  title,
  description,
  status,
  created,
  progressRemark,
  resolutionRemark,
  assigned = true,
}) => {
  const history = [
    {
      status: 'pending',
      remark: 'Complaint submitted',
      changedBy: studentId,
      changedAt: created,
    },
  ];

  if (status !== 'pending') {
    history.push({
      status: 'in_progress',
      remark: progressRemark || 'Work has started on this complaint',
      changedBy: 'u-warden',
      changedAt: addDays(created, 1),
    });
  }

  if (status === 'resolved') {
    history.push({
      status: 'resolved',
      remark: resolutionRemark || 'Complaint resolved',
      changedBy: 'u-warden',
      changedAt: addDays(created, 3),
    });
  }

  const last = history[history.length - 1];

  return {
    id,
    ticketId,
    studentId,
    roomId: activeRoomOf(studentId),
    category,
    priority,
    title,
    description,
    status,
    assignedTo: assigned && status !== 'pending' ? 'u-warden' : null,
    wardenRemark:
      status === 'resolved'
        ? resolutionRemark
        : status === 'in_progress'
          ? progressRemark
          : '',
    statusHistory: history,
    createdAt: created,
    updatedAt: last.changedAt,
    resolvedAt: status === 'resolved' ? last.changedAt : null,
    imageUrl: null,
  };
};

const complaints = [
  buildComplaint({
    id: 'c-1', ticketId: 'CMP-8F2A', studentId: 'u-1', category: 'electrical', priority: 'high',
    title: 'Ceiling fan sparks when switched on',
    description: 'The fan in the left corner sparks briefly and makes a buzzing sound. I have stopped using it at night.',
    status: 'resolved', created: isoMonthsAgo(4, 6),
    progressRemark: 'Electrician inspected the regulator and ordered a replacement.',
    resolutionRemark: 'Regulator and capacitor replaced. Fan is running normally.',
  }),
  buildComplaint({
    id: 'c-2', ticketId: 'CMP-3C71', studentId: 'u-2', category: 'internet', priority: 'medium',
    title: 'Wi-Fi drops every evening in A-block',
    description: 'Between 8 and 10 pm the connection disappears for 10-15 minutes at a time. Affects online classes.',
    status: 'in_progress', created: isoMonthsAgo(2, 18),
    progressRemark: 'Network team is checking the access point on the second floor.',
  }),
  buildComplaint({
    id: 'c-3', ticketId: 'CMP-B904', studentId: 'u-3', category: 'plumbing', priority: 'urgent',
    title: 'Leaking tap flooding the washbasin',
    description: 'The cold water tap in A-102 does not close fully. Water collects on the floor and reaches the doorway.',
    status: 'resolved', created: isoMonthsAgo(3, 9),
    progressRemark: 'Water supply isolated to the room; plumber scheduled.',
    resolutionRemark: 'Tap washer replaced and the drain was cleared. No leakage since.',
  }),
  buildComplaint({
    id: 'c-4', ticketId: 'CMP-51DE', studentId: 'u-4', category: 'cleaning', priority: 'low',
    title: 'Corridor bins not emptied on weekends',
    description: 'The two bins near the B-block staircase overflow by Sunday morning. This has happened for three weekends.',
    status: 'pending', created: isoDaysAgo(12, 8), assigned: false,
  }),
  buildComplaint({
    id: 'c-5', ticketId: 'CMP-7A26', studentId: 'u-5', category: 'furniture', priority: 'medium',
    title: 'Study chair has a broken backrest',
    description: 'The wooden backrest has come loose and tilts backwards when I lean. It is unsafe to use for long study sessions.',
    status: 'in_progress', created: isoDaysAgo(20, 17),
    progressRemark: 'Carpenter has measured the chair and will replace the backrest this week.',
  }),
  buildComplaint({
    id: 'c-6', ticketId: 'CMP-D183', studentId: 'u-6', category: 'electrical', priority: 'medium',
    title: 'Tube light flickers in C-101',
    description: 'The tube light flickers for the first ten minutes after switching on, then settles.',
    status: 'resolved', created: isoMonthsAgo(1, 11),
    progressRemark: 'Choke replaced.',
    resolutionRemark: 'New choke and starter fitted. Light is stable.',
  }),
  buildComplaint({
    id: 'c-7', ticketId: 'CMP-4E9B', studentId: 'u-7', category: 'internet', priority: 'high',
    title: 'No signal at the far end of C-block',
    description: 'The Wi-Fi signal is unusable near rooms C-105 and C-106. Video calls freeze immediately.',
    status: 'pending', created: isoDaysAgo(5, 14), assigned: false,
  }),
  buildComplaint({
    id: 'c-8', ticketId: 'CMP-62F0', studentId: 'u-1', category: 'plumbing', priority: 'low',
    title: 'Shower drains slowly',
    description: 'Water stands in the shower for several minutes after use. Possibly a blocked drain.',
    status: 'pending', created: isoDaysAgo(3, 19), assigned: false,
  }),
  buildComplaint({
    id: 'c-9', ticketId: 'CMP-9C15', studentId: 'u-8', category: 'other', priority: 'medium',
    title: 'Mess menu not displayed this week',
    description: 'The weekly menu board near the dining hall is blank. Students with allergies have no way to check ingredients.',
    status: 'pending', created: isoDaysAgo(8, 9), assigned: false,
  }),
  buildComplaint({
    id: 'c-10', ticketId: 'CMP-A7D3', studentId: 'u-2', category: 'cleaning', priority: 'high',
    title: 'Washroom not cleaned for three days',
    description: 'The shared washroom on the first floor of A-block has not been cleaned since Friday. Bins are full.',
    status: 'resolved', created: isoMonthsAgo(2, 3),
    progressRemark: 'Housekeeping supervisor informed; deep clean scheduled.',
    resolutionRemark: 'Deep cleaned and the weekend roster was corrected.',
  }),
  buildComplaint({
    id: 'c-11', ticketId: 'CMP-2B68', studentId: 'u-3', category: 'internet', priority: 'low',
    title: 'LAN port in A-102 is loose',
    description: 'The wall LAN port does not hold the cable firmly. The connection cuts out when the desk is moved.',
    status: 'in_progress', created: isoDaysAgo(15, 11),
    progressRemark: 'Port scheduled for replacement along with the A-block network audit.',
  }),
  buildComplaint({
    id: 'c-12', ticketId: 'CMP-EF40', studentId: 'u-5', category: 'electrical', priority: 'urgent',
    title: 'Power socket near bed is dead',
    description: 'The socket beside the bed has stopped working and smells faintly of burning when a charger is plugged in.',
    status: 'pending', created: isoDaysAgo(1, 21), assigned: false,
  }),
];

const notifications = [
  {
    id: 'n-1', userId: 'u-1', type: 'allotment', title: 'Room allotted',
    message: 'You have been allotted Aravali Hostel, A-101, bed 1.',
    link: '/app/allotment', isRead: true, createdAt: isoMonthsAgo(5, 10),
  },
  {
    id: 'n-2', userId: 'u-8', type: 'allotment', title: 'Application received',
    message: 'Your room application is with the warden for review.',
    link: '/app/allotment', isRead: false, createdAt: isoDaysAgo(2),
  },
  {
    id: 'n-3', userId: 'u-9', type: 'allotment', title: 'Room application declined',
    message: 'All preferred rooms were filled in the first round. Please reapply next month.',
    link: '/app/allotment', isRead: true, createdAt: isoDaysAgo(25),
  },
  {
    id: 'n-4', userId: 'u-1', type: 'complaint', title: 'Complaint CMP-8F2A resolved',
    message: 'Regulator and capacitor replaced. Fan is running normally.',
    link: '/app/complaints/c-1', isRead: true, createdAt: isoMonthsAgo(4, 9),
  },
  {
    id: 'n-5', userId: 'u-2', type: 'complaint', title: 'Complaint is in progress',
    message: 'Network team is checking the access point on the second floor.',
    link: '/app/complaints/c-2', isRead: false, createdAt: isoMonthsAgo(2, 19),
  },
  {
    id: 'n-6', userId: 'u-5', type: 'complaint', title: 'Complaint is in progress',
    message: 'Carpenter has measured the chair and will replace the backrest this week.',
    link: '/app/complaints/c-5', isRead: false, createdAt: isoDaysAgo(19, 12),
  },
  {
    id: 'n-7', userId: 'u-3', type: 'room_change', title: 'Room change request received',
    message: "Your request to move to a single room is awaiting the warden's review.",
    link: '/app/room-change', isRead: false, createdAt: isoDaysAgo(4, 16),
  },
  {
    id: 'n-8', userId: 'u-5', type: 'room_change', title: 'Room change declined',
    message: 'No comparable double room is free this semester. Please try again in December.',
    link: '/app/room-change', isRead: true, createdAt: isoDaysAgo(16, 13),
  },
  {
    id: 'n-9', userId: 'u-warden', type: 'complaint', title: 'New urgent complaint',
    message: 'Rohan Iyer: "Power socket near bed is dead" in Aravali Hostel, B-201.',
    link: '/app/complaints/c-12', isRead: false, createdAt: isoDaysAgo(1, 21),
  },
  {
    id: 'n-10', userId: 'u-warden', type: 'allotment', title: 'New room application',
    message: 'Saanvi Deshmukh (2022CSE003) has applied for a single room in Nilgiri Hostel.',
    link: '/app/approvals', isRead: false, createdAt: isoDaysAgo(2),
  },
  {
    id: 'n-11', userId: 'u-warden', type: 'room_change', title: 'New room change request',
    message: 'Kabir Nair wants to move from Aravali Hostel, A-102.',
    link: '/app/approvals', isRead: false, createdAt: isoDaysAgo(4, 16),
  },
  {
    id: 'n-12', userId: 'u-admin', type: 'system', title: 'Monthly report ready',
    message: 'October occupancy and complaint reports are available in Reports.',
    link: '/app/reports', isRead: false, createdAt: isoDaysAgo(9, 9),
  },
];

export const DATA_VERSION = 5;

export function createDemoData() {
  // Clone so demo actions never mutate the seed arrays.
  return JSON.parse(
    JSON.stringify({
      version: DATA_VERSION,
      users,
      rooms,
      allotments,
      roomChanges,
      complaints,
      notifications,
      currentUserId: 'u-warden',
      theme: 'light',
    })
  );
}
