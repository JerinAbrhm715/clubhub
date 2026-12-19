import { useEffect, useState } from "react";
import { X, Trash2 } from "lucide-react";

const AttendeesModal = ({
  event,
  attendees,
  loading,
  onRemoveAttendee,
  onClose,
}) => {
  const [confirmId, setConfirmId] = useState(null);
  const [removingId, setRemovingId] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !removingId) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [removingId, onClose]);

  if (!event) return null;

  const handleConfirmRemove = async (registrationId) => {
    setError("");
    setRemovingId(registrationId);
    try {
      await onRemoveAttendee(event._id, registrationId);
      setConfirmId(null);
    } catch (err) {
      setError(err.response?.data?.message || "Could not remove attendee.");
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <div className="modal-backdrop" onClick={() => !removingId && onClose()}>
      <div
        className="modal modal-wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="attendees-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2 id="attendees-modal-title">Attendees</h2>
            <p className="modal-sub">
              {event.title} ({attendees.length} / {event.maxSeats})
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close modal"
            onClick={onClose}
            disabled={Boolean(removingId)}
          >
            <X size={18} />
          </button>
        </div>

        {error && <div className="form-error modal-inline-error">{error}</div>}

        {loading ? (
          <p className="empty-state">Loading attendees...</p>
        ) : attendees.length === 0 ? (
          <p className="empty-state">No registrations yet.</p>
        ) : (
          <div className="attendees-list">
            {attendees.map((person) => {
              const isConfirming = confirmId === person._id;
              const isRemoving = removingId === person._id;

              return (
                <div key={person._id} className="attendee-row">
                  <div className="attendee-info">
                    <strong>{person.studentName}</strong>
                    <span className="user-row-sub">
                      <span>{person.email}</span>
                      <span className="dept-tag">{person.department}</span>
                    </span>
                  </div>

                  {onRemoveAttendee && (
                    <div className="attendee-actions">
                      {isConfirming ? (
                        <div className="inline-confirm">
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            disabled={isRemoving}
                            onClick={() => handleConfirmRemove(person._id)}
                          >
                            {isRemoving ? "Removing..." : "Confirm"}
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            disabled={isRemoving}
                            onClick={() => setConfirmId(null)}
                          >
                            Keep
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-danger-ghost btn-sm icon-btn-sm"
                          title={`Remove ${person.studentName}`}
                          aria-label={`Remove ${person.studentName}`}
                          disabled={Boolean(removingId)}
                          onClick={() => setConfirmId(person._id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default AttendeesModal;
