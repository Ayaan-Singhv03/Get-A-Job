import PageHeading from '../design/PageHeading';
import Footer from '../shared/Footer';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCompaniesQuery, usePostJobMutation, errorMessage } from '@/services/api';
import Navbar from '../shared/Navbar';
import QueryState from '../QueryState';
import Pagination from '../Pagination';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { JOB_TYPES } from '@/lib/constants';
export default function PostJob() {
  const [companyPage, setCompanyPage] = useState(1);
  const [companyId, setCompanyId] = useState('');
  const [selectedCompany, setSelectedCompany] = useState(null);
  const query = useCompaniesQuery({ page: companyPage });
  const [post, { isLoading, error }] = usePostJobMutation();
  const navigate = useNavigate();
  async function submit(event) {
    event.preventDefault();
    const body = { ...Object.fromEntries(new FormData(event.currentTarget)), companyId };
    try {
      await post(body).unwrap();
      navigate('/admin/jobs');
    } catch {
      /* Render error. */
    }
  }
  const companies = query.currentData?.companies || [];
  const options =
    selectedCompany && !companies.some((company) => company._id === selectedCompany._id)
      ? [selectedCompany, ...companies]
      : companies;
  return (
    <>
      <Navbar />
      <main className="site-container form-page">
        <PageHeading
          eyebrow="YOUR NEXT GREAT HIRE STARTS HERE"
          title="Make room for someone great."
          description="Give your next teammate a clear picture of the opportunity ahead."
        />
        <section className="surface form-panel">
          <QueryState query={query}>
            {query.data?.pagination.total === 0 ? (
              <p>
                <Link className="underline" to="/admin/companies/create">
                  Register a company first
                </Link>
              </p>
            ) : (
              <>
                <form onSubmit={submit} className="grid sm:grid-cols-2 gap-4">
                  <label className="block">
                    Title
                    <Input name="title" required maxLength={200} />
                  </label>
                  <label className="block">
                    Location
                    <Input name="location" required maxLength={200} />
                  </label>
                  <label className="block sm:col-span-2">
                    Description
                    <textarea
                      className="border rounded w-full p-2"
                      name="description"
                      required
                      maxLength={10000}
                      rows={4}
                    />
                  </label>
                  <label className="block sm:col-span-2">
                    Requirements (comma separated)
                    <Input name="requirements" required maxLength={5000} />
                  </label>
                  <label className="block">
                    Salary (LPA)
                    <Input type="number" name="salary" min="0" max="1000000" step="0.1" required />
                  </label>
                  <label className="block">
                    Experience (years)
                    <Input type="number" name="experience" min="0" max="60" step="0.5" required />
                  </label>
                  <label className="block">
                    Open positions
                    <Input type="number" name="position" min="1" max="10000" step="1" required />
                  </label>
                  <div>
                    <label htmlFor="job-type">Job type</label>
                    <select
                      id="job-type"
                      className="block w-full border rounded p-2"
                      name="jobType"
                    >
                      {JOB_TYPES.map((type) => (
                        <option key={type}>{type}</option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="job-company">Company</label>
                    <select
                      id="job-company"
                      className="block w-full border rounded p-2"
                      required
                      value={companyId}
                      onChange={(event) => {
                        setCompanyId(event.target.value);
                        setSelectedCompany(
                          options.find((company) => company._id === event.target.value),
                        );
                      }}
                    >
                      <option value="">Select a company</option>
                      {options.map((company) => (
                        <option key={company._id} value={company._id}>
                          {company.companyName}
                        </option>
                      ))}
                    </select>
                  </div>
                  {error && (
                    <p className="sm:col-span-2" role="alert">
                      {errorMessage(error)}
                    </p>
                  )}
                  <Button type="submit" disabled={isLoading || !companyId}>
                    {isLoading ? 'Posting…' : 'Post job'}
                  </Button>
                </form>
                <Pagination pagination={query.data?.pagination} onPage={setCompanyPage} />
              </>
            )}
          </QueryState>
        </section>
      </main>
      <Footer />
    </>
  );
}
