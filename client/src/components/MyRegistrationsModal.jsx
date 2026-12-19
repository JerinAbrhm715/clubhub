import { useEffect, useState, useCallback } from "react";
import { X, Calendar, MapPin } from "lucide-react";
import { fetchMyRegistrations, cancelRegistration } from "../api/eventApi";

const STATUS_LABELS = {
  open: "Open",
  full: "Full",
  completed: "Completed",
};

const MyRegistrationsModal = ({
  onClose,
  onCancelled,
  onUnauthorized,
}) => {
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmId, setConfirmId] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);

  const loadMine = useCallback(async () => {
    setError("");
    try {
      const { data } = await fetchMyRegistrations();
      setRegistrations(data.data);
    } catch (err) {
      if (err.response?.status === 401) {
        onUnauthorized("Your session expired. Sign in again to view registrations.");
        return;
      }
      setError(err.response?.data?.message || "Could not load your registrations.");
    } finally {
      setLoading(false);
    }
  }, [onUnauthorized]);

  useEffect(() => {
    loadMine();
  }, [loadMine]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !cancellingId) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [cancellingId, onClose]);

  const handleConfirmCancel = async (registration) => {
    setError("");
    setCancellingId(registration._id);
    try {
      await cancelRegistration(registration.eventId._id, registration._id);
      setRegistrations((prev) => prev.filter((r) => r._id !== registration._id));
      setConfirmId(null);
      await onCancelled(registration.eventId.title);
    } catch (err) {
      if (err.response?.status === 401) {
        onUnauthorized("Your session expired. Sign in again to cancel a registration.");
        return;
      }
      setError(err.response?.data?.message || "Could not cancel registration.");
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="modal-backdrop" onClick={() => !cancellingId && onClose()}>
      <div
        className="modal modal-wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="my-regs-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2 id="my-regs-title">My registrations</h2>
            <p className="modal-sub">
              Events registered with your account email. Cancel anytime before an event closes.
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close modal"
            onClick={onClose}
            disabled={Boolean(cancellingId)}
          >
            <X size={18} />
          </button>
        </div>

        {error && <div className="form-error modal-inline-error">{error}</div>}

        {loading ? (
          <p className="empty-state">Loading your registrations...</p>
        ) : registrations.length === 0 ? (
          <p className="empty-state">
            You haven&apos;t registered for any events yet.
          </p>
        ) : (
          <div className="attendees-list">
            {registrations.map((reg) => {
              const evt = reg.eventId;
              const isCompleted = evt.status === "completed";
              const isConfirming = confirmId === reg._id;
              const isCancelling = cancellingId === reg._id;
              const formattedDate = new Date(evt.date).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
                timeZone: "UTC",
              });

              return (
                <div key={reg._id} className="my-reg-card">
                  <div className="my-reg-main">
                    <div className="my-reg-top">
                      <span className="poster-club">{evt.clubName}</span>
                      <span className={`status-badge status-${evt.status}`}>
                        {STATUS_LABELS[evt.status] || evt.status}
                      </span>
                    </div>
                    <strong className="my-reg-title">{evt.title}</strong>
                    <div className="my-reg-meta">
                      <span>
                        <Calendar size={13} />
                        {formattedDate}
                      </span>
                      <span>
                        <MapPin size={13} />
                        {evt.venue}
                      </span>
                    </div>
                    <span className="field-hint">
                      ID: <code>{reg._id}</code>
                    </span>
                  </div>

                  <div className="attendee-actions">
                    {isCompleted ? (
                      <span className="field-hint">Event closed</span>
                    ) : isConfirming ? (
                      <div className="inline-confirm">
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={isCancelling}
                          onClick={() => handleConfirmCancel(reg)}
                        >
                          {isCancelling ? "Cancelling..." : "Confirm"}
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          disabled={isCancelling}
                          onClick={() => setConfirmId(null)}
                        >
                          Keep
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-danger-ghost btn-sm"
                        disabled={Boolean(cancellingId)}
                        onClick={() => setConfirmId(reg._id)}
                      >
                        Cancel seat
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyRegistrationsModal;
