import { Calendar, MapPin, Users, Pencil, Trash2 } from "lucide-react";

const EventCard = ({
  event,
  canManage = false,
  onRegister,
  onViewAttendees,
  onEdit,
  onDelete,
}) => {
  const fillPercent = Math.min(100, Math.round((event.registeredCount / event.maxSeats) * 100));
  const formattedDate = new Date(event.date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const isCompleted = event.status === "completed";
  const isFull = event.status === "full" || event.registeredCount >= event.maxSeats;
  const registerLabel = isCompleted ? "Closed" : isFull ? "Full" : "Register";

  return (
    <article className="event-card">
      <div className="card-top">
        <span className="club-badge">{event.clubName}</span>
        <span className={`status-badge status-${event.status}`}>{event.status}</span>
      </div>

      <h3 className="event-title">{event.title}</h3>
      <p className="event-desc">{event.description}</p>

      <div className="event-meta">
        <span>
          <Calendar size={14} /> {formattedDate}
        </span>
        <span>
          <MapPin size={14} /> {event.venue}
        </span>
      </div>

      <div className="seats-section">
        <div className="seats-header">
          <span>Seats filled</span>
          <span>
            {event.registeredCount} / {event.maxSeats}
          </span>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${fillPercent}%` }} />
        </div>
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
            <button className="btn btn-ghost btn-sm" onClick={() => onViewAttendees(event)}>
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
                onClick={() => onDelete(event._id)}
              >
                <Trash2 size={14} />
              </button>
            </div>
          </>
        )}
      </div>
    </article>
  );
};

export default EventCard;