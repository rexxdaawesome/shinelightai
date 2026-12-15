import { Marked } from 'marked';
import DOMPurify from 'dompurify';

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const marked = new Marked({
  gfm: true,
  renderer: {
    code({ text, lang }) {
      const label = (lang || '').trim().split(/\s+/)[0] || 'code';
      return `<div class="codeblock"><div class="codeblock__head"><span>${esc(label)}</span><button type="button" data-copy>Copy</button></div><pre><code>${esc(text)}</code></pre></div>`;
    },
    link({ href, text }) {
      return `<a href="${esc(href || '')}" target="_blank" rel="noopener noreferrer">${text}</a>`;
    }
  }
});

export function renderMarkdown(src) {
  const fences = (src.match(/```/g) || []).length;
  const text = fences % 2 ? `${src}\n\`\`\`` : src;
  return DOMPurify.sanitize(marked.parse(text), { ADD_ATTR: ['target', 'data-copy'] });
}

/** Splits a Shinebase reply into the description, the HTML file and the notes after it. */
export function splitBuild(text) {
  const open = text.search(/```html\s*\n|<!DOCTYPE html>/i);
  if (open === -1) return { before: text, html: '', after: '', complete: false };
  const fenced = /```html\s*\n/i.exec(text.slice(open));
  const codeStart = fenced ? open + fenced[0].length : open;
  const close = text.indexOf('```', codeStart);
  const html = (close === -1 ? text.slice(codeStart) : text.slice(codeStart, close)).trimEnd();
  return {
    before: text.slice(0, open).trim(),
    html,
    after: close === -1 ? '' : text.slice(close + 3).trim(),
    complete: close !== -1 || /<\/html>\s*$/i.test(html)
  };
}
