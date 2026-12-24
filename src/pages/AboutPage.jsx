const APP_VERSION = '1.0.0';

export default function AboutPage() {
  return (
    <div className="container page">
      <h1 className="page-title">About UniLiba</h1>
      <p className="page-subtitle">A digital academic library for students — textbooks and literature in one calm, readable place.</p>

      <section style={{ maxWidth: '70ch', display: 'grid', gap: 'var(--space-5)' }}>
        <div>
          <h2 style={{ fontSize: '1.3rem', marginBottom: 'var(--space-2)' }}>Our mission</h2>
          <p>
            UniLiba exists to make educational resources more accessible to students. We bring digital textbooks and
            quality literature together in a single, easy-to-navigate library, with a focus on a comfortable reading
            experience: clear navigation, thoughtful typography and fast access to the material you actually need.
          </p>
        </div>

        <div>
          <h2 style={{ fontSize: '1.3rem', marginBottom: 'var(--space-2)' }}>What you can do</h2>
          <ul style={{ paddingLeft: '1.2rem', display: 'grid', gap: 'var(--space-2)', lineHeight: 1.5 }}>
            <li>Browse and search digital textbooks and literature across a range of subject categories.</li>
            <li>Read directly in the app with a built-in reader that adapts to your device.</li>
            <li>Download books for offline reading and keep a personal library of saved titles.</li>
            <li>Track your reading progress and pick up exactly where you left off.</li>
            <li>Customize the reading experience — themes, font size and line spacing.</li>
          </ul>
        </div>

        <div>
          <h2 style={{ fontSize: '1.3rem', marginBottom: 'var(--space-2)' }}>Open-access content</h2>
          <p>
            UniLiba aggregates openly licensed and public-domain works from established open-access initiatives such
            as Project Gutenberg, Open Library and university open-courseware repositories. Each book credits its
            original source, and the details page shows where the content comes from so you can verify and cite it
            properly.
          </p>
        </div>

        <div>
          <h2 style={{ fontSize: '1.3rem', marginBottom: 'var(--space-2)' }}>Privacy</h2>
          <p>
            UniLiba has no accounts and collects no personal data. Your reading preferences, downloaded books and
            library records are stored only on your own device using browser local storage — nothing is sent to a
            server. Clearing local data in Settings removes everything permanently.
          </p>
        </div>

        <div>
          <h2 style={{ fontSize: '1.3rem', marginBottom: 'var(--space-2)' }}>Version</h2>
          <p>
            UniLiba {APP_VERSION}
          </p>
        </div>
      </section>
    </div>
  );
}
