// Transferring to UMD: UMD Admissions' requirements, deadlines and the Maryland Transfer Advantage Program
// (MTAP). Copied by hand from these pages, read Dec 6, 2026. UMD's pages are the authority.

export const TRANSFER_SOURCES = {
  applicants: 'https://admissions.umd.edu/apply/transfer-applicants',
  deadlines: 'https://admissions.umd.edu/apply/application-deadlines',
  mtap: 'https://admissions.umd.edu/apply/maryland-transfer-advantage-program',
  mtapFaq: 'https://admissions.umd.edu/apply/maryland-transfer-advantage-program-faqs',
  lep: 'https://admissions.umd.edu/academics/limited-enrollment-programs',
  essay: 'https://admissions.umd.edu/apply/essay-questions',
  scholarships: 'https://admissions.umd.edu/tuition/transfer-merit-scholarships',
  shadyGrove: 'https://admissions.umd.edu/apply/shady-grove-applicants',
  preTransfer: 'https://pretransferadvising.umd.edu/',
  transferCredit: 'https://www.transfercredit.umd.edu/',
  courseDatabase: 'https://app.transfercredit.umd.edu/inst-search.html?searchType=master',
  artsys: 'https://artsys.usmd.edu/',
  checked: '2026-12-06',
};

/** "Apply as a transfer student if you … completed at least 12 semester hours or 18 quarter hours after the posted high school graduation date." */
export const MIN_TRANSFER_CREDITS = 12;
/** Fewer than this after high school: send the final high school transcript too. */
export const HS_TRANSCRIPT_BELOW = 30;
export const TRANSFER_RULES = {
  credits: 'At least 12 semester hours (or 18 quarter hours) at a regionally accredited college or university, after high school. AP/IB credits or placement tests can’t count toward this.',
  courses: 'You are expected to have completed an English composition course, and a college-level mathematics course.',
  hsTranscript: 'With fewer than 30 semester (45 quarter) hours after high school, also send your final high school transcript.',
  tests: 'UMD is test-optional through the Spring and Fall 2027 application cycles.',
  fee: 'Application fee: $80 (fee waivers must be submitted before you apply).',
  steps: ['Online application on ApplyWeb, with an essay', 'Official transcripts from every college you’ve attended', 'Your final high school transcript, if you have fewer than 30 credits', 'Test scores (optional)', 'A letter of recommendation (optional)'],
  earlyAction: 'Apply early action for priority consideration for admission and merit-based scholarships.',
};

/**
 * U.S. transfer deadlines by semester of entry (month, day). Spring's dates are in the year before
 * ("Indicates that the date is for the prior year"). Decisions: fall early action by late April, regular
 * by mid-July; spring early action by late October, regular by mid-December.
 */
export const DEADLINES = {
  fall: { earlyAction: [3, 1], regular: [6, 1], priorYear: false, eaDecision: 'by late April', regDecision: 'by mid-July' },
  spring: { earlyAction: [8, 1], regular: [11, 15], priorYear: true, eaDecision: 'by late October', regDecision: 'by mid-December' },
};

export const MTAP_COLLEGES = [
  'Anne Arundel Community College', 'Carroll Community College', 'Cecil College', 'Chesapeake College', 'College of Southern Maryland',
  'Community College of Baltimore County', 'Frederick Community College', 'Hagerstown Community College', 'Harford Community College',
  'Howard Community College', 'Montgomery College', 'Prince George’s Community College', 'Wor-Wic Community College',
];

export const MTAP = {
  what: 'MTAP gives students at participating community colleges guaranteed admission to UMD when they finish the program and apply by the early action deadline. Participants get transfer advising and can take UMD courses in winter and summer at 25% off (one course per term).',
  applyDeadlines: [[6, 1], [11, 15]],
  apply: 'Apply from the time you’re admitted to a participating community college until the MTAP deadline before your last semester. Deadlines: June 1 and November 15.',
  complete: [
    'Be in MTAP for at least one semester before you transfer',
    'Complete 30 college credits, or an associate’s degree, after high school at a partner community college',
    'Complete Fundamental Studies English and math (AP/IB can count for these, not for the 30 credits)',
    'Have at least a 3.0 cumulative GPA (a B average) from every school you’ve attended',
    'Submit the UMD transfer application by the early action deadline after the semester you finish',
  ],
  notFor: ['High school students dually enrolled at a community college', 'Students enrolled at a four-year college now', 'Students who apply to MTAP and to UMD at the same time', 'Spring-admitted freshmen, students re-enrolling at UMD, students dismissed from UMD, and students with a bachelor’s degree'],
  limits: 'MTAP gives no special consideration for Limited Enrollment Programs or any specific major, and doesn’t guarantee admission to UMD at the Universities at Shady Grove.',
};
