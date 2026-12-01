import { Search } from 'lucide-react';
export default function EmptyState({ title, description, children }) {
  return (
    <div className="empty-state">
      <span className="empty-state-icon">
        <Search size={24} aria-hidden="true" />
      </span>
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {children}
    </div>
  );
}
