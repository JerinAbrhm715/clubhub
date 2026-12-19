import { Search } from "lucide-react";

const CATEGORIES = ["all", "tech", "cultural", "literary", "sports", "other"];
const STATUSES = ["all", "open", "full", "completed"];

const FilterBar = ({
  search,
  category,
  status,
  onSearchChange,
  onCategoryChange,
  onStatusChange,
}) => {
  return (
    <div className="filter-bar">
      <div className="filter-top-row">
        <div className="search-box">
          <Search size={16} className="search-icon" aria-hidden="true" />
          <input
            type="search"
            aria-label="Search events or clubs"
            placeholder="Search events or clubs..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>

        <select
          className="status-select"
          aria-label="Filter by status"
          value={status}
          onChange={(e) => onStatusChange(e.target.value)}
        >
          {STATUSES.map((st) => (
            <option key={st} value={st}>
              {st === "all" ? "All statuses" : st.charAt(0).toUpperCase() + st.slice(1)}
            </option>
          ))}
        </select>
      </div>

      <div className="category-pills" role="group" aria-label="Filter by category">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            className={`pill-btn ${category === cat ? "active" : ""}`}
            aria-pressed={category === cat}
            onClick={() => onCategoryChange(cat)}
          >
            {cat.charAt(0).toUpperCase() + cat.slice(1)}
          </button>
        ))}
      </div>
    </div>
  );
};

export default FilterBar;
