// "Report an issue" (asked Dec 11): from the footer or Other features, on any page. Sends what you type,
// the page you're on (you can untick it) and your screen size. An email is optional, only for a reply.
import { openModal, closeModal } from './modal.js';
import { toast } from './toast.js';
import { api } from '../core.js';
import { escapeHtml as esc } from '/shared/text.js';
import { checkbox } from './launch.js';

const KINDS = [['broken', 'Something’s broken'], ['wrong', 'Wrong information'], ['idea', 'An idea'], ['other', 'Something else']];

export function openReport() {
  const page = location.pathname + location.search;
  openModal(`<div class="head"><span class="label">Report an issue</span><button type="button" class="btn small line" data-close>Close</button></div>
    <form class="modal-body report-form">
      <div class="field"><span class="label">What is it?</span>
        <div class="choice-row" role="radiogroup" aria-label="What is it?">${KINDS.map(([v, l], i) => `<button type="button" class="choice-chip" role="radio" data-kind="${v}" aria-checked="${i === 0}" aria-pressed="${i === 0}">${l}</button>`).join('')}</div></div>
      <label class="field"><span class="label">What happened?</span><textarea class="blank lj-paste" name="what" rows="5" maxlength="2000" required placeholder="What you clicked, what you expected, and what you saw instead."></textarea></label>
      ${checkbox('name="page" checked', `Include this page: <code>${esc(page.slice(0, 80))}</code>`)}
      <label class="field"><span class="label">Your email, only if you want a reply</span><input class="blank" type="email" name="email" maxlength="200" autocomplete="email"></label>
      <p class="small muted">We also send your screen size, which helps with phone problems. Nothing else about you.</p>
      <button class="btn">Send</button>
    </form>`, {
    label: 'Report an issue',
    onMount: m => {
      let kind = 'broken';
      m.querySelector('[role="radiogroup"]').addEventListener('click', e => {
        const b = e.target.closest('[data-kind]');
        if (!b) return;
        kind = b.dataset.kind;
        m.querySelectorAll('[data-kind]').forEach(x => { x.setAttribute('aria-checked', String(x === b)); x.setAttribute('aria-pressed', String(x === b)); });
      });
      m.querySelector('form').addEventListener('submit', async e => {
        e.preventDefault();
        const f = e.target.elements, btn = e.target.querySelector('button.btn:not([data-kind])');
        btn.disabled = true;
        try {
          const r = await api('/issues', { method: 'POST', body: { kind, what: f.what.value, page: f.page.checked ? page : null, email: f.email.value, screen: `${innerWidth}x${innerHeight}` } });
          closeModal(); toast(r.message, { ms: 3200 });
        } catch (err) { btn.disabled = false; toast(err.message, { ms: 3600 }); }
      });
      m.querySelector('textarea').focus();
    },
  });
}
