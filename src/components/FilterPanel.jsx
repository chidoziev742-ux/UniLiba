import { X } from 'lucide-react';
import Button from './Button';

function FilterFields({ groups, values, onChange, onClear }) {
  return (
    <div className="filter-body">
      {groups.map((g) => (
        <fieldset key={g.key} className="filter-group">
          <legend>{g.label}</legend>
          <select
            value={values[g.key] || ''}
            onChange={(e) => onChange(g.key, e.target.value)}
            aria-label={`Filter by ${g.label.toLowerCase()}`}
          >
            {g.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </fieldset>
      ))}
      <Button variant="ghost" onClick={onClear}>
        Clear all filters
      </Button>
    </div>
  );
}

/** Desktop sidebar. */
export function FilterSidebar({ groups, values, onChange, onClear }) {
  return (
    <aside className="filter-panel" aria-label="Catalogue filters">
      <FilterFields groups={groups} values={values} onChange={onChange} onClear={onClear} />
    </aside>
  );
}

/** Mobile drawer, controlled by the parent. */
export function MobileFilterDrawer({ groups, values, onChange, onClear, isOpen, onClose }) {
  if (!isOpen) return null;
  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <div className="drawer" role="dialog" aria-modal="true" aria-label="Filters" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <h2>Filters</h2>
          <button className="btn btn-ghost" onClick={onClose} aria-label="Close filters">
            <X size={18} aria-hidden />
          </button>
        </div>
        <FilterFields groups={groups} values={values} onChange={onChange} onClear={onClear} />
      </div>
    </div>
  );
}
