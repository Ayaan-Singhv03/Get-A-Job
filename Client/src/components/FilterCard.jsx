import { SlidersHorizontal } from 'lucide-react';
export default function FilterCard({ params, onChange }) {
  return (
    <aside className="filter-card">
      <div className="filter-card-heading">
        <h2>
          <SlidersHorizontal size={17} /> Your preferences
        </h2>
        <span className="filter-count">
          {
            ['location', 'category', 'minSalary', 'maxSalary'].filter((key) => params.get(key))
              .length
          }
        </span>
      </div>
      <div className="filter-fields">
        {[
          ['location', 'Location', 'text', 'Anywhere works'],
          ['category', 'Role or category', 'text', 'Your kind of work'],
          ['minSalary', 'Minimum salary (LPA)', 'number', 'From'],
          ['maxSalary', 'Maximum salary (LPA)', 'number', 'Up to'],
        ].map(([name, label, type, placeholder]) => (
          <label key={name}>
            {label}
            <input
              type={type}
              min={type === 'number' ? 0 : undefined}
              max={type === 'number' ? 1000000 : undefined}
              maxLength={100}
              name={name}
              placeholder={placeholder}
              defaultValue={params.get(name) || ''}
            />
          </label>
        ))}
      </div>
      <button
        className="clear-filters"
        type="button"
        onClick={() => onChange(new URLSearchParams())}
      >
        Clear filters
      </button>
    </aside>
  );
}
