import { Plus, CalendarDays } from "lucide-react";

const Navbar = ({ totalCount, openCount, onOpenCreate }) => {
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
          <button className="btn btn-primary" onClick={onOpenCreate}>
            <Plus size={16} />
            New Event
          </button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;