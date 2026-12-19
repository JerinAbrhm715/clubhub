import { useEffect, useState, useCallback, useRef } from "react";
import {
  fetchEvents,
  createEvent,
  updateEvent,
  deleteEvent,
  registerForEvent,
  fetchRegistrations,
  cancelRegistration,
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
import AttendeesModal from "../components/AttendeesModal";
import MyRegistrationsModal from "../components/MyRegistrationsModal";
import ConfirmModal from "../components/ConfirmModal";
import ToastContainer from "../components/ToastContainer";

const canManageEvent = (event, user) => {
  if (!user) return false;
  if (user.role === "admin") return true;
  if (user.role !== "organizer") return false;
  return Boolean(event.createdBy && event.createdBy === user.id);
};

const EventSkeleton = () => (
  <div className="poster-card poster-skeleton" aria-hidden="true">
    <div className="skeleton-band" />
    <div className="poster-body">
      <div className="skeleton-line skeleton-short" />
      <div className="skeleton-line skeleton-title" />
      <div className="skeleton-line" />
      <div className="skeleton-line skeleton-mid" />
    </div>
    <div className="poster-footer">
      <div className="skeleton-line skeleton-bar" />
      <div className="skeleton-line skeleton-btn" />
    </div>
  </div>
);

const Home = () => {
  const [user, setUser] = useState(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authNotice, setAuthNotice] = useState("");
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [adminUsersOpen, setAdminUsersOpen] = useState(false);
  const [myRegsOpen, setMyRegsOpen] = useState(false);
  const [events, setEvents] = useState([]);
  const [summary, setSummary] = useState({ total: 0, open: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [showCreate, setShowCreate] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [deletingEvent, setDeletingEvent] = useState(null);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [attendeesEvent, setAttendeesEvent] = useState(null);
  const [attendees, setAttendees] = useState([]);
  const [loadingAttendees, setLoadingAttendees] = useState(false);
  const [toasts, setToasts] = useState([]);
  const toastSeq = useRef(1);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (message, type = "success") => {
      const id = toastSeq.current++;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => dismissToast(id), 4000);
    },
    [dismissToast]
  );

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

  const loadSummary = useCallback(async () => {
    try {
      const { data } = await fetchEvents();
      const all = data.data;
      setSummary({
        total: all.length,
        open: all.filter((e) => e.status === "open").length,
      });
    } catch {
      // Main list error banner handles connectivity issues.
    }
  }, []);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError("");
    const hasFilter =
      Boolean(search.trim()) || category !== "all" || status !== "all";

    try {
      const { data } = await fetchEvents({ search, category, status });
      const list = data.data;
      setEvents(list);
      if (!hasFilter) {
        setSummary({
          total: list.length,
          open: list.filter((e) => e.status === "open").length,
        });
      } else {
        loadSummary();
      }
    } catch {
      setError("Could not load events. Make sure the backend server is running.");
    } finally {
      setLoading(false);
    }
  }, [search, category, status, loadSummary]);

  useEffect(() => {
    const timer = setTimeout(loadEvents, 200);
    return () => clearTimeout(timer);
  }, [loadEvents]);

  const requireReauth = useCallback((message) => {
    setStoredToken(null);
    setUser(null);
    setShowCreate(false);
    setEditingEvent(null);
    setDeletingEvent(null);
    setAttendeesEvent(null);
    setUpgradeModalOpen(false);
    setAdminUsersOpen(false);
    setMyRegsOpen(false);
    setAuthNotice(message);
    setAuthModalOpen(true);
  }, []);

  const handleLogin = async (credentials) => {
    const { data } = await loginUser(credentials);
    setStoredToken(data.data.token);
    setUser(data.data.user);
    setAuthNotice("");
    pushToast(`Signed in as ${data.data.user.name}.`);
  };

  const handleRegisterAccount = async (payload) => {
    const { data } = await registerUser(payload);
    setStoredToken(data.data.token);
    setUser(data.data.user);
    setAuthNotice("");
    pushToast(`Account created for ${data.data.user.name}.`);
  };

  const handleUpgradeRole = async (inviteCode) => {
    try {
      const { data } = await upgradeToOrganizer(inviteCode);
      setStoredToken(data.data.token);
      setUser(data.data.user);
      pushToast("Account upgraded to organizer.");
    } catch (err) {
      if (err.response?.status === 401) {
        requireReauth("Your session expired. Sign in again to upgrade your account.");
        return;
      }
      throw err;
    }
  };

  const handleLogout = () => {
    setStoredToken(null);
    setUser(null);
    setShowCreate(false);
    setEditingEvent(null);
    setDeletingEvent(null);
    setAttendeesEvent(null);
    setUpgradeModalOpen(false);
    setAdminUsersOpen(false);
    setMyRegsOpen(false);
    pushToast("Signed out.");
  };

  const handleCreate = async (payload) => {
    try {
      await createEvent(payload);
      await loadEvents();
      pushToast(`Published "${payload.title}".`);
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
      pushToast(`Saved changes to "${payload.title}".`);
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
    pushToast("Registration confirmed.");
    return response;
  };

  const handleConfirmDelete = async () => {
    if (!deletingEvent) return;
    setDeletingBusy(true);
    try {
      const title = deletingEvent.title;
      await deleteEvent(deletingEvent._id);
      setDeletingEvent(null);
      await loadEvents();
      pushToast(`Deleted "${title}".`);
    } catch (err) {
      if (err.response?.status === 401) {
        requireReauth("Your session expired. Sign in again to delete this event.");
        return;
      }
      setDeletingEvent(null);
      pushToast(err.response?.data?.message || "Could not delete event.", "error");
    } finally {
      setDeletingBusy(false);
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
      pushToast("Could not load attendees.", "error");
    } finally {
      setLoadingAttendees(false);
    }
  };

  const handleRemoveAttendee = async (eventId, registrationId) => {
    try {
      await cancelRegistration(eventId, registrationId);
      setAttendees((prev) => prev.filter((p) => p._id !== registrationId));
      await loadEvents();
      pushToast("Attendee removed and seat released.");
    } catch (err) {
      if (err.response?.status === 401) {
        requireReauth("Your session expired. Sign in again to remove attendees.");
        return;
      }
      throw err;
    }
  };

  const handleMyRegistrationCancelled = async (eventTitle) => {
    await loadEvents();
    pushToast(`Cancelled your seat for "${eventTitle}".`);
  };

  const hasFilters = Boolean(search.trim()) || category !== "all" || status !== "all";
  const canCreate = user && (user.role === "organizer" || user.role === "admin");

  return (
    <div className="app-shell">
      <Navbar
        totalCount={summary.total}
        openCount={summary.open}
        user={user}
        onOpenCreate={() => setShowCreate(true)}
        onOpenAuth={() => {
          setAuthNotice("");
          setAuthModalOpen(true);
        }}
        onOpenUpgrade={() => setUpgradeModalOpen(true)}
        onOpenAdminUsers={() => setAdminUsersOpen(true)}
        onOpenMyRegistrations={() => setMyRegsOpen(true)}
        onLogout={handleLogout}
      />

      <main className="container">
        <div className="page-intro">
          <h1>Campus events</h1>
          <p className="page-lead">
            Browse upcoming sessions from student clubs and reserve a seat before capacity fills.
          </p>
        </div>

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
          <section className="poster-grid" aria-label="Loading events">
            <EventSkeleton />
            <EventSkeleton />
            <EventSkeleton />
            <EventSkeleton />
          </section>
        ) : events.length === 0 ? (
          <div className="empty-state-panel">
            <h2>{hasFilters ? "No matching events" : "No events published yet"}</h2>
            <p>
              {hasFilters
                ? "Try clearing your search or choosing another category."
                : canCreate
                  ? "Publish your club's first event to start collecting registrations."
                  : "Check back soon as clubs post upcoming sessions."}
            </p>
            {hasFilters ? (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setSearch("");
                  setCategory("all");
                  setStatus("all");
                }}
              >
                Clear filters
              </button>
            ) : (
              canCreate && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setShowCreate(true)}
                >
                  New event
                </button>
              )
            )}
          </div>
        ) : (
          <section className="poster-grid board-reveal">
            {events.map((event) => (
              <EventCard
                key={event._id}
                event={event}
                canManage={canManageEvent(event, user)}
                onRegister={setSelectedEvent}
                onViewAttendees={handleViewAttendees}
                onEdit={setEditingEvent}
                onDelete={setDeletingEvent}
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
        <AttendeesModal
          event={attendeesEvent}
          attendees={attendees}
          loading={loadingAttendees}
          onRemoveAttendee={handleRemoveAttendee}
          onClose={() => setAttendeesEvent(null)}
        />
      )}

      {myRegsOpen && (
        <MyRegistrationsModal
          onClose={() => setMyRegsOpen(false)}
          onCancelled={handleMyRegistrationCancelled}
          onUnauthorized={requireReauth}
        />
      )}

      {deletingEvent && (
        <ConfirmModal
          title="Delete event"
          message={`Remove "${deletingEvent.title}" and all of its registrations? This cannot be undone.`}
          confirmLabel="Delete event"
          busy={deletingBusy}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeletingEvent(null)}
        />
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};

export default Home;
