import { routeMap } from './ui/route-map.js';
import { openAppearance } from './ui/appearance.js';
import { withLoader } from './ui/loader.js';

const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21l1.4-7L2 9.3l7-.8z" fill="#F2B705" stroke="#B88600" stroke-width="1"/></svg>';

document.getElementById('routeDemo').innerHTML = routeMap([
  { label: 'Info Sci', date: 'high school → UMD', state: 'done' },
  { label: 'INST 126', date: "Fall '26", state: 'done' },
  { label: 'Data club', date: "Fall '26", state: 'done' },
  { label: 'INST 314', date: "Spring '27", state: 'now' },
  { label: 'Internship', date: "Summer '27", state: 'next' },
  { label: 'INST 327', date: "Fall '27", state: 'next' },
  { label: 'Data Analyst', date: "Fall '28", state: 'next' },
], { title: "Jordan's route to Data Analyst" });

document.getElementById('stars').innerHTML =
  ['Python', 'Excel', 'Statistics', 'Communication'].map(s => `<span class="star">${STAR}${s}</span>`).join('') +
  ['SQL', 'Tableau'].map(s => `<span class="todo">${s}</span>`).join('');

document.addEventListener('click', e => {
  if (e.target.closest('[data-open-appearance]')) openAppearance();
  if (e.target.closest('[data-demo-loader]')) withLoader('Opening Plan it…', () => new Promise(r => setTimeout(r, 300)));
  const chip = e.target.closest('.choice-chip');
  if (chip) chip.setAttribute('aria-pressed', String(chip.getAttribute('aria-pressed') !== 'true'));
});
