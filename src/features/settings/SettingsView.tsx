import { AiSettings } from '../ai/AiSettings';

/** App-wide settings, stored on this computer rather than in a vault. */
export function SettingsView() {
  return (
    <div className="settings-view">
      <h1 className="settings-title">Settings</h1>
      <p className="settings-sub">These apply to this computer and every vault on it.</p>

      <section className="settings-section">
        <h2>AI assistant</h2>
        <AiSettings />
      </section>
    </div>
  );
}
