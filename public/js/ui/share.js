// "Share a link" dialog (S3): the link in a box, Copy, the phone's own Share sheet when there is one,
// and Email. `note` says in plain words what the link holds and what opening it does.
import { openModal } from './modal.js';
import { toast } from './toast.js';
import { escapeHtml as esc } from '/shared/text.js';

export function openShare({ title, url, note = '', subject = '' }) {
  const canShare = typeof navigator.share === 'function';
  openModal(`<div class="head"><span class="label">Share a link</span><button type="button" class="btn small line" data-close>Close</button></div>
    <div class="body stack share-box">
      <h2 class="t-head3">${esc(title)}</h2>
      <label class="field"><span class="label">Link</span><input class="blank share-url" readonly value="${esc(url)}" aria-label="Link to share"></label>
      <div class="row">
        <button type="button" class="btn small" data-copy>Copy link</button>
        ${canShare ? '<button type="button" class="btn small line" data-native>Share…</button>' : ''}
        <a class="btn small line" href="mailto:?subject=${encodeURIComponent(subject || title)}&body=${encodeURIComponent(url)}">Email it</a>
      </div>
      ${note ? `<p class="muted small">${esc(note)}</p>` : ''}
    </div>`, {
    label: 'Share a link',
    onMount: box => {
      const input = box.querySelector('.share-url');
      input.addEventListener('focus', () => input.select());
      box.querySelector('[data-copy]').focus();
      box.querySelector('[data-copy]').addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(url); toast('Link copied'); } catch { input.focus(); input.select(); toast('Press Ctrl+C (or ⌘C) to copy it.', { ms: 3000 }); }
      });
      box.querySelector('[data-native]')?.addEventListener('click', () => navigator.share({ title, url }).catch(() => { /* closed the share sheet */ }));
    },
  });
}

/** Downloads text as a file. */
export function downloadText(text, name, type) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text], { type })), download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
