// Income tax rules for the offer comparison (L3), copied from the official sources (read Dec 6, 2026).
// Single filer, standard deduction, wages only. Each table names its tax year: when the next year's
// numbers weren't published yet, we use the newest ones and say so on the page.

export const TAXES_READ = '2026-12-06'; // when these were last copied from the sources

export const TAX_SOURCES = {
  federal: { label: 'IRS, tax year 2027 adjustments (IR-2026-133, Rev. Proc. 2026-35)', url: 'https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2027-taxpayers-continue-to-benefit-from-the-working-families-tax-cuts', year: 2027 },
  fica: { label: 'IRS Publication 15 (2026): Social Security and Medicare', url: 'https://www.irs.gov/publications/p15', year: 2026 },
  k401: { label: 'IRS: 401(k) limit for 2027', url: 'https://www.irs.gov/newsroom/401k-limit-increases-to-25500-for-2027-ira-limit-remains-7500', year: 2027 },
  md: { label: 'Comptroller of Maryland, Withholding Tax Facts 2026, Employer Withholding Guide 2026 and Form MW507', url: 'https://www.marylandcomptroller.gov/content/dam/mdcomp/tax/legal-publications/facts/withholding-tax-facts-2026.pdf', year: 2026 },
  dc: { label: 'DC Office of Tax and Revenue: income tax rates, and the notice of tax changes for 2026', url: 'https://otr.cfo.dc.gov/page/dc-individual-and-fiduciary-income-tax-rates', year: 2026 },
  va: { label: 'Virginia Tax: Form 760 tax rate schedule and the 2026 legislative summary', url: 'https://www.tax.virginia.gov/sites/default/files/inline-files/2026-legislative-summary.pdf', year: 2027 },
  mileage: { label: 'IRS Announcement 2026-11: standard mileage rate', url: 'https://www.irs.gov/pub/irs-irbs/irb26-29.pdf', year: 2026 },
};

// Brackets: [over, rate]. Tax = sum of rate × the income in each band.
export const FEDERAL = {
  standardDeduction: 16600,
  brackets: [[0, 0.10], [12800, 0.12], [52025, 0.22], [109125, 0.24], [208325, 0.32], [264550, 0.35], [661375, 0.37]],
};

export const FICA = {
  socialSecurity: 0.062, socialSecurityCap: 184500, // 2026 cap; 2027's isn't readable from SSA's site here
  medicare: 0.0145, additionalMedicare: 0.009, additionalOver: 200000,
};

export const K401_LIMIT = 25500;

// Maryland: state brackets (Tax Rate Schedule I), the $3,400 standard deduction the Comptroller uses for 2026,
// and the personal exemption, which shrinks as income rises (Form MW507, single).
export const MARYLAND = {
  standardDeduction: 3400,
  exemption: [[100000, 3200], [125000, 1600], [150000, 800], [Infinity, 0]], // [federal AGI up to, exemption]
  brackets: [[0, 0.02], [1000, 0.03], [2000, 0.04], [3000, 0.0475], [100000, 0.05], [125000, 0.0525], [150000, 0.055], [250000, 0.0575], [500000, 0.0625], [1000000, 0.065]],
  // 2026 local (county) income tax rates, on the same Maryland taxable income. Two counties use brackets.
  local: {
    'Allegany': 0.032, 'Anne Arundel': [[0, 0.027], [50000, 0.0294], [400000, 0.032]], 'Baltimore County': 0.032, 'Calvert': 0.032,
    'Caroline': 0.032, 'Carroll': 0.0303, 'Cecil': 0.0274, 'Charles': 0.0303, 'Dorchester': 0.033,
    'Frederick': [[0, 0.0225], [25000, 0.0275], [50000, 0.0296], [150000, 0.032]], 'Garrett': 0.0265, 'Harford': 0.0306,
    'Howard': 0.032, 'Kent': 0.033, 'Montgomery': 0.032, 'Prince George’s': 0.032, 'Queen Anne’s': 0.032,
    'St. Mary’s': 0.032, 'Somerset': 0.032, 'Talbot': 0.024, 'Washington': 0.0295, 'Wicomico': 0.032,
    'Worcester': 0.0225, 'Baltimore City': 0.032,
  },
};

export const DC = {
  standardDeduction: 15000, // 2026; DC sets its own from 2026 through 2029
  brackets: [[0, 0.04], [10000, 0.06], [40000, 0.065], [60000, 0.085], [250000, 0.0925], [500000, 0.0975], [1000000, 0.1075]],
};

export const VIRGINIA = {
  standardDeduction: 9200, // tax year 2027
  exemption: 930,
  brackets: [[0, 0.02], [3000, 0.03], [5000, 0.05], [17000, 0.0575]],
};

// The IRS standard mileage rate for business driving, in dollars a mile, from July 1, 2026 (72.5 cents before).
export const MILEAGE_RATE = 0.76;
