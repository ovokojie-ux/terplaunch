// Reusable "fill in the blank" form pieces for profile questions.
import { MAJORS, MINORS, programId } from '/shared/umd.js';
import { escapeHtml as esc } from '/shared/text.js';

// Colleges A to Z, with campus-wide programs ("Other programs") last.
const groups = list => [...new Set(list.map(m => m.college))].sort((a, b) => (a === 'Other programs') - (b === 'Other programs') || a.localeCompare(b));
const note = m => [m.lep && 'Limited Enrollment', m.campus === 'shady-grove' && 'at Shady Grove'].filter(Boolean).join(', ');

function programSelect(list, { name, id, selected = '', placeholder }) {
  const sel = programId(selected);
  return `<select class="blank" name="${name}" id="${id || name}">
    <option value="">${esc(placeholder)}</option>
    ${groups(list).map(c => `<optgroup label="${esc(c)}">${list.filter(m => m.college === c).map(m => `<option value="${m.id}" ${m.id === sel ? 'selected' : ''}>${esc(m.name)}${note(m) ? ` (${esc(note(m))})` : ''}</option>`).join('')}</optgroup>`).join('')}
  </select>`;
}

/** All UMD majors, grouped by college. Limited Enrollment and Shady Grove-only majors are marked. */
export const majorSelect = ({ placeholder = 'Choose a major…', ...o }) => programSelect(MAJORS, { placeholder, ...o });
/** All UMD minors and certificates, grouped by college. */
export const minorSelect = ({ placeholder = 'None', ...o }) => programSelect(MINORS, { placeholder, ...o });

export function plainSelect({ name, id, options, selected = '', placeholder }) {
  return `<select class="blank" name="${name}" id="${id || name}">
    ${placeholder != null ? `<option value="">${esc(placeholder)}</option>` : ''}
    ${options.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${String(v) === String(selected) ? 'selected' : ''}>${esc(l)}</option>`; }).join('')}
  </select>`;
}

/** Toggle chips. multi=true lets several be on; otherwise acts like radio buttons.
 *  fold=N: on phones, show only the first N (plus any picked) until "Show all" is pressed. */
export function chips({ name, label, options, selected = [], multi = true, fold = 0 }) {
  const on = new Set(Array.isArray(selected) ? selected : [selected]);
  const folds = fold && options.length > fold + 2;
  return `<div class="choice-row" role="group" aria-label="${esc(label)}" data-chips="${name}" data-multi="${multi}">
    ${options.map(([v, l], i) => `<button type="button" class="choice-chip${folds && i >= fold ? ' more' : ''}" data-value="${esc(v)}" aria-pressed="${on.has(v)}">${esc(l)}</button>`).join('')}
    ${folds ? `<button type="button" class="linkish choice-more" data-fold-toggle aria-expanded="false">Show all ${options.length}</button>` : ''}
  </div>`;
}

export function readChips(root, name) {
  return [...root.querySelectorAll(`[data-chips="${name}"] .choice-chip[aria-pressed="true"]`)].map(b => b.dataset.value);
}

/** Wire chip clicks inside `root`; calls onChange(name) after each toggle. */
export function bindChips(root, onChange = () => {}) {
  root.addEventListener('click', e => {
    const t = e.target.closest('[data-fold-toggle]');
    if (t) {
      const open = t.closest('.choice-row').classList.toggle('open');
      t.setAttribute('aria-expanded', String(open));
      t.textContent = open ? 'Show fewer' : `Show all ${t.closest('.choice-row').querySelectorAll('.choice-chip').length}`;
      return;
    }
    const b = e.target.closest('.choice-chip');
    if (!b) return;
    const group = b.closest('[data-chips]');
    if (group.dataset.multi === 'false') group.querySelectorAll('.choice-chip').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    else b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
    onChange(group.dataset.chips);
  });
}
