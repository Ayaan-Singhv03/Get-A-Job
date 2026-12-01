import { Link } from 'react-router-dom';
export default function Brand({ light = false }) {
  return (
    <Link to="/" className={`brand ${light ? 'brand-light' : ''}`} aria-label="Get a Job home">
      <span className="brand-symbol" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </span>
      <span>
        getajob<span className="brand-period">.</span>
      </span>
    </Link>
  );
}
