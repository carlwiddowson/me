interface FilterBarProps {
  readonly id: string;
  readonly query: string;
  readonly onQuery: (value: string) => void;
  readonly placeholder: string;
  readonly searchLabel: string;
  readonly options: readonly string[];
  readonly selected: string | null;
  readonly onSelect: (value: string | null) => void;
  readonly filterLabel: string;
  readonly resultCount: number;
  readonly totalCount: number;
  readonly noun: string;
  readonly onClear: () => void;
}

/** Inline search + category chips shared by the Playground and Articles indexes. */
export function FilterBar({
  id,
  query,
  onQuery,
  placeholder,
  searchLabel,
  options,
  selected,
  onSelect,
  filterLabel,
  resultCount,
  totalCount,
  noun,
  onClear,
}: FilterBarProps) {
  const dirty = query.trim().length > 0 || selected !== null;
  const plural = totalCount === 1 ? noun : noun + "s";
  const full =
    String(resultCount).padStart(2, "0") + " of " + String(totalCount).padStart(2, "0") + " " + plural;
  return (
    <div className="filter-bar" role="search" aria-label={searchLabel}>
      <div className="filter-search">
        <label htmlFor={id + "-search"} className="visually-hidden">
          {searchLabel}
        </label>
        <span className="filter-search-icon font-mono" aria-hidden="true">
          ⌕
        </span>
        <input
          id={id + "-search"}
          type="search"
          className="filter-input"
          value={query}
          placeholder={placeholder}
          autoComplete="off"
          onChange={(e) => onQuery(e.target.value)}
        />
      </div>

      <div className="filter-chips" role="group" aria-label={filterLabel}>
        <button
          type="button"
          className={selected === null ? "filter-chip is-active" : "filter-chip"}
          aria-pressed={selected === null}
          onClick={() => onSelect(null)}
        >
          All
        </button>
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            className={selected === opt ? "filter-chip is-active" : "filter-chip"}
            aria-pressed={selected === opt}
            onClick={() => onSelect(selected === opt ? null : opt)}
          >
            {opt}
          </button>
        ))}
      </div>

      <div className="filter-status">
        <span className="font-mono filter-count">
          <span className="filter-count-sizer" aria-hidden="true">{full}</span>
          <span className="filter-count-text" aria-live="polite" aria-atomic="true">
            {dirty ? full : String(totalCount).padStart(2, "0") + " " + plural}
          </span>
        </span>
        <button
          type="button"
          className="filter-clear font-mono"
          disabled={!dirty}
          aria-label="Clear search and filters"
          title={dirty ? "Clear search and filters" : undefined}
          onClick={() => {
            onClear();
            document.getElementById(id + "-search")?.focus({ preventScroll: true });
          }}
        >
          Clear ×
        </button>
      </div>
    </div>
  );
}

export function matchesQuery(query: string, fields: readonly (string | readonly string[])[]): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const hay = fields
    .map((f) => (typeof f === "string" ? f : f.join(" ")))
    .join(" ")
    .toLowerCase();
  return q.split(/\s+/).every((term) => hay.includes(term));
}
