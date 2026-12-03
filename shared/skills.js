// Skills taxonomy + extraction. Isomorphic.
// Each skill: [canonical name, category, ...aliases]. Aliases are matched case-insensitively
// on word boundaries; special characters (C++, C#, .NET, Node.js) are handled explicitly.

import { escapeRegex } from './text.js';

export const SKILL_CATEGORIES = {
  programming: 'Programming languages',
  web: 'Web & mobile',
  data: 'Data, analytics & AI',
  cloud: 'Cloud, DevOps & systems',
  security: 'Cybersecurity',
  eng: 'Engineering tools & methods',
  hardware: 'Electrical & hardware',
  lab: 'Science & lab',
  finance: 'Finance & accounting',
  business: 'Business, consulting & operations',
  marketing: 'Marketing, communications & media',
  design: 'Design & UX',
  policy: 'Policy, research & social science',
  health: 'Health & clinical',
  education: 'Education & community',
  soft: 'Professional skills',
  language: 'Languages',
  cert: 'Certifications',
};

const RAW = [
  // Programming
  ['Python', 'programming', 'python', 'python3'],
  ['Java', 'programming', 'java(?!script)'],
  ['JavaScript', 'programming', 'javascript', 'js', 'ecmascript'],
  ['TypeScript', 'programming', 'typescript'],
  ['C', 'programming', 'c(?=\\s*(?:/|,|and|or)\\s*c\\+\\+)', 'c programming', 'ansi c', 'embedded c'],
  ['C++', 'programming', 'c\\+\\+', 'cpp'],
  ['C#', 'programming', 'c#', 'c sharp'],
  ['Go', 'programming', 'golang', 'go(?= (?:language|programming|developer))'],
  ['Rust', 'programming', 'rust(?! ?belt)'],
  ['Ruby', 'programming', 'ruby'],
  ['PHP', 'programming', 'php'],
  ['Swift', 'programming', 'swift(?=\\s*(?:/|,|and|or)\\s*(?:objective-c|kotlin|ios))', 'swift programming', 'objective-c'],
  ['Kotlin', 'programming', 'kotlin'],
  ['Scala', 'programming', 'scala'],
  ['R', 'programming', 'r(?= (?:programming|language|studio|shiny))', 'rstudio', 'r/python', 'python/r', 'python or r', 'r or python', 'python, r', 'sas, r', 'r, python'],
  ['MATLAB', 'programming', 'matlab', 'simulink'],
  ['SQL', 'programming', 'sql', 't-sql', 'pl/sql', 'postgresql', 'postgres', 'mysql', 'sql server', 'sqlite'],
  ['Bash/Shell', 'programming', 'bash', 'shell scripting', 'powershell', 'shell scripts'],
  ['Julia', 'programming', 'julia(?= (?:language|programming))'],
  ['Fortran', 'programming', 'fortran'],
  ['Assembly', 'programming', 'assembly language', 'x86 assembly', 'arm assembly'],
  ['VBA', 'programming', 'vba', 'excel macros'],
  ['Haskell/OCaml', 'programming', 'haskell', 'ocaml', 'functional programming'],

  // Web & mobile
  ['React', 'web', 'react\\.js', 'reactjs', 'react native', 'react(?=\\s*(?:,|/|\\)|redux|hooks|components?|framework|front[- ]?end|applications?|developer))', 'react(?= (?:and|or) (?:angular|vue|typescript|node|redux|javascript))', '(?:with|in|using|and|or|like) react(?!\\s+(?:to|quickly|swiftly|appropriately|accordingly|calmly|positively))', 'react(?=\\s*(?:\\n|$|\\.\\s))', '(?:angular|vue|typescript|javascript|redux|node(?:\\.js)?),? (?:and |or )?react'],
  ['Angular', 'web', 'angular(?:js)?'],
  ['Vue', 'web', 'vue(?:\\.js)?'],
  ['Node.js', 'web', 'node\\.?js'],
  ['Express', 'web', 'express\\.?js'],
  ['Django', 'web', 'django'],
  ['Flask/FastAPI', 'web', 'flask', 'fastapi'],
  ['Spring', 'web', 'spring boot', 'spring framework', 'spring mvc'],
  ['.NET', 'web', '\\.net', 'asp\\.net', 'dotnet', '\\.net core'],
  ['Ruby on Rails', 'web', 'rails', 'ruby on rails'],
  ['HTML/CSS', 'web', 'html5?', 'css3?', 'sass', 'tailwind'],
  ['REST APIs', 'web', 'rest(?:ful)? apis?', 'rest services', 'restful', 'web services', 'api development'],
  ['GraphQL', 'web', 'graphql'],
  ['iOS', 'web', 'ios development', 'ios', 'swiftui', 'xcode'],
  ['Android', 'web', 'android'],
  ['Microservices', 'web', 'microservices?'],

  // Data & AI
  ['Machine Learning', 'data', 'machine learning', 'ml(?= (?:models?|engineer|pipelines?|ops))', 'supervised learning', 'predictive model(?:ing|s)?'],
  ['Deep Learning', 'data', 'deep learning', 'neural networks?', 'cnns?', 'transformers?(?= models?)'],
  ['PyTorch', 'data', 'pytorch'],
  ['TensorFlow', 'data', 'tensorflow', 'keras'],
  ['scikit-learn', 'data', 'scikit-learn', 'sklearn'],
  ['pandas/NumPy', 'data', 'pandas', 'numpy', 'scipy'],
  ['LLMs & Generative AI', 'data', 'llms?', 'large language models?', 'generative ai', 'genai', 'prompt engineering', 'rag(?= pipelines?| systems?| applications?)', 'retrieval[- ]augmented'],
  ['NLP', 'data', 'nlp', 'natural language processing'],
  ['Computer Vision', 'data', 'computer vision', 'opencv', 'image processing'],
  ['Statistics', 'data', 'statistics', 'statistical (?:analysis|modeling|methods)', 'regression', 'hypothesis testing', 'a/b testing', 'econometrics', 'biostatistics'],
  ['Data Analysis', 'data', 'data analysis', 'data analytics', 'analyze data', 'analyzing data', 'quantitative analysis'],
  ['Data Visualization', 'data', 'data visualization', 'dashboards?', 'visualizations?'],
  ['Tableau', 'data', 'tableau'],
  ['Power BI', 'data', 'power ?bi'],
  ['Excel', 'data', 'microsoft excel', 'ms excel', 'advanced excel', 'excel(?=\\s*(?:,|/|\\)|;|and |spreadsheets?|skills|formulas|macros|models?|modeling|pivot|vba|\\.|$))', 'spreadsheets?', 'pivot tables?', 'vlookup', 'xlookup'],
  ['SAS', 'data', 'sas(?! ?token)'],
  ['SPSS/Stata', 'data', 'spss', 'stata'],
  ['Spark/Big Data', 'data', 'apache spark', 'pyspark', 'spark(?= (?:sql|streaming|jobs?|clusters?))', 'hadoop', 'databricks', 'big data', 'kafka'],
  ['Data Engineering', 'data', 'etl', 'elt', 'data pipelines?', 'data engineering', 'airflow', 'dbt', 'data warehous(?:e|ing)', 'snowflake', 'redshift', 'bigquery'],
  ['GIS', 'data', 'gis', 'arcgis', 'qgis', 'geospatial'],
  ['Jupyter', 'data', 'jupyter'],

  // Cloud & DevOps
  ['AWS', 'cloud', 'aws', 'amazon web services', 'ec2', 's3', 'lambda(?= functions)'],
  ['Azure', 'cloud', 'azure', 'microsoft azure'],
  ['Google Cloud', 'cloud', 'gcp', 'google cloud'],
  ['Docker', 'cloud', 'docker', 'containeriz(?:ation|ed)'],
  ['Kubernetes', 'cloud', 'kubernetes', 'k8s', 'openshift', 'eks', 'aks'],
  ['Terraform/IaC', 'cloud', 'terraform', 'infrastructure as code', 'cloudformation', 'ansible'],
  ['CI/CD', 'cloud', 'ci/cd', 'continuous integration', 'jenkins', 'github actions', 'gitlab ci'],
  ['Git', 'cloud', 'git', 'github', 'gitlab', 'version control', 'bitbucket'],
  ['Linux', 'cloud', 'linux', 'unix', 'red hat', 'rhel', 'ubuntu'],
  ['Computer Networking', 'cloud', 'tcp/ip', 'computer networking', 'network engineering', 'network protocols', 'dns', 'cisco', 'ccna', 'lan/wan'],
  ['Distributed Systems', 'cloud', 'distributed systems', 'high[- ]availability systems'],
  ['Agile/Scrum', 'cloud', 'agile', 'scrum', 'kanban', 'jira', 'sprint'],
  ['Testing/QA', 'cloud', 'unit test(?:s|ing)?', 'test automation', 'selenium', 'pytest', 'junit', 'qa testing', 'quality assurance'],
  ['Databases', 'cloud', 'databases?', 'nosql', 'mongodb', 'dynamodb', 'cassandra', 'redis', 'oracle database'],

  // Security
  ['Cybersecurity', 'security', 'cyber ?security', 'information security', 'infosec'],
  ['Network Security', 'security', 'network security', 'firewalls?', 'ids/ips', 'intrusion detection'],
  ['Security Operations (SOC)', 'security', 'soc', 'siem', 'splunk', 'incident response', 'threat (?:hunting|intelligence|detection)'],
  ['Penetration Testing', 'security', 'penetration testing', 'pen ?testing', 'red team', 'ethical hacking', 'vulnerability assessment', 'burp suite', 'metasploit', 'kali'],
  ['Reverse Engineering', 'security', 'reverse engineering', 'malware analysis', 'ida pro', 'ghidra'],
  ['Cryptography', 'security', 'cryptography', 'encryption', 'pki'],
  ['Risk & Compliance', 'security', 'nist 800-\\d+', 'rmf', 'risk management framework', 'fisma', 'fedramp', 'security compliance', 'regulatory compliance', 'iso 27001', 'cmmc', 'sox'],

  // Engineering tools & methods
  ['CAD (SolidWorks)', 'eng', 'solidworks', 'cad', 'creo', 'catia', 'nx cad', 'siemens nx', 'inventor', 'fusion 360'],
  ['AutoCAD', 'eng', 'autocad', 'civil 3d', 'revit', 'microstation'],
  ['FEA/Simulation', 'eng', 'fea', 'finite element', 'ansys', 'abaqus', 'comsol'],
  ['CFD', 'eng', 'cfd', 'computational fluid dynamics', 'fluent', 'star-ccm'],
  ['GD&T', 'eng', 'gd&t', 'geometric dimensioning'],
  ['Manufacturing', 'eng', 'manufacturing', 'machining', 'cnc', 'additive manufacturing', '3d printing', 'lean manufacturing', 'six sigma'],
  ['Systems Engineering', 'eng', 'systems engineering', 'requirements (?:analysis|management)', 'model[- ]based systems engineering', 'mbse', 'sysml', 'doors'],
  ['Controls', 'eng', 'control systems', 'controls engineering', 'pid', 'plc', 'scada'],
  ['Robotics', 'eng', 'robotics', 'ros2?', 'autonomous systems'],
  ['Aerospace', 'eng', 'aerodynamics', 'propulsion', 'orbital mechanics', 'flight (?:dynamics|test)', 'gnc', 'guidance,? navigation'],
  ['Thermal/Fluids', 'eng', 'thermodynamics', 'heat transfer', 'fluid mechanics', 'hvac', 'thermal analysis'],
  ['Structural/Civil', 'eng', 'structural (?:analysis|design|engineering)', 'geotechnical', 'transportation engineering', 'stormwater', 'surveying'],
  ['Environmental Engineering', 'eng', 'environmental engineering', 'water resources', 'water treatment', 'environmental compliance'],
  ['Chemical Process', 'eng', 'process engineering', 'chemical process', 'aspen plus', 'process simulation', 'unit operations'],
  ['Materials', 'eng', 'materials science', 'metallurgy', 'materials characterization', 'sem', 'xrd', 'polymers'],
  ['Technical Writing', 'eng', 'technical writing', 'technical documentation', 'technical reports'],
  ['Project Management', 'business', 'project management', 'pmp', 'program management', 'project coordination', 'project planning'],

  // Electrical & hardware
  ['Circuit Design', 'hardware', 'circuit design', 'analog design', 'digital design', 'pcb', 'altium', 'cadence', 'spice', 'ltspice', 'schematic capture'],
  ['Embedded Systems', 'hardware', 'embedded (?:systems|software|firmware)', 'firmware', 'microcontrollers?', 'arduino', 'raspberry pi', 'rtos', 'stm32'],
  ['FPGA/HDL', 'hardware', 'fpga', 'verilog', 'vhdl', 'systemverilog', 'rtl', 'vivado'],
  ['RF/Signal Processing', 'hardware', 'rf', 'radio frequency', 'signal processing', 'dsp', 'antennas?', 'microwave'],
  ['Power Systems', 'hardware', 'power systems', 'power electronics', 'electrical distribution', 'smart grid', 'renewable energy'],
  ['Test Equipment', 'hardware', 'oscilloscopes?', 'spectrum analyzers?', 'multimeters?', 'labview', 'test equipment'],
  ['Quantum', 'hardware', 'quantum (?:computing|information|physics|optics)', 'qubits?', 'trapped ions?'],
  ['Optics/Photonics', 'hardware', 'optics', 'photonics', 'lasers?'],

  // Science & lab
  ['Molecular Biology', 'lab', 'pcr', 'qpcr', 'western blot', 'gel electrophoresis', 'cloning', 'molecular biology', 'dna extraction', 'crispr', 'elisa'],
  ['Cell Culture', 'lab', 'cell culture', 'tissue culture', 'aseptic technique', 'mammalian cells'],
  ['Analytical Chemistry', 'lab', 'hplc', 'mass spectrometry', 'gc-ms', 'lc-ms', 'nmr', 'spectroscopy', 'titration', 'chromatography', 'analytical chemistry'],
  ['Microbiology', 'lab', 'microbiology', 'bacterial culture', 'microscopy'],
  ['Bioinformatics', 'lab', 'bioinformatics', 'genomics', 'sequencing', 'ngs', 'computational biology'],
  ['GLP/GMP', 'lab', 'glp', 'gmp', 'cgmp', 'good laboratory practice', 'good manufacturing practice'],
  ['Lab Safety', 'lab', 'lab(?:oratory)? safety', 'osha', 'biosafety', 'chemical hygiene'],
  ['Field Research', 'lab', 'field (?:work|research|sampling|data collection)', 'environmental sampling'],
  ['Clinical Research', 'health', 'clinical research', 'clinical trials?', 'irb', 'gcp(?= training)', 'good clinical practice', 'informed consent'],

  // Finance & accounting
  ['Financial Modeling', 'finance', 'financial model(?:ing|s)', 'dcf', 'three[- ]statement', 'lbo', 'valuation'],
  ['Accounting', 'finance', 'accounting', 'gaap', 'general ledger', 'journal entries', 'reconciliations?', 'accounts (?:payable|receivable)', 'audit(?:ing)?', 'taxation', 'tax (?:preparation|returns|compliance|research)'],
  ['Financial Analysis', 'finance', 'financial analysis', 'financial statements?', 'budgeting', 'budget analysis', 'forecast(?:ing|s)?', 'variance analysis', 'fp&a'],
  ['Investment Research', 'finance', 'equity research', 'investment (?:research|analysis)', 'portfolio management', 'asset management', 'fixed income', 'capital markets'],
  ['Bloomberg/FactSet', 'finance', 'bloomberg terminal', 'bloomberg', 'factset', 'capital iq', 'pitchbook'],
  ['Risk Analysis', 'finance', 'risk analysis', 'credit risk', 'market risk', 'underwriting', 'actuarial'],
  ['QuickBooks/ERP', 'finance', 'quickbooks', 'sap', 'oracle financials', 'workday financials', 'netsuite', 'erp'],

  // Business, consulting & operations
  ['Consulting', 'business', 'consulting', 'client engagements?', 'client[- ]facing', 'stakeholder management'],
  ['Business Analysis', 'business', 'business analysis', 'business requirements', 'process improvement', 'process mapping', 'gap analysis', 'business intelligence'],
  ['Supply Chain', 'business', 'supply chain', 'logistics', 'procurement', 'inventory', 'operations management', 'demand planning', 'sourcing'],
  ['Salesforce/CRM', 'business', 'salesforce', 'crm', 'hubspot', 'dynamics 365'],
  ['Sales', 'business', 'sales', 'business development', 'lead generation', 'account management', 'cold calling', 'prospecting'],
  ['Product Management', 'business', 'product management', 'product roadmap', 'product requirements', 'user stories', 'go-to-market'],
  ['Human Resources', 'business', 'human resources', 'full[- ]cycle recruiting', 'recruiting coordinat(?:or|ion)', 'talent acquisition', 'hris', 'employee relations'],
  ['Real Estate', 'business', 'real estate', 'property management', 'argus'],
  ['Hospitality', 'business', 'hospitality', 'guest services', 'event planning', 'event management'],
  ['Microsoft Office', 'business', 'microsoft office', 'ms office', 'powerpoint', 'microsoft word', 'microsoft outlook', 'office 365', 'microsoft 365', 'google workspace'],

  // Marketing & communications
  ['Digital Marketing', 'marketing', 'digital marketing', 'seo', 'search engine marketing', 'google analytics', 'google ads', 'paid media', 'email marketing', 'marketing automation'],
  ['Social Media', 'marketing', 'social media', 'instagram', 'tiktok', 'content creation', 'community management'],
  ['Copywriting & Editing', 'marketing', 'copywriting', 'copy ?editing', 'editing', 'proofreading', 'writing and editing', 'ap style', 'content writing'],
  ['Journalism', 'marketing', 'journalism', 'news reporting', 'news writing', 'investigative', 'multimedia storytelling'],
  ['Public Relations', 'marketing', 'public relations', 'media relations', 'press releases?', 'communications strategy', 'crisis communications'],
  ['Video & Audio Production', 'marketing', 'video (?:production|editing)', 'premiere pro', 'final cut', 'after effects', 'podcast(?:ing)?', 'audio editing', 'davinci resolve'],
  ['Market Research', 'marketing', 'market research', 'consumer insights', 'competitive analysis', 'survey (?:design|research)', 'focus groups'],
  ['Brand Strategy', 'marketing', 'brand (?:strategy|management)', 'branding', 'campaigns?'],

  // Design & UX
  ['UX Research', 'design', 'ux research', 'user research', 'usability testing', 'user interviews', 'human[- ]computer interaction', 'hci'],
  ['UI/UX Design', 'design', 'ui/ux', 'ux design', 'ui design', 'user experience', 'interaction design', 'wireframes?', 'wireframing', 'information architecture'],
  ['Figma', 'design', 'figma', 'adobe xd', 'invision'],
  ['Adobe Creative Suite', 'design', 'adobe creative (?:suite|cloud)', 'photoshop', 'illustrator', 'indesign', 'lightroom'],
  ['Graphic Design', 'design', 'graphic design', 'visual design', 'typography', 'layout design'],
  ['Architecture Design', 'design', 'rhino', 'sketchup', 'grasshopper', 'architectural design', 'urban design', 'landscape architecture'],
  ['Accessibility', 'design', 'wcag', 'section 508', '508 compliance', 'a11y', 'web accessibility', 'digital accessibility'],

  // Policy, research & social science
  ['Policy Analysis', 'policy', 'policy analysis', 'public policy', 'legislative (?:research|analysis|affairs)', 'policy research', 'regulatory (?:analysis|affairs)'],
  ['Research Methods', 'policy', 'research methods', 'qualitative research', 'quantitative research', 'literature reviews?', 'research design', 'mixed methods'],
  ['Program Evaluation', 'policy', 'program evaluation', 'monitoring and evaluation', 'm&e', 'impact evaluation'],
  ['Grant Writing', 'policy', 'grant writing', 'grants? management', 'proposal writing', 'fundraising', 'development operations'],
  ['Government Relations', 'policy', 'government relations', 'advocacy', 'lobbying', 'campaign management', 'congressional'],
  ['Legal Research', 'policy', 'legal research', 'westlaw', 'lexisnexis', 'paralegal', 'contracts? review', 'e-discovery'],
  ['Intelligence Analysis', 'policy', 'intelligence analysis', 'all[- ]source', 'osint', 'open source intelligence', 'geoint', 'sigint', 'analytic writing'],
  ['Economics', 'policy', 'economics', 'economic analysis', 'microeconomics', 'macroeconomics', 'cost[- ]benefit analysis'],

  // Health
  ['Patient Care', 'health', 'patient care', 'direct patient', 'clinical experience', 'vital signs', 'phlebotomy', 'emt', 'cna', 'medical scribe'],
  ['Public Health', 'health', 'public health', 'epidemiology', 'health education', 'community health', 'health promotion', 'health equity'],
  ['Health Informatics', 'health', 'health informatics', 'ehr', 'emr', 'epic(?= (?:ehr|emr|systems|certification))', 'cerner', 'hipaa', 'icd-10'],
  ['Nutrition', 'health', 'nutrition', 'dietetics', 'food science', 'food safety', 'haccp'],
  ['Kinesiology', 'health', 'kinesiology', 'exercise science', 'physical therapy', 'strength and conditioning', 'athletic training'],
  ['Mental Health', 'health', 'mental health', 'counseling', 'case management', 'crisis intervention', 'social work'],

  // Education & community
  ['Teaching & Tutoring', 'education', 'teaching', 'tutoring', 'curriculum (?:development|design)', 'lesson planning', 'instructional design', 'classroom management'],
  ['Youth Programs', 'education', 'youth (?:development|programs?)', 'mentoring', 'after[- ]school'],
  ['Community Outreach', 'education', 'community (?:outreach|engagement|organizing)', 'volunteer (?:management|coordination)', 'nonprofit'],

  // Professional skills
  ['Communication', 'soft', 'communication skills', 'written and verbal communication', 'verbal and written communication', 'excellent communication', 'strong communication', 'communicate effectively', 'presentation skills', 'public speaking'],
  ['Teamwork', 'soft', 'teamwork', 'collaborat(?:e|ive|ion)', 'cross[- ]functional', 'team player', 'work in a team'],
  ['Problem Solving', 'soft', 'problem[- ]solving', 'critical thinking', 'analytical skills', 'troubleshoot(?:ing)?', 'root cause'],
  ['Leadership', 'soft', 'leadership', 'lead (?:a )?teams?', 'supervis(?:e|ing|ory)', 'mentor(?:ing|ship)'],
  ['Attention to Detail', 'soft', 'attention to detail', 'detail[- ]oriented', 'meticulous'],
  ['Time Management', 'soft', 'time management', 'prioritiz(?:e|ation)', 'multitask(?:ing)?', 'manage multiple', 'deadlines', 'self[- ]starter', 'independently'],
  ['Customer Service', 'soft', 'customer service', 'client service', 'customer[- ]facing', 'customer support'],
  ['Research', 'soft', 'research experience', 'conduct research', 'independent research', 'undergraduate research'],

  // Languages
  ['Spanish', 'language', 'spanish', 'bilingual \\(?spanish'],
  ['Mandarin Chinese', 'language', 'mandarin', 'chinese'],
  ['French', 'language', 'french'],
  ['Arabic', 'language', 'arabic'],
  ['Russian', 'language', 'russian'],
  ['Korean', 'language', 'korean'],
  ['Japanese', 'language', 'japanese'],
  ['Portuguese', 'language', 'portuguese'],
  ['Hindi', 'language', 'hindi'],
  ['Persian/Farsi', 'language', 'farsi', 'persian'],
  ['American Sign Language', 'language', 'american sign language', 'asl(?= fluency| interpreter| proficiency)'],

  // Certifications
  ['Security+', 'cert', 'security\\+', 'comptia security', 'sec\\+'],
  ['Network+/A+', 'cert', 'network\\+', 'comptia a\\+', 'a\\+ certification'],
  ['AWS Certification', 'cert', 'aws certified', 'aws certification', 'solutions architect associate', 'cloud practitioner'],
  ['CISSP/CEH', 'cert', 'cissp', 'ceh', 'oscp', 'gsec', 'giac'],
  ['CPA (eligible)', 'cert', 'cpa', 'cpa[- ]eligible', '150 credit hours'],
  ['CFA (Level I)', 'cert', 'cfa', 'chartered financial analyst'],
  ['EIT/FE', 'cert', 'eit', 'e\\.i\\.t\\.', 'fe exam', 'engineer[- ]in[- ]training', 'fundamentals of engineering'],
  ['PMP/CAPM', 'cert', 'capm', 'pmp certification'],
  ['Series 7/SIE', 'cert', 'series 7', 'series 63', 'series 65', 'series 66', 'sie exam', 'finra'],
  ['Teaching Certification', 'cert', 'teaching (?:certificate|certification|license)', 'praxis'],
  ['Driver\'s License', 'cert', "driver'?s licen[cs]e", 'valid driver'],
];

function aliasToRegexSource(alias) {
  // Aliases are regex fragments already; ensure word-ish boundaries that tolerate +, #, .
  return `(?<![a-z0-9+#])(?:${alias})(?![a-z0-9+#]|\\.[a-z0-9])`;
}

export const SKILLS = RAW.map(([name, category, ...aliases]) => ({
  name,
  category,
  aliases,
  re: new RegExp(aliases.map(aliasToRegexSource).join('|'), 'i'),
  reGlobal: new RegExp(aliases.map(aliasToRegexSource).join('|'), 'gi'),
}));

export const SKILL_BY_NAME = Object.fromEntries(SKILLS.map(s => [s.name, s]));

/** Return [{name, category, count}] sorted by count desc. */
export function extractSkills(text = '', { includeSoft = true } = {}) {
  if (!text) return [];
  const lower = ' ' + String(text).toLowerCase() + ' ';
  const out = [];
  for (const s of SKILLS) {
    if (!includeSoft && s.category === 'soft') continue;
    s.reGlobal.lastIndex = 0;
    const m = lower.match(s.reGlobal);
    if (m) out.push({ name: s.name, category: s.category, count: m.length });
  }
  // Disambiguation: "Go" and "R" are noisy; only keep if strongly signalled (regex already strict).
  return out.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export function skillNames(list) { return list.map(s => (typeof s === 'string' ? s : s.name)); }

export function categoryOf(skillName) {
  return SKILL_BY_NAME[skillName]?.category || 'soft';
}

/** Find skill names by free-text query (used for profile "skills I have" autocomplete). */
export function searchSkills(q) {
  const t = q.toLowerCase().trim();
  if (!t) return [];
  return SKILLS.filter(s => s.name.toLowerCase().includes(t) || s.aliases.some(a => a.replace(/\\/g, '').includes(t)))
    .slice(0, 12).map(s => s.name);
}

export { escapeRegex };
