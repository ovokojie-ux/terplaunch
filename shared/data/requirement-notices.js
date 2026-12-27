// Majors we can't lay out as a plan, and why. Shown wherever a page would otherwise say "we don't have this major's
// requirements yet", so students learn the real reason instead of being sent to a plan that doesn't exist.
// Each entry: { short (a few words for menus), title, text, links: [{ label, url }] }. Read Dec 27, 2026.
const AI_CATALOG = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/computer-mathematical-natural-sciences/computer-science/artificial-intelligence-computational-structures-ai-systems-major/';

export const REQUIREMENT_NOTICES = {
  'artificial-intelligence-computational-structures-for-ai-systems': {
    short: 'starts Fall 2027',
    title: 'This major starts in Fall 2027',
    text: 'UMD lists the B.S. in Artificial Intelligence as coming Fall 2027. Its new CSAI courses (like CSAI101 and CSAI216) aren’t on Testudo yet, and neither are their prerequisites, so we can’t build a plan without guessing. We’ll add one when UMD posts the Fall 2027 schedule, usually early in spring 2027. Until then, the catalog lists the requirements and its five specializations.',
    links: [
      { label: 'Requirements in the 2026-2027 catalog', url: AI_CATALOG },
      { label: 'UMD’s AI programs page', url: 'https://ai.umd.edu/academics' },
    ],
  },
  'individual-studies-program': {
    short: 'you design it',
    title: 'You design this major yourself',
    text: 'In the Individual Studies Program you propose your own interdisciplinary major, drawing on three or more areas of study, with an internship or research project and a final capstone. There’s no fixed list of courses, so there’s no plan for us to copy. The program’s advisors help you build yours.',
    links: [
      { label: 'Individual Studies Program', url: 'https://ivsp.umd.edu/' },
      { label: 'Individual Studies in the 2026-2027 catalog', url: 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/undergraduate-studies/individual-studies/' },
    ],
  },
};

/** The notice as HTML (a heading, the reason and its links), or '' when the major has none. `esc` escapes text. */
export function noticeHtml(id, esc, heading = 'h2') {
  const n = REQUIREMENT_NOTICES[id];
  if (!n) return '';
  const links = n.links.map(l => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a></li>`).join('');
  return `<${heading} class="t-head3">${esc(n.title)}</${heading}><p>${esc(n.text)}</p><ul class="cmp-links">${links}</ul>`;
}
