import { useEffect, useRef, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Cancel01Icon } from '@hugeicons/core-free-icons';
import UsageBars from './UsageBars.jsx';
import { MODELS, MODEL_ORDER, BUILD_COST, EFFORT_SETTINGS } from '../config/models.js';
import { BASE_PROMPT, MODEL_PERSONAS, SHINEBASE_PROMPT } from '../config/prompts.js';
import { LIMITS } from '../lib/usage.js';
import { save } from '../lib/storage.js';

const TABS = [
  ['general', 'General'],
  ['usage', 'Usage'],
  ['engine', 'Model engine'],
  ['prompts', 'Instructions']
];

export default function SettingsDialog({ open, tab, onTab, onClose, settings, onSettings, usage, now, onResetUsage }) {
  const ref = useRef(null);
  const [promptView, setPromptView] = useState('base');

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const prompts = {
    base: ['Shared by all models', BASE_PROMPT],
    personas: [
      'Model personas',
      MODEL_ORDER.map(k => `${MODELS[k].name}\n${MODEL_PERSONAS[k]}`).join('\n\n')
    ],
    shinebase: ['Shinebase builder', SHINEBASE_PROMPT]
  };

  return (
    <dialog ref={ref} className="settings" onClose={onClose} onCancel={onClose} aria-labelledby="settings-title">
      <div className="settings__head">
        <h2 id="settings-title">Settings</h2>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close settings">
          <HugeiconsIcon icon={Cancel01Icon} size={18} strokeWidth={1.8} />
        </button>
      </div>
      <div className="settings__body">
        <div className="settings__tabs" role="tablist" aria-orientation="vertical">
          {TABS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              className="settings__tab"
              onClick={() => onTab(key)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="settings__panel" role="tabpanel">
          {tab === 'general' ? (
            <section>
              <h3>Appearance</h3>
              <div className="segmented" role="radiogroup" aria-label="Theme">
                {[
                  ['system', 'System'],
                  ['light', 'Light'],
                  ['dark', 'Dark']
                ].map(([v, l]) => (
                  <button
                    key={v}
                    type="button"
                    role="radio"
                    aria-checked={settings.theme === v}
                    onClick={() => onSettings({ theme: v })}
                  >
                    {l}
                  </button>
                ))}
              </div>
              <h3>Liquid Glass</h3>
              <p className="settings__text">
                Panels and controls become glass that bends, blurs and tints what is behind them, ported from rust-glass.
                The page reloads when you change this.
              </p>
              <div className="segmented" role="radiogroup" aria-label="Liquid Glass">
                {[
                  [false, 'Off'],
                  [true, 'On']
                ].map(([v, l]) => (
                  <button
                    key={l}
                    type="button"
                    role="radio"
                    aria-checked={Boolean(settings.glass) === v}
                    onClick={() => {
                      if (Boolean(settings.glass) === v) return;
                      // Write straight away: the page reloads before React's save effect would run.
                      save('settings', { ...settings, glass: v });
                      window.location.reload();
                    }}
                  >
                    {l}
                  </button>
                ))}
              </div>
              <h3>Your data</h3>
              <p className="settings__text">
                Chats, builds and settings are saved in this browser only. Clearing your browser data removes them.
              </p>
            </section>
          ) : null}

          {tab === 'usage' ? (
            <section>
              <h3>Plan usage limits</h3>
              <p className="settings__text">
                The Free plan includes {LIMITS.session.units} credits every 5 hours and {LIMITS.weekly.units} credits a
                week. A 5-hour window starts with your first message. A chat message uses 1 credit, or 2–3 at Thorough
                and Max effort ({EFFORT_SETTINGS.Thorough.cost} and {EFFORT_SETTINGS.Max.cost}). A Shinebase build uses{' '}
                {BUILD_COST}.
              </p>
              <UsageBars summary={usage} now={now} />
              <div className="settings__row">
                <button type="button" className="btn btn--quiet" onClick={onResetUsage}>
                  Reset usage
                </button>
                <span className="settings__hint">Limits are counted in this browser, so you can reset them while testing.</span>
              </div>
            </section>
          ) : null}

          {tab === 'engine' ? (
            <section>
              <h3>Model engine</h3>
              <div className="choice-list" role="radiogroup" aria-label="Model engine">
                <button
                  type="button"
                  role="radio"
                  aria-checked={settings.engine === 'preview'}
                  className="choice"
                  onClick={() => onSettings({ engine: 'preview' })}
                >
                  <span className="choice__title">Preview</span>
                  <span className="choice__text">
                    Sample replies and sample websites. Nothing to download, so it works instantly in any browser.
                  </span>
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={settings.engine === 'device'}
                  className="choice"
                  onClick={() => onSettings({ engine: 'device' })}
                >
                  <span className="choice__title">On this device</span>
                  <span className="choice__text">
                    Real answers from open-source Qwen 2.5 models running privately in your browser. Each model downloads
                    once. Needs Chrome or Edge on a computer with a graphics chip.
                  </span>
                </button>
              </div>
              <table className="model-table">
                <thead>
                  <tr>
                    <th scope="col">Model</th>
                    <th scope="col">Chat runs on</th>
                    <th scope="col">Shinebase runs on</th>
                    <th scope="col">Download</th>
                  </tr>
                </thead>
                <tbody>
                  {MODEL_ORDER.map(k => (
                    <tr key={k}>
                      <td>
                        <span className="model-dot" style={{ background: MODELS[k].light }} />
                        {MODELS[k].name}
                      </td>
                      <td>{MODELS[k].chat}</td>
                      <td>{MODELS[k].code}</td>
                      <td>{MODELS[k].size}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ) : null}

          {tab === 'prompts' ? (
            <section>
              <h3>Model instructions</h3>
              <p className="settings__text">Every model follows these instructions when it runs on your device.</p>
              <div className="segmented" role="radiogroup" aria-label="Instructions to show">
                {Object.entries(prompts).map(([k, [label]]) => (
                  <button key={k} type="button" role="radio" aria-checked={promptView === k} onClick={() => setPromptView(k)}>
                    {label}
                  </button>
                ))}
              </div>
              <pre className="prompt-view" tabIndex={0}>
                {prompts[promptView][1]}
              </pre>
            </section>
          ) : null}
        </div>
      </div>
    </dialog>
  );
}
