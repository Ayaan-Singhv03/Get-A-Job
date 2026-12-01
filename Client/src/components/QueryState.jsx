import { RefreshCw, Search } from 'lucide-react';
import { errorMessage } from '@/services/api';
export default function QueryState({ query, children }) {
  if (query.isLoading || query.isFetching)
    return (
      <div role="status" className="loading-state">
        <div className="loading-icon">
          <Search size={21} />
        </div>
        <p>Finding the possibilities…</p>
        <div className="skeleton-row" />
        <div className="skeleton-row short" />
      </div>
    );
  if (query.error)
    return (
      <div role="alert" className="error-state">
        <p>{errorMessage(query.error)}</p>
        <button className="text-link" onClick={query.refetch}>
          <RefreshCw size={15} />
          Try again
        </button>
      </div>
    );
  return children;
}
