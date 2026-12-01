import { Link } from 'react-router-dom';
import Brand from '../design/Brand';
export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-container footer-top">
        <div>
          <Brand />
          <p>
            A little ambition.
            <br />A world of possibility.
          </p>
        </div>
        <div className="footer-links">
          <div>
            <span>Find your next</span>
            <Link to="/jobs">Explore jobs</Link>
            <Link to="/signup">Create a profile</Link>
          </div>
          <div>
            <span>Build your team</span>
            <Link to="/signup">Join as a recruiter</Link>
            <Link to="/login">Your workspace</Link>
          </div>
        </div>
        <div className="footer-note">
          <span className="footer-flower" aria-hidden="true">
            ✳
          </span>
          <p>
            Good work starts
            <br />
            with a connection.
          </p>
        </div>
      </div>
      <div className="site-container footer-bottom">
        <p>© {new Date().getFullYear()} Get a Job. Your next chapter awaits.</p>
        <span>Made for people, and possibilities.</span>
      </div>
    </footer>
  );
}
