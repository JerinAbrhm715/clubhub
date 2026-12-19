import { useEffect, useState } from "react";
import { X } from "lucide-react";

const INITIAL_FORM = {
  title: "",
  clubName: "",
  category: "tech",
  description: "",
  date: "",
  venue: "",
  maxSeats: 30,
  status: "open",
};

const toFormValues = (event) => {
  if (!event) return INITIAL_FORM;
  return {
    title: event.title || "",
    clubName: event.clubName || "",
    category: event.category || "tech",
    description: event.description || "",
    date: event.date ? new Date(event.date).toISOString().slice(0, 10) : "",
    venue: event.venue || "",
    maxSeats: event.maxSeats ?? 30,
    status: event.status || "open",
  };
};

const EventFormModal = ({ isOpen, event = null, onClose, onSubmit }) => {
  const isEditing = Boolean(event);
  const registeredCount = event?.registeredCount ?? 0;

  const [form, setForm] = useState(() => toFormValues(event));
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !submitting) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, submitting, onClose]);

  if (!isOpen) return null;

  const minSeats = Math.max(1, registeredCount);
  const parsedSeats = Number(form.maxSeats);
  const isAtCapacity = Number.isFinite(parsedSeats) && registeredCount >= parsedSeats;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => {
      const next = { ...prev, [name]: value };
      if (isEditing && name === "maxSeats" && prev.status !== "completed") {
        const nextSeats = Number(value);
        if (Number.isFinite(nextSeats) && nextSeats >= minSeats) {
          next.status = registeredCount >= nextSeats ? "full" : "open";
        }
      }
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (
      !form.title.trim() ||
      !form.clubName.trim() ||
      !form.venue.trim() ||
      !form.description.trim()
    ) {
      setError("Please fill in all required fields.");
      return;
    }

    if (!Number.isInteger(parsedSeats) || parsedSeats < minSeats) {
      setError(
        isEditing && registeredCount > 0
          ? `Max seats must be at least ${registeredCount} to cover current registrations.`
          : "Max seats must be a whole number of at least 1."
      );
      return;
    }

    const payload = {
      title: form.title.trim(),
      clubName: form.clubName.trim(),
      category: form.category,
      description: form.description.trim(),
      date: form.date,
      venue: form.venue.trim(),
      maxSeats: parsedSeats,
    };

    if (isEditing) {
      payload.status = form.status;
    }

    setSubmitting(true);
    try {
      await onSubmit(payload);
      onClose();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          (isEditing ? "Failed to save changes." : "Failed to create event.")
      );
    } finally {
      setSubmitting(false);
    }
  };

  const statusHint =
    form.status === "completed"
      ? "Completed closes registration while keeping the event and attendee list."
      : isAtCapacity
        ? "Increase max seats to reopen registration."
        : "Switches to Full automatically when all seats are taken.";

  return (
    <div className="modal-backdrop" onClick={() => !submitting && onClose()}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-form-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2 id="event-form-title">{isEditing ? "Edit event" : "Create event"}</h2>
            {isEditing && <p className="modal-sub">{event.title}</p>}
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close modal"
            onClick={onClose}
            disabled={submitting}
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          {error && <div className="form-error">{error}</div>}

          <label>
            Event title
            <input
              name="title"
              value={form.title}
              onChange={handleChange}
              placeholder="e.g., Doomsday Protocol"
              maxLength={100}
              required
            />
          </label>

          <div className="form-row">
            <label>
              Club name
              <input
                name="clubName"
                value={form.clubName}
                onChange={handleChange}
                placeholder="e.g., FOSS TKMCE"
                maxLength={60}
                required
              />
            </label>
            <label>
              Category
              <select name="category" value={form.category} onChange={handleChange}>
                <option value="tech">Tech</option>
                <option value="cultural">Cultural</option>
                <option value="literary">Literary</option>
                <option value="sports">Sports</option>
                <option value="other">Other</option>
              </select>
            </label>
          </div>

          <div className="form-row">
            <label>
              Date
              <input type="date" name="date" value={form.date} onChange={handleChange} required />
            </label>
            <label>
              Max seats
              <input
                type="number"
                name="maxSeats"
                min={minSeats}
                step="1"
                value={form.maxSeats}
                onChange={handleChange}
                required
              />
              {isEditing && registeredCount > 0 && (
                <span className="field-hint">{registeredCount} currently registered</span>
              )}
            </label>
          </div>

          <div className={isEditing ? "form-row" : undefined}>
            <label>
              Venue
              <input
                name="venue"
                value={form.venue}
                onChange={handleChange}
                placeholder="e.g., SS Lab"
                maxLength={100}
                required
              />
            </label>

            {isEditing && (
              <label>
                Status
                <select name="status" value={form.status} onChange={handleChange}>
                  <option value="open" disabled={isAtCapacity}>
                    Open
                  </option>
                  <option value="full" disabled={!isAtCapacity}>
                    Full
                  </option>
                  <option value="completed">Completed</option>
                </select>
                <span className="field-hint">{statusHint}</span>
              </label>
            )}
          </div>

          <label>
            Description
            <textarea
              name="description"
              rows="3"
              value={form.description}
              onChange={handleChange}
              placeholder="Brief overview of the event..."
              maxLength={600}
              required
            />
          </label>

          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting
                ? isEditing
                  ? "Saving..."
                  : "Creating..."
                : isEditing
                  ? "Save changes"
                  : "Create event"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EventFormModal;
