import { useState } from "react";
import { X } from "lucide-react";

const INITIAL_FORM = {
  title: "",
  clubName: "",
  category: "tech",
  description: "",
  date: "",
  venue: "",
  maxSeats: 30,
};

const CreateEventModal = ({ isOpen, onClose, onSubmit }) => {
  const [form, setForm] = useState(INITIAL_FORM);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.title.trim() || !form.clubName.trim() || !form.venue.trim() || !form.description.trim()) {
      setError("Please fill in all required fields.");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({ ...form, maxSeats: Number(form.maxSeats) });
      setForm(INITIAL_FORM);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create event.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Create New Event</h2>
          <button className="icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          {error && <div className="form-error">{error}</div>}

          <label>
            Event Title
            <input name="title" value={form.title} onChange={handleChange} placeholder="e.g., Doomsday Protocol" required />
          </label>

          <div className="form-row">
            <label>
              Club Name
              <input name="clubName" value={form.clubName} onChange={handleChange} placeholder="e.g., FOSS TKMCE" required />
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
              Max Seats
              <input type="number" name="maxSeats" min="1" value={form.maxSeats} onChange={handleChange} required />
            </label>
          </div>

          <label>
            Venue
            <input name="venue" value={form.venue} onChange={handleChange} placeholder="e.g., SS Lab" required />
          </label>

          <label>
            Description
            <textarea name="description" rows="3" value={form.description} onChange={handleChange} placeholder="Brief overview of the event..." required />
          </label>

          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Creating..." : "Create Event"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateEventModal;