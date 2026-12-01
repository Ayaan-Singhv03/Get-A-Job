import { createElement } from 'react';
import { useSelector } from 'react-redux';
import { Navigate, Link } from 'react-router-dom';
import { Search, UserRound, BriefcaseBusiness, Sprout } from 'lucide-react';
import Navbar from './shared/Navbar';
import Footer from './shared/Footer';
import HeroSection from './HeroSection';
import CategoryCarousel from './CategoryCarousel';
import LatestJobs from './LatestJobs';
export default function Home() {
  const user = useSelector((state) => state.auth.user);
  if (user?.role === 'recruiter') return <Navigate to="/admin/jobs" replace />;
  return (
    <>
      <Navbar />
      <main>
        <HeroSection />
        <CategoryCarousel />
        <LatestJobs />
        <section className="site-container how-section">
          <div className="how-intro">
            <p className="eyebrow">LESS FRICTION. MORE FORWARD.</p>
            <h2>
              A fresh start,
              <br />
              <em>without the fuss.</em>
            </h2>
            <p>From a little “what if” to your next big thing. We keep the journey simple.</p>
          </div>
          <div className="how-steps">
            {[
              [
                UserRound,
                'A little about you',
                'Bring your skills, your experience, and what makes you, you.',
              ],
              [Search, 'Find your fit', 'Explore opportunities that match where you want to go.'],
              [
                BriefcaseBusiness,
                'Make your move',
                'Apply, track your progress, and turn possibility into a plan.',
              ],
            ].map(([Icon, title, copy]) => (
              <div className="how-step" key={title}>
                <span>{createElement(Icon, { size: 23, strokeWidth: 1.5 })}</span>
                <div>
                  <h3>{title}</h3>
                  <p>{copy}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
        <section className="site-container">
          <div className="recruiter-banner">
            <div>
              <p className="eyebrow">GOOD TEAMS START WITH GOOD PEOPLE</p>
              <h2>
                Building something?
                <br />
                Find your <em>someone.</em>
              </h2>
              <p>Your next great teammate is looking for their next chapter, too.</p>
              <Link to="/signup" className="button-link button-lime">
                Start hiring
              </Link>
            </div>
            <Sprout size={160} strokeWidth={0.75} aria-hidden="true" />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
