import { BookOpen, SearchX } from 'lucide-react';

export default function EmptyState({ icon, title, description }) {
  const Icon = icon || BookOpen;
  return (
    <div className="empty-state">
      <Icon size={40} style={{ color: 'var(--color-accent)' }} aria-hidden />
      <h3>{title}</h3>
      {description && <p>{description}</p>}
    </div>
  );
}

export function SearchEmptyState({ query }) {
  return (
    <EmptyState
      icon={SearchX}
      title="No results found"
      description={query ? `Nothing matches “${query}”. Try different keywords.` : 'Try searching for a book, author or subject.'}
    />
  );
}
