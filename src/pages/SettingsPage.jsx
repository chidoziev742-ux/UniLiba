import { useState } from 'react';
import { Sun, Moon, Monitor, Trash2 } from 'lucide-react';
import { useThemeStore } from '../stores/themeStore';
import { useSettingsStore } from '../stores/settingsStore';
import { useLibraryStore } from '../stores/libraryStore';
import { useTheme } from '../hooks/useTheme';

const themeOptions = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
];

const fontSizeOptions = [
  { value: 'sm', label: 'Small' },
  { value: 'md', label: 'Medium' },
  { value: 'lg', label: 'Large' },
];

const spacingOptions = [
  { value: 'compact', label: 'Compact' },
  { value: 'normal', label: 'Normal' },
  { value: 'wide', label: 'Wide' },
];

function ChoiceGroup({ label, options, value, onChange }) {
  return (
    <div className="settings-group" role="radiogroup" aria-label={label}>
      <h3>{label}</h3>
      <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
        {options.map(({ value: v, label: l, icon: Icon }) => (
          <button
            key={v}
            role="radio"
            aria-checked={value === v}
            onClick={() => onChange(v)}
            className={value === v ? 'btn btn-primary' : 'btn btn-secondary'}
          >
            {Icon && <Icon size={16} aria-hidden />} {l}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);
  const settings = useSettingsStore();
  const library = useLibraryStore();
  useTheme();

  const [confirmed, setConfirmed] = useState(false);

  return (
    <div className="container page">
      <h1 className="page-title">Settings</h1>
      <p className="page-subtitle">All preferences are stored locally on this device.</p>

      <ChoiceGroup label="Appearance" name="theme" options={themeOptions} value={theme} onChange={setTheme} />

      <ChoiceGroup
        label="Reading font"
        name="fontFamily"
        options={[
          { value: 'serif', label: 'Serif (Lora)' },
          { value: 'sans', label: 'Sans (Inter)' },
        ]}
        value={settings.fontFamily}
        onChange={(v) => settings.set({ fontFamily: v })}
      />

      <ChoiceGroup
        label="Reading text size"
        name="fontSize"
        options={fontSizeOptions}
        value={settings.fontSize}
        onChange={(v) => settings.set({ fontSize: v })}
      />

      <ChoiceGroup
        label="Line spacing"
        name="lineSpacing"
        options={spacingOptions}
        value={settings.lineSpacing}
        onChange={(v) => settings.set({ lineSpacing: v })}
      />

      <div className="settings-group">
        <h3>Low-data mode</h3>
        <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
          <input
            type="checkbox"
            checked={settings.lowDataMode}
            onChange={(e) => settings.set({ lowDataMode: e.target.checked })}
          />
          Reduce image loading and prefetching where supported
        </label>
      </div>

      <div className="settings-group">
        <h3>Local storage</h3>
        <p style={{ color: 'var(--color-text-muted)', marginBottom: 'var(--space-3)' }}>
          Saved books, reading progress and history are kept in your browser. Clearing them cannot be undone.
        </p>
        {confirmed ? (
          <p role="status" style={{ color: 'var(--color-accent)' }}>
            Local library data cleared.
          </p>
        ) : (
          <button
            className="btn btn-secondary"
            onClick={() => {
              library.clearAll();
              setConfirmed(true);
            }}
          >
            <Trash2 size={16} aria-hidden /> Clear saved books, progress & history
          </button>
        )}
      </div>
    </div>
  );
}
