import { Link, useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, Sprout } from 'lucide-react';
import { useJobsQuery } from '@/services/api';
import Navbar from './shared/Navbar';
import Footer from './shared/Footer';
import Job from './Job';
import FilterCard from './FilterCard';
import Pagination from './Pagination';
import QueryState from './QueryState';
import EmptyState from './design/EmptyState';
import { Button } from './ui/button';
export default function Jobs() {
  const [params, setParams] = useSearchParams();
  const filters = Object.fromEntries(
    [...params].filter(([key]) =>
      ['keyword', 'location', 'category', 'minSalary', 'maxSalary', 'page'].includes(key),
    ),
  );
  const query = useJobsQuery(filters);
  function submit(event) {
    event.preventDefault();
    const next = new URLSearchParams();
    for (const [key, value] of new FormData(event.currentTarget))
      if (String(value).trim()) next.set(key, value);
    setParams(next);
  }
  return (
    <>
      <Navbar />
      <main>
        <section className="browse-intro">
          <div className="site-container browse-intro-inner">
            <div>
              <p className="eyebrow">GOOD THINGS ARE AHEAD</p>
              <h1>
                Find a job that
                <br className="mobile-break" /> <em>feels like you.</em>
              </h1>
              <p>Your skills. Your ambitions. Your next chapter.</p>
            </div>
            <span className="browse-flower" aria-hidden="true">
              ✳
            </span>
          </div>
        </section>
        <div className="site-container browse-body">
          <form key={params.toString()} onSubmit={submit} className="browse-layout">
            <div className="filter-column">
              <FilterCard params={params} onChange={setParams} />
              <div className="filter-tip">
                <Sprout size={28} strokeWidth={1.4} />
                <h3>
                  Make a good
                  <br />
                  first impression.
                </h3>
                <p>Your next opportunity starts with a profile that feels like you.</p>
                <Link className="text-link" to="/profile">
                  Build your profile
                </Link>
              </div>
            </div>
            <section className="results-column">
              <div className="results-search">
                <label htmlFor="job-keyword" className="sr-only">
                  Keyword
                </label>
                <Search size={21} aria-hidden="true" />
                <input
                  id="job-keyword"
                  name="keyword"
                  defaultValue={params.get('keyword') || ''}
                  maxLength={100}
                  placeholder="Job title, keyword, or your next big thing"
                />
                <Button type="submit">Search jobs</Button>
              </div>
              <div className="results-heading">
                <h2>
                  All opportunities <span>{query.data?.pagination.total ?? '…'}</span>
                </h2>
                <span>
                  <SlidersHorizontal size={15} /> Curated by your filters
                </span>
              </div>
              <QueryState query={query}>
                {query.data?.jobs.length ? (
                  <div className="results-grid">
                    {query.data.jobs.map((job) => (
                      <Job key={job._id} job={job} />
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    title="A little change could open a door."
                    description="No matching jobs. Try adjusting your filters."
                  />
                )}
              </QueryState>
            </section>
          </form>
          <Pagination
            pagination={query.data?.pagination}
            onPage={(page) => setParams({ ...filters, page })}
          />
        </div>
      </main>
      <Footer />
    </>
  );
}
