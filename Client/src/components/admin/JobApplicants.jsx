import PageHeading from '../design/PageHeading';
import Footer from '../shared/Footer';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useApplicantsQuery, useUpdateStatusMutation, apiUrl, errorMessage } from '@/services/api';
import Navbar from '../shared/Navbar';
import QueryState from '../QueryState';
import Pagination from '../Pagination';
import { toast } from 'sonner';
import { APPLICATION_STATUSES, statusLabel } from '@/lib/constants';
export default function JobApplicants() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const query = useApplicantsQuery({ id, page: params.get('page') || 1 });
  const [update, { isLoading }] = useUpdateStatusMutation();
  async function change(applicationId, status) {
    try {
      await update({ id: applicationId, status }).unwrap();
      toast.success('Application status updated');
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }
  return (
    <>
      <Navbar />
      <main className="site-container workspace-page">
        <Link to="/admin/jobs" className="breadcrumb">
          Back to jobs
        </Link>
        <PageHeading
          eyebrow="THE PEOPLE BEHIND THE APPLICATIONS"
          title={
            query.currentData?.job.title
              ? `Applicants for ${query.currentData.job.title}`
              : 'Meet your next teammate.'
          }
          description="Every application is a new possibility. Find the people who feel right for your team."
        />
        <section className="surface workspace-table">
          <QueryState query={query}>
            {!query.data?.job.applications.length ? (
              <p>No applications yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <caption className="sr-only">Job applications</caption>
                  <thead>
                    <tr>
                      {['Applicant', 'Email', 'Phone', 'Resume', 'Status'].map((label) => (
                        <th className="p-3" key={label}>
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {query.data.job.applications.map((item) => (
                      <tr key={item._id} className="border-t">
                        <td className="p-3">{item.applicant?.fullname || 'Unavailable'}</td>
                        <td className="p-3">{item.applicant?.email}</td>
                        <td className="p-3">{item.applicant?.phoneNumber}</td>
                        <td className="p-3">
                          {item.applicant?.profile.resumeOriginalName ? (
                            <a
                              className="underline"
                              target="_blank"
                              rel="noreferrer"
                              href={apiUrl(`/application/${item._id}/resume`)}
                            >
                              Download resume
                            </a>
                          ) : (
                            'Not uploaded'
                          )}
                        </td>
                        <td className="p-3">
                          <label className="sr-only" htmlFor={`status-${item._id}`}>
                            Status for {item.applicant?.fullname}
                          </label>
                          <select
                            id={`status-${item._id}`}
                            className="border rounded p-2 capitalize"
                            value={item.status}
                            disabled={isLoading}
                            onChange={(event) => change(item._id, event.target.value)}
                          >
                            {APPLICATION_STATUSES.map((status) => (
                              <option key={status} value={status}>
                                {statusLabel(status)}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <Pagination
              pagination={query.data?.pagination}
              onPage={(page) => setParams({ page })}
            />
          </QueryState>
        </section>
      </main>
      <Footer />
    </>
  );
}
