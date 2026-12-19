# ClubHub — Campus Club Event & Registration Manager

ClubHub is a full-stack MERN application built to replace scattered forms and spreadsheets for managing college club events and student registrations. Organizers can publish events with seat limits, track live availability, and view attendee lists, while students can search, filter, and register with duplicate-prevention guarantees.

---

## Features & Functionality

- **Create & Manage Events:** Publish events with club name, category (`tech`, `cultural`, `literary`, `sports`, `other`), future-date validation, venue, and maximum seat capacity.
- **Live Filtering & Search:** Filter events by category, status (`open`, `full`, `completed`), or keyword search across event titles and club names.
- **Atomic Student Registration:** Registers students while preventing overbooking and automatically flipping event status from `open` to `full` when capacity is reached.
- **Duplicate Email Prevention:** Enforced at the MongoDB level via a compound unique index (`{ eventId, email }`), returning `409 Conflict` with automatic seat-count rollback.
- **Attendee Directory:** View registered students (name, email, department) for any event.
- **Cascade Delete:** Deleting an event automatically removes its associated registration records.
- **Centralized Error Handling:** Clean handling for invalid MongoDB `ObjectId`s (`400`), schema validation errors (`400`), duplicate entries (`409`), and unknown routes (`404`).

---

## Technologies Used

- **Frontend:** React.js (Vite), Axios, Lucide React, Custom CSS (dark-mode UI)
- **Backend:** Node.js, Express.js
- **Database:** MongoDB Atlas, Mongoose
- **Tooling:** Nodemon, ESLint, Git/GitHub, Code0 VS Code Extension

---

## Application Architecture

```text
clubhub/
├── server/
│   ├── src/
│   │   ├── config/db.js              # MongoDB connection setup
│   │   ├── models/
│   │   │   ├── Event.js              # Event schema & validation
│   │   │   └── Registration.js       # Registration schema & compound unique index
│   │   ├── controllers/
│   │   │   └── eventController.js    # Business logic & atomic registration flow
│   │   ├── routes/
│   │   │   └── eventRoutes.js        # REST API endpoints
│   │   ├── middleware/
│   │   │   └── errorHandler.js       # Centralized error & 404 middleware
│   │   └── server.js                 # Express entry point
│   ├── .env.example
│   └── package.json
├── client/
│   ├── src/
│   │   ├── api/eventApi.js           # Axios API client
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   ├── FilterBar.jsx
│   │   │   ├── EventCard.jsx
│   │   │   ├── CreateEventModal.jsx
│   │   │   └── RegisterModal.jsx
│   │   ├── pages/Home.jsx
│   │   ├── App.jsx
│   │   └── index.css
│   └── package.json
└── README.md