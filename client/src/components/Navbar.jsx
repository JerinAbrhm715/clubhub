import { Plus, CalendarDays, LogIn, LogOut, Users } from "lucide-react";

const Navbar = ({
  totalCount,
  openCount,
  user,
  onOpenCreate,
  onOpenAuth,
  onOpenUpgrade,
  onOpenAdminUsers,
  onLogout,
}) => {
  const canCreate = user && (user.role === "organizer" || user.role === "admin");
  const isAdmin = user?.role === "admin";
  const isStudent = user?.role === "student";

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="brand">
          <div className="brand-icon">
            <CalendarDays size={20} />
          </div>
          <div>
            <h1>ClubHub</h1>
            <p className="brand-sub">Campus Event & Registration Manager</p>
          </div>
        </div>

        <div className="navbar-actions">
          <div className="stat-pills">
            <span className="stat-pill">
              <strong>{totalCount}</strong> Total
            </span>
            <span className="stat-pill open">
              <strong>{openCount}</strong> Open
            </span>
          </div>

          {isAdmin && (
            <button className="btn btn-ghost" onClick={onOpenAdminUsers}>
              <Users size={16} />
              Users
            </button>
          )}

          {canCreate && (
            <button className="btn btn-primary" onClick={onOpenCreate}>
              <Plus size={16} />
              New event
            </button>
          )}

          {isStudent && (
            <button className="btn btn-ghost btn-sm" onClick={onOpenUpgrade}>
              Become organizer
            </button>
          )}

          {user ? (
            <div className="auth-user">
              <div className="auth-user-meta">
                <span className="auth-user-name">{user.name}</span>
                <span className={`role-badge role-${user.role}`}>{user.role}</span>
              </div>
              <button
                className="btn btn-ghost btn-sm icon-btn-sm"
                title="Sign out"
                aria-label="Sign out"
                onClick={onLogout}
              >
                <LogOut size={15} />
              </button>
            </div>
          ) : (
            <button className="btn btn-ghost" onClick={onOpenAuth}>
              <LogIn size={16} />
              Sign in
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
