// Section overview pages (Find it / Plan it / Launch): purpose plus every feature and when it arrives.
import { SECTIONS } from '../features.js';
import { escapeHtml as esc } from '/shared/text.js';

const tilts = ['-.6deg', '.5deg', '-.3deg', '.7deg', '-.5deg', '.3deg'];

function featureCard(f, i) {
  const tag = f.now ? '<span class="when-tag now">Available now</span>' : `<span class="when-tag">Round ${f.round}</span>`;
  const inner = `<div class="head"><span class="label">${f.now ? 'Ready now' : 'Coming soon'}</span></div>
    <div class="body"><h3>${esc(f.title)}</h3><p>${esc(f.blurb)}</p><div class="foot">${tag}${f.now && !f.fresh ? '<span class="muted" style="font-size:.82rem">moves into the new design in step 0.8</span>' : ''}</div></div>`;
  return f.now
    ? `<a class="card lift feature" style="--r:${tilts[i % tilts.length]}" href="${f.href}"${f.fresh ? ' data-link' : ''}>${inner}</a>`
    : `<div class="card feature" style="--r:${tilts[i % tilts.length]}" aria-disabled="true">${inner}</div>`;
}

export function renderSection(main, key) {
  const s = SECTIONS[key];
  let n = 0;
  main.innerHTML = `
    <div class="page-head"><h1 class="t-head" tabindex="-1">${esc(s.title)}</h1></div>
    <p class="page-lede">${esc(s.lede)}</p>
    <p class="t-note">${esc(s.note)}</p>
    ${s.groups.map(([name, items]) => `
      <h2 class="group-title"><span class="label">${esc(name)}</span></h2>
      <div class="feature-grid">${items.map(f => featureCard(f, n++)).join('')}</div>`).join('')}`;
}
