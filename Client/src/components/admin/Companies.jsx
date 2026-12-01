import { Link, useSearchParams } from 'react-router-dom';
import { Building2, Plus, Search, Sprout } from 'lucide-react';
import { useCompaniesQuery } from '@/services/api';
import Navbar from '../shared/Navbar';
import Footer from '../shared/Footer';
import QueryState from '../QueryState';
import Pagination from '../Pagination';
import PageHeading from '../design/PageHeading';
import EmptyState from '../design/EmptyState';
export default function Companies() {
  const [params, setParams] = useSearchParams();
  const query = useCompaniesQuery({
    page: params.get('page') || 1,
    keyword: params.get('keyword') || '',
  });
  return (
    <>
      <Navbar />
      <main className="site-container workspace-page">
        <PageHeading
          eyebrow="YOUR COMPANY CORNER"
          title="A place to grow together."
          description="Give great people a glimpse of what you’re building."
          action={
            <Link className="button-link" to="/admin/companies/create">
              <Plus size={16} />
              New company
            </Link>
          }
        />
        <div className="form-note">
          <Sprout size={24} />
          <p>
            A good company profile tells your story. Add the details that help your next teammate
            picture themselves there.
          </p>
        </div>
        <section className="surface workspace-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">THE PEOPLE BEHIND THE POSSIBILITY</p>
              <h2>Your companies</h2>
            </div>
            <span className="soft-pill">{query.data?.pagination.total ?? '…'} registered</span>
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
              aria-label="Filter companies"
              name="keyword"
              placeholder="Find a company"
              defaultValue={params.get('keyword') || ''}
              maxLength={100}
            />
            <button type="submit">Search</button>
          </form>
          <QueryState query={query}>
            {!query.data?.companies.length ? (
              <EmptyState
                title="Big ideas need a home."
                description="No companies found. Register your first company to post jobs."
              >
                <Link className="text-link" to="/admin/companies/create">
                  <Building2 size={16} />
                  Register your company
                </Link>
              </EmptyState>
            ) : (
              <ul>
                {query.data.companies.map((company) => (
                  <li className="workspace-row" key={company._id}>
                    <span className="company-monogram">
                      {company.logo ? (
                        <img src={company.logo} alt={`${company.companyName} logo`} />
                      ) : (
                        company.companyName.slice(0, 1)
                      )}
                    </span>
                    <div className="workspace-row-copy">
                      <h2>{company.companyName}</h2>
                      <p>{company.location || 'Add a location to your profile'}</p>
                    </div>
                    <Link className="text-link" to={`/admin/companies/${company._id}`}>
                      Edit {company.companyName}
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
