// Usage limits, modelled on a 5-hour session window plus a weekly window.
// A window starts with the first message after the previous one ended.
// Kept in this browser's storage: a stand-in for limits a server would enforce.
import { load, save } from './storage.js';

const HOUR = 3600_000;
export const LIMITS = {
  session: { label: '5-hour limit', span: 5 * HOUR, units: 60 },
  weekly: { label: 'Weekly limit', span: 7 * 24 * HOUR, units: 400 }
};

const fresh = () => ({ sessionStart: null, sessionUsed: 0, weekStart: null, weekUsed: 0 });

function normalize(s, now) {
  const next = { ...s };
  if (next.sessionStart && now >= next.sessionStart + LIMITS.session.span) {
    next.sessionStart = null;
    next.sessionUsed = 0;
  }
  if (next.weekStart && now >= next.weekStart + LIMITS.weekly.span) {
    next.weekStart = null;
    next.weekUsed = 0;
  }
  return next;
}

export function readUsage(now = Date.now()) {
  return normalize(load('usage', fresh()), now);
}

export function summarize(s, now = Date.now()) {
  const part = (used, start, limit) => ({
    used,
    limit: limit.units,
    pct: Math.min(100, Math.round((used / limit.units) * 100)),
    resetAt: start ? start + limit.span : null,
    label: limit.label
  });
  const n = normalize(s, now);
  return {
    session: part(n.sessionUsed, n.sessionStart, LIMITS.session),
    weekly: part(n.weekUsed, n.weekStart, LIMITS.weekly)
  };
}

/** Returns null if allowed, or the window that blocks this request. */
export function blockedBy(s, cost, now = Date.now()) {
  const n = normalize(s, now);
  if (n.weekUsed + cost > LIMITS.weekly.units) return 'weekly';
  if (n.sessionUsed + cost > LIMITS.session.units) return 'session';
  return null;
}

export function spend(s, cost, now = Date.now()) {
  const n = normalize(s, now);
  if (!n.sessionStart) n.sessionStart = now;
  if (!n.weekStart) n.weekStart = now;
  n.sessionUsed += cost;
  n.weekUsed += cost;
  save('usage', n);
  return n;
}

export function resetUsage() {
  const n = fresh();
  save('usage', n);
  return n;
}

export function formatReset(ts, now = Date.now()) {
  if (!ts) return 'Starts with your next message';
  const ms = Math.max(0, ts - now);
  const total = Math.ceil(ms / 60000);
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (ms > 24 * HOUR) {
    return `Resets ${new Date(ts).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' })}`;
  }
  if (h === 0) return `Resets in ${m} min`;
  return m ? `Resets in ${h} hr ${m} min` : `Resets in ${h} hr`;
}

export function resetTime(ts) {
  return new Date(ts).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' });
}
