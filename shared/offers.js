// Offer comparison (L3): what a job offer leaves you each month after taxes, rent and getting to work.
// Pure functions over shared/data/taxes.js, used by the page and the tests. Single filer, standard deduction,
// wages only: no credits, other income or itemized deductions.
import { FEDERAL, FICA, K401_LIMIT, MARYLAND, DC, VIRGINIA, MILEAGE_RATE } from './data/taxes.js';

const WEEKS_A_MONTH = 52 / 12;

/** Tax over brackets of [over, rate]: each rate applies to the part of income in its band. */
export function bracketTax(income, brackets) {
  let tax = 0;
  for (let i = 0; i < brackets.length; i++) {
    const [over, rate] = brackets[i];
    if (income <= over) break;
    tax += (Math.min(income, brackets[i + 1]?.[0] ?? Infinity) - over) * rate;
  }
  return tax;
}

/** Maryland's personal exemption, which shrinks as federal AGI goes up (single filer). */
export const marylandExemption = agi => MARYLAND.exemption.find(([upTo]) => agi <= upTo)[1];

export const COUNTIES = Object.keys(MARYLAND.local);

/**
 * Where a place's state income tax comes from, for a Census place id (c + state + county codes):
 * Maryland counties and Baltimore City, DC or Virginia. Metro areas and other states: null (you pick).
 */
export function taxPlaceFor(place) {
  if (!place || place.kind !== 'county') return null;
  if (place.id === 'c11001') return { kind: 'dc' };
  if (place.id.startsWith('c51')) return { kind: 'va' };
  if (!place.id.startsWith('c24')) return null;
  const name = place.name.replace(/, Maryland$/, '').replace(/'/g, '’');
  const county = name === 'Baltimore city' ? 'Baltimore City' : name === 'Baltimore County' ? name : name.replace(/ County$/, '');
  return MARYLAND.local[county] != null ? { kind: 'md', county } : null;
}

/** "Montgomery County, Maryland" etc. as the page shows a tax place. */
export function taxPlaceLabel(t) {
  if (!t) return 'Not picked';
  if (t.kind === 'md') return `Maryland, ${t.county === 'Baltimore City' || t.county === 'Baltimore County' ? t.county : `${t.county} County`}`;
  if (t.kind === 'dc') return 'Washington, DC';
  if (t.kind === 'va') return 'Virginia';
  return `Another state (${Number(t.rate) || 0}% of pay)`;
}

/**
 * A year of taxes on a salary. `k401` is what you put into a traditional 401(k), in dollars: it comes out
 * before income tax (it lowers federal AGI, which MD, DC and VA start from) but not before Social Security
 * and Medicare. `place` is { kind: 'md', county } | { kind: 'dc' } | { kind: 'va' } | { kind: 'other', rate }.
 */
export function taxes({ salary, k401 = 0, place }) {
  const pay = Math.max(0, Number(salary) || 0);
  const pre = Math.min(Math.max(0, Number(k401) || 0), pay, K401_LIMIT);
  const agi = pay - pre;
  const federal = bracketTax(Math.max(0, agi - FEDERAL.standardDeduction), FEDERAL.brackets);
  const socialSecurity = FICA.socialSecurity * Math.min(pay, FICA.socialSecurityCap);
  const medicare = FICA.medicare * pay + FICA.additionalMedicare * Math.max(0, pay - FICA.additionalOver);
  let state = 0, local = 0;
  if (place?.kind === 'md') {
    const taxable = Math.max(0, agi - MARYLAND.standardDeduction - marylandExemption(agi));
    state = bracketTax(taxable, MARYLAND.brackets);
    const rate = MARYLAND.local[place.county];
    local = Array.isArray(rate) ? bracketTax(taxable, rate) : (rate || 0) * taxable;
  } else if (place?.kind === 'dc') {
    state = bracketTax(Math.max(0, agi - DC.standardDeduction), DC.brackets);
  } else if (place?.kind === 'va') {
    state = bracketTax(Math.max(0, agi - VIRGINIA.standardDeduction - VIRGINIA.exemption), VIRGINIA.brackets);
  } else if (place?.kind === 'other') {
    state = Math.min(Math.max(0, Number(place.rate) || 0), 20) / 100 * agi;
  }
  const total = federal + socialSecurity + medicare + state + local;
  return { pay, k401: pre, federal, socialSecurity, medicare, fica: socialSecurity + medicare, state, local, total, takeHome: pay - pre - total };
}

/** Getting to work, a month: cost in dollars and time in hours, at `days` a week for 52 weeks a year. */
export function commute({ mode = 'none', minutes = 0, days = 0, miles = 0, perDay = 0 } = {}) {
  const d = Math.min(Math.max(0, Number(days) || 0), 7) * WEEKS_A_MONTH;
  const hours = mode === 'none' ? 0 : (Math.max(0, Number(minutes) || 0) * 2 * d) / 60;
  const extra = Math.max(0, Number(perDay) || 0) * d; // parking and tolls when driving, the fare when on transit
  const cost = mode === 'drive' ? Math.max(0, Number(miles) || 0) * 2 * MILEAGE_RATE * d + extra : mode === 'transit' ? extra : 0;
  return { cost, hours, days: d };
}

/**
 * One offer, figured out. Offer fields: salary, bonus (signing), k401Pct (what you put in, % of pay),
 * matchPct (what the employer puts in, % of pay), rent (a month), taxPlace, commute { mode, minutes, days, miles, perDay }.
 */
export function figureOffer(o) {
  const salary = Math.max(0, Number(o.salary) || 0);
  const k401 = Math.min(salary * Math.min(Math.max(0, Number(o.k401Pct) || 0), 100) / 100, K401_LIMIT);
  const t = taxes({ salary, k401, place: o.taxPlace });
  const bonus = Math.max(0, Number(o.bonus) || 0);
  const bonusKept = bonus ? taxes({ salary: salary + bonus, k401, place: o.taxPlace }).takeHome - t.takeHome : 0;
  const c = commute(o.commute);
  const rent = Math.max(0, Number(o.rent) || 0);
  const takeHomeMonth = t.takeHome / 12;
  return {
    ...t, takeHomeMonth, rent, commuteCost: c.cost, commuteHours: c.hours,
    left: takeHomeMonth - rent - c.cost,
    k401Employer: salary * Math.min(Math.max(0, Number(o.matchPct) || 0), 100) / 100,
    bonus, bonusKept,
    k401Capped: salary * (Number(o.k401Pct) || 0) / 100 > K401_LIMIT,
  };
}

const dollars = n => `$${Math.round(Math.abs(n)).toLocaleString('en-US')}`;
const hrs = n => `${Math.round(Math.abs(n))} hour${Math.round(Math.abs(n)) === 1 ? '' : 's'}`;

/**
 * The one-line answer for two or more offers: which leaves the most each month, by how much, and the
 * trade-offs that cut the other way (more commuting, less retirement money, a smaller signing bonus).
 * Offers: [{ name, ...figureOffer() }]. Null when fewer than two have a salary.
 */
export function offerVerdict(list) {
  const ok = list.filter(x => x.pay > 0);
  if (ok.length < 2) return null;
  const [best, next] = [...ok].sort((a, b) => b.left - a.left);
  const diff = best.left - next.left;
  if (Math.round(diff) < 10) return { best: null, text: `${best.name} and ${next.name} leave you about the same each month after taxes, rent and commuting.`, buts: buts(best, next) };
  return { best: best.name, text: `${best.name} leaves you ${dollars(diff)} more a month than ${next.name} after taxes, rent and commuting.`, buts: buts(best, next) };
}
function buts(best, next) {
  const out = [];
  const h = best.commuteHours - next.commuteHours;
  if (Math.round(h) >= 1) out.push(`${best.name} means ${hrs(h)} more commuting a month.`);
  else if (Math.round(h) <= -1) out.push(`${best.name} also saves you ${hrs(h)} of commuting a month.`);
  const r = next.k401Employer - best.k401Employer; // the employer's money; what you put in is your choice
  if (Math.round(r) >= 100) out.push(`${next.name} adds ${dollars(r)} more a year to your 401(k).`);
  const b = next.bonusKept - best.bonusKept;
  if (Math.round(b) >= 100) out.push(`${next.name}’s signing bonus leaves you ${dollars(b)} more in year one.`);
  return out;
}
