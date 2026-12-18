import { useState } from "react";
import { X } from "lucide-react";

const RegisterModal = ({ event, onClose, onSubmit }) => {
  const [form, setForm] = useState({ studentName: "", email: "", department: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!event) return null;

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.studentName.trim() || !form.email.trim() || !form.department.trim()) {
      setError("All fields are required.");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(event._id, form);
      setForm({ studentName: "", email: "", department: "" });
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>Register</h2>
            <p className="modal-sub">{event.title}</p>
          </div>
          <button className="icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          {error && <div className="form-error">{error}</div>}

          <label>
            Full Name
            <input name="studentName" value={form.studentName} onChange={handleChange} placeholder="Your name" required />
          </label>

          <label>
            Email
            <input type="email" name="email" value={form.email} onChange={handleChange} placeholder="you@example.com" required />
          </label>

          <label>
            Department
            <input name="department" value={form.department} onChange={handleChange} placeholder="e.g., CSE" required />
          </label>

          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Submitting..." : "Confirm Registration"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RegisterModal;