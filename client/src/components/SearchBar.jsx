import { ALLOWED_STATUSES } from "../validation.js";

export default function SearchBar({
  filters,
  documentTypes,
  onChange,
  onClear,
}) {
  return (
    <search>
      <form
        className="search-bar"
        onSubmit={(e) => e.preventDefault()}
        aria-label="Search and filter document requests"
      >
        <div className="search-field">
          <label htmlFor="search-q">Search resident, type, purpose, or remarks</label>
          <input
            id="search-q"
            name="q"
            type="search"
            value={filters.q}
            onChange={(e) => onChange({ ...filters, q: e.target.value })}
            placeholder="e.g. Maria, employment, clearance..."
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
          />
        </div>

        <div className="search-field">
          <label htmlFor="filter-status">Status</label>
          <select
            id="filter-status"
            name="status"
            value={filters.status}
            onChange={(e) => onChange({ ...filters, status: e.target.value })}
          >
            <option value="">All statuses</option>
            {ALLOWED_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </option>
            ))}
          </select>
        </div>

        <div className="search-field">
          <label htmlFor="filter-doc-type">Document Type</label>
          <select
            id="filter-doc-type"
            name="document_type_id"
            value={filters.document_type_id}
            onChange={(e) =>
              onChange({ ...filters, document_type_id: e.target.value })
            }
          >
            <option value="">All document types</option>
            {documentTypes.map((dt) => (
              <option key={dt.id} value={String(dt.id)}>
                {dt.type_name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          className="btn"
          onClick={onClear}
          disabled={!filters.q && !filters.status && !filters.document_type_id}
        >
          Clear
        </button>
      </form>
    </search>
  );
}
