import { Link } from 'react-router-dom';
import { Sprout, Plus } from 'lucide-react';
import { useJobsQuery } from '@/services/api';
import Job from './Job';
import QueryState from './QueryState';
import EmptyState from './design/EmptyState';
export default function LatestJobs() {
  const query = useJobsQuery({ limit: 6 });
  return (
    <section className="latest-section">
      <div className="site-container">
        <div className="section-heading">
          <div>
            <p className="eyebrow">FRESH POSSIBILITIES</p>
            <h2>Your next move could be here.</h2>
          </div>
          <Link to="/jobs" className="text-link">
            View all jobs
          </Link>
        </div>
        <QueryState query={query}>
          {query.data?.jobs.length ? (
            <div className="latest-grid">
              {query.data.jobs.map((job) => (
                <Job key={job._id} job={job} />
              ))}
              {query.data.jobs.length < 3 && (
                <div className="growth-card">
                  <Sprout size={44} strokeWidth={1.3} />
                  <p>BIG THINGS START SMALL</p>
                  <h3>
                    A little curiosity.
                    <br />A whole new direction.
                  </h3>
                  <Link to="/signup" className="button-link button-light">
                    Make your next move
                  </Link>
                  <span className="growth-decoration" aria-hidden="true">
                    ✳
                  </span>
                </div>
              )}
            </div>
          ) : (
            <EmptyState
              title="Something good is on its way."
              description="New opportunities will appear here as recruiters post them."
            >
              <Link to="/signup" className="text-link">
                <Plus size={16} /> Create your profile
              </Link>
            </EmptyState>
          )}
        </QueryState>
      </div>
    </section>
  );
}
