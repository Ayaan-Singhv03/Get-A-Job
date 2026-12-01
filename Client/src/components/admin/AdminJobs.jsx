import { createElement } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BriefcaseBusiness, Building2, Plus, Search, Users } from 'lucide-react';
import { useRecruiterJobsQuery, useCompaniesQuery } from '@/services/api';
import Navbar from '../shared/Navbar';
import Footer from '../shared/Footer';
import QueryState from '../QueryState';
import Pagination from '../Pagination';
import PageHeading from '../design/PageHeading';
import EmptyState from '../design/EmptyState';
export default function AdminJobs() {
  const [params, setParams] = useSearchParams();
  const query = useRecruiterJobsQuery({
    page: params.get('page') || 1,
    keyword: params.get('keyword') || '',
  });
  const companies = useCompaniesQuery({ limit: 1 });
  return (
    <>
      <Navbar />
      <main className="site-container workspace-page">
        <PageHeading
          eyebrow="YOUR RECRUITER WORKSPACE"
          title="Great teams start here."
          description="A home for your opportunities, and the people who could bring them to life."
          action={
            <Link className="button-link" to="/admin/jobs/create">
              <Plus size={16} />
              Post a job
            </Link>
          }
        />
        <div className="workspace-summary">
          {[
            [
              BriefcaseBusiness,
              query.data?.pagination.total ?? '—',
              params.get('keyword') ? 'Matching job posts' : 'Published job posts',
            ],
            [Building2, companies.data?.pagination.total ?? '—', 'Your companies'],
            [
              Users,
              query.data?.jobs.reduce((sum, job) => sum + job.position, 0) ?? '—',
              'Positions on this page',
            ],
          ].map(([Icon, value, label]) => (
            <div className="summary-card" key={label}>
              <span>{createElement(Icon, { size: 21 })}</span>
              <div>
                <strong>{value}</strong>
                <p>{label}</p>
              </div>
            </div>
          ))}
        </div>
        <section className="surface workspace-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">ROOM FOR YOUR NEXT GREAT HIRE</p>
              <h2>Your job posts</h2>
            </div>
          </div>
          <form
            className="workspace-toolbar"
            onSubmit={(event) => {
              event.preventDefault();
              setParams({ keyword: new FormData(event.currentTarget).get('keyword') });
            }}
          >
            <Search size={18} />
            <input
              aria-label="Filter jobs"
              name="keyword"
              placeholder="Search your job posts"
              defaultValue={params.get('keyword') || ''}
              maxLength={100}
            />
            <button type="submit">Search</button>
          </form>
          <QueryState query={query}>
            {!query.data?.jobs.length ? (
              <EmptyState
                title="Your next great hire starts with a post."
                description="No jobs found. Post a job to start receiving applications."
              >
                <Link className="text-link" to="/admin/jobs/create">
                  Create an opportunity
                </Link>
              </EmptyState>
            ) : (
              <ul>
                {query.data.jobs.map((job) => (
                  <li className="workspace-row" key={job._id}>
                    <span className="company-monogram">
                      {job.company?.companyName?.slice(0, 1) || 'G'}
                    </span>
                    <div className="workspace-row-copy">
                      <h2>{job.title}</h2>
                      <p>
                        <span>{job.company?.companyName}</span>
                        <span>{job.location}</span>
                        <span>{job.position} open positions</span>
                      </p>
                    </div>
                    <Link className="text-link" to={`/admin/jobs/${job._id}/applicants`}>
                      View applicants for {job.title}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <Pagination
              pagination={query.data?.pagination}
              onPage={(page) => setParams({ keyword: params.get('keyword') || '', page })}
            />
          </QueryState>
        </section>
      </main>
      <Footer />
    </>
  );
}
