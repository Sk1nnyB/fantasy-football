import { ArrowUpDown, Grid2X2, Search, Table2 } from "lucide-react";

const SORT_OPTIONS = [
  { key: "name", label: "Name" },
  { key: "value", label: "Value" },
  { key: "points", label: "Points" },
  { key: "form", label: "Form" },
  { key: "pickRate", label: "Pick %" },
  { key: "captainRate", label: "Captain %" },
];

/** Search box, sort buttons and the card/table toggle. */
export default function MarketToolbar({
  search,
  setSearch,
  sortKey,
  sortAsc,
  onSort,
  viewMode,
  setViewMode,
  resultCount,
}) {
  return (
    <div className="market-toolbar">
      <label className="search-box">
        <Search size={17} />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search players or clubs"
        />
      </label>
      <div className="sort-controls">
        <ArrowUpDown size={14} />
        {SORT_OPTIONS.map((option) => (
          <button
            key={option.key}
            className={`sort-btn ${sortKey === option.key ? "sort-active" : ""}`}
            onClick={() => onSort(option.key)}
          >
            {option.label}
            {sortKey === option.key ? (sortAsc ? " ↑" : " ↓") : ""}
          </button>
        ))}
      </div>
      <div className="view-toggle" aria-label="Player view">
        <button
          type="button"
          className={viewMode === "cards" ? "active" : ""}
          onClick={() => setViewMode("cards")}
          aria-label="Card view"
          title="Card view"
        >
          <Grid2X2 size={15} />
        </button>
        <button
          type="button"
          className={viewMode === "table" ? "active" : ""}
          onClick={() => setViewMode("table")}
          aria-label="Table view"
          title="Table view"
        >
          <Table2 size={15} />
        </button>
      </div>
      <span className="results-count">{resultCount} players available</span>
    </div>
  );
}
