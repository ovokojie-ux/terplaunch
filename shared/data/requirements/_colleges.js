// Pieces that every major in a college shares, copied from the 2026-2027 Undergraduate Catalog's college pages.
// Each call returns fresh objects, so a major can't change another major's copy.

export const ARHU_URL = 'https://academiccatalog.umd.edu/undergraduate/colleges-schools/arts-humanities/';
export const ARHU_SOURCE = { title: 'College of Arts and Humanities requirements, 2026-2027 Undergraduate Catalog', url: ARHU_URL };

/** College of Arts and Humanities: ARHU158 and the Global Engagement requirement (two slots in the sample plans). */
export function arhuGroups() {
  return [
    {
      id: 'arhu-158', title: 'ARHU158, Explorations in the Arts and Humanities', kind: 'pick', count: 1, from: ['ARHU158*'],
      note: 'All ARHU first-year students take it in their first semester (not students in a two-year living-learning program).',
    },
    {
      id: 'arhu-global', title: 'Global Engagement requirement', kind: 'pick', count: 2,
      chooseFrom: `the college’s approved world-language course sequences, an approved study abroad program, or an individual Global Engagement plan (${ARHU_URL})`,
      note: 'You may already meet it with a Maryland Seal of Biliteracy or by showing proficiency in another language. The plan shows two courses; a language sequence may need more or fewer.',
    },
  ];
}

/** The college's note on upper-level credits. */
export const ARHU_UPPER_NOTE = { type: 'note', text: 'College of Arts and Humanities: at least 39 of your 120 credits at the 300-400 level. If you’re short, make some free electives upper-level.' };
