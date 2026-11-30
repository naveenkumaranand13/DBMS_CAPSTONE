/**
 * Seed script
 * ------------------------------------------------------------------
 * Creates a believable demo dataset:
 *   - 2 hostels, 3 blocks, 3 floors, 18 rooms (36 beds)
 *   - 1 admin, 1 warden, 10 students
 *   - 8 active allotments, 1 pending, 1 rejected
 *   - room change requests (pending + rejected)
 *   - 12 complaints spread over the last five months
 *   - notifications for the bell menu
 *
 * Run from the server folder:  npm run seed
 * WARNING: this clears the six app collections before inserting.
 */
require('dotenv').config();

const mongoose = require('mongoose');
const { connectDB, disconnectDB } = require('../config/db');

const User = require('../models/User');
const Room = require('../models/Room');
const Allotment = require('../models/Allotment');
const RoomChangeRequest = require('../models/RoomChangeRequest');
const Complaint = require('../models/Complaint');
const Notification = require('../models/Notification');

const {
  ROLES,
  ROOM_STATUS,
  ALLOTMENT_STATUS,
  ROOM_CHANGE_STATUS,
  COMPLAINT_STATUS,
  NOTIFICATION_TYPES,
} = require('../config/constants');

/* ---------------------------- date helpers ---------------------------- */

const DAY = 24 * 60 * 60 * 1000;

function daysAgo(days, hour = 10) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, 15, 0, 0);
  return date;
}

function monthsAgo(months, day = 12) {
  const date = new Date();
  date.setDate(1);
  date.setMonth(date.getMonth() - months);
  date.setDate(Math.min(day, 28));
  date.setHours(10, 0, 0, 0);
  return date;
}

const addDays = (date, days) => new Date(date.getTime() + days * DAY);

/** Overwrite Mongo timestamps for chart-friendly historical data. */
async function setCreatedAt(Model, id, createdAt, updatedAt = createdAt) {
  await Model.collection.updateOne(
    { _id: id },
    { $set: { createdAt, updatedAt } },
    { timestamps: false }
  );
}

/* ------------------------------ people ------------------------------ */

const STUDENTS = [
  { name: 'Aarav Sharma', email: 'aarav.sharma@hostelhub.edu', rollNumber: '2023CSE014', department: 'Computer Science', year: 3, phone: '98110 24561' },
  { name: 'Diya Patel', email: 'diya.patel@hostelhub.edu', rollNumber: '2024ECE022', department: 'Electronics', year: 2, phone: '98201 33782' },
  { name: 'Kabir Nair', email: 'kabir.nair@hostelhub.edu', rollNumber: '2022ME008', department: 'Mechanical', year: 4, phone: '99002 11453' },
  { name: 'Ananya Rao', email: 'ananya.rao@hostelhub.edu', rollNumber: '2025CSE031', department: 'Computer Science', year: 1, phone: '97411 88204' },
  { name: 'Rohan Iyer', email: 'rohan.iyer@hostelhub.edu', rollNumber: '2023CE019', department: 'Civil', year: 3, phone: '98450 62137' },
  { name: 'Ishita Bose', email: 'ishita.bose@hostelhub.edu', rollNumber: '2024DS010', department: 'Design', year: 2, phone: '98311 44092' },
  { name: 'Vivaan Gupta', email: 'vivaan.gupta@hostelhub.edu', rollNumber: '2025EEE006', department: 'Electrical', year: 1, phone: '97177 20938' },
  { name: 'Saanvi Deshmukh', email: 'saanvi.deshmukh@hostelhub.edu', rollNumber: '2022CSE003', department: 'Computer Science', year: 4, phone: '98670 55104' },
  { name: 'Arjun Reddy', email: 'arjun.reddy@hostelhub.edu', rollNumber: '2024CH012', department: 'Chemical', year: 2, phone: '99490 73216' },
  { name: 'Naina Joshi', email: 'naina.joshi@hostelhub.edu', rollNumber: '2023AR007', department: 'Architecture', year: 3, phone: '98220 91475' },
];

/* ------------------------------- rooms ------------------------------- */

const BLOCKS = [
  {
    hostel: 'Aravali Hostel',
    block: 'A',
    types: ['double', 'double', 'double', 'double', 'double', 'double'],
  },
  {
    hostel: 'Aravali Hostel',
    block: 'B',
    types: ['double', 'triple', 'double', 'triple', 'double', 'triple'],
  },
  {
    hostel: 'Nilgiri Hostel',
    block: 'C',
    types: ['single', 'double', 'single', 'double', 'single', 'double'],
  },
];

const AMENITIES = {
  single: ['Study desk', 'Attached bathroom', 'Balcony', 'Wi-Fi'],
  double: ['Study desk', 'Ceiling fan', 'Shared bathroom', 'Wi-Fi'],
  triple: ['Bunk beds', 'Study desk', 'Shared bathroom', 'Wi-Fi'],
};

/* ------------------------------ seeding ------------------------------ */

async function seedDatabase() {
  console.log('[seed] clearing existing data...');
  await Promise.all([
    Notification.deleteMany({}),
    Complaint.deleteMany({}),
    RoomChangeRequest.deleteMany({}),
    Allotment.deleteMany({}),
    Room.deleteMany({}),
    User.deleteMany({}),
  ]);

  /* -------- users -------- */
  console.log('[seed] creating users...');

  const admin = await User.create({
    name: 'Raghav Menon',
    email: 'admin@hostelhub.edu',
    password: 'Admin@123',
    role: ROLES.ADMIN,
    phone: '98100 11002',
    department: 'Hostel Administration',
  });

  const warden = await User.create({
    name: 'Meera Kulkarni',
    email: 'warden@hostelhub.edu',
    password: 'Warden@123',
    role: ROLES.WARDEN,
    phone: '98200 44319',
    hostel: 'Aravali Hostel',
    department: 'Student Welfare',
  });

  const students = [];
  for (const student of STUDENTS) {
    // eslint-disable-next-line no-await-in-loop
    const created = await User.create({
      ...student,
      password: 'Student@123',
      role: ROLES.STUDENT,
    });
    students.push(created);
  }

  /* -------- rooms -------- */
  console.log('[seed] creating rooms...');

  const rooms = [];
  for (const block of BLOCKS) {
    for (let floor = 1; floor <= 3; floor += 1) {
      for (let index = 1; index <= 2; index += 1) {
        const type = block.types[(floor - 1) * 2 + (index - 1)];
        const roomNumber = `${floor}0${index}`;
        // eslint-disable-next-line no-await-in-loop
        const room = await Room.create({
          hostel: block.hostel,
          block: block.block,
          floor,
          roomNumber,
          type,
          amenities: AMENITIES[type],
          notes: type === 'triple' ? 'Corner room with extra storage' : undefined,
          createdBy: admin._id,
        });
        rooms.push(room);
      }
    }
  }

  // One room is out of service to demonstrate the maintenance state.
  const maintenanceRoom = rooms.find((room) => room.block === 'C' && room.roomNumber === '301');
  maintenanceRoom.status = ROOM_STATUS.MAINTENANCE;
  maintenanceRoom.notes = 'Bathroom retiling scheduled until the end of the month';
  await maintenanceRoom.save();

  const findRoom = (block, roomNumber) =>
    rooms.find((room) => room.block === block && room.roomNumber === roomNumber);

  /* -------- allotments -------- */
  console.log('[seed] creating allotments...');

  const activeAssignments = [
    { student: 0, room: findRoom('A', '101'), bed: 1, months: 5, day: 8 },
    { student: 1, room: findRoom('A', '101'), bed: 2, months: 4, day: 19 },
    { student: 2, room: findRoom('A', '102'), bed: 1, months: 5, day: 9 },
    { student: 3, room: findRoom('B', '201'), bed: 1, months: 4, day: 2 },
    { student: 4, room: findRoom('B', '201'), bed: 2, months: 3, day: 14 },
    { student: 5, room: findRoom('C', '101'), bed: 1, months: 5, day: 11 },
    { student: 6, room: findRoom('C', '102'), bed: 1, months: 2, day: 6 },
    { student: 9, room: findRoom('C', '102'), bed: 2, months: 2, day: 21 },
  ];

  const activeAllotments = [];

  for (const assignment of activeAssignments) {
    const applied = monthsAgo(assignment.months, assignment.day);
    const approved = addDays(applied, 2);

    // eslint-disable-next-line no-await-in-loop
    const allotment = await Allotment.create({
      student: students[assignment.student]._id,
      room: assignment.room._id,
      bedNumber: assignment.bed,
      status: ALLOTMENT_STATUS.ACTIVE,
      preferences: {
        hostel: assignment.room.hostel,
        block: assignment.room.block,
        type: assignment.room.type,
      },
      appliedAt: applied,
      reviewedBy: warden._id,
      reviewedAt: approved,
      remark: 'Allotted in the main round',
    });

    // eslint-disable-next-line no-await-in-loop
    await setCreatedAt(Allotment, allotment._id, applied, approved);
    activeAllotments.push(allotment);
  }

  // Pending application
  const pendingApplied = daysAgo(2, 9);
  const pendingAllotment = await Allotment.create({
    student: students[7]._id,
    status: ALLOTMENT_STATUS.PENDING,
    preferences: { hostel: 'Nilgiri Hostel', type: 'single', floor: 2 },
    note: 'I have an early lab every morning and would prefer a quieter floor.',
    appliedAt: pendingApplied,
  });
  await setCreatedAt(Allotment, pendingAllotment._id, pendingApplied);

  // Rejected application
  const rejectedApplied = daysAgo(26, 11);
  const rejectedAllotment = await Allotment.create({
    student: students[8]._id,
    status: ALLOTMENT_STATUS.REJECTED,
    preferences: { hostel: 'Aravali Hostel', block: 'B', type: 'double' },
    note: 'Requesting a room close to the sports complex.',
    appliedAt: rejectedApplied,
    reviewedBy: warden._id,
    reviewedAt: addDays(rejectedApplied, 1),
    remark: 'All preferred rooms were filled in the first round. Please reapply next month.',
  });
  await setCreatedAt(
    Allotment,
    rejectedAllotment._id,
    rejectedApplied,
    addDays(rejectedApplied, 1)
  );

  // Keep the denormalised occupancy counter in sync with active allotments.
  for (const assignment of activeAssignments) {
    // eslint-disable-next-line no-await-in-loop
    const room = await Room.findById(assignment.room._id);
    room.occupiedBeds += 1;
    // eslint-disable-next-line no-await-in-loop
    await room.save();
  }

  /* -------- room change requests -------- */
  console.log('[seed] creating room change requests...');

  const kabirAllotment = activeAllotments[2]; // Kabir, A-102
  const rohanAllotment = activeAllotments[4]; // Rohan, B-201

  const changePendingDate = daysAgo(4, 16);
  const changePending = await RoomChangeRequest.create({
    student: students[2]._id,
    allotment: kabirAllotment._id,
    fromRoom: kabirAllotment.room,
    preferences: { hostel: 'Nilgiri Hostel', type: 'single' },
    reason:
      'I have early morning labs and share a room with a late-night gamer. A single room on a quieter floor would help me keep up with my schedule.',
    status: ROOM_CHANGE_STATUS.PENDING,
  });
  await setCreatedAt(RoomChangeRequest, changePending._id, changePendingDate);

  const changeRejectedDate = daysAgo(18, 13);
  const changeRejected = await RoomChangeRequest.create({
    student: students[4]._id,
    allotment: rohanAllotment._id,
    fromRoom: rohanAllotment.room,
    preferences: { block: 'B', type: 'double' },
    reason: 'I would like to move to the same room as my project partner.',
    status: ROOM_CHANGE_STATUS.REJECTED,
    reviewedBy: warden._id,
    reviewedAt: addDays(changeRejectedDate, 2),
    reviewRemark: 'No comparable double room is free this semester. Please try again in December.',
  });
  await setCreatedAt(
    RoomChangeRequest,
    changeRejected._id,
    changeRejectedDate,
    addDays(changeRejectedDate, 2)
  );

  /* -------- complaints -------- */
  console.log('[seed] creating complaints...');

  const activeRoomOf = (studentIndex) => {
    const found = activeAllotments.find((a) => a.student.equals(students[studentIndex]._id));
    return found ? found.room : null;
  };

  const complaintDefs = [
    {
      student: 0, category: 'electrical', priority: 'high',
      title: 'Ceiling fan sparks when switched on',
      description: 'The fan in the left corner sparks briefly and makes a buzzing sound. I have stopped using it at night.',
      status: 'resolved', created: monthsAgo(4, 6),
      progressRemark: 'Electrician inspected the regulator and ordered a replacement.',
      resolutionRemark: 'Regulator and capacitor replaced. Fan is running normally.',
    },
    {
      student: 1, category: 'internet', priority: 'medium',
      title: 'Wi-Fi drops every evening in A-block',
      description: 'Between 8 and 10 pm the connection disappears for 10-15 minutes at a time. Affects online classes.',
      status: 'in_progress', created: monthsAgo(2, 18),
      progressRemark: 'Network team is checking the access point on the second floor.',
    },
    {
      student: 2, category: 'plumbing', priority: 'urgent',
      title: 'Leaking tap flooding the washbasin',
      description: 'The cold water tap in A-102 does not close fully. Water collects on the floor and reaches the doorway.',
      status: 'resolved', created: monthsAgo(3, 9),
      progressRemark: 'Water supply isolated to the room; plumber scheduled.',
      resolutionRemark: 'Tap washer replaced and the drain was cleared. No leakage since.',
    },
    {
      student: 3, category: 'cleaning', priority: 'low',
      title: 'Corridor bins not emptied on weekends',
      description: 'The two bins near the B-block staircase overflow by Sunday morning. This has happened for three weekends.',
      status: 'pending', created: daysAgo(12, 8),
    },
    {
      student: 4, category: 'furniture', priority: 'medium',
      title: 'Study chair has a broken backrest',
      description: 'The wooden backrest has come loose and tilts backwards when I lean. It is unsafe to use for long study sessions.',
      status: 'in_progress', created: daysAgo(20, 17),
      progressRemark: 'Carpenter has measured the chair and will replace the backrest this week.',
    },
    {
      student: 5, category: 'electrical', priority: 'medium',
      title: 'Tube light flickers in C-101',
      description: 'The tube light flickers for the first ten minutes after switching on, then settles.',
      status: 'resolved', created: monthsAgo(1, 11),
      progressRemark: 'Choke replaced.',
      resolutionRemark: 'New choke and starter fitted. Light is stable.',
    },
    {
      student: 6, category: 'internet', priority: 'high',
      title: 'No signal at the far end of C-block',
      description: 'The Wi-Fi signal is unusable near rooms C-105 and C-106. Video calls freeze immediately.',
      status: 'pending', created: daysAgo(5, 14),
    },
    {
      student: 0, category: 'plumbing', priority: 'low',
      title: 'Shower drains slowly',
      description: 'Water stands in the shower for several minutes after use. Possibly a blocked drain.',
      status: 'pending', created: daysAgo(3, 19),
    },
    {
      student: 7, category: 'other', priority: 'medium',
      title: 'Mess menu not displayed this week',
      description: 'The weekly menu board near the dining hall is blank. Students with allergies have no way to check ingredients.',
      status: 'pending', created: daysAgo(8, 9),
    },
    {
      student: 1, category: 'cleaning', priority: 'high',
      title: 'Washroom not cleaned for three days',
      description: 'The shared washroom on the first floor of A-block has not been cleaned since Friday. Bins are full.',
      status: 'resolved', created: monthsAgo(2, 3),
      progressRemark: 'Housekeeping supervisor informed; deep clean scheduled.',
      resolutionRemark: 'Deep cleaned and the weekend roster was corrected.',
    },
    {
      student: 2, category: 'internet', priority: 'low',
      title: 'LAN port in A-102 is loose',
      description: 'The wall LAN port does not hold the cable firmly. The connection cuts out when the desk is moved.',
      status: 'in_progress', created: daysAgo(15, 11),
      progressRemark: 'Port scheduled for replacement along with the A-block network audit.',
    },
    {
      student: 4, category: 'electrical', priority: 'urgent',
      title: 'Power socket near bed is dead',
      description: 'The socket beside the bed has stopped working and smells faintly of burning when a charger is plugged in.',
      status: 'pending', created: daysAgo(1, 21),
    },
  ];

  const complaints = [];

  for (const def of complaintDefs) {
    const created = def.created;
    const room = activeRoomOf(def.student);
    const history = [
      {
        status: COMPLAINT_STATUS.PENDING,
        remark: 'Complaint submitted',
        changedBy: students[def.student]._id,
        changedAt: created,
      },
    ];

    let updatedAt = created;
    let resolvedAt;

    if (def.status !== 'pending') {
      const progressAt = addDays(created, 1);
      history.push({
        status: COMPLAINT_STATUS.IN_PROGRESS,
        remark: def.progressRemark || 'Work has started on this complaint',
        changedBy: warden._id,
        changedAt: progressAt,
      });
      updatedAt = progressAt;
    }

    if (def.status === 'resolved') {
      resolvedAt = addDays(created, 3);
      history.push({
        status: COMPLAINT_STATUS.RESOLVED,
        remark: def.resolutionRemark || 'Complaint resolved',
        changedBy: warden._id,
        changedAt: resolvedAt,
      });
      updatedAt = resolvedAt;
    }

    // eslint-disable-next-line no-await-in-loop
    const complaint = await Complaint.create({
      student: students[def.student]._id,
      room: room || undefined,
      category: def.category,
      priority: def.priority,
      title: def.title,
      description: def.description,
      status: def.status,
      assignedTo:
        def.status === 'pending' ? undefined : warden._id,
      wardenRemark:
        def.status === 'resolved'
          ? def.resolutionRemark
          : def.status === 'in_progress'
            ? def.progressRemark
            : undefined,
      statusHistory: history,
      resolvedAt,
    });

    // eslint-disable-next-line no-await-in-loop
    await setCreatedAt(Complaint, complaint._id, created, updatedAt);
    complaints.push(complaint);
  }

  /* -------- notifications -------- */
  console.log('[seed] creating notifications...');

  const notifications = [
    {
      user: students[0]._id,
      type: NOTIFICATION_TYPES.ALLOTMENT,
      title: 'Room allotted',
      message: 'You have been allotted Aravali Hostel, A-101, bed 1.',
      link: '/student/allotment',
      isRead: true,
      created: monthsAgo(5, 10),
    },
    {
      user: students[7]._id,
      type: NOTIFICATION_TYPES.ALLOTMENT,
      title: 'Application received',
      message: 'Your room application is with the warden for review.',
      link: '/student/allotment',
      isRead: false,
      created: pendingApplied,
    },
    {
      user: students[8]._id,
      type: NOTIFICATION_TYPES.ALLOTMENT,
      title: 'Room application declined',
      message: 'All preferred rooms were filled in the first round. Please reapply next month.',
      link: '/student/allotment',
      isRead: true,
      created: addDays(rejectedApplied, 1),
    },
    {
      user: students[0]._id,
      type: NOTIFICATION_TYPES.COMPLAINT,
      title: `Complaint ${complaints[0].ticketId} resolved`,
      message: 'Regulator and capacitor replaced. Fan is running normally.',
      link: '/student/complaints',
      isRead: true,
      created: monthsAgo(4, 9),
    },
    {
      user: students[1]._id,
      type: NOTIFICATION_TYPES.COMPLAINT,
      title: 'Complaint is in progress',
      message: 'Network team is checking the access point on the second floor.',
      link: '/student/complaints',
      isRead: false,
      created: monthsAgo(2, 19),
    },
    {
      user: students[4]._id,
      type: NOTIFICATION_TYPES.COMPLAINT,
      title: 'Complaint is in progress',
      message: 'Carpenter has measured the chair and will replace the backrest this week.',
      link: '/student/complaints',
      isRead: false,
      created: daysAgo(19, 12),
    },
    {
      user: students[2]._id,
      type: NOTIFICATION_TYPES.ROOM_CHANGE,
      title: 'Room change request received',
      message: 'Your request to move to a single room is awaiting the warden\'s review.',
      link: '/student/room-change',
      isRead: false,
      created: changePendingDate,
    },
    {
      user: students[4]._id,
      type: NOTIFICATION_TYPES.ROOM_CHANGE,
      title: 'Room change declined',
      message: 'No comparable double room is free this semester. Please try again in December.',
      link: '/student/room-change',
      isRead: true,
      created: addDays(changeRejectedDate, 2),
    },
    {
      user: warden._id,
      type: NOTIFICATION_TYPES.COMPLAINT,
      title: 'New urgent complaint',
      message: 'Rohan Iyer: "Power socket near bed is dead" in Aravali Hostel, B-201.',
      link: '/warden/complaints',
      isRead: false,
      created: daysAgo(1, 21),
    },
    {
      user: warden._id,
      type: NOTIFICATION_TYPES.ALLOTMENT,
      title: 'New room application',
      message: 'Saanvi Deshmukh (2022CSE003) has applied for a single room in Nilgiri Hostel.',
      link: '/warden/allotments',
      isRead: false,
      created: pendingApplied,
    },
    {
      user: warden._id,
      type: NOTIFICATION_TYPES.ROOM_CHANGE,
      title: 'New room change request',
      message: 'Kabir Nair wants to move from Aravali Hostel, A-102.',
      link: '/warden/room-changes',
      isRead: false,
      created: changePendingDate,
    },
    {
      user: admin._id,
      type: NOTIFICATION_TYPES.SYSTEM,
      title: 'Monthly report ready',
      message: 'October occupancy and complaint reports are available in Reports.',
      link: '/admin/reports',
      isRead: false,
      created: daysAgo(9, 9),
    },
  ];

  for (const item of notifications) {
    // eslint-disable-next-line no-await-in-loop
    const notification = await Notification.create(item);
    // eslint-disable-next-line no-await-in-loop
    await setCreatedAt(Notification, notification._id, item.created);
  }

  /* -------- summary -------- */
  // Re-read rooms: the in-memory docs above still have occupiedBeds = 0.
  const finalRooms = await Room.find().select('capacity occupiedBeds').lean();
  const occupiedBeds = finalRooms.reduce((sum, room) => sum + room.occupiedBeds, 0);
  const totalBeds = finalRooms.reduce((sum, room) => sum + room.capacity, 0);

  console.log('\n[seed] done');
  console.log(`  users        : ${students.length + 2} (1 admin, 1 warden, 10 students)`);
  console.log(`  rooms        : ${rooms.length} rooms / ${totalBeds} beds`);
  console.log(`  occupied     : ${occupiedBeds} beds (${Math.round((occupiedBeds / totalBeds) * 100)}%)`);
  console.log(`  allotments   : ${activeAllotments.length} active, 1 pending, 1 rejected`);
  console.log(`  complaints   : ${complaints.length}`);
  console.log('\n  Sign in with:');
  console.log('    admin@hostelhub.edu   / Admin@123');
  console.log('    warden@hostelhub.edu  / Warden@123');
  console.log('    aarav.sharma@hostelhub.edu / Student@123');
  console.log('    (all other students use Student@123)\n');
}

async function runSeed() {
  await connectDB();
  await seedDatabase();
}

if (require.main === module) {
  runSeed()
    .then(async () => {
      await disconnectDB();
      process.exit(0);
    })
    .catch(async (error) => {
      console.error('[seed] failed:', error);
      try {
        await disconnectDB();
      } catch (disconnectError) {
        // ignore
      }
      process.exit(1);
    });
}

module.exports = { seedDatabase };
