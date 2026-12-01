import { useNavigate, Link } from 'react-router-dom';
import {
  Search,
  MapPin,
  BriefcaseBusiness,
  Sparkles,
  Check,
  Layers3,
  Code2,
  Sprout,
} from 'lucide-react';
export default function HeroSection() {
  const navigate = useNavigate();
  return (
    <section className="hero-section">
      <div className="site-container hero-layout">
        <div className="hero-copy">
          <p className="eyebrow">
            <span className="tiny-sun" aria-hidden="true">
              ✳
            </span>{' '}
            YOUR NEXT CHAPTER STARTS HERE
          </p>
          <h1>
            Good work.
            <br />
            Great <em>possibilities.</em>
          </h1>
          <p className="hero-description">
            Find a role that feels like you.
            <br className="desktop-break" /> Connect with companies ready for what you bring.
          </p>
          <form
            className="hero-search"
            onSubmit={(event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              const params = new URLSearchParams();
              for (const key of ['keyword', 'location'])
                if (String(data.get(key) || '').trim()) params.set(key, data.get(key));
              navigate(`/jobs?${params}`);
            }}
          >
            <label>
              <Search size={20} aria-hidden="true" />
              <span className="sr-only">Search jobs</span>
              <input name="keyword" placeholder="Job title or keyword" maxLength={100} />
            </label>
            <label className="hero-location">
              <MapPin size={19} aria-hidden="true" />
              <span className="sr-only">Location</span>
              <input name="location" placeholder="City or remote" maxLength={100} />
            </label>
            <button type="submit" className="button-link">
              Find my next
            </button>
          </form>
          <div className="popular-searches">
            <span>Popular searches</span>
            {['Frontend', 'Design', 'Remote'].map((value, index) => (
              <Link
                key={value}
                to={`/jobs?${new URLSearchParams({ [index === 2 ? 'location' : 'category']: value })}`}
              >
                {value}
              </Link>
            ))}
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <span className="art-star art-star-one">✳</span>
          <span className="art-star art-star-two">✳</span>
          <div className="opportunity-window">
            <div className="window-top">
              <span />
              <span />
              <span />
              <small>A little ambition. A big next step.</small>
            </div>
            <div className="window-content">
              <span className="art-eyebrow">MADE FOR YOUR NEXT MOVE</span>
              <div className="art-headline">
                Find your
                <br />
                <span>kind of work.</span>
              </div>
              <div className="art-icon-grid">
                <span>
                  <Code2 size={29} />
                </span>
                <span>
                  <Layers3 size={29} />
                </span>
                <span>
                  <BriefcaseBusiness size={29} />
                </span>
              </div>
              <div className="art-path">
                <span />
                <span />
                <span />
              </div>
              <div className="art-bottom">
                <Sprout size={28} />
                <span>
                  Room to grow.
                  <br />
                  <strong>Space to be you.</strong>
                </span>
              </div>
            </div>
          </div>
          <div className="floating-note note-top">
            <span className="note-icon">
              <Sparkles size={19} />
            </span>
            <div>
              Your next big thing<small>Starts with one small step</small>
            </div>
          </div>
          <div className="floating-note note-bottom">
            <span className="note-check">
              <Check size={19} />
            </span>
            <div>
              New chapter unlocked<small>More possibility. Less guesswork.</small>
            </div>
          </div>
          <span className="art-caption">THE FUTURE LOOKS LIKE YOU.</span>
        </div>
      </div>
      <div className="site-container hero-bottom">
        <span>For the curious. The builders. The next generation.</span>
        <div>
          <span>
            <Code2 size={17} /> Technology
          </span>
          <span>
            <Layers3 size={17} /> Design
          </span>
          <span>
            <BriefcaseBusiness size={17} /> Business
          </span>
        </div>
      </div>
    </section>
  );
}
