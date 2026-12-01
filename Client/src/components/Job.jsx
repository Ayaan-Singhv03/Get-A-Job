import { Link } from 'react-router-dom';
import { MapPin, BriefcaseBusiness, Clock3 } from 'lucide-react';
export default function Job({ job }) {
  const company = job.company?.companyName || 'Company unavailable';
  const days = Math.max(0, Math.floor((Date.now() - new Date(job.createdAt)) / 86400000));
  return (
    <article className="job-card">
      <div className="job-card-top">
        <span className="company-monogram">
          {job.company?.logo ? (
            <img src={job.company.logo} alt={`${company} logo`} />
          ) : (
            company.slice(0, 1)
          )}
        </span>
        <span className="job-type-pill">{job.jobType}</span>
      </div>
      <p className="job-company">{company}</p>
      <h2>
        <Link to={`/description/${job._id}`}>{job.title}</Link>
      </h2>
      <div className="job-meta">
        <span>
          <MapPin size={15} />
          {job.location}
        </span>
        <span>
          <BriefcaseBusiness size={15} />
          {job.experienceLevel === 0 ? 'Entry level' : `${job.experienceLevel}+ yrs experience`}
        </span>
      </div>
      <p className="job-summary">{job.description}</p>
      {job.requirements?.length > 0 && (
        <div className="skill-tags">
          {job.requirements.slice(0, 3).map((skill) => (
            <span key={skill}>{skill}</span>
          ))}
        </div>
      )}
      <div className="job-card-bottom">
        <div>
          <strong>
            ₹{job.salary} <span>LPA</span>
          </strong>
          <small>
            <Clock3 size={12} />
            {days === 0 ? 'Posted today' : `${days} ${days === 1 ? 'day' : 'days'} ago`}
          </small>
        </div>
        <Link
          className="job-details-link"
          to={`/description/${job._id}`}
          aria-label={`View details for ${job.title}`}
        >
          View details
        </Link>
      </div>
    </article>
  );
}
