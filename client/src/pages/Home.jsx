import { useEffect, useState, useCallback } from "react";
import { X } from "lucide-react";
import {
  fetchEvents,
  createEvent,
  updateEvent,
  deleteEvent,
  registerForEvent,
  fetchRegistrations,
} from "../api/eventApi";
import Navbar from "../components/Navbar";
import FilterBar from "../components/FilterBar";
import EventCard from "../components/EventCard";
import EventFormModal from "../components/EventFormModal";
import RegisterModal from "../components/RegisterModal";

const Home = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [showCreate, setShowCreate] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [attendeesEvent, setAttendeesEvent] = useState(null);
  const [attendees, setAttendees] = useState([]);
  const [loadingAttendees, setLoadingAttendees] = useState(false);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await fetchEvents({ search, category, status });
      setEvents(data.data);
    } catch {
      setError("Could not load events. Make sure the backend server is running.");
    } finally {
      setLoading(false);
    }
  }, [search, category, status]);

  useEffect(() => {
    const timer = setTimeout(loadEvents, 200);
    return () => clearTimeout(timer);
  }, [loadEvents]);

  const handleCreate = async (payload) => {
    await createEvent(payload);
    await loadEvents();
  };

  const handleUpdate = async (payload) => {
    await updateEvent(editingEvent._id, payload);
    await loadEvents();
  };

  const handleRegister = async (eventId, payload) => {
    await registerForEvent(eventId, payload);
    await loadEvents();
  };

  const handleDelete = async (eventId) => {
    if (!window.confirm("Delete this event and all its registrations?")) return;
    await deleteEvent(eventId);
    await loadEvents();
  };

  const handleViewAttendees = async (event) => {
    setAttendeesEvent(event);
    setLoadingAttendees(true);
    try {
      const { data } = await fetchRegistrations(event._id);
      setAttendees(data.data);
    } catch {
      setAttendees([]);
    } finally {
      setLoadingAttendees(false);
    }
  };

  const openCount = events.filter((e) => e.status === "open").length;

  return (
    <div className="app-shell">
      <Navbar
        totalCount={events.length}
        openCount={openCount}
        onOpenCreate={() => setShowCreate(true)}
      />

      <main className="container">
        <FilterBar
          search={search}
          category={category}
          status={status}
          onSearchChange={setSearch}
          onCategoryChange={setCategory}
          onStatusChange={setStatus}
        />

        {error && <div className="banner-error">{error}</div>}

        {loading ? (
          <div className="empty-state">Loading events...</div>
        ) : events.length === 0 ? (
          <div className="empty-state">No events found. Create one to get started.</div>
        ) : (
          <section className="events-grid">
            {events.map((event) => (
              <EventCard
                key={event._id}
                event={event}
                onRegister={setSelectedEvent}
                onViewAttendees={handleViewAttendees}
                onEdit={setEditingEvent}
                onDelete={handleDelete}
              />
            ))}
          </section>
        )}
      </main>

      {(showCreate || editingEvent) && (
        <EventFormModal
          key={editingEvent?._id || "create"}
          isOpen
          event={editingEvent}
          onClose={() => {
            setShowCreate(false);
            setEditingEvent(null);
          }}
          onSubmit={editingEvent ? handleUpdate : handleCreate}
        />
      )}

      <RegisterModal
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onSubmit={handleRegister}
      />

      {attendeesEvent && (
        <div className="modal-backdrop" onClick={() => setAttendeesEvent(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2>Attendees</h2>
                <p className="modal-sub">{attendeesEvent.title}</p>
              </div>
              <button className="icon-btn" onClick={() => setAttendeesEvent(null)}>
                <X size={18} />
              </button>
            </div>
            {loadingAttendees ? (
              <p className="empty-state">Loading attendees...</p>
            ) : attendees.length === 0 ? (
              <p className="empty-state">No registrations yet.</p>
            ) : (
              <div className="attendees-list">
                {attendees.map((person) => (
                  <div key={person._id} className="attendee-row">
                    <div>
                      <strong>{person.studentName}</strong>
                      <span>{person.email}</span>
                    </div>
                    <span className="dept-tag">{person.department}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Home;