# ClubHub — Campus Club Event & Registration Manager

ClubHub is a full-stack MERN application built to replace scattered forms and spreadsheets for managing college club events and student registrations. Organizers and admins can publish, edit, and manage events with seat limits, track live availability, search and export attendee lists to CSV, while students can browse, filter, register, and manage their own registrations.

---

## Features & Functionality

### Event Management
- **Create, Edit & Delete Events:** Organizers and admins can publish events with club name, category (`tech`, `cultural`, `literary`, `sports`, `other`), future-date validation, venue, and maximum seat capacity.
- **Role-Based Access Control (RBAC):** Supports `student`, `organizer`, and `admin` roles with JWT authentication. Organizers can manage only their own events, while admins have full control over all events and user roles.
- **Organizer Upgrade Flow:** Students can upgrade their account to `organizer` using an invite code.
- **Live Filtering & Search:** Filter events by category, status (`open`, `full`, `completed`), or keyword search across event titles and club names.
- **Cascade Delete:** Deleting an event automatically removes its associated registration records.

### Registration & Attendee Management
- **Atomic Student Registration:** Registers students while preventing overbooking and automatically flipping event status from `open` to `full` when capacity is reached.
- **Duplicate Email Prevention:** Enforced at the MongoDB level via a compound unique index (`{ eventId, email }`), returning `409 Conflict` with automatic seat-count rollback.
- **Cancel / Remove Registration:** Students can cancel their own registrations via *My Registrations* (for open/upcoming events), and event owners/admins can remove attendees from the attendee list. Freed seats automatically reopen `full` events.
- **Attendee Search & CSV Export:** Live client-side search by student name, email, or department inside the Attendees modal, with one-click CSV export of the currently visible attendee list.
- **Email Notifications:** Sends registration confirmation emails through the backend email service.

### Reliability & UX
- **Centralized Error Handling:** Clean responses for invalid MongoDB `ObjectId`s (`400`), schema validation errors (`400`), duplicate entries (`409`), unauthorized/forbidden actions (`401`/`403`), and unknown routes (`404`).
- **Modern Dark-Mode UI:** Built with React, custom CSS, skeleton loading states, toast notifications, and confirmation modals.

---

## Technologies Used

- **Frontend:** React.js (Vite), Axios, Lucide React, Custom CSS
- **Backend:** Node.js, Express.js, JWT Authentication
- **Database:** MongoDB Atlas, Mongoose
- **Tooling:** Nodemon, ESLint, Git/GitHub, Code0 VS Code Extension

---

## Application Architecture

```text
clubhub/
├── server/
│   ├── src/
│   │   ├── config/db.js                  # MongoDB connection setup
│   │   ├── models/
│   │   │   ├── Event.js                  # Event schema & validation
│   │   │   └── Registration.js           # Registration schema & unique index
│   │   ├── controllers/
│   │   │   └── eventController.js        # Event CRUD, atomic registration, cancellation
│   │   ├── routes/
│   │   │   └── eventRoutes.js            # Express REST API endpoints
│   │   ├── middleware/
│   │   │   ├── auth.js                   # JWT protect, authorize & canManageEvent
│   │   │   └── errorHandler.js           # Centralized error & 404 middleware
│   │   ├── services/
│   │   │   └── emailService.js           # Registration confirmation emails
│   │   └── server.js                     # Express entry point
│   ├── .env.example
│   └── package.json
├── client/
│   ├── src/
│   │   ├── api/eventApi.js               # Axios API client & token helpers
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   ├── FilterBar.jsx
│   │   │   ├── EventCard.jsx
│   │   │   ├── EventFormModal.jsx        # Create & edit event modal
│   │   │   ├── RegisterModal.jsx
│   │   │   ├── AuthModal.jsx             # Login / Register modal
│   │   │   ├── UpgradeRoleModal.jsx      # Organizer invite-code upgrade
│   │   │   ├── AdminUsersModal.jsx       # Admin user management
│   │   │   ├── AttendeesModal.jsx        # Search, remove & CSV export
│   │   │   ├── MyRegistrationsModal.jsx  # Student registrations & self-cancel
│   │   │   ├── ConfirmModal.jsx
│   │   │   └── ToastContainer.jsx
│   │   ├── pages/Home.jsx
│   │   ├── App.jsx
│   │   └── index.css
│   └── package.json
└── README.md
```

### Key Event API Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Health check |
| `GET` | `/api/events` | Public | List events (`?category=&status=&search=`) |
| `GET` | `/api/events/:id` | Public | Get single event details |
| `POST` | `/api/events` | Organizer / Admin | Create a new event |
| `PATCH` | `/api/events/:id` | Owner / Admin | Update event details, seats, or status |
| `DELETE` | `/api/events/:id` | Owner / Admin | Delete event and its registrations |
| `POST` | `/api/events/:id/register` | Public | Register a student for an event |
| `GET` | `/api/events/:id/registrations` | Owner / Admin | List attendees for an event |
| `DELETE` | `/api/events/:id/registrations/:registrationId` | Self / Owner / Admin | Cancel/remove registration and release seat |

---

## Setup & Installation Instructions

### Prerequisites
- Node.js (v18+)
- MongoDB Atlas cluster (or local MongoDB instance)

### 1. Clone the Repository
```bash
git clone https://github.com/JerinAbrhm715/clubhub.git
cd clubhub
```

### 2. Backend Setup
```bash
cd server
npm install
cp .env.example .env
```
Configure `server/.env` with your MongoDB connection string, JWT secret, client URL, and optional email/invite-code settings.

### 3. Frontend Setup
```bash
cd ../client
npm install
```

---

## Instructions to Run the Application

Open two terminals:

**Terminal 1 (Backend):**
```bash
cd server
npm run dev
```

**Terminal 2 (Frontend):**
```bash
cd client
npm run dev
```

Open `http://localhost:5173` in your browser. The backend API runs on `http://localhost:5000`.

### Promoting a User to Admin
To grant admin access for managing all events and users, update the target user's `role` field to `"admin"` in your MongoDB `users` collection, then sign out and sign back in to refresh the JWT token.

---

## Screenshots

### Dashboard (Admin View)
![ClubHub Admin Dashboard](./screenshots/dashboard-admin.png)

### Event Registration
![Register Modal](./screenshots/register-modal.png)

### My Registrations (Self-Cancel)
![My Registrations Modal](./screenshots/my-registrations.png)

### Attendees (Search & CSV Export)
![Attendees Modal](./screenshots/attendees-modal.png)

### Manage Users (Admin Role Control)
![Manage Users Modal](./screenshots/manage-users.png)

### Delete Event Confirmation
![Delete Confirmation Modal](./screenshots/delete-confirm.png)

---

## AI Development Experience (Code0)

I used the **Code0 VS Code extension** (`frigga.code0`) throughout development to assist with schema design, REST API implementation, debugging database connectivity, and building React modal workflows. All AI-assisted changes were independently tested and verified against edge cases.

### 4 Specific Tasks Using Code0

1. **Database Schema & Unique Index Verification (`Event.js` & `Registration.js`)**
   - **How Code0 helped:** Assisted in structuring the linked Mongoose schemas and configuring the compound unique index `{ eventId: 1, email: 1 }`.
   - **Independent verification:** Tested submitting duplicate emails to `POST /api/events/:id/register` and confirmed MongoDB error `11000` is mapped to `409 Conflict`.
   - **Outcome:** Duplicate registrations are reliably prevented at the database level.

2. **Safe Filtering, Atomic Registration & Cancellation (`eventController.js`)**
   - **How Code0 helped:** Helped implement regex-escaped search filtering, atomic `$inc` seat tracking with rollback on registration failure, and seat-reopening logic on cancellation.
   - **Independent verification:** Tested special characters in search queries, registering up to `maxSeats`, triggering duplicate registration rollbacks, and cancelling a seat on a `full` event.
   - **Outcome:** Consistent seat counts and accurate `open`/`full` status transitions.

3. **Debugging MongoDB Atlas Connection Errors (`db.js` & `.env`)**
   - **How Code0 helped:** Diagnosed `querySrv ECONNREFUSED` (DNS SRV blocking) and `bad auth` errors during initial setup.
   - **Independent verification:** Switched to the standard `mongodb://` connection string, reset database user credentials without special characters, and restarted the server to verify `MongoDB connected`.
   - **Outcome:** Reliable database connectivity.

4. **Attendee Search & CSV Export (`AttendeesModal.jsx`)**
   - **How Code0 helped:** Assisted in adding client-side filtering by name, email, or department alongside CSV generation and safe field escaping.
   - **Independent verification:** Searched attendees, exported filtered and unfiltered lists, and verified the downloaded `.csv` opens cleanly with proper headers and escaping.
   - **Outcome:** Fast attendee lookup and export without extra backend endpoints.

---

## Known Limitations

- No automated unit or integration test suite yet (workflows were tested manually via browser and API client).
- No waitlist auto-promotion when an event is full.
- No duplicate-event quick action in the UI yet.