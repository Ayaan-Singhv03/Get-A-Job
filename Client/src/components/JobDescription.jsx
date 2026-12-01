import { createElement } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  MapPin,
  BriefcaseBusiness,
  CalendarDays,
  Users,
  Banknote,
  Sprout,
  CheckCircle2,
} from 'lucide-react';
import { toast } from 'sonner';
import { errorMessage, useJobQuery, useApplyMutation } from '@/services/api';
import Navbar from './shared/Navbar';
import Footer from './shared/Footer';
import QueryState from './QueryState';
import { Button } from './ui/button';
export default function JobDescription() {
  const { id } = useParams();
  const query = useJobQuery(id);
  const [apply, { isLoading }] = useApplyMutation();
  const user = useSelector((state) => state.auth.user);
  const job = query.currentData?.job;
  async function submit() {
    try {
      await apply(id).unwrap();
      toast.success('Application submitted');
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }
  const applicationAction =
    job &&
    (!user ? (
      <Link className="button-link" to="/login" state={{ from: `/description/${id}` }}>
        Sign in to apply
      </Link>
    ) : (
      user.role === 'student' && (
        <Button className="apply-button" disabled={isLoading || job.hasApplied} onClick={submit}>
          {job.hasApplied ? (
            <>
              <CheckCircle2 size={17} />
              {`Applied (${job.applicationStatus})`}
            </>
          ) : isLoading ? (
            'Applying…'
          ) : (
            'Apply now'
          )}
        </Button>
      )
    ));
  return (
    <>
      <Navbar />
      <main className="site-container detail-page">
        <Link className="breadcrumb" to="/jobs">
          All opportunities
        </Link>
        <QueryState query={query}>
          {job && (
            <>
              <header className="detail-heading">
                <div className="detail-company">
                  <span className="company-monogram large">
                    {job.company?.logo ? (
                      <img src={job.company.logo} alt={`${job.company.companyName} logo`} />
                    ) : (
                      job.company?.companyName?.slice(0, 1) || 'G'
                    )}
                  </span>
                  <div>
                    <p className="eyebrow">{job.company?.companyName}</p>
                    <h1>{job.title}</h1>
                    <div className="job-meta">
                      <span>
                        <MapPin size={16} />
                        {job.location}
                      </span>
                      <span>
                        <BriefcaseBusiness size={16} />
                        {job.jobType}
                      </span>
                    </div>
                  </div>
                </div>
                <div>{applicationAction}</div>
              </header>
              <div className="detail-layout">
                <article className="surface detail-content">
                  <p className="eyebrow">YOUR NEXT CHAPTER</p>
                  <h2>A little about the role</h2>
                  <p className="detail-description">{job.description}</p>
                  <h2>What you’ll bring</h2>
                  <ul className="requirements-list">
                    {job.requirements.map((item) => (
                      <li key={item}>
                        <CheckCircle2 size={18} />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  {job.company?.description && (
                    <>
                      <h2>Meet {job.company.companyName}</h2>
                      <p className="detail-description">{job.company.description}</p>
                    </>
                  )}
                </article>
                <aside className="detail-sidebar">
                  <section className="surface job-overview">
                    <h2>The details, at a glance.</h2>
                    <dl>
                      {[
                        [Banknote, 'Salary', `₹${job.salary} LPA`],
                        [BriefcaseBusiness, 'Experience', `${job.experienceLevel} years`],
                        [Users, 'Open positions', job.position],
                        [Users, 'Applications', job.applicationCount],
                        [
                          CalendarDays,
                          'Posted',
                          new Date(job.createdAt).toLocaleDateString(undefined, {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          }),
                        ],
                      ].map(([Icon, label, value]) => (
                        <div key={label}>
                          <span>{createElement(Icon, { size: 18 })}</span>
                          <div>
                            <dt>{label}</dt>
                            <dd>{value}</dd>
                          </div>
                        </div>
                      ))}
                    </dl>
                  </section>
                  <div className="detail-encouragement">
                    <Sprout size={32} strokeWidth={1.3} />
                    <h3>
                      You don’t have to have
                      <br />
                      it all figured out.
                    </h3>
                    <p>The right next step is a good place to start.</p>
                  </div>
                </aside>
              </div>
            </>
          )}
        </QueryState>
      </main>
      <Footer />
    </>
  );
}
