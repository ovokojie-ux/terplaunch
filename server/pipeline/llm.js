// OPTIONAL Claude enrichment (only when ANTHROPIC_API_KEY is set).
// 1) Job enrichment: a clean plain-English summary, skills split, and "preferred experiences"
//    tailored to a graduating UMD student. The rule-based analysis always exists; this refines it.
// 2) AI resume review: richer, personalized feedback on top of the rule-based score (explicit opt-in).

import Anthropic from '@anthropic-ai/sdk';
import { config } from '../config.js';
import { getDb, nowIso, parseJson } from '../db.js';

let client;
function anthropic() {
  if (!config.keys.anthropicKey) return null;
  client ||= new Anthropic({ apiKey: config.keys.anthropicKey });
  return client;
}

export const llmAvailable = () => !!(config.llm.enabled && config.keys.anthropicKey);

const str = { type: 'string' };
const strArr = { type: 'array', items: { type: 'string' } };

const JOB_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['summary', 'dayToDay', 'requiredSkills', 'preferredSkills', 'preferredExperiences', 'goodFitIf', 'watchOuts'],
  properties: {
    summary: str,
    dayToDay: strArr,
    requiredSkills: strArr,
    preferredSkills: strArr,
    preferredExperiences: strArr,
    goodFitIf: str,
    watchOuts: strArr,
  },
};

const RESUME_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['headline', 'strengths', 'improvements', 'tailoredSummary'],
  properties: {
    headline: str,
    strengths: strArr,
    improvements: {
      type: 'array',
      items: { type: 'object', additionalProperties: false, required: ['issue', 'fix', 'example'], properties: { issue: str, fix: str, example: str } },
    },
    tailoredSummary: str,
  },
};

async function structuredCall({ system, user, schema, maxTokens = 4000 }) {
  const c = anthropic();
  if (!c) throw new Error('AI features are not configured on this server.');
  const response = await c.beta.messages.create({
    model: config.llm.model,
    max_tokens: maxTokens,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: config.llm.effort, format: { type: 'json_schema', schema } },
    system,
    messages: [{ role: 'user', content: user }],
  });
  if (response.stop_reason === 'refusal') throw new Error('The AI model declined this request.');
  if (response.stop_reason === 'max_tokens') throw new Error('The AI response was cut off.');
  const text = response.content.filter(b => b.type === 'text').map(b => b.text).join('');
  const data = JSON.parse(text);
  return { data, model: response.model };
}

const JOB_SYSTEM = `You help graduating University of Maryland, College Park students understand entry-level job postings.
Use only facts stated in the posting. Never invent salary, benefits, clearance, or requirements that the posting does not state.
- summary: 2–3 plain-English sentences: what the person in this role actually does and for whom.
- dayToDay: 3–6 short bullets of concrete daily/weekly work.
- requiredSkills / preferredSkills: short skill names (e.g., "Python", "Financial modeling", "AutoCAD"), required = explicitly required.
- preferredExperiences: 3–6 concrete experiences a student could realistically have by graduation that would make them competitive (internships, specific project types, coursework, certifications, campus involvement). Phrase each as an experience, not a skill.
- goodFitIf: one sentence describing who would enjoy and do well in this role.
- watchOuts: requirements a new grad might miss (clearance/citizenship, years of experience, relocation, travel, certifications, shift work). Empty if none.`;

export async function enrichJob(jobId) {
  const db = getDb();
  const j = db.prepare('SELECT id, title, company, location, description FROM jobs WHERE id = ?').get(jobId);
  if (!j) return null;
  const desc = (j.description || '').slice(0, 24000);
  const { data, model } = await structuredCall({
    system: JOB_SYSTEM,
    user: `Job title: ${j.title}\nEmployer: ${j.company}\nLocation: ${j.location}\n\nPosting:\n${desc}`,
    schema: JOB_SCHEMA,
  });
  const llm = { ...data, model, at: nowIso() };
  db.prepare('UPDATE jobs SET llm_json = ? WHERE id = ?').run(JSON.stringify(llm), jobId);
  return llm;
}

/** Enrich recently added jobs that don't have AI analysis yet. */
export async function enrichPending({ limit = config.llm.maxPerRun, log = console.log } = {}) {
  if (!llmAvailable()) return { enriched: 0, skipped: 'not configured' };
  const ids = getDb().prepare(`SELECT id FROM jobs WHERE status = 'active' AND llm_json IS NULL AND demo = 0 ORDER BY first_seen_at DESC LIMIT ?`).all(limit).map(r => r.id);
  let enriched = 0;
  for (const id of ids) {
    try { await enrichJob(id); enriched++; }
    catch (e) { log(`LLM enrichment failed for ${id}: ${e.message}`); }
  }
  return { enriched };
}

const RESUME_SYSTEM = `You are a candid, encouraging career coach for graduating University of Maryland, College Park students.
Review the resume for the student's target roles. Be specific: quote or reference their actual lines. Do not invent experiences they don't have.
- headline: one sentence overall assessment.
- strengths: 2–4 specific strengths.
- improvements: 4–8 prioritized improvements; each has the issue, the fix, and a rewritten example line using only facts from the resume (use [brackets] for numbers they need to fill in).
- tailoredSummary: a 1–2 sentence resume summary tailored to the target roles, based only on the resume.`;

export async function aiResumeReview({ resumeText, targetRoles = [], major = '', topSkills = [] }) {
  const { data, model } = await structuredCall({
    system: RESUME_SYSTEM,
    user: `Major: ${major || 'not given'}\nTarget roles: ${targetRoles.join(', ') || 'not given'}\nSkills most requested in matching job postings: ${topSkills.join(', ') || 'n/a'}\n\nResume:\n${String(resumeText).slice(0, 20000)}`,
    schema: RESUME_SCHEMA,
    maxTokens: 6000,
  });
  return { ...data, model };
}

export function llmForJob(row) { return parseJson(row?.llm_json, null); }
