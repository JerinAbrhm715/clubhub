import { Search } from "lucide-react";

const CATEGORIES = ["all", "tech", "cultural", "literary", "sports", "other"];
const STATUSES = ["all", "open", "full", "completed"];

const FilterBar = ({ search, category, status, onSearchChange, onCategoryChange, onStatusChange }) => {
  return (
    <div className="filter-bar">
      <div className="search-box">
        <Search size={16} className="search-icon" />
        <input
          type="text"
          placeholder="Search events or clubs..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>

      <div className="filter-group">
        <div className="category-pills">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              className={`pill-btn ${category === cat ? "active" : ""}`}
              onClick={() => onCategoryChange(cat)}
            >
              {cat.charAt(0).toUpperCase() + cat.slice(1)}
            </button>
          ))}
        </div>

        <select
          className="status-select"
          value={status}
          onChange={(e) => onStatusChange(e.target.value)}
        >
          {STATUSES.map((st) => (
            <option key={st} value={st}>
              {st === "all" ? "All Statuses" : st.charAt(0).toUpperCase() + st.slice(1)}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};

export default FilterBar;