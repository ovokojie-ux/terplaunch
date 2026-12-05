// Write docs/FIELDS.md: the fields map (shared/data/fields.js) as a page to read and review on GitHub.
//   npm run docs:fields
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fieldsMap } from '../../server/data/careers.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, 'docs/FIELDS.md');
const money = n => `$${Math.round(n).toLocaleString('en-US')}`;
const pay = c => (c.medianPay?.annual ? ` (${money(c.medianPay.annual)})` : c.medianPay?.hourly ? ` ($${c.medianPay.hourly.toFixed(2)}/hr)` : '');

export function fieldsDoc() {
  const m = fieldsMap();
  const subs = m.fields.reduce((n, f) => n + f.subfields.length, 0);
  const majors = m.fields.reduce((n, f) => n + f.subfields.reduce((k, s) => k + s.majors.length, 0), 0);
  const status = m.status.draft ? `draft written ${m.status.written}, not reviewed yet` : `reviewed by ${m.status.reviewedBy}`;
  const out = [
    '# Fields map (draft for review)',
    '',
    `Generated from \`shared/data/fields.js\` by \`npm run docs:fields\`. ${m.fields.length} fields, ${subs} subfields, ${majors} UMD majors.`,
    '',
    `**Status: ${status}.** The "study" and "work" lines are general descriptions written for TerpLaunch, not UMD's words. Each major also has a one- or two-sentence summary (\`shared/data/major-summaries.js\`, also a draft), written to sit next to UMD's own description. Check that each major sits in the right place and that nothing reads wrong for UMD. Careers are O*NET jobs; pay in brackets is the U.S. middle pay from BLS (\`datasets/bls/pay.json\`).`,
    '',
    ...m.fields.map(f => `- [${f.name}](#${f.id})`),
    '',
  ];
  for (const f of m.fields) {
    out.push(`<a id="${f.id}"></a>`, `## ${f.name}`, '', `**Study:** ${f.study}  `, `**Work:** ${f.work}`, '');
    for (const s of f.subfields) {
      out.push(`### ${s.name}`, '', `**Study:** ${s.study}  `, `**Work:** ${s.work}`, '');
      out.push('**UMD majors:**', '', ...s.majors.map(x => `- **${x.name}**${x.lep ? ' (Limited Enrollment)' : ''}: ${x.summary}`), '');
      out.push(`**Careers:** ${s.careers.length ? s.careers.map(c => `${c.title}${pay(c)}`).join(', ') : 'depends on the plan'}`, '');
    }
  }
  return out.join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fs.writeFileSync(OUT, fieldsDoc() + '\n');
  console.log(`Wrote ${path.relative(ROOT, OUT)}`);
}
