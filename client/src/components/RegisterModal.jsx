import { useEffect, useState } from "react";
import { X, CheckCircle2 } from "lucide-react";

const RegisterModal = ({ event, user = null, onClose, onSubmit }) => {
  const [form, setForm] = useState(() => ({
    studentName: user?.name || "",
    email: user?.email || "",
    department: user?.department || "",
  }));
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !submitting) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [submitting, onClose]);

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
      const response = await onSubmit(event._id, {
        studentName: form.studentName.trim(),
        email: form.email.trim(),
        department: form.department.trim(),
      });
      setConfirmation(response?.data?.data || { registration: form });
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const emailNotice = () => {
    const emailInfo = confirmation?.emailNotification;
    if (!emailInfo) return null;
    if (emailInfo.mode === "smtp" && emailInfo.delivered) {
      return `Confirmation email sent to ${confirmation.registration.email}.`;
    }
    if (emailInfo.mode === "preview") {
      return "Email preview logged on the server (SMTP is not configured). Save your registration ID below.";
    }
    return "Your seat is confirmed, though the confirmation email could not be delivered. Save your registration ID below.";
  };

  return (
    <div className="modal-backdrop" onClick={() => !submitting && onClose()}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="register-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2 id="register-modal-title">
              {confirmation ? "Registration confirmed" : "Register"}
            </h2>
            <p className="modal-sub">{event.title}</p>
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

        {confirmation ? (
          <div className="registration-success">
            <CheckCircle2 size={32} className="success-icon" />
            <p>
              <strong>{confirmation.registration?.studentName}</strong> is registered for{" "}
              <strong>{event.title}</strong>.
            </p>
            {confirmation.registration?._id && (
              <div className="reg-id-box">
                <span>Registration ID</span>
                <code>{confirmation.registration._id}</code>
              </div>
            )}
            {emailNotice() && <p className="field-hint">{emailNotice()}</p>}
            <div className="modal-footer">
              <button type="button" className="btn btn-primary" onClick={onClose}>
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="modal-form">
            {error && <div className="form-error">{error}</div>}

            <label>
              Full name
              <input
                name="studentName"
                value={form.studentName}
                onChange={handleChange}
                placeholder="Your name"
                required
              />
            </label>

            <label>
              Email
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="you@example.com"
                required
              />
            </label>

            <label>
              Department
              <input
                name="department"
                value={form.department}
                onChange={handleChange}
                placeholder="e.g., CSE"
                required
              />
            </label>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={onClose}
                disabled={submitting}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? "Submitting..." : "Confirm registration"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default RegisterModal;
