// Seeds FICTIONAL demo data so the interface can be developed and previewed without live sources.
// Every employer and event here is made up and marked demo=1; the UI shows a "Demo data" banner.
// Run with DEMO=1 (npm run seed:demo && DEMO=1 npm start). Never enable DEMO on a public deployment.

import { getDb, nowIso } from '../server/db.js';
import { processRaw } from '../server/pipeline/ingest.js';
import { DedupeIndex } from '../server/pipeline/dedupe.js';
import { computeTrust } from '../server/pipeline/verify.js';
import { upsertEvent } from '../server/events/ingest.js';

const db = getDb();
db.exec(`DELETE FROM jobs WHERE demo = 1; DELETE FROM events WHERE demo = 1;`);
db.exec(`DELETE FROM job_sources WHERE source LIKE 'demo%'; DELETE FROM event_sources WHERE source LIKE 'demo%';`);

const daysAgo = d => new Date(Date.now() - d * 86400000).toISOString();
const inDays = (d, h = 18, m = 0) => { const t = new Date(); t.setDate(t.getDate() + d); t.setHours(h, m, 0, 0); return t.toISOString(); };
const dateIn = d => inDays(d).slice(0, 10);

const J = (o) => ({ isDirect: true, platform: 'greenhouse', postedAt: daysAgo(o.age ?? 3), ...o, source: o.source || `demo-${o.platform || 'greenhouse'}:${o.company.toLowerCase().replace(/\W+/g, '')}`, sourceJobId: o.sourceJobId || o.title + o.location });

const jobs = [
  J({ title: 'Software Engineer I (New Grad 2027)', company: 'Example Orbital Systems (Demo)', companyDomain: 'example.com', location: 'Greenbelt, MD', url: 'https://example.com/careers/se1', applyUrl: 'https://example.com/careers/se1/apply',
    descriptionText: `About the Role
Example Orbital Systems builds ground software for small-satellite missions. As a Software Engineer I you will write and test the services that schedule satellite passes and process telemetry, working alongside flight engineers.

What You'll Do:
• Build Python and Java services deployed on AWS
• Write unit tests and take part in code reviews
• Work with mission operators to turn requirements into features
• Improve monitoring dashboards for on-call engineers

Basic Qualifications:
• Bachelor's degree in Computer Science, Computer Engineering, Mathematics, or a related field by June 2027
• Experience with Python, SQL, and Git from coursework, projects, or internships
• Ability to obtain and maintain a Secret security clearance; U.S. citizenship required

Preferred Qualifications:
• Experience with Docker and Kubernetes
• Coursework in operating systems or distributed systems
• Hackathon or team project experience

Compensation: $88,000 - $104,000 per year. Hybrid: 3 days per week onsite.
Apply by ${dateIn(24)}. Start date: June 2027.
Several of our engineers are University of Maryland alumni and we recruit at College Park every fall.` }),
  // Same job, reposted on LinkedIn — should MERGE into the one above.
  J({ title: 'Software Engineer I - New Grad 2027', company: 'Example Orbital Systems, Inc. (Demo)', location: 'Greenbelt, Maryland, United States', platform: 'linkedin', isDirect: false, source: 'demo-linkedin', url: 'https://www.linkedin.com/jobs/view/0000000001', applyUrl: 'https://example.com/careers/se1/apply',
    descriptionText: 'Example Orbital Systems builds ground software for small-satellite missions. As a Software Engineer I you will write and test the services that schedule satellite passes and process telemetry.' }),
  J({ title: 'Data Analyst, Public Health Programs', company: 'Sample Health Research Institute (Demo)', companyDomain: 'example.org', location: 'Rockville, MD', platform: 'lever', url: 'https://example.org/jobs/data-analyst', applyUrl: 'https://example.org/jobs/data-analyst/apply', age: 1,
    descriptionText: `Position Summary
Join a small team that evaluates community health programs for state and federal partners. You'll clean survey and claims data, build dashboards, and help write reports that program managers use to decide where to invest.

Responsibilities
• Clean and analyze survey data in R or Python
• Build Tableau dashboards for program partners
• Draft sections of evaluation reports and briefs

Requirements
• Bachelor's degree in Public Health Science, Statistics, Economics, or a related field
• Coursework in statistics or regression
• Strong written communication

Preferred
• Experience with SQL
• Familiarity with Tableau or Power BI
• Research experience with human-subjects data

Salary range: $62,000–$70,000 annually. Hybrid schedule. We are unable to sponsor employment visas.` }),
  J({ title: 'Associate Mechanical Engineer', company: 'Demo Propulsion Labs', companyDomain: 'example.net', location: 'Columbia, MD', platform: 'workday', age: 6, url: 'https://example.net/jobs/ame', applyUrl: 'https://example.net/jobs/ame',
    descriptionText: `Overview
Design and test components for small rocket engines in our Columbia, MD facility.

What you will do:
• Create 3D models and drawings in SolidWorks using GD&T
• Run thermal and structural FEA in ANSYS
• Support hot-fire testing and write test reports

Minimum Qualifications:
• B.S. in Mechanical Engineering or Aerospace Engineering
• 0-2 years of experience (internships, co-ops, and student teams count)
• Hands-on fabrication experience

Preferred Qualifications:
• Formula SAE, rocketry, or similar design-build-test team experience
• Familiarity with MATLAB
• EIT certification or plans to take the FE exam

Pay: $74,000 - $86,000 / year. On-site. Must be a U.S. person per ITAR.` }),
  J({ title: 'Financial Analyst, Corporate FP&A Rotational Program', company: 'Demo Capital Partners', companyDomain: 'example.com', location: 'McLean, VA', platform: 'workday', age: 9, url: 'https://example.com/demo-capital/fpa', applyUrl: 'https://example.com/demo-capital/fpa',
    descriptionText: `Program Overview
A two-year rotational program for recent graduates across forecasting, budgeting, and investor relations.

Responsibilities:
• Build and maintain financial models and monthly forecasts in Excel
• Prepare variance analysis for business leaders
• Present findings in PowerPoint to senior managers

Basic Qualifications:
• Bachelor's degree in Finance, Accounting, Economics, or a related field, conferred between December 2026 and June 2027
• Minimum GPA of 3.3
• Advanced Excel skills

Preferred Qualifications:
• Prior finance internship
• Experience with financial modeling or valuation
• Leadership in a student organization

Base salary: $80,000 - $90,000. Hybrid. Applications close ${dateIn(10)}.` }),
  J({ title: 'Policy Associate, Technology & Innovation', company: 'Example Civic Institute (Demo)', companyDomain: 'example.org', location: 'Washington, DC', platform: 'ashby', age: 2, url: 'https://example.org/civic/policy-associate', applyUrl: 'https://example.org/civic/policy-associate',
    descriptionText: `About the role
Support research and outreach on state technology policy. You'll track legislation, draft memos, and help organize briefings on Capitol Hill.

What you'll do
• Research and summarize state and federal legislation
• Draft policy memos and blog posts
• Coordinate events with coalition partners

What we're looking for
• Bachelor's degree in Public Policy, Government and Politics, Economics, or a related field
• Excellent writing and editing skills
• Interest in technology policy

Nice to have
• Capitol Hill or think-tank internship
• Data analysis skills in Excel or R

$58,000 – $64,000 per year. Hybrid (2 days in our Dupont Circle office).` }),
  J({ title: 'Junior Cybersecurity Analyst (SOC)', company: 'Sample Defense Solutions (Demo)', companyDomain: 'example.com', location: 'Annapolis Junction, MD', platform: 'greenhouse', age: 4, url: 'https://example.com/sds/soc', applyUrl: 'https://example.com/sds/soc',
    descriptionText: `Job Description
Monitor and respond to security alerts for a federal customer in a 24x7 security operations center.

Responsibilities
• Triage SIEM alerts in Splunk and escalate incidents
• Document findings and contribute to incident response playbooks

Required Qualifications
• Active TS/SCI clearance with polygraph
• CompTIA Security+ certification (DoD 8140)
• Familiarity with Linux and TCP/IP networking

Preferred Qualifications
• Capture-the-flag experience
• Python scripting

Salary range $70,000-$95,000. Shift work required. On-site.` }),
  J({ title: 'Marketing Coordinator', company: 'Demo Outdoor Gear Co.', companyDomain: 'example.com', location: 'Baltimore, MD', platform: 'smartrecruiters', age: 12, url: 'https://example.com/gear/marketing', applyUrl: 'https://example.com/gear/marketing',
    descriptionText: `The Role
Help plan and launch seasonal campaigns across email, social media, and retail partners.

Responsibilities:
• Schedule social media content and report on engagement
• Write email marketing copy and coordinate photo shoots
• Track campaign results in Google Analytics

Qualifications:
• Bachelor's degree in Marketing, Communication, Journalism, or a related field
• Strong copywriting and editing skills
• Experience with Adobe Creative Suite

Bonus:
• Experience running social media for a club or small business
• Familiarity with HubSpot

$52,000 - $58,000 / year. Hybrid.` }),
  J({ title: 'Laboratory Technician I', company: 'Sample BioManufacturing (Demo)', companyDomain: 'example.org', location: 'Gaithersburg, MD', platform: 'lever', age: 5, url: 'https://example.org/bio/lab-tech', applyUrl: 'https://example.org/bio/lab-tech',
    descriptionText: `Summary
Perform routine quality-control testing for cell therapy manufacturing in a GMP environment.

Duties:
• Run ELISA and qPCR assays following SOPs
• Maintain cell cultures using aseptic technique
• Record results accurately in electronic lab notebooks

Requirements:
• B.S. in Biological Sciences, Biochemistry, Bioengineering, or a related field
• Undergraduate lab experience
• Attention to detail

Preferred:
• Experience in a GMP or GLP laboratory
• Familiarity with HPLC

$55,000 - $63,000 annually. On-site, Monday–Friday.` }),
  J({ title: 'Associate Civil Engineer - Transportation', company: 'Example Infrastructure Group (Demo)', companyDomain: 'example.net', location: 'Arlington, VA', platform: 'greenhouse', age: 15, url: 'https://example.net/infra/ace', applyUrl: 'https://example.net/infra/ace',
    descriptionText: `What you'll do
Design roadway improvements and prepare plan sets for state DOT clients.

• Prepare drawings in AutoCAD Civil 3D
• Perform traffic and stormwater calculations
• Visit project sites with senior engineers

Qualifications
• B.S. in Civil Engineering
• EIT certification or passing the FE exam within one year
• Valid driver's license

Preferred Qualifications
• Transportation engineering internship
• Experience with MicroStation

$72,000 - $80,000. Hybrid.` }),
  J({ title: 'Staff Accountant (Entry Level)', company: 'Demo & Associates CPAs', companyDomain: 'example.com', location: 'Bethesda, MD', platform: 'greenhouse', age: 7, url: 'https://example.com/cpa/staff', applyUrl: 'https://example.com/cpa/staff',
    descriptionText: `Overview
Join our audit and tax practice serving nonprofits and small businesses.

Responsibilities
• Prepare journal entries and account reconciliations
• Assist on audit fieldwork and tax returns

Requirements
• Bachelor's degree in Accounting
• CPA eligible (150 credit hours) or on track
• Proficiency in Microsoft Excel

Salary: $65,000 to $72,000. Hybrid.` }),
  J({ title: 'UX Designer (Early Career)', company: 'Example Learning Apps (Demo)', companyDomain: 'example.com', location: 'Remote (US)', platform: 'ashby', age: 1, url: 'https://example.com/learning/ux', applyUrl: 'https://example.com/learning/ux',
    descriptionText: `About the role
Design features for an education app used by middle-school teachers. This is a fully remote position in the United States.

What you'll do
• Run user interviews and usability testing with teachers
• Create wireframes and prototypes in Figma
• Work with engineers to ship features

You have
• A portfolio with 2–3 case studies
• Experience with Figma
• Understanding of WCAG accessibility guidelines

$75,000 – $88,000. Remote (US). We will consider visa sponsorship for this role.` }),
  // Staffing-agency repost of the Data Analyst job (near-identical description, different company) → merged as a repost.
  J({ title: 'Data Analyst - Public Health', company: 'Demo Talent Staffing Solutions', location: 'Rockville, MD', platform: 'indeed', isDirect: false, source: 'demo-indeed', age: 1, url: 'https://www.indeed.com/viewjob?jk=demo0000001', applyUrl: 'https://www.indeed.com/viewjob?jk=demo0000001',
    descriptionText: `Position Summary
Join a small team that evaluates community health programs for state and federal partners. You'll clean survey and claims data, build dashboards, and help write reports that program managers use to decide where to invest.

Responsibilities
• Clean and analyze survey data in R or Python
• Build Tableau dashboards for program partners
• Draft sections of evaluation reports and briefs

Requirements
• Bachelor's degree in Public Health Science, Statistics, Economics, or a related field
• Coursework in statistics or regression
• Strong written communication

Preferred
• Experience with SQL
• Familiarity with Tableau or Power BI
• Research experience with human-subjects data

Salary range: $62,000–$70,000 annually. Hybrid schedule. We are unable to sponsor employment visas.` }),
  // Scam pattern → flagged and hidden by default.
  J({ title: 'Remote Data Entry Assistant - Start Today', company: 'Demo Quick Hire', location: 'Remote', platform: 'web', isDirect: false, source: 'demo-web', age: 2, url: 'https://example.invalid/jobs/1', applyUrl: 'https://example.invalid/jobs/1',
    descriptionText: 'No experience needed, start today and earn $45/hr. Interview will be conducted on Telegram. You will receive a check to deposit and purchase equipment from our vendor. Send your resume to quickhire.demo@gmail.com.' }),
  // Fictional internships, so the "who can apply" check (class year, graduation date, GPA) can be previewed.
  J({ title: 'Software Engineering Intern (Summer 2027)', company: 'Example Orbital Systems (Demo)', companyDomain: 'example.com', location: 'Greenbelt, MD', age: 2, url: 'https://example.com/careers/swe-intern', applyUrl: 'https://example.com/careers/swe-intern',
    descriptionText: `Summer internship on our ground-software team. You'll build Python tools that check satellite telemetry and present your project at the end of the summer.

Requirements:
• Open to rising juniors and seniors pursuing a degree in Computer Science or a related field
• Minimum GPA of 3.0
• Python or Java from coursework or projects
• Git` }),
  J({ title: 'Explore Internship for First- and Second-Year Students', company: 'Example Learning Apps (Demo)', companyDomain: 'example.com', location: 'Remote (US)', platform: 'ashby', age: 3, url: 'https://example.com/learning/explore', applyUrl: 'https://example.com/learning/explore',
    descriptionText: `A 10-week paid summer internship for first- and second-year students who are curious about building software and designing apps. You'll rotate between engineering and design and pair with a mentor.

What we look for:
• Currently enrolled freshmen or sophomores at a U.S. college
• Some experience with HTML/CSS, JavaScript or Python (classes count)
• No prior internship needed` }),
  J({ title: 'Audit Intern, Summer 2027', company: 'Demo & Associates CPAs', companyDomain: 'example.com', location: 'Bethesda, MD', age: 6, url: 'https://example.com/cpa/audit-intern', applyUrl: 'https://example.com/cpa/audit-intern',
    descriptionText: `Join our audit team for the summer and work on real client engagements.

Qualifications:
• Pursuing a bachelor's degree in Accounting
• Graduating between December 2027 and June 2028
• Cumulative GPA of 3.2 or higher
• Excel` }),
  J({ title: 'Senior Software Engineer', company: 'Example Orbital Systems (Demo)', location: 'Greenbelt, MD', platform: 'greenhouse', descriptionText: 'Senior role requiring 7+ years of experience with distributed systems.', url: 'https://example.com/careers/senior' }),
];

const idx = new DedupeIndex();
const outcomes = {};
for (const raw of jobs) {
  const o = processRaw(raw, idx, { demo: true, now: nowIso() });
  outcomes[o] = (outcomes[o] || 0) + 1;
}
for (const row of db.prepare('SELECT * FROM jobs WHERE demo = 1').all()) {
  const sources = db.prepare('SELECT * FROM job_sources WHERE job_id = ?').all(row.id);
  db.prepare('UPDATE job_sources SET last_checked_at = ? WHERE job_id = ?').run(nowIso(), row.id);
  const trust = await computeTrust(row, sources.map(s => ({ ...s, last_checked_at: nowIso() })), { checkDomain: false });
  db.prepare('UPDATE jobs SET trust_json = ?, last_verified_at = ? WHERE id = ?').run(JSON.stringify(trust), nowIso(), row.id);
}

const E = (o) => ({ source: 'demo-terplink', sourceId: o.name, imageUrl: null, perks: [], categories: [], url: null, ...o });
const events = [
  E({ name: 'Resume Review Drop-in (Demo)', organization: 'Example Career Office (Demo)', startsAt: inDays(1, 13), endsAt: inDays(1, 15), location: 'Sample Hall, Room 101', description: 'Bring a printed or digital resume for quick feedback on formatting, bullet points, and keywords. Walk-ins welcome.', categories: ['Career Development'] }),
  E({ name: 'Hack Night: Build a Portfolio Project (Demo)', organization: 'Example Coding Club (Demo)', startsAt: inDays(2, 19), endsAt: inDays(2, 22), location: 'Demo Computing Center, Lab 2', description: 'Team up and start a project with Python, React, or Docker. Mentors on hand. Free pizza provided.', perks: ['Free Food'], categories: ['Technology'] }),
  E({ name: 'Federal Careers Info Session: Pathways & Clearances (Demo)', organization: 'Example Policy Society (Demo)', startsAt: inDays(4, 17, 30), endsAt: inDays(4, 18, 30), location: 'Sample Hall, Auditorium', description: 'Learn how USAJOBS Recent Graduates hiring works, what a security clearance involves, and how to write a federal resume. Alumni panel included.', categories: ['Career Development'] }),
  E({ name: 'Intro to SolidWorks & GD&T Workshop (Demo)', organization: 'Example Engineering Society (Demo)', startsAt: inDays(5, 18), endsAt: inDays(5, 20), location: 'Demo Engineering Building, Room 1100', description: 'Hands-on CAD workshop covering parts, assemblies, drawings, and GD&T basics. Laptops with SolidWorks provided.', categories: ['Engineering'] }),
  E({ name: 'Case Competition Kickoff (Demo)', organization: 'Example Consulting Club (Demo)', startsAt: inDays(7, 18), endsAt: inDays(7, 19, 30), location: 'Sample Business Hall, Forum', description: 'Form teams for the fall case competition. Learn the case framework and meet consulting recruiters. Business casual.', categories: ['Business'] }),
  E({ name: 'Excel Financial Modeling Bootcamp (Demo)', organization: 'Example Finance Association (Demo)', startsAt: inDays(8, 17), endsAt: inDays(8, 19), location: 'Sample Business Hall, Lab B', description: 'Build a three-statement model and DCF from scratch. Great prep for finance interviews.', categories: ['Business'] }),
  E({ name: 'Undergraduate Research Poster Practice (Demo)', organization: 'Example Research Office (Demo)', startsAt: inDays(10, 15), endsAt: inDays(10, 17), location: 'Demo Library, Room 2', description: 'Practice presenting your research poster and get feedback from faculty and graduate students.', categories: ['Research'] }),
  E({ name: 'Game Night (Demo)', organization: 'Example Social Club (Demo)', startsAt: inDays(3, 20), endsAt: inDays(3, 23), location: 'Sample Student Union, Room 0105', description: 'Board games and snacks. Everyone welcome.', perks: ['Free Food'], categories: ['Social'] }),
  E({ name: 'Mock Interview Night with Alumni (Demo)', organization: 'Example Career Office (Demo)', startsAt: inDays(12, 18), endsAt: inDays(12, 20), location: 'Sample Hall, Room 205', description: 'Practice behavioral and technical interviews with alumni volunteers. Sign-up required.', categories: ['Career Development'] }),
];
const evOut = {};
for (const e of events) { const o = upsertEvent(e, { demo: true }); evOut[o] = (evOut[o] || 0) + 1; }
// A duplicate of the hack night from a second source (should merge).
upsertEvent(E({ source: 'demo-ics', name: 'Hack Night - Build a Portfolio Project (Demo)', organization: 'Example Coding Club (Demo)', startsAt: inDays(2, 19), endsAt: inDays(2, 22), location: 'Demo Computing Center, Lab 2', description: 'Same event from the club calendar feed.' }), { demo: true });

console.log('Demo jobs:', outcomes, '| Demo events:', evOut);
console.log('All demo employers/events are fictional. Start with: DEMO=1 npm start');
process.exit(0);
