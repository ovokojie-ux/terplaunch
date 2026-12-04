import test from 'node:test';
import assert from 'node:assert/strict';
import { build, moduleSource, norm } from '../scripts/data/plans.js';
import { FOUR_YEAR_PLANS, COLLEGE_PLAN_PAGES } from '../shared/data/four-year-plans.js';
import { plansFor } from '../shared/fourYearPlans.js';
import { MAJORS } from '../shared/umd.js';

const L = (o) => ({ h2: '', h3: '', acc: '', strong: '', row: '', parent: '', note: '', ...o });
const snap = {
  fetchedAt: '2026-12-04T00:00:00Z',
  colleges: {
    ARHU: { url: 'a', links: [
      L({ text: 'English', url: 'https://drive.google.com/file/d/eng/view' }),
      L({ parent: 'Art Studio', text: 'Graphic Design', url: 'https://drive.google.com/file/d/gd/view' }),
      L({ text: 'Academic Plans', url: 'https://arhu.umd.edu/plans' }), // not a plan file
      L({ text: 'Global Culture and Thought', url: 'https://drive.google.com/file/d/gct/view' }), // not an admissions major
    ] },
    AGNR: { url: 'g', links: [
      L({ h2: 'Animal and Avian Sciences', row: 'Animal Care and Management', text: 'Curriculum Workbook', note: '(Entered Fall 2024 and later)', url: 'https://docs.google.com/spreadsheets/d/x/edit' }),
      L({ h2: 'Animal and Avian Sciences', text: 'Link to ANSC Concentration Page', url: 'https://docs.google.com/x' }),
    ] },
    BMGT: { url: 'b', links: [
      L({ h2: 'Accounting', strong: 'Public Accounting (CPA) Track:', text: '4-year Degree Plan', url: 'https://drive.google.com/file/d/cpa/view' }),
      L({ h2: 'Accounting', strong: 'Public Accounting (CPA) Track:', text: 'Degree Requirements', url: 'https://drive.google.com/file/d/req/view' }),
      L({ h2: 'Accounting', strong: 'Old Requirements', text: '4-year Degree Plan', url: 'https://drive.google.com/file/d/old/view' }),
    ] },
    EDUC: { url: 'e', links: [
      L({ strong: 'Secondary Social Studies Education', text: 'History', url: 'https://education.umd.edu/h.pdf' }),
    ] },
    CMNS: { url: 'c', links: [
      L({ h2: 'Sample Graduation Plans', text: 'Computer Science', url: 'https://undergrad.cs.umd.edu/degree-requirements-cs-major' }),
      L({ h2: 'Graduation Plans', text: 'Peer Mentors', url: 'https://cmns.umd.edu/peer' }),
    ] },
    ARCH: { url: 'r', links: [L({ text: 'B.S. in Architecture 4-Year Plan', url: 'https://arch.umd.edu/BS.pdf' })] },
    JOUR: { url: 'https://www.4yearplans.umd.edu/documents/j.pdf', links: [] },
    BSOS: { url: 's', error: 'certificate', links: [] },
  },
};

test('matches plan links to majors by their place on each college page', () => {
  const { plans, unmatched } = build(snap, MAJORS);
  assert.deepEqual(plans.english, [{ label: '4-year plan', url: 'https://drive.google.com/file/d/eng/view', kind: 'file' }]);
  assert.equal(plans['studio-art'][0].label, 'Graphic Design', 'track under a parent list item');
  assert.equal(plans['animal-science'][0].label, 'Animal Care and Management · Entered Fall 2024 and later');
  assert.equal(plans['animal-science'].length, 1, 'concentration pages are not plans');
  assert.deepEqual(plans.accounting.map(p => p.label), ['Public Accounting (CPA) Track'], 'old plans and requirement sheets left out');
  assert.equal(plans['secondary-education-social-studies'][0].label, 'History');
  assert.equal(plans.history, undefined, "Education's History plan is not the History major's");
  assert.deepEqual(plans['computer-science'], [{ label: 'Department page with sample plans and requirements', url: 'https://undergrad.cs.umd.edu/degree-requirements-cs-major', kind: 'page' }]);
  assert.equal(plans.architecture[0].label, 'B.S.');
  assert.equal(plans.journalism[0].url, 'https://www.4yearplans.umd.edu/documents/j.pdf');
  assert.deepEqual(unmatched.map(u => u.text), ['Global Culture and Thought']);
  const src = moduleSource(snap, plans);
  assert.match(src, /"unreadable":\["BSOS"\]/);
  assert.equal(norm('Women, Gender, & Sexuality Studies'), 'women gender and sexuality studies');
});

test('shipped plan links: real majors, https, and a college page for everyone', () => {
  const ids = new Set(MAJORS.map(m => m.id));
  for (const [id, list] of Object.entries(FOUR_YEAR_PLANS)) {
    assert.ok(ids.has(id), id);
    for (const p of list) { assert.match(p.url, /^https:\/\//, `${id}: ${p.url}`); assert.ok(p.label.length > 1 && !/[()]$/.test(p.label) || /\)$/.test(p.label) && p.label.includes('('), `${id}: "${p.label}"`); }
  }
  assert.ok(Object.keys(FOUR_YEAR_PLANS).length >= 85);
  for (const m of MAJORS) {
    const r = plansFor(m.id);
    assert.ok(r.plans.length || r.colleges.length, m.id);
    for (const c of r.colleges) assert.match(c.url, /^https:\/\//);
  }
  assert.equal(plansFor('psychology').colleges[0].code, 'BSOS', 'unreadable college still gets its page');
  assert.equal(plansFor('community-health').plans.length > 0, true, 'old major ids work');
  assert.equal(plansFor('not-a-major'), null);
  assert.ok(Object.keys(COLLEGE_PLAN_PAGES).length >= 12);
});
