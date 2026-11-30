/**
 * End-to-end API smoke test.
 * ------------------------------------------------------------------
 * Starts an in-memory MongoDB, runs the real seed script against it, then
 * exercises the main student/warden/admin flows with supertest. No local
 * MongoDB installation is required.
 *
 * Run: npm run smoke
 */
const assert = require('assert');

const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');

let mongo;
let app;
let api;

const auth = (token) => ({ Authorization: `Bearer ${token}` });

async function login(email, password) {
  const res = await api.post('/api/auth/login').send({ email, password });
  assert.strictEqual(res.status, 200, `login failed for ${email}: ${res.body.message}`);
  return res.body.data;
}

async function main() {
  console.log('[smoke] starting in-memory MongoDB...');
  mongo = await MongoMemoryServer.create();

  const uri = mongo.getUri('hostel_hub_smoke');
  process.env.MONGODB_URI = uri;
  process.env.JWT_SECRET = 'smoke-test-secret-that-is-long-enough';
  process.env.NODE_ENV = 'test';
  process.env.CLIENT_ORIGIN = 'http://localhost:5173';

  // Requiring after env is set keeps the app and upload middleware consistent.
  const { connectDB } = require('../src/config/db');
  await connectDB();

  console.log('[smoke] seeding demo data...');
  const { seedDatabase } = require('../src/seed/seed');
  await seedDatabase();

  app = require('../src/app');
  api = request(app);

  /* ------------------------------ health ------------------------------ */
  let res = await api.get('/api/health');
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.data.status, 'ok');
  console.log('  ✓ health check');

  /* ------------------------------ auth -------------------------------- */
  const admin = await login('admin@hostelhub.edu', 'Admin@123');
  const warden = await login('warden@hostelhub.edu', 'Warden@123');
  const aarav = await login('aarav.sharma@hostelhub.edu', 'Student@123');
  const arjun = await login('arjun.reddy@hostelhub.edu', 'Student@123');

  assert.strictEqual(admin.user.role, 'admin');
  assert.strictEqual(warden.user.role, 'warden');
  assert.strictEqual(aarav.user.role, 'student');
  assert.ok(!('password' in aarav.user), 'password leaked in login response');

  res = await api.post('/api/auth/login').send({
    email: 'aarav.sharma@hostelhub.edu',
    password: 'wrong-password',
  });
  assert.strictEqual(res.status, 401);

  res = await api.post('/api/auth/register').send({
    name: 'Weak Password',
    email: 'weak@example.com',
    password: 'short',
  });
  assert.strictEqual(res.status, 422, 'weak password should be rejected');

  // Saving a profile must work even though `password` is select:false.
  res = await api
    .patch('/api/users/profile')
    .set(auth(aarav.token))
    .send({ phone: '98111 22334' });
  assert.strictEqual(res.status, 200, res.body.message);
  assert.strictEqual(res.body.data.user.phone, '98111 22334');

  res = await api
    .patch(`/api/users/${aarav.user._id}`)
    .set(auth(admin.token))
    .send({ year: 4 });
  assert.strictEqual(res.status, 200, res.body.message);
  console.log('  ✓ auth + validation + profile saves');

  /* --------------------------- role guards ---------------------------- */
  res = await api
    .get('/api/reports/occupancy')
    .set(auth(aarav.token));
  assert.strictEqual(res.status, 403, 'student should not read reports');

  res = await api
    .get('/api/users')
    .set(auth(aarav.token));
  assert.strictEqual(res.status, 403, 'student should not list users');
  console.log('  ✓ role-based guards');

  /* --------------------------- dashboards ----------------------------- */
  res = await api.get('/api/dashboard').set(auth(aarav.token));
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.data.role, 'student');
  assert.ok(res.body.data.allotment.active, 'Aarav should have an active room');

  res = await api.get('/api/dashboard').set(auth(warden.token));
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.data.role, 'warden');
  assert.ok(res.body.data.occupancy.totalRooms > 0);
  assert.strictEqual(res.body.data.complaints.trend.length, 6);
  console.log('  ✓ role-aware dashboards');

  /* ----------------------------- rooms -------------------------------- */
  res = await api
    .get('/api/rooms?available=true&limit=5')
    .set(auth(aarav.token));
  assert.strictEqual(res.status, 200);
  assert.ok(res.body.data.length > 0, 'expected available rooms');
  assert.strictEqual(res.body.pagination.limit, 5);

  res = await api.get('/api/rooms?search=101').set(auth(aarav.token));
  assert.ok(
    res.body.data.every((room) => room.roomNumber.includes('101')),
    'search filter should match room numbers'
  );
  console.log('  ✓ room filters + pagination');

  /* --------------------------- allotments ----------------------------- */
  // Arjun was rejected in the seed, so he may apply again.
  res = await api
    .post('/api/allotments')
    .set(auth(arjun.token))
    .send({
      preferences: { hostel: 'Aravali Hostel', block: 'B', type: 'double' },
      note: 'Reapplying after the first round.',
    });
  assert.strictEqual(res.status, 201, res.body.message);
  const arjunApplicationId = res.body.data.allotment._id;

  res = await api
    .post('/api/allotments')
    .set(auth(arjun.token))
    .send({ preferences: { type: 'single' } });
  assert.strictEqual(res.status, 409, 'duplicate pending application should conflict');

  res = await api
    .get('/api/allotments?status=pending&limit=50')
    .set(auth(warden.token));
  assert.strictEqual(res.status, 200);
  const arjunPending = res.body.data.find((a) => a.student.email === 'arjun.reddy@hostelhub.edu');
  assert.ok(arjunPending, 'warden should see Arjun pending application');

  res = await api
    .patch(`/api/allotments/${arjunApplicationId}/approve`)
    .set(auth(warden.token))
    .send({ remark: 'Allotted in the smoke test round' });
  assert.strictEqual(res.status, 200, res.body.message);
  assert.strictEqual(res.body.data.allotment.status, 'active');
  assert.ok(res.body.data.allotment.room, 'approval must assign a room');
  assert.ok(res.body.data.allotment.bedNumber >= 1);

  // Reject the seeded pending application from Saanvi.
  const saanvi = await login('saanvi.deshmukh@hostelhub.edu', 'Student@123');
  res = await api.get('/api/allotments/me').set(auth(saanvi.token));
  const saanviPending = res.body.data.pending;
  assert.ok(saanviPending);

  res = await api
    .patch(`/api/allotments/${saanviPending._id}/reject`)
    .set(auth(warden.token))
    .send({ reason: 'No single rooms are free this month. Please reapply in December.' });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.data.allotment.status, 'rejected');
  console.log('  ✓ apply → approve / reject');

  /* ------------------------- room change ------------------------------ */
  res = await api
    .get('/api/room-changes?status=pending&limit=20')
    .set(auth(warden.token));
  assert.strictEqual(res.status, 200);
  const pendingChange = res.body.data.find((r) => r.student.email === 'kabir.nair@hostelhub.edu');
  assert.ok(pendingChange, 'seeded Kabir room change should be pending');

  res = await api
    .patch(`/api/room-changes/${pendingChange._id}/approve`)
    .set(auth(warden.token))
    .send({ remark: 'Moved to a single room in Nilgiri.' });
  assert.strictEqual(res.status, 200, res.body.message);
  assert.strictEqual(res.body.data.request.status, 'approved');
  assert.ok(res.body.data.request.toRoom);
  assert.notStrictEqual(
    String(res.body.data.request.toRoom._id),
    String(res.body.data.request.fromRoom._id)
  );
  console.log('  ✓ room change approval + occupancy update');

  /* --------------------------- complaints ----------------------------- */
  res = await api
    .post('/api/complaints')
    .set(auth(aarav.token))
    .field('category', 'plumbing')
    .field('priority', 'high')
    .field('title', 'Low water pressure in the morning')
    .field('description', 'The shower has almost no pressure between 7 and 8 am.');
  assert.strictEqual(res.status, 201, res.body.message);
  const complaint = res.body.data.complaint;
  assert.ok(complaint.ticketId.startsWith('CMP-'));
  assert.strictEqual(complaint.status, 'pending');
  assert.strictEqual(complaint.statusHistory.length, 1);

  res = await api
    .patch(`/api/complaints/${complaint._id}/assign`)
    .set(auth(warden.token))
    .send({ wardenId: warden.user._id });
  assert.strictEqual(res.status, 200);

  res = await api
    .patch(`/api/complaints/${complaint._id}/status`)
    .set(auth(warden.token))
    .send({ status: 'in_progress', remark: 'Plumber will inspect the overhead tank.' });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.data.complaint.status, 'in_progress');

  res = await api
    .patch(`/api/complaints/${complaint._id}/status`)
    .set(auth(warden.token))
    .send({ status: 'resolved' });
  assert.strictEqual(res.status, 422, 'resolving without a remark should fail');

  res = await api
    .patch(`/api/complaints/${complaint._id}/status`)
    .set(auth(warden.token))
    .send({ status: 'resolved', remark: 'Pressure pump serviced; flow is normal now.' });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.data.complaint.status, 'resolved');
  assert.ok(res.body.data.complaint.statusHistory.length >= 4);

  res = await api
    .get(`/api/complaints/${complaint._id}`)
    .set(auth(aarav.token));
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.data.complaint.status, 'resolved');
  console.log('  ✓ complaint timeline + closing remark rule');

  /* ------------------------- notifications ---------------------------- */
  res = await api.get('/api/notifications/unread-count').set(auth(aarav.token));
  assert.strictEqual(res.status, 200);
  assert.ok(res.body.data.unreadCount > 0, 'student should have unread notifications');

  res = await api.patch('/api/notifications/read-all').set(auth(aarav.token));
  assert.strictEqual(res.status, 200);

  res = await api.get('/api/notifications/unread-count').set(auth(aarav.token));
  assert.strictEqual(res.body.data.unreadCount, 0);
  console.log('  ✓ notifications');

  /* ----------------------------- reports ------------------------------ */
  res = await api
    .get('/api/reports/occupancy?groupBy=block')
    .set(auth(admin.token));
  assert.strictEqual(res.status, 200);
  assert.ok(res.body.data.rows.length > 0);

  res = await api
    .get('/api/reports/complaints?groupBy=category')
    .set(auth(admin.token));
  assert.strictEqual(res.status, 200);
  assert.ok(res.body.data.total > 0);
  console.log('  ✓ admin reports');

  /* -------------------------- room CRUD ------------------------------- */
  res = await api
    .post('/api/rooms')
    .set(auth(admin.token))
    .send({
      hostel: 'Test Hostel',
      block: 'Z',
      floor: 1,
      roomNumber: '901',
      type: 'triple',
      amenities: ['Study desk', 'Wi-Fi'],
    });
  assert.strictEqual(res.status, 201, res.body.message);
  const newRoom = res.body.data.room;
  assert.strictEqual(newRoom.capacity, 3);

  res = await api
    .post('/api/rooms')
    .set(auth(admin.token))
    .send({
      hostel: 'Test Hostel',
      block: 'Z',
      floor: 1,
      roomNumber: '901',
      type: 'single',
    });
  assert.strictEqual(res.status, 409, 'duplicate room should conflict');

  res = await api
    .delete(`/api/rooms/${newRoom._id}`)
    .set(auth(admin.token));
  assert.strictEqual(res.status, 200);
  console.log('  ✓ room CRUD + duplicate protection');

  /* ---------------------- occupancy invariant ------------------------- */
  const Room = require('../src/models/Room');
  const Allotment = require('../src/models/Allotment');

  const rooms = await Room.find().lean();
  const active = await Allotment.find({ status: 'active' }).lean();

  const occupiedTotal = rooms.reduce((sum, room) => sum + room.occupiedBeds, 0);
  assert.strictEqual(
    occupiedTotal,
    active.length,
    `occupiedBeds total (${occupiedTotal}) must equal active allotments (${active.length})`
  );

  for (const room of rooms) {
    assert.ok(room.occupiedBeds <= room.capacity, `room ${room.roomNumber} over capacity`);
    const roomActive = active.filter((a) => String(a.room) === String(room._id));
    assert.strictEqual(
      room.occupiedBeds,
      roomActive.length,
      `room ${room.roomNumber} counter out of sync`
    );
    if (room.status === 'maintenance') {
      assert.strictEqual(room.occupiedBeds, 0, 'maintenance rooms must be empty');
    } else {
      assert.strictEqual(
        room.status,
        room.occupiedBeds >= room.capacity ? 'full' : 'available',
        `room ${room.roomNumber} status should match occupancy`
      );
    }
  }
  console.log('  ✓ occupancy invariant holds');

  console.log('\n[smoke] all checks passed\n');
}

main()
  .catch((error) => {
    console.error('\n[smoke] FAILED');
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    try {
      const mongoose = require('mongoose');
      await mongoose.disconnect();
    } catch (error) {
      // ignore
    }
    if (mongo) await mongo.stop();
  });
