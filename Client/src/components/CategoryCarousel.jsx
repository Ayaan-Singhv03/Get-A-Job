import { createElement } from 'react';
import { Link } from 'react-router-dom';
import { Code2, Database, Palette, Layers3, Terminal, LineChart } from 'lucide-react';
const categories = [
  ['Frontend Developer', 'Frontend', Code2, 'peach'],
  ['Backend Developer', 'Backend', Terminal, 'lilac'],
  ['Data', 'Data & analytics', LineChart, 'yellow'],
  ['Full Stack Developer', 'Full stack', Layers3, 'mint'],
  ['DevOps Engineer', 'Cloud & DevOps', Database, 'blue'],
  ['Designer', 'Design & creative', Palette, 'rose'],
];
export default function CategoryCarousel() {
  return (
    <section className="site-container category-section">
      <div className="section-heading">
        <div>
          <p className="eyebrow">A WORLD OF WAYS TO WORK</p>
          <h2>Find your kind of thing.</h2>
        </div>
        <Link to="/jobs" className="text-link">
          Explore all opportunities
        </Link>
      </div>
      <nav aria-label="Job categories" className="category-grid">
        {categories.map(([category, label, Icon, color]) => (
          <Link
            key={category}
            to={`/jobs?${new URLSearchParams({ category })}`}
            className="category-card"
          >
            <span className={`category-icon ${color}`}>
              {createElement(Icon, { size: 23, strokeWidth: 1.6 })}
            </span>
            <span>{label}</span>
            <small>Explore roles</small>
          </Link>
        ))}
      </nav>
    </section>
  );
}
