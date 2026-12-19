import { useState, useMemo } from "react";
import { X, Search, Download, Trash2 } from "lucide-react";

const escapeCsv = (value) => {
  const str = String(value ?? "");
  return `"${str.replace(/"/g, '""')}"`;
};

const AttendeesModal = ({
  event,
  attendees,
  loading,
  onRemoveAttendee,
  onClose,
}) => {
  const [query, setQuery] = useState("");
  const [removingId, setRemovingId] = useState(null);
  const [error, setError] = useState("");

  const filteredAttendees = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return attendees;
    return attendees.filter(
      (person) =>
        person.studentName?.toLowerCase().includes(q) ||
        person.email?.toLowerCase().includes(q) ||
        person.department?.toLowerCase().includes(q)
    );
  }, [attendees, query]);

  const handleExportCsv = () => {
    if (filteredAttendees.length === 0) return;

    const headers = ["Name", "Email", "Department", "Registered At"];
    const rows = filteredAttendees.map((person) => [
      escapeCsv(person.studentName),
      escapeCsv(person.email),
      escapeCsv(person.department),
      escapeCsv(
        person.createdAt
          ? new Date(person.createdAt).toLocaleString("en-IN")
          : ""
      ),
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join(
      "\n"
    );
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const safeTitle = (event.title || "event")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `${safeTitle}-attendees.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleRemove = async (registrationId) => {
    setError("");
    setRemovingId(registrationId);
    try {
      await onRemoveAttendee(event._id, registrationId);
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not remove attendee."
      );
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>Attendees</h2>
            <p className="modal-sub">
              {event.title} · {attendees.length} registered
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {error && <div className="form-error" style={{ marginBottom: 12 }}>{error}</div>}

        {!loading && attendees.length > 0 && (
          <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
            <div className="search-box" style={{ minWidth: 0, flex: 1 }}>
              <Search size={16} className="search-icon" />
              <input
                type="text"
                placeholder="Search name, email, or dept..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleExportCsv}
              disabled={filteredAttendees.length === 0}
              title="Export visible attendees to CSV"
            >
              <Download size={14} />
              CSV
            </button>
          </div>
        )}

        {loading ? (
          <p className="empty-state">Loading attendees...</p>
        ) : attendees.length === 0 ? (
          <p className="empty-state">No registrations yet.</p>
        ) : filteredAttendees.length === 0 ? (
          <p className="empty-state">No attendees match "{query}".</p>
        ) : (
          <div className="attendees-list">
            {filteredAttendees.map((person) => (
              <div key={person._id} className="attendee-row">
                <div>
                  <strong>{person.studentName}</strong>
                  <span>{person.email}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span className="dept-tag">{person.department}</span>
                  {onRemoveAttendee && (
                    <button
                      type="button"
                      className="btn btn-danger-ghost btn-sm"
                      style={{ padding: "5px 7px" }}
                      title="Remove attendee"
                      disabled={removingId === person._id}
                      onClick={() => handleRemove(person._id)}
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AttendeesModal;