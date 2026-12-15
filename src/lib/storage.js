const PREFIX = 'shinelight.';

export function load(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* storage full or blocked: data just won't persist */
  }
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
