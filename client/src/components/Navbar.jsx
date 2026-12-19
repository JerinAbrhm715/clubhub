import { Plus, CalendarDays, LogIn, LogOut, Users, Ticket } from "lucide-react";

const Navbar = ({
  totalCount,
  openCount,
  user,
  onOpenCreate,
  onOpenAuth,
  onOpenUpgrade,
  onOpenAdminUsers,
  onOpenMyRegistrations,
  onLogout,
}) => {
  const canCreate = user && (user.role === "organizer" || user.role === "admin");
  const isAdmin = user?.role === "admin";
  const isStudent = user?.role === "student";

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="brand">
          <div className="brand-icon" aria-hidden="true">
            <CalendarDays size={19} strokeWidth={2.2} />
          </div>
          <div className="brand-copy">
            <span className="brand-name">ClubHub</span>
            <span className="brand-summary">
              {totalCount} {totalCount === 1 ? "event" : "events"}, {openCount} open
            </span>
          </div>
        </div>

        <div className="navbar-actions">
          {user && (
            <button className="btn btn-ghost btn-sm" onClick={onOpenMyRegistrations}>
              <Ticket size={15} />
              My seats
            </button>
          )}

          {isAdmin && (
            <button className="btn btn-ghost btn-sm" onClick={onOpenAdminUsers}>
              <Users size={15} />
              Users
            </button>
          )}

          {canCreate && (
            <button className="btn btn-primary btn-sm" onClick={onOpenCreate}>
              <Plus size={15} />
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
            <button className="btn btn-primary btn-sm" onClick={onOpenAuth}>
              <LogIn size={15} />
              Sign in
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
