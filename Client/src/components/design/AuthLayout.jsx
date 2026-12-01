import { BriefcaseBusiness, Check, Layers3, Sprout } from 'lucide-react';
import Navbar from '../shared/Navbar';
import Brand from './Brand';
export default function AuthLayout({ children, signup = false }) {
  return (
    <>
      <Navbar />
      <main className="auth-layout">
        <aside className="auth-story">
          <Brand light />
          <div className="auth-story-content">
            <span className="auth-illustration" aria-hidden="true">
              <Sprout size={68} strokeWidth={1} />
            </span>
            <p className="eyebrow">A fresh start looks good on you</p>
            <h2>
              Your next chapter
              <br />
              starts <em>right here.</em>
            </h2>
            <p>
              A place for people with ambition.
              <br />
              And companies with something to offer.
            </p>
            <div className="auth-benefits">
              <span>
                <Check size={17} /> Discover work that fits
              </span>
              <span>
                <Check size={17} /> Keep every application in view
              </span>
              <span>
                <Check size={17} /> Make your next move count
              </span>
            </div>
          </div>
          <div className="auth-story-bottom">
            <BriefcaseBusiness size={18} />
            <span>Good people. Better possibilities.</span>
            <Layers3 size={18} />
          </div>
        </aside>
        <section className="auth-form-panel">
          <div className="auth-form-inner">
            <p className="eyebrow">
              {signup ? 'Make room for what’s next' : 'Your next move is waiting'}
            </p>
            {children}
          </div>
          <p className="auth-bottom-note">Thoughtfully built for your working life.</p>
        </section>
      </main>
    </>
  );
}
