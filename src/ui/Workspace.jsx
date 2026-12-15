import { useMemo, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  ArrowLeft01Icon,
  ComputerIcon,
  Copy01Icon,
  Download04Icon,
  LinkSquare02Icon,
  SmartPhone01Icon,
  Tick02Icon
} from '@hugeicons/core-free-icons';

function fileName(html) {
  const t = /<title>([^<]*)<\/title>/i.exec(html)?.[1] || 'site';
  return `${t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'site'}.html`;
}

export default function Workspace({ html, writing, version, total, open, onClose }) {
  const [view, setView] = useState('preview');
  const [device, setDevice] = useState('desktop');
  const [copied, setCopied] = useState(false);
  const showCode = view === 'code' || (writing && !html.includes('</html>'));
  const numbered = useMemo(() => html.split('\n'), [html]);

  const download = () => {
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: fileName(html) });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const openTab = () => {
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    window.open(url, '_blank', 'noopener');
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(html);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* blocked */
    }
  };

  return (
    <section className="workspace" data-open={open ? '' : undefined} aria-label="Website preview and code">
      <div className="workspace__bar">
        <button type="button" className="icon-btn workspace__back" onClick={onClose} aria-label="Back to the conversation">
          <HugeiconsIcon icon={ArrowLeft01Icon} size={19} strokeWidth={1.8} />
        </button>
        <div className="segmented segmented--small" role="radiogroup" aria-label="View">
          <button type="button" role="radio" aria-checked={view === 'preview'} onClick={() => setView('preview')}>
            Preview
          </button>
          <button type="button" role="radio" aria-checked={view === 'code'} onClick={() => setView('code')}>
            Code
          </button>
        </div>
        {html ? (
          <span className="workspace__file">
            index.html{version ? <span className="workspace__version">Version {version} of {total}</span> : null}
          </span>
        ) : null}
        <span className="workspace__spacer" />
        {view === 'preview' ? (
          <div className="segmented segmented--icons" role="radiogroup" aria-label="Preview size">
            <button type="button" role="radio" aria-checked={device === 'desktop'} onClick={() => setDevice('desktop')} aria-label="Desktop size" title="Desktop">
              <HugeiconsIcon icon={ComputerIcon} size={16} strokeWidth={1.8} />
            </button>
            <button type="button" role="radio" aria-checked={device === 'phone'} onClick={() => setDevice('phone')} aria-label="Phone size" title="Phone">
              <HugeiconsIcon icon={SmartPhone01Icon} size={16} strokeWidth={1.8} />
            </button>
          </div>
        ) : null}
        <button type="button" className="icon-btn" onClick={copy} disabled={!html} aria-label="Copy code" title={copied ? 'Copied' : 'Copy code'}>
          <HugeiconsIcon icon={copied ? Tick02Icon : Copy01Icon} size={17} strokeWidth={1.8} />
        </button>
        <button type="button" className="icon-btn" onClick={download} disabled={!html || writing} aria-label="Download HTML file" title="Download">
          <HugeiconsIcon icon={Download04Icon} size={17} strokeWidth={1.8} />
        </button>
        <button type="button" className="icon-btn" onClick={openTab} disabled={!html || writing} aria-label="Open in a new tab" title="Open in a new tab">
          <HugeiconsIcon icon={LinkSquare02Icon} size={17} strokeWidth={1.8} />
        </button>
      </div>

      <div className="workspace__stage">
        {!html ? (
          <div className="workspace__empty">
            <p className="workspace__empty-title">Your site will appear here</p>
            <p>Describe a website in the message box and Shinebase writes it as a single HTML file you can preview, edit and download.</p>
          </div>
        ) : showCode ? (
          <pre className="code-view" tabIndex={0} aria-label="Website code">
            <code>
              {numbered.map((line, i) => (
                <span className="code-line" key={i}>
                  <span className="code-line__n" aria-hidden="true">
                    {i + 1}
                  </span>
                  {line || ' '}
                  {'\n'}
                </span>
              ))}
            </code>
          </pre>
        ) : (
          <div className="frame-wrap" data-device={device}>
            <iframe title="Website preview" sandbox="allow-scripts allow-forms" srcDoc={html} />
          </div>
        )}
      </div>
    </section>
  );
}
