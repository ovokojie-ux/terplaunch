// How long security clearance background investigations take, from the federal government's own progress
// report on personnel vetting (Trusted Workforce 2.0 Quarterly Progress Report, FY2026 Q3, by the Security,
// Suitability, and Credentialing Performance Accountability Council; on Performance.gov, read Dec 6, 2026).
// Numbers copied from the report's "Background Investigations" table (page 4): average days for DCSA, the
// largest provider of government background investigations, to finish initial investigations.
// High Risk cases include Top Secret clearances; Moderate Risk cases include Secret (the report's words).
// This is the investigation step only. The whole process (forms, investigation, decision) takes longer.

export const CLEARANCE_TIMES = {
  source: 'Trusted Workforce 2.0 Quarterly Progress Report, FY2026 Q3 (Performance.gov)',
  url: 'https://www.performance.gov/trusted-workforce/',
  read: '2026-12-06',
  quarter: 'April to June 2026', // federal fiscal year 2026, third quarter
  topSecret: { tier: 'High Risk', allCases: 82, fastest90: 67, goal: 45 },
  secret: { tier: 'Moderate Risk', allCases: 57, fastest90: 49, goal: 15 },
  // "approximately 80% based on available data" of people being vetted don't wait for the final decision to
  // start work (a preliminary determination). From the report's supplemental metrics, page 6.
  startBeforeFinal: 80,
};
