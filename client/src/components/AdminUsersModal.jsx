import { useEffect, useState, useCallback } from "react";
import { X, Search } from "lucide-react";
import { fetchUsers, updateUserRole } from "../api/eventApi";

const AdminUsersModal = ({ onClose, onUnauthorized }) => {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  const loadUsers = useCallback(async () => {
    setError("");
    try {
      const { data } = await fetchUsers({ search, role: roleFilter });
      setUsers(data.data);
    } catch (err) {
      if (err.response?.status === 401) {
        onUnauthorized("Your session expired. Sign in again to manage users.");
        return;
      }
      setError(err.response?.data?.message || "Could not load users.");
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, onUnauthorized]);

  useEffect(() => {
    const timer = setTimeout(loadUsers, 200);
    return () => clearTimeout(timer);
  }, [loadUsers]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !updatingId) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [updatingId, onClose]);

  const handleRoleChange = async (targetUser, nextRole) => {
    setError("");
    setUpdatingId(targetUser.id);
    try {
      const { data } = await updateUserRole(targetUser.id, nextRole);
      setUsers((prev) =>
        prev.map((u) => (u.id === targetUser.id ? data.data : u))
      );
    } catch (err) {
      if (err.response?.status === 401) {
        onUnauthorized("Your session expired. Sign in again to update roles.");
        return;
      }
      setError(err.response?.data?.message || "Could not update user role.");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="modal-backdrop" onClick={() => !updatingId && onClose()}>
      <div
        className="modal modal-wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-users-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2 id="admin-users-title">Manage users</h2>
            <p className="modal-sub">
              Promote student accounts to organizer or switch organizers back to student.
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close modal"
            onClick={onClose}
            disabled={Boolean(updatingId)}
          >
            <X size={18} />
          </button>
        </div>

        <div className="users-toolbar">
          <div className="search-box">
            <Search size={16} className="search-icon" />
            <input
              type="text"
              placeholder="Search name or email..."
              value={search}
              onChange={(e) => {
                setLoading(true);
                setSearch(e.target.value);
              }}
            />
          </div>

          <select
            className="status-select"
            value={roleFilter}
            onChange={(e) => {
              setLoading(true);
              setRoleFilter(e.target.value);
            }}
          >
            <option value="all">All roles</option>
            <option value="student">Student</option>
            <option value="organizer">Organizer</option>
            <option value="admin">Admin</option>
          </select>
        </div>

        {error && <div className="form-error modal-inline-error">{error}</div>}

        {loading ? (
          <p className="empty-state">Loading users...</p>
        ) : users.length === 0 ? (
          <p className="empty-state">No matching users found.</p>
        ) : (
          <div className="attendees-list">
            {users.map((person) => (
              <div key={person.id} className="attendee-row user-row">
                <div>
                  <strong>
                    {person.name}{" "}
                    <span className={`role-badge role-${person.role}`}>
                      {person.role}
                    </span>
                  </strong>
                  <span className="user-row-sub">
                    <span>{person.email}</span>
                    {person.department && (
                      <span className="dept-tag">{person.department}</span>
                    )}
                  </span>
                </div>

                <div className="user-row-actions">
                  {person.role === "admin" ? (
                    <span className="field-hint">Protected</span>
                  ) : person.role === "student" ? (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={updatingId === person.id}
                      onClick={() => handleRoleChange(person, "organizer")}
                    >
                      {updatingId === person.id ? "Saving..." : "Make organizer"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      disabled={updatingId === person.id}
                      onClick={() => handleRoleChange(person, "student")}
                    >
                      {updatingId === person.id ? "Saving..." : "Set student"}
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

export default AdminUsersModal;
