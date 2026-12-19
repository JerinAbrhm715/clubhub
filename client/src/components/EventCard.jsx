import { MapPin, Users, Pencil, Trash2 } from "lucide-react";

const STATUS_LABELS = {
  open: "Open",
  full: "Full",
  completed: "Completed",
};

const CATEGORY_LABELS = {
  tech: "Tech",
  cultural: "Cultural",
  literary: "Literary",
  sports: "Sports",
  other: "Other",
};

const EventCard = ({
  event,
  canManage = false,
  onRegister,
  onViewAttendees,
  onEdit,
  onDelete,
}) => {
  const fillPercent = Math.min(100, Math.round((event.registeredCount / event.maxSeats) * 100));
  const seatsLeft = Math.max(0, event.maxSeats - event.registeredCount);
  const formattedDate = new Date(event.date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  const isCompleted = event.status === "completed";
  const isFull = event.status === "full" || event.registeredCount >= event.maxSeats;
  const registerLabel = isCompleted ? "Closed" : isFull ? "Full" : "Register";
  const categoryKey = CATEGORY_LABELS[event.category] ? event.category : "other";

  return (
    <article className={`poster-card poster-${categoryKey}`}>
      <header className="poster-header">
        <div className="poster-header-left">
          <time className="poster-date" dateTime={event.date}>
            {formattedDate}
          </time>
          <span className="poster-category">{CATEGORY_LABELS[categoryKey]}</span>
        </div>
        <span className={`status-badge status-${event.status}`}>
          {STATUS_LABELS[event.status] || event.status}
        </span>
      </header>

      <div className="poster-body">
        <p className="poster-club">{event.clubName}</p>
        <h3 className="poster-title">{event.title}</h3>
        <p className="poster-desc">{event.description}</p>
      </div>

      <footer className="poster-footer">
        <div className="poster-meta-row">
          <span className="poster-venue">
            <MapPin size={14} />
            {event.venue}
          </span>
          <span className="poster-seats">
            {isCompleted
              ? `${event.registeredCount} attended`
              : isFull
                ? `${event.registeredCount} / ${event.maxSeats} filled`
                : `${seatsLeft} ${seatsLeft === 1 ? "seat" : "seats"} left`}
          </span>
        </div>

        <div className="progress-track" aria-hidden="true">
          <div
            className={`progress-fill ${isFull ? "fill-full" : ""} ${isCompleted ? "fill-muted" : ""}`}
            style={{ width: `${fillPercent}%` }}
          />
        </div>

        <div className="card-actions">
          <button
            className="btn btn-primary btn-sm"
            disabled={isFull || isCompleted}
            onClick={() => onRegister(event)}
          >
            {registerLabel}
          </button>

          {canManage && (
            <>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => onViewAttendees(event)}
              >
                <Users size={14} />
                Attendees
              </button>
              <div className="card-icon-actions">
                <button
                  className="btn btn-ghost btn-sm icon-btn-sm"
                  title="Edit event"
                  aria-label={`Edit ${event.title}`}
                  onClick={() => onEdit(event)}
                >
                  <Pencil size={14} />
                </button>
                <button
                  className="btn btn-danger-ghost btn-sm icon-btn-sm"
                  title="Delete event"
                  aria-label={`Delete ${event.title}`}
                  onClick={() => onDelete(event)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </>
          )}
        </div>
      </footer>
    </article>
  );
};

export default EventCard;
