import { useEffect, useState, useCallback } from "react";
import { X } from "lucide-react";
import {
  fetchEvents,
  createEvent,
  updateEvent,
  deleteEvent,
  registerForEvent,
  fetchRegistrations,
  loginUser,
  registerUser,
  fetchCurrentUser,
  upgradeToOrganizer,
  getStoredToken,
  setStoredToken,
} from "../api/eventApi";
import Navbar from "../components/Navbar";
import FilterBar from "../components/FilterBar";
import EventCard from "../components/EventCard";
import EventFormModal from "../components/EventFormModal";
import RegisterModal from "../components/RegisterModal";
import AuthModal from "../components/AuthModal";
import UpgradeRoleModal from "../components/UpgradeRoleModal";
import AdminUsersModal from "../components/AdminUsersModal";

const canManageEvent = (event, user) => {
  if (!user) return false;
  if (user.role === "admin") return true;
  if (user.role !== "organizer") return false;
  return Boolean(event.createdBy && event.createdBy === user.id);
};

const Home = () => {
  const [user, setUser] = useState(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authNotice, setAuthNotice] = useState("");
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [adminUsersOpen, setAdminUsersOpen] = useState(false);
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

  useEffect(() => {
    const token = getStoredToken();
    if (!token) return;

    fetchCurrentUser()
      .then(({ data }) => setUser(data.data))
      .catch(() => {
        setStoredToken(null);
        setUser(null);
      });
  }, []);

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

  const requireReauth = useCallback((message) => {
    setStoredToken(null);
    setUser(null);
    setShowCreate(false);
    setEditingEvent(null);
    setAttendeesEvent(null);
    setUpgradeModalOpen(false);
    setAdminUsersOpen(false);
    setAuthNotice(message);
    setAuthModalOpen(true);
  }, []);

  const handleUpgradeRole = async (inviteCode) => {
    try {
      const { data } = await upgradeToOrganizer(inviteCode);
      setStoredToken(data.data.token);
      setUser(data.data.user);
    } catch (err) {
      if (err.response?.status === 401) {
        requireReauth("Your session expired. Sign in again to upgrade your account.");
        return;
      }
      throw err;
    }
  };

  const handleLogin = async (credentials) => {
    const { data } = await loginUser(credentials);
    setStoredToken(data.data.token);
    setUser(data.data.user);
    setAuthNotice("");
  };

  const handleRegisterAccount = async (payload) => {
    const { data } = await registerUser(payload);
    setStoredToken(data.data.token);
    setUser(data.data.user);
    setAuthNotice("");
  };

  const handleLogout = () => {
    setStoredToken(null);
    setUser(null);
    setShowCreate(false);
    setEditingEvent(null);
    setAttendeesEvent(null);
    setUpgradeModalOpen(false);
    setAdminUsersOpen(false);
  };

  const handleCreate = async (payload) => {
    try {
      await createEvent(payload);
      await loadEvents();
    } catch (err) {
      if (err.response?.status === 401) {
        requireReauth("Your session expired. Sign in again to create an event.");
        return;
      }
      throw err;
    }
  };

  const handleUpdate = async (payload) => {
    try {
      await updateEvent(editingEvent._id, payload);
      await loadEvents();
    } catch (err) {
      if (err.response?.status === 401) {
        requireReauth("Your session expired. Sign in again to edit this event.");
        return;
      }
      throw err;
    }
  };

  const handleRegister = async (eventId, payload) => {
    const response = await registerForEvent(eventId, payload);
    await loadEvents();
    return response;
  };

  const handleDelete = async (eventId) => {
    if (!window.confirm("Delete this event and all its registrations?")) return;
    try {
      await deleteEvent(eventId);
      await loadEvents();
    } catch (err) {
      if (err.response?.status === 401) {
        requireReauth("Your session expired. Sign in again to delete this event.");
        return;
      }
      setError(err.response?.data?.message || "Could not delete event.");
    }
  };

  const handleViewAttendees = async (event) => {
    setAttendeesEvent(event);
    setLoadingAttendees(true);
    try {
      const { data } = await fetchRegistrations(event._id);
      setAttendees(data.data);
    } catch (err) {
      if (err.response?.status === 401) {
        requireReauth("Your session expired. Sign in again to view attendees.");
        return;
      }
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
        user={user}
        onOpenCreate={() => setShowCreate(true)}
        onOpenAuth={() => {
          setAuthNotice("");
          setAuthModalOpen(true);
        }}
        onOpenUpgrade={() => setUpgradeModalOpen(true)}
        onOpenAdminUsers={() => setAdminUsersOpen(true)}
        onLogout={handleLogout}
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
          <div className="empty-state">
            No events found.
            {user && (user.role === "organizer" || user.role === "admin")
              ? " Create one to get started."
              : " Try adjusting your filters."}
          </div>
        ) : (
          <section className="events-grid">
            {events.map((event) => (
              <EventCard
                key={event._id}
                event={event}
                canManage={canManageEvent(event, user)}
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

      {selectedEvent && (
        <RegisterModal
          key={selectedEvent._id}
          event={selectedEvent}
          user={user}
          onClose={() => setSelectedEvent(null)}
          onSubmit={handleRegister}
        />
      )}

      {authModalOpen && (
        <AuthModal
          notice={authNotice}
          onClose={() => {
            setAuthModalOpen(false);
            setAuthNotice("");
          }}
          onLogin={handleLogin}
          onRegister={handleRegisterAccount}
        />
      )}

      {upgradeModalOpen && (
        <UpgradeRoleModal
          onClose={() => setUpgradeModalOpen(false)}
          onUpgrade={handleUpgradeRole}
        />
      )}

      {adminUsersOpen && (
        <AdminUsersModal
          onClose={() => setAdminUsersOpen(false)}
          onUnauthorized={requireReauth}
        />
      )}

      {attendeesEvent && (
        <div className="modal-backdrop" onClick={() => setAttendeesEvent(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2>Attendees</h2>
                <p className="modal-sub">{attendeesEvent.title}</p>
              </div>
              <button
                className="icon-btn"
                aria-label="Close modal"
                onClick={() => setAttendeesEvent(null)}
              >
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
