import { formatReset } from '../lib/usage.js';

function Bar({ part, now, compact }) {
  const tone = part.pct >= 100 ? 'full' : part.pct >= 80 ? 'high' : 'ok';
  return (
    <div className={`usage-bar${compact ? ' usage-bar--compact' : ''}`} data-tone={tone}>
      <div className="usage-bar__row">
        <span className="usage-bar__label">{part.label}</span>
        <span className="usage-bar__pct">{part.pct}% used</span>
      </div>
      <div
        className="usage-bar__track"
        role="meter"
        aria-label={part.label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={part.pct}
      >
        <span style={{ width: `${part.pct}%` }} />
      </div>
      {compact ? null : <div className="usage-bar__reset">{formatReset(part.resetAt, now)}</div>}
    </div>
  );
}

export default function UsageBars({ summary, now, compact = false }) {
  return (
    <div className="usage-bars">
      <Bar part={summary.session} now={now} compact={compact} />
      <Bar part={summary.weekly} now={now} compact={compact} />
    </div>
  );
}
