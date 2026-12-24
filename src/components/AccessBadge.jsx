const LABELS = {
  full: { text: 'Full book', title: 'Complete book, freely readable' },
  preview: { text: 'Preview / lend', title: 'Only a preview or limited loan is available' },
  external: { text: 'External reading', title: 'Readable on the provider site' },
  metadata: { text: 'Metadata only', title: 'Catalogue information only — no full text linked' },
};

export default function AccessBadge({ level, internal }) {
  const info = LABELS[level] || LABELS.metadata;
  return (
    <span
      className={`access-badge access-${level}`}
      title={internal ? `${info.title} — readable inside UniLiba` : info.title}
      aria-label={`Availability: ${info.text}${internal ? ', readable in UniLiba' : ''}`}
    >
      {internal ? 'Readable in UniLiba' : info.text}
    </span>
  );
}
