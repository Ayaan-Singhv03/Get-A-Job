import { useSearchParams, Link } from 'react-router-dom';
import { useAppliedJobsQuery } from '@/services/api';
import QueryState from './QueryState';
import Pagination from './Pagination';
import EmptyState from './design/EmptyState';
import { statusLabel } from '@/lib/constants';
export default function AppliedJobTable() {
  const [params, setParams] = useSearchParams();
  const query = useAppliedJobsQuery({ page: params.get('page') || 1 });
  return (
    <QueryState query={query}>
      {query.data?.application.length ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <caption className="sr-only">Your applications</caption>
            <thead>
              <tr>
                {['Job', 'Company', 'Applied', 'Status'].map((label) => (
                  <th key={label} className="p-3">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {query.data.application.map((item) => (
                <tr key={item._id} className="border-t">
                  <td className="p-3">
                    {item.job ? (
                      <Link className="underline" to={`/description/${item.job._id}`}>
                        {item.job.title}
                      </Link>
                    ) : (
                      'Job no longer available'
                    )}
                  </td>
                  <td className="p-3">{item.job?.company?.companyName || 'Unavailable'}</td>
                  <td className="p-3">{new Date(item.createdAt).toLocaleDateString()}</td>
                  <td className="p-3">
                    <span className={`status-badge status-${item.status}`}>
                      {statusLabel(item.status)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          title="Your next chapter is still unwritten."
          description="You have not applied to any jobs yet."
        >
          <Link to="/jobs" className="text-link">
            Find your first opportunity
          </Link>
        </EmptyState>
      )}
      <Pagination pagination={query.data?.pagination} onPage={(page) => setParams({ page })} />
    </QueryState>
  );
}
