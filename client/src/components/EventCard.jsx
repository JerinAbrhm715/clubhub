import { Calendar, MapPin, Users, Trash2 } from "lucide-react";

const EventCard = ({ event, onRegister, onViewAttendees, onDelete }) => {
  const fillPercent = Math.min(100, Math.round((event.registeredCount / event.maxSeats) * 100));
  const formattedDate = new Date(event.date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const isFull = event.status === "full" || event.registeredCount >= event.maxSeats;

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
          disabled={isFull || event.status === "completed"}
          onClick={() => onRegister(event)}
        >
          {isFull ? "Full" : "Register"}
        </button>
        <button className="btn btn-ghost btn-sm" onClick={() => onViewAttendees(event)}>
          <Users size={14} />
          Attendees
        </button>
        <button
          className="btn btn-danger-ghost btn-sm icon-only"
          title="Delete event"
          onClick={() => onDelete(event._id)}
        >
          <Trash2 size={14} />
        </button>
      </div>
    </article>
  );
};

export default EventCard;