import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookMarked } from 'lucide-react';
import SearchBar from '../components/SearchBar';
import BookCatalogue from '../components/BookCatalogue';
import { useCatalogue } from '../hooks/useCatalogue';
import { getFeaturedTextbooks } from '../services/catalogueService';
import { categories } from '../services/sampleData';
import { Sigma, Cpu, Leaf, TrendingUp, Brain, Atom, Landmark, Feather, BookOpen, PenLine, FlaskConical, Wrench, Briefcase, Users, HeartPulse } from 'lucide-react';

const icons = { Sigma, Cpu, Leaf, TrendingUp, Brain, Atom, Landmark, Feather, BookOpen, PenLine, FlaskConical, Wrench, Briefcase, Users, HeartPulse };

export default function HomePage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  // Featured textbooks come straight from the local curated catalogue —
  // instant, no network, so they render even without internet.
  const featuredBooks = getFeaturedTextbooks(8);
  const literature = useCatalogue({ subject: 'literature' });

  return (
    <div className="container">
      {/* Hero */}
      <section style={{ textAlign: 'center', padding: 'var(--space-8) 0 var(--space-7)' }}>
        <p
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 'var(--space-2)',
            color: 'var(--color-accent)',
            fontWeight: 600,
            fontSize: '0.9rem',
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            marginBottom: 'var(--space-4)',
          }}
        >
          <BookMarked size={18} aria-hidden /> UniLiba Digital Library
        </p>
        <h1 style={{ fontSize: 'clamp(2.2rem, 5vw, 3.6rem)', maxWidth: '18ch', margin: '0 auto var(--space-5)' }}>
          A world of knowledge. One library.
        </h1>
        <SearchBar
          className="container"
          value={query}
          onChange={setQuery}
          onSubmit={() => navigate(`/search?q=${encodeURIComponent(query)}`)}
        />
        <p style={{ marginTop: 'var(--space-3)', fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
          Searching Project Gutenberg and Open Library — free, open-access catalogues.
        </p>
      </section>

      {/* Academic categories */}
      <section aria-label="Academic categories">
        <div className="section-heading">
          <h2>Academic Categories</h2>
          <a className="see-all" href="/categories">
            All categories →
          </a>
        </div>
        <div className="category-grid">
          {categories.map(({ id, name, icon, subject }) => {
            const Icon = icons[icon];
            return (
              <a
                key={id}
                href={`/explore?subject=${encodeURIComponent(subject)}&full=1`}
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
                <strong style={{ fontSize: '0.95rem' }}>{name}</strong>
              </a>
            );
          })}
        </div>
      </section>

      {/* Featured open-access academic textbooks — prioritized full-text academic books */}
      <section aria-label="Featured open-access textbooks">
        <div className="section-heading">
          <h2>Featured Open Textbooks</h2>
          <a className="see-all" href="/explore">
            Explore all →
          </a>
        </div>
        <BookCatalogue
          items={featuredBooks}
          loading={false}
          loadingMore={false}
          errors={[]}
          hasMore={false}
        />
      </section>

      {/* Popular literature */}
      <section aria-label="Popular literature">
        <div className="section-heading">
          <h2>Popular Literature</h2>
          <a className="see-all" href="/explore?subject=literature">
            More literature →
          </a>
        </div>
        <BookCatalogue
          items={literature.books}
          loading={literature.loading}
          loadingMore={false}
          errors={literature.errors}
          hasMore={false}
          onRetry={literature.retry}
        />
      </section>
    </div>
  );
}
