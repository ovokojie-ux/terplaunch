// Role families: used to classify postings, map them to UMD majors, and generate
// "preferred experiences" when a posting doesn't spell them out.

export const ROLE_FAMILIES = {
  swe: {
    label: 'Software Engineering',
    title: /\b(software|swe|developer|programmer|full[- ]?stack|front[- ]?end|back[- ]?end|web developer|mobile (?:engineer|developer)|ios engineer|android engineer|application engineer|platform engineer|sde)\b/i,
    coreSkills: ['Python', 'Java', 'JavaScript', 'Git', 'SQL', 'REST APIs', 'Testing/QA', 'Agile/Scrum'],
    experiences: [
      'A substantial software project (class, hackathon, or personal) you can link to on GitHub, ideally using {skills}',
      'A software engineering internship, co-op, or research assistant role where you shipped code that others used',
      'Contributions to a team codebase: code review, pull requests, and automated tests',
      'Coursework in data structures, algorithms, and systems (e.g., object-oriented programming, operating systems, databases)',
    ],
  },
  data: {
    label: 'Data Science & Analytics',
    title: /\b(data (?:scientist|analyst|engineer|science)|analytics|business intelligence|bi (?:analyst|developer)|machine learning|ml engineer|ai engineer|quantitative analyst|statistician|research analyst|decision scien)/i,
    coreSkills: ['Python', 'SQL', 'Statistics', 'Data Analysis', 'Data Visualization', 'Excel', 'Tableau'],
    experiences: [
      'An end-to-end analysis project: cleaning a messy real dataset, modeling it, and presenting findings with {skills}',
      'An internship or research role where your analysis informed a real decision (quantify the outcome)',
      'A dashboard or report that stakeholders actually used, built in Tableau/Power BI or code',
      'Coursework in statistics, regression, or machine learning plus a portfolio notebook or write-up',
    ],
  },
  cyber: {
    label: 'Cybersecurity',
    title: /\b(cyber|security (?:analyst|engineer|operations)|soc analyst|information security|penetration|vulnerability|threat|incident response|red team|blue team|isso|grc analyst)\b/i,
    coreSkills: ['Cybersecurity', 'Computer Networking', 'Linux', 'Security Operations (SOC)', 'Python', 'Security+'],
    experiences: [
      'Capture-the-flag (CTF) competitions or a home lab demonstrating {skills}',
      'An internship in a SOC, IT security, or risk/compliance team',
      'A security certification such as CompTIA Security+ (often required for DoD roles under DoD 8140/8570)',
      'Eligibility for a U.S. security clearance, if the role is with a federal contractor or agency',
    ],
  },
  it: {
    label: 'IT & Systems',
    title: /\b(it (?:specialist|analyst|support|technician)|help ?desk|systems? administrator|network (?:engineer|administrator|technician)|technical support|desktop support|cloud engineer|devops|site reliability|sre|infrastructure engineer|solutions engineer)\b/i,
    coreSkills: ['Linux', 'Computer Networking', 'AWS', 'Bash/Shell', 'Customer Service', 'Network+/A+'],
    experiences: [
      'Hands-on IT support experience (e.g., a campus IT help desk job) resolving real user tickets',
      'A cloud or homelab project using {skills} with documentation',
      'An entry-level certification (CompTIA A+/Network+/Security+, AWS Cloud Practitioner)',
    ],
  },
  product: {
    label: 'Product, UX & Design',
    title: /\b(product (?:manager|analyst|designer|owner)|associate product|apm|ux|ui|user experience|user researcher|interaction designer|graphic designer|visual designer|designer)\b/i,
    coreSkills: ['UI/UX Design', 'UX Research', 'Figma', 'Product Management', 'Communication'],
    experiences: [
      'A portfolio with 2–3 case studies showing your process from research to {skills}',
      'Experience running usability tests or user interviews and turning findings into changes',
      'Working with engineers on a shipped product (club app, startup, hackathon project)',
    ],
  },
  eng_mech: {
    label: 'Mechanical & Aerospace Engineering',
    title: /\b(mechanical|aerospace|propulsion|structures? engineer|thermal engineer|manufacturing engineer|design engineer|test engineer|reliability engineer|quality engineer|process engineer|mechatronics|robotics engineer|flight)\b/i,
    coreSkills: ['CAD (SolidWorks)', 'MATLAB', 'FEA/Simulation', 'GD&T', 'Manufacturing', 'Technical Writing'],
    experiences: [
      'A hands-on design-build-test project (e.g., capstone, Formula SAE/Baja, rocketry) using {skills}',
      'An engineering internship or co-op in design, test, or manufacturing',
      'Passing the FE exam (EIT) or planning to — valued for many engineering roles',
      'Lab experience with test equipment and writing technical reports',
    ],
  },
  eng_elec: {
    label: 'Electrical & Computer Engineering',
    title: /\b(electrical|electronics|hardware engineer|embedded|firmware|fpga|asic|rf engineer|signal processing|power engineer|controls engineer|computer engineer|digital design|verification engineer)\b/i,
    coreSkills: ['Circuit Design', 'Embedded Systems', 'C', 'C++', 'MATLAB', 'Test Equipment'],
    experiences: [
      'A hardware or embedded project you designed and debugged (PCB, microcontroller, FPGA) using {skills}',
      'An internship in hardware, test, or embedded software',
      'Lab experience with oscilloscopes, logic analyzers, and troubleshooting circuits',
    ],
  },
  eng_civil: {
    label: 'Civil & Environmental Engineering',
    title: /\b(civil|structural|geotechnical|transportation engineer|environmental engineer|water resources|construction|site engineer|traffic engineer|field engineer|project engineer)\b/i,
    coreSkills: ['AutoCAD', 'Structural/Civil', 'Environmental Engineering', 'Project Management', 'EIT/FE'],
    experiences: [
      'A civil/environmental internship with a consulting firm, contractor, or public agency',
      'A capstone or design project using {skills}',
      'Passing the FE exam and earning EIT status',
    ],
  },
  eng_chem: {
    label: 'Chemical, Bio & Materials Engineering',
    title: /\b(chemical engineer|process engineer|bioprocess|biomedical engineer|bioengineer|materials engineer|manufacturing associate|process development|validation engineer)\b/i,
    coreSkills: ['Chemical Process', 'Materials', 'GLP/GMP', 'MATLAB', 'Technical Writing'],
    experiences: [
      'Research or internship experience in process development, manufacturing, or a lab using {skills}',
      'Familiarity with GMP/GLP environments and documentation',
      'A design or capstone project with quantitative results',
    ],
  },
  eng_systems: {
    label: 'Systems Engineering',
    title: /\b(systems engineer|system engineer|integration engineer|requirements engineer|mission engineer|test and evaluation)\b/i,
    coreSkills: ['Systems Engineering', 'MATLAB', 'Python', 'Technical Writing', 'Agile/Scrum'],
    experiences: [
      'A team project where you owned requirements, interfaces, and verification',
      'An internship at a defense, aerospace, or government contractor',
      'Eligibility for a U.S. security clearance (common for these roles in the DC region)',
    ],
  },
  science: {
    label: 'Research & Lab Science',
    title: /\b(research (?:assistant|associate|technician|scientist)|lab(?:oratory)? (?:technician|assistant|analyst)|scientist i|associate scientist|chemist|biologist|microbiologist|technician|research specialist|physicist|geologist|meteorologist)\b/i,
    coreSkills: ['Molecular Biology', 'Analytical Chemistry', 'Lab Safety', 'Data Analysis', 'Research Methods'],
    experiences: [
      'Undergraduate research in a faculty lab using {skills}',
      'A poster or presentation (e.g., at an undergraduate research day or conference)',
      'Careful lab-notebook and protocol/SOP experience',
    ],
  },
  health: {
    label: 'Healthcare & Public Health',
    title: /\b(public health|epidemiolog|health (?:educator|analyst|program)|clinical (?:research|coordinator)|patient|medical (?:assistant|scribe)|nurse|pharmacy|community health|health equity|care coordinator|dietitian|nutrition)\b/i,
    coreSkills: ['Public Health', 'Clinical Research', 'Patient Care', 'Data Analysis', 'Communication'],
    experiences: [
      'Clinical or patient-facing experience (scribe, EMT, CNA, volunteering) using {skills}',
      'A public-health research or community-health project with measurable outcomes',
      'Human-subjects research training (e.g., CITI) and familiarity with IRB processes',
    ],
  },
  finance: {
    label: 'Finance & Banking',
    title: /\b(financial analyst|finance|investment|banking|analyst, (?:corporate|investment)|equity|credit analyst|wealth|treasury|fp&a|portfolio|trading|underwrit|actuar|risk analyst|valuation)\b/i,
    coreSkills: ['Financial Modeling', 'Financial Analysis', 'Excel', 'Accounting', 'Bloomberg/FactSet'],
    experiences: [
      'A finance internship (corporate finance, banking, or asset management)',
      'Building a 3-statement or DCF model from scratch; participation in a student-managed fund',
      'Case competitions or stock pitches using {skills}',
    ],
  },
  accounting: {
    label: 'Accounting & Audit',
    title: /\b(accountant|accounting|audit|assurance|tax (?:associate|analyst|staff)|staff accountant|bookkeep)\b/i,
    coreSkills: ['Accounting', 'Excel', 'Financial Analysis', 'CPA (eligible)'],
    experiences: [
      'An accounting/audit/tax internship (Big 4 or mid-tier firm, or corporate)',
      'Progress toward 150 credit hours for CPA eligibility',
      'VITA (Volunteer Income Tax Assistance) or bookkeeping experience using {skills}',
    ],
  },
  consulting: {
    label: 'Consulting & Business Analysis',
    title: /\b(consultant|consulting|business analyst|strategy analyst|management analyst|program analyst|operations analyst|associate, strategy|advisory)\b/i,
    coreSkills: ['Consulting', 'Business Analysis', 'Excel', 'Microsoft Office', 'Communication', 'Problem Solving'],
    experiences: [
      'Case competitions or a pro-bono student consulting project with a real client',
      'An internship in consulting, strategy, or operations using {skills}',
      'A leadership role in a student organization with a measurable result',
    ],
  },
  marketing: {
    label: 'Marketing, Communications & PR',
    title: /\b(marketing|communications|public relations|pr (?:associate|coordinator)|social media|content|brand|digital media|copywriter|community manager|events? coordinator|media (?:planner|buyer))\b/i,
    coreSkills: ['Digital Marketing', 'Social Media', 'Copywriting & Editing', 'Market Research', 'Adobe Creative Suite'],
    experiences: [
      'Running social media or campaigns for a club, department, or small business — with numbers (followers, engagement, sign-ups)',
      'A writing or content portfolio demonstrating {skills}',
      'A marketing or communications internship',
    ],
  },
  journalism: {
    label: 'Journalism & Media',
    title: /\b(reporter|journalist|editor|producer|news|multimedia|correspondent|fact[- ]checker|writer)\b/i,
    coreSkills: ['Journalism', 'Copywriting & Editing', 'Video & Audio Production', 'Social Media'],
    experiences: [
      'Published clips (student newspaper, campus radio/TV, or a news service)',
      'A newsroom internship using {skills}',
      'Multimedia storytelling: video, audio, or data journalism samples',
    ],
  },
  policy: {
    label: 'Government, Policy & Intelligence',
    title: /\b(policy|legislative|government|public affairs|intelligence analyst|all[- ]source|analyst, (?:intelligence|policy)|program assistant|research assistant, policy|congressional|advocacy|fellow|foreign service|international affairs)\b/i,
    coreSkills: ['Policy Analysis', 'Research Methods', 'Copywriting & Editing', 'Data Analysis', 'Intelligence Analysis'],
    experiences: [
      'A Capitol Hill, agency, think-tank, or advocacy internship',
      'A policy memo or research paper demonstrating {skills}',
      'Eligibility for a U.S. security clearance (common for federal and intel roles)',
    ],
  },
  legal: {
    label: 'Legal',
    title: /\b(paralegal|legal assistant|legal analyst|compliance analyst|law clerk|litigation)\b/i,
    coreSkills: ['Legal Research', 'Copywriting & Editing', 'Attention to Detail'],
    experiences: [
      'Mock trial, moot court, or legal-clinic participation',
      'A law-firm, court, or compliance internship using {skills}',
    ],
  },
  education: {
    label: 'Education & Youth',
    title: /\b(teacher|teaching|tutor|educator|instructional|curriculum|corps member|admissions counselor|academic advisor|youth|camp)\b/i,
    coreSkills: ['Teaching & Tutoring', 'Youth Programs', 'Communication'],
    experiences: [
      'Teaching, tutoring, or mentoring experience with measurable student outcomes',
      'Student teaching or classroom observation hours',
      'Program or curriculum design using {skills}',
    ],
  },
  nonprofit: {
    label: 'Nonprofit & Social Impact',
    title: /\b(nonprofit|program coordinator|program associate|outreach|development (?:associate|coordinator)|community (?:organizer|engagement)|americorps|volunteer coordinator|case manager)\b/i,
    coreSkills: ['Community Outreach', 'Grant Writing', 'Project Management', 'Communication'],
    experiences: [
      'Leading a service project or campus organization initiative end-to-end',
      'Fundraising, grant writing, or volunteer coordination using {skills}',
    ],
  },
  operations: {
    label: 'Operations & Supply Chain',
    title: /\b(supply chain|logistics|operations (?:associate|coordinator|specialist|manager)|procurement|buyer|inventory|planner|purchasing|warehouse|fulfillment)\b/i,
    coreSkills: ['Supply Chain', 'Excel', 'Data Analysis', 'Project Management'],
    experiences: [
      'An operations or supply chain internship with a process-improvement result',
      'A data-driven project (forecasting, inventory, routing) using {skills}',
    ],
  },
  sales: {
    label: 'Sales & Customer Success',
    title: /\b(sales|account (?:executive|manager|representative)|business development|bdr|sdr|customer success|client (?:associate|services)|relationship banker)\b/i,
    coreSkills: ['Sales', 'Salesforce/CRM', 'Communication', 'Customer Service'],
    experiences: [
      'Customer-facing work with a quantified result (revenue, retention, satisfaction)',
      'Sales or fundraising experience (e.g., club sponsorships) using {skills}',
    ],
  },
  hr: {
    label: 'Human Resources & Recruiting',
    title: /\b(human resources|hr (?:assistant|coordinator|generalist)|recruit(?:er|ing coordinator)|talent|people operations)\b/i,
    coreSkills: ['Human Resources', 'Communication', 'Microsoft Office'],
    experiences: ['HR, recruiting, or onboarding experience in a club or internship using {skills}'],
  },
  architecture: {
    label: 'Architecture, Planning & Real Estate',
    title: /\b(architect(?:ural)?(?! (?:solutions|software|cloud|data))|urban planner|planning (?:assistant|technician)|real estate|landscape architect|preservation)\b/i,
    coreSkills: ['Architecture Design', 'AutoCAD', 'Adobe Creative Suite', 'GIS'],
    experiences: ['A design portfolio and studio work using {skills}', 'An internship at a design, planning, or development firm'],
  },
  environment: {
    label: 'Environment, Sustainability & Agriculture',
    title: /\b(environmental|sustainability|conservation|climate|energy analyst|agricultur|soil|forestry|wildlife|natural resources|ecolog)\b/i,
    coreSkills: ['GIS', 'Field Research', 'Data Analysis', 'Environmental Engineering', 'Policy Analysis'],
    experiences: ['Field or lab research on an environmental question using {skills}', 'An internship with an agency, nonprofit, or sustainability office'],
  },
  arts: {
    label: 'Arts, Music & Performance',
    title: /\b(artist|musician|theater|theatre|dance|gallery|museum|curator|production assistant|stage manager|arts administrat)\b/i,
    coreSkills: ['Adobe Creative Suite', 'Project Management', 'Communication'],
    experiences: ['A portfolio, performance record, or exhibition history', 'Arts-administration or production experience using {skills}'],
  },
};

export function classifyRole(title = '', description = '') {
  const t = String(title);
  for (const [key, fam] of Object.entries(ROLE_FAMILIES)) {
    if (fam.title.test(t)) return key;
  }
  // Fall back to description, but only the first 600 chars (role summary) to limit noise.
  const d = String(description).slice(0, 600);
  for (const [key, fam] of Object.entries(ROLE_FAMILIES)) {
    if (fam.title.test(d)) return key;
  }
  return null;
}
