import { Link } from 'react-router-dom';
import {
  Sigma, Cpu, Leaf, TrendingUp, Brain, Atom, Landmark, Feather, BookOpen, PenLine,
  FlaskConical, Wrench, Briefcase, Users, HeartPulse,
} from 'lucide-react';
import { categories } from '../services/sampleData';
import { curatedBooks } from '../services/providers/curatedCatalogue';

const icons = {
  Sigma, Cpu, Leaf, TrendingUp, Brain, Atom, Landmark, Feather, BookOpen, PenLine,
  FlaskConical, Wrench, Briefcase, Users, HeartPulse,
};

/** Count of curated full-text textbooks for a subject keyword. */
function curatedCount(subject) {
  return curatedBooks.filter((b) => b.subjects.some((s) => s.toLowerCase().includes(subject))).length;
}

export default function CategoriesPage() {
  const groups = [
    { key: 'academic', title: 'Academic Disciplines', blurb: 'Verified open-access textbooks with full text — from OpenStax (Rice University) and the Open Textbook Library.' },
    { key: 'general', title: 'General Reading', blurb: 'Open-access literature and history from Project Gutenberg and Open Library.' },
  ];

  return (
    <div className="container page">
      <h1 className="page-title">Categories</h1>
      <p className="page-subtitle">
        Browse by discipline. Counts show curated full-text textbooks; Explore adds live results from open-access
        catalogues.
      </p>

      {groups.map(({ key, title, blurb }) => (
        <section key={key} aria-label={title} style={{ marginBottom: 'var(--space-7)' }}>
          <h2 style={{ fontSize: '1.4rem', marginBottom: 'var(--space-2)' }}>{title}</h2>
          <p style={{ color: 'var(--color-text-muted)', marginBottom: 'var(--space-4)' }}>{blurb}</p>
          <div className="category-grid">
            {categories
              .filter((c) => c.type === key)
              .map(({ id, name, icon, subject }) => {
                const Icon = icons[icon];
                const count = curatedCount(subject);
                return (
                  <Link
                    key={id}
                    to={`/explore?subject=${encodeURIComponent(subject)}${key === 'academic' ? '&full=1' : ''}`}
                    className="category-card"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 'var(--space-3)',
                      background: 'var(--color-surface)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-md)',
                      padding: 'var(--space-4)',
                    }}
                  >
                    {Icon && <Icon size={22} style={{ color: 'var(--color-primary)' }} aria-hidden />}
                    <div>
                      <strong style={{ fontSize: '0.95rem' }}>{name}</strong>
                      <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                        {key === 'academic' ? `${count} curated full-text titles` : 'Open-access titles'}
                      </p>
                    </div>
                  </Link>
                );
              })}
          </div>
        </section>
      ))}
    </div>
  );
}
