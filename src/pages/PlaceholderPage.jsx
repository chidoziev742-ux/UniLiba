import EmptyState from '../components/EmptyState';

export default function PlaceholderPage({ title, description }) {
  return (
    <div className="container page">
      <h1 className="page-title">{title}</h1>
      <EmptyState title="Nothing here" description={description} />
    </div>
  );
}
