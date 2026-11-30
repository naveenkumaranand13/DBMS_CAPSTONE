# Hostel Hub

**Hostel Room Allotment & Complaint Management System** — a full-stack college hostel portal for students, wardens and administrators.

> **Build status:** Phase 1 (backend) is complete. The React client is being built in the next phases. This README documents the API, data model and setup so the backend can be tested independently with curl/Postman.

---

## 1. What it does

| Role | Capabilities |
| --- | --- |
| **Student** | Register / sign in, view profile, apply for a room, request a room change, raise complaints (with optional photo), follow complaint timelines, receive in-app notifications |
| **Warden** | Review allotment applications, approve (system assigns a free bed) or reject, approve/reject room changes, assign complaints, move complaints through Pending → In Progress → Resolved, add remarks |
| **Admin** | Manage rooms across hostels/blocks/floors, manage students and wardens, view occupancy, complaint and allotment reports |

### Module checklist

- [x] JWT authentication, bcrypt password hashing, role-based middleware
- [x] Room CRUD with type, capacity, status and live occupancy
- [x] Allotment workflow with preference matching and over-capacity prevention
- [x] Room change workflow that updates occupancy automatically
- [x] Complaints with category, priority, image upload, warden remarks and status timeline
- [x] Dashboard aggregations (occupancy, pending requests, complaints by category, 6-month trend)
- [x] Search, filter, sort and pagination on every list endpoint
- [x] In-app notifications on every status change
- [x] Central error handling and express-validator input validation
- [x] Seed script with realistic demo data

---

## 2. Tech stack

**Backend:** Node.js, Express 4, MongoDB, Mongoose 8, JWT (`jsonwebtoken`), `bcryptjs`, `express-validator`, `multer`, `helmet`, `cors`, `express-rate-limit`.

**Frontend (next phases):** React + Vite, React Router, Axios, Framer Motion, GSAP, Recharts, Lucide.

---

## 3. Project structure

```
DBMS_CAPSTONE/
├─ server/
│  ├─ scripts/
│  │  ├─ check-syntax.js        # npm run check
│  │  └─ smoke-test.js          # optional API smoke test (in-memory MongoDB)
│  ├─ src/
│  │  ├─ config/
│  │  │  ├─ constants.js        # roles, statuses, categories, capacities
│  │  │  └─ db.js               # Mongoose connection
│  │  ├─ controllers/           # one file per resource
│  │  ├─ middleware/
│  │  │  ├─ auth.js             # protect + authorize(role)
│  │  │  ├─ error.js            # 404 + central error handler
│  │  │  ├─ rateLimiter.js
│  │  │  ├─ upload.js           # multer image upload
│  │  │  └─ validate.js         # express-validator result collector
│  │  ├─ models/                # User, Room, Allotment, RoomChangeRequest, Complaint, Notification
│  │  ├─ routes/                # URL → middleware → controller
│  │  ├─ seed/seed.js
│  │  ├─ services/
│  │  │  ├─ roomService.js      # atomic bed reservation / release
│  │  │  └─ notificationService.js
│  │  ├─ utils/                 # ApiError, asyncHandler, token, query helpers
│  │  ├─ validators/            # request validation chains
│  │  ├─ app.js                 # Express app (no listen)
│  │  └─ server.js              # env + DB + listen
│  ├─ uploads/                  # complaint images (git-ignored)
│  ├─ .env.example
│  └─ package.json
├─ client/                      # React app (next phase)
├─ .gitignore
└─ README.md
```

---

## 4. Setup

### Prerequisites

- Node.js 18+ (tested on Node 25)
- MongoDB 6+ locally, or a free MongoDB Atlas cluster

### 4.1 Install the backend

```bash
cd server
npm install
```

### 4.2 Configure environment

```bash
# Windows PowerShell
Copy-Item .env.example .env

# macOS / Linux
cp .env.example .env
```

Edit `server/.env`:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/hostel_hub
JWT_SECRET=replace-with-a-long-random-string
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:5173
```

> `JWT_SECRET` is required. The server refuses to start without it.

### 4.3 Seed demo data

```bash
npm run seed
```

This clears the six app collections and inserts 12 users, 18 rooms, 8 active allotments, pending/rejected requests, 12 complaints and notifications.

### 4.4 Run

With MongoDB running locally (or Atlas):

```bash
npm run dev      # nodemon, restarts on save
# or
npm start        # plain node
```

**No MongoDB installed?** Use the in-memory dev database. It seeds itself and resets on exit:

```bash
npm run dev:memory
```

API: `http://localhost:5000`  
Health: `http://localhost:5000/api/health`

> The in-memory mode is for development only; use a real MongoDB URI for persistent data.

### Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@hostelhub.edu` | `Admin@123` |
| Warden | `warden@hostelhub.edu` | `Warden@123` |
| Student | `aarav.sharma@hostelhub.edu` | `Student@123` |
| Student | `diya.patel@hostelhub.edu` | `Student@123` |
| Student | `kabir.nair@hostelhub.edu` | `Student@123` |

All ten seeded students use `Student@123` (see `server/src/seed/seed.js`).

---

## 5. Data model

### User
`name, email (unique), password (hashed, select:false), role, phone, rollNumber (unique when present), department, year, hostel, isActive, lastLoginAt`

### Room
`hostel, block, floor, roomNumber, type (single|double|triple), capacity (derived: 1|2|3), occupiedBeds, status (available|full|maintenance), amenities[], notes`

Unique index: `(hostel, block, roomNumber)`.

### Allotment
`student, room, bedNumber, status (pending|active|rejected|cancelled|vacated|transferred), preferences {hostel, block, floor, type}, note, academicYear, appliedAt, reviewedBy, reviewedAt, remark, vacatedAt`

Unique partial index: one `active` allotment per `(room, bedNumber)`.

### RoomChangeRequest
`student, allotment, fromRoom, toRoom, newAllotment, preferences, reason, status (pending|approved|rejected|cancelled), reviewedBy, reviewedAt, reviewRemark`

### Complaint
`ticketId (CMP-XXXXXX), student, room, category, priority, title, description, imageUrl, status (pending|in_progress|resolved), assignedTo, wardenRemark, statusHistory[{status, remark, changedBy, changedAt}], resolvedAt`

### Notification
`user, type (allotment|room_change|complaint|system), title, message, link, isRead, meta`

---

## 6. How over-capacity is prevented

This is the part most likely to be asked about in a viva.

1. `Room.occupiedBeds` is a counter stored on the room document.
2. Approval calls an **atomic** `findOneAndUpdate`:

```js
Room.findOneAndUpdate(
  { _id, status: { $ne: 'maintenance' }, $expr: { $lt: ['$occupiedBeds', '$capacity'] } },
  { $inc: { occupiedBeds: 1 } },
  { new: true }
);
```

The condition and the increment happen in one MongoDB operation. If two wardens approve at the same time, only one update can satisfy `occupiedBeds < capacity`; the other gets `null` and tries the next room.

3. A partial unique index on `(room, bedNumber)` where `status = 'active'` prevents the same bed being assigned twice.
4. Vacating or transferring a student decrements the counter and recalculates `available` / `full`.
5. Room type changes below current occupancy are rejected.

The same service (`reserveBed`, `releaseBed`, `activateAllotment`) is used by both allotment approval and room-change approval.

---

## 7. REST API

Base URL: `http://localhost:5000/api`

All responses are JSON:

```json
{ "success": true, "message": "optional", "data": {}, "pagination": {} }
```

Errors:

```json
{
  "success": false,
  "message": "Please fix the highlighted fields",
  "errors": [{ "field": "email", "message": "Enter a valid email address" }]
}
```

### Authentication

Send the JWT on every private request:

```
Authorization: Bearer <token>
```

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/auth/register` | Public | Student self-registration |
| POST | `/auth/login` | Public | Returns `{ token, user }` |
| GET | `/auth/me` | Private | Current user |
| POST | `/auth/logout` | Private | Client discards the token |
| PATCH | `/auth/password` | Private | Change password (`currentPassword`, `newPassword`) |

**Register body**

```json
{
  "name": "Aarav Sharma",
  "email": "aarav@example.com",
  "password": "Student@123",
  "rollNumber": "2023CSE014",
  "department": "Computer Science",
  "year": 3,
  "phone": "98110 24561"
}
```

### Users

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/users` | Admin, Warden | List/search users |
| POST | `/users` | Admin | Create student/warden/admin |
| GET | `/users/:id` | Admin, Warden | User + active allotment |
| PATCH | `/users/:id` | Admin | Edit role, details, active state, reset password |
| DELETE | `/users/:id` | Admin | Soft-deactivate |
| PATCH | `/users/profile` | Private | Edit own name/phone/department/year |

Query: `role, isActive, hostel, search, page, limit, sort`.

### Rooms

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/rooms` | Private | List with availability filters |
| GET | `/rooms/meta` | Private | Hostel → block → floor hierarchy + totals |
| GET | `/rooms/:id` | Private | Room + bed map |
| GET | `/rooms/:id/beds` | Private | Bed map (occupant names hidden from students) |
| POST | `/rooms` | Admin | Add room |
| PATCH | `/rooms/:id` | Admin | Edit room |
| DELETE | `/rooms/:id` | Admin | Delete empty room |

Query: `hostel, block, floor, type, status, available=true, search, page, limit, sort`.

**Create room body**

```json
{
  "hostel": "Aravali Hostel",
  "block": "A",
  "floor": 2,
  "roomNumber": "203",
  "type": "double",
  "amenities": ["Study desk", "Wi-Fi"],
  "notes": "Corner room"
}
```

`capacity` is derived from `type` (single 1, double 2, triple 3).

### Allotments

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/allotments` | Student | Apply with preferences |
| GET | `/allotments/me` | Student | Active + pending + history |
| GET | `/allotments` | Private | Role-scoped list |
| GET | `/allotments/:id` | Owner / staff | Details |
| PATCH | `/allotments/:id/approve` | Warden, Admin | Assign a bed |
| PATCH | `/allotments/:id/reject` | Warden, Admin | Reject with reason |
| PATCH | `/allotments/:id/cancel` | Student | Withdraw pending application |
| PATCH | `/allotments/:id/vacate` | Owner / staff | Free the bed |

**Apply body**

```json
{
  "preferences": { "hostel": "Nilgiri Hostel", "block": "C", "floor": 2, "type": "single" },
  "note": "Early morning labs, prefer a quiet floor."
}
```

**Approve body** (both fields optional — omit to auto-assign by preference)

```json
{ "roomId": "665f...", "bedNumber": 1, "remark": "Allotted in the second round" }
```

**Reject body**

```json
{ "reason": "No preferred rooms are free this month" }
```

### Room change requests

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/room-changes` | Student | Request a move (requires active allotment) |
| GET | `/room-changes` | Private | Role-scoped list |
| GET | `/room-changes/:id` | Owner / staff | Details |
| PATCH | `/room-changes/:id/approve` | Warden, Admin | Move + update occupancy |
| PATCH | `/room-changes/:id/reject` | Warden, Admin | Reject with remark |
| PATCH | `/room-changes/:id/cancel` | Student | Withdraw |

**Create body**

```json
{
  "reason": "I need a quieter room for early labs.",
  "preferences": { "hostel": "Nilgiri Hostel", "type": "single" }
}
```

**Approve body**

```json
{ "roomId": "665f...", "bedNumber": 1, "remark": "Moved to C-105" }
```

Approval creates a new active allotment, marks the old one `transferred`, frees the old bed and links both rooms to the request.

### Complaints

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/complaints` | Student | Multipart form: fields + optional `image` |
| GET | `/complaints` | Private | Role-scoped list |
| GET | `/complaints/:id` | Owner / staff | Detail + timeline |
| PATCH | `/complaints/:id/assign` | Warden, Admin | Assign to a warden |
| PATCH | `/complaints/:id/status` | Warden, Admin | Pending → In Progress → Resolved |
| PATCH | `/complaints/:id/remark` | Warden, Admin | Add a note without changing status |

**Create** — `multipart/form-data`

```
category=plumbing
priority=high
title=Leaking tap in A-102
description=Water collects near the doorway.
image=<file>            (optional, JPG/PNG/WEBP/GIF, max 5 MB)
```

Query: `category, status, priority, assignedTo, mine=true, unassigned=true, from, to, search, page, limit, sort`.

**Status body**

```json
{ "status": "resolved", "remark": "Washer replaced; no leakage since." }
```

Transitions: `pending → in_progress | resolved`, `in_progress → resolved`. Resolved is final. A closing remark is required to resolve.

**Assign body**

```json
{ "wardenId": "665f..." }
```

### Notifications

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/notifications` | Private | List, with `unreadCount` |
| GET | `/notifications/unread-count` | Private | Bell badge |
| PATCH | `/notifications/read-all` | Private | Mark all read |
| PATCH | `/notifications/:id/read` | Private | Mark one read |
| DELETE | `/notifications/:id` | Private | Remove |

### Dashboard

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/dashboard` | Private | Role-aware summary |

**Student response (shape)**

```json
{
  "data": {
    "role": "student",
    "allotment": { "active": {}, "pending": null },
    "roomChange": null,
    "complaints": { "total": 2, "open": 1, "resolved": 1, "byCategory": [], "trend": [] },
    "recentComplaints": [],
    "unreadNotifications": 2
  }
}
```

**Staff response (shape)**

```json
{
  "data": {
    "role": "warden",
    "occupancy": {
      "totalRooms": 18, "totalBeds": 36, "occupiedBeds": 8,
      "vacantBeds": 28, "maintenanceRooms": 1, "occupancyRate": 22
    },
    "counts": {
      "pendingAllotments": 1, "activeAllotments": 8, "pendingRoomChanges": 1,
      "openComplaints": 6, "resolvedComplaints": 4, "complaintsToday": 1,
      "resolvedThisMonth": 0, "totalStudents": 10, "totalWardens": 1,
      "assignedToMe": 4
    },
    "complaints": { "byCategory": [], "byPriority": [], "byStatus": [], "trend": [] },
    "allotments": { "trend": [] },
    "recent": { "complaints": [], "allotments": [], "roomChanges": [] }
  }
}
```

`trend` arrays always contain six points, zero-filled, so charts never break.

### Reports (admin)

| Method | Endpoint | Query | Description |
| --- | --- | --- | --- |
| GET | `/reports/occupancy` | `groupBy=hostel\|block\|floor` | Rooms, beds, occupancy by location |
| GET | `/reports/complaints` | `groupBy=category\|status\|priority\|month`, `from`, `to` | Complaint breakdown |
| GET | `/reports/allotments` | `groupBy=status\|hostel\|month` | Allotment breakdown |

### Pagination, search, sort

Every list endpoint accepts:

| Param | Default | Notes |
| --- | --- | --- |
| `page` | `1` | 1-based |
| `limit` | `10` | max 100 |
| `search` | — | case-insensitive contains, resource-specific fields |
| `sort` | `-createdAt` | comma separated, prefix `-` for descending; whitelisted fields only |

List response includes:

```json
{
  "pagination": {
    "total": 42, "page": 1, "limit": 10, "pages": 5,
    "hasNext": true, "hasPrev": false
  }
}
```

---

## 8. Status reference

| Domain | Values |
| --- | --- |
| Room | `available`, `full`, `maintenance` |
| Allotment | `pending`, `active`, `rejected`, `cancelled`, `vacated`, `transferred` |
| Room change | `pending`, `approved`, `rejected`, `cancelled` |
| Complaint | `pending`, `in_progress`, `resolved` |
| Priority | `low`, `medium`, `high`, `urgent` |
| Category | `electrical`, `plumbing`, `internet`, `cleaning`, `furniture`, `other` |

---

## 9. Scripts

| Command | Where | What |
| --- | --- | --- |
| `npm run dev` | `server/` | Start with nodemon |
| `npm run dev:memory` | `server/` | In-memory MongoDB + seed + API |
| `npm start` | `server/` | Start once |
| `npm run seed` | `server/` | Reset + seed demo data |
| `npm run check` | `server/` | Parse every backend file |
| `npm run smoke` | `server/` | End-to-end API test with an in-memory MongoDB |

The smoke test uses `mongodb-memory-server`, so no local MongoDB is needed for it. The first run downloads a MongoDB binary.

---

## 10. Security notes

- Passwords are hashed with bcrypt (12 rounds) and excluded from queries by default.
- JWT expiry defaults to 7 days; role is checked again from the database on every request, so deactivated accounts lose access immediately.
- Public registration always creates a **student**; wardens/admins are created by an admin.
- Login/register are rate-limited (40 requests per 15 minutes per IP).
- Uploads are limited to images, 5 MB, with random filenames.
- Central error handler hides stack traces in production.
- The last active admin cannot be demoted or deactivated.

---

## 11. Troubleshooting

| Problem | Fix |
| --- | --- |
| `MONGODB_URI is missing` | Copy `.env.example` to `.env` in `server/` |
| `JWT_SECRET is missing` | Set a secret in `server/.env` |
| `ECONNREFUSED 127.0.0.1:27017` | Start MongoDB locally or use an Atlas URI |
| CORS error from Vite | Add the exact origin to `CLIENT_ORIGIN` (comma separate multiple) |
| Seed fails on duplicate key | Re-run `npm run seed`; it clears collections first |
| Images not loading | Ensure the API is running and `imageUrl` is prefixed with the API origin |

---

## 12. Next phases

1. **Phase 2 — Auth + design system:** Vite/React setup, tokens, protected routes, Fraunces/DM Sans/JetBrains Mono, buttons, inputs, tables, badges, modals, toasts, skeletons.
2. **Phase 3 — Student UI:** dashboard, room application, room change, complaints, notifications.
3. **Phase 4 — Warden + Admin UI:** approval queues, complaint board, room/user management, reports.
4. **Phase 5 — Animation polish:** page transitions, count-ups, chart draw-in, bed selection, timeline, reduced-motion support.
#   D B M S _ C A P S T O N E  
 