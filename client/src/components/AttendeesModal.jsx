import { useEffect } from "react";
import { X } from "lucide-react";

const AttendeesModal = ({ event, attendees, loading, onClose }) => {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  if (!event) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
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
          >
            <X size={18} />
          </button>
        </div>

        {loading ? (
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
  );
};

export default AttendeesModal;
