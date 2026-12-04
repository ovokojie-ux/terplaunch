// Read Testudo's prerequisite sentences into a tree a planner can check.
//   "Minimum grade of C- in CMSC250 and CMSC216."                 -> CMSC250 AND CMSC216
//   "1 course with a minimum grade of C- from (ECON306, ECON326)" -> ECON306 OR ECON326
//   "ARTT200, ARTT210, and (ARTT150 or IMDM150); or permission"   -> (ARTT200 AND ARTT210 AND (ARTT150 OR IMDM150)) OR permission
//   "Minimum grade of C- in MATH115; or must have math eligibility of MATH140"  -> MATH115 OR placement
//   "...and must have completed or be concurrently enrolled in CHEM131"         -> CHEM131, same semester is fine
// It's a best effort on free text: anything it can't read counts as "check with the department", never as met.
//
// Tree nodes: { and: [node] } | { or: [node] } | { code, concurrent? } | { other: 'permission'|'placement'|'standing' }

const TOKEN = /\b([A-Z]{4})\s?(\d{3}[A-Z]?)\b|\(|\)|,|\band\b|\bor\b|[^(),]+?(?=\b[A-Z]{4}\s?\d{3}|\(|\)|,|\band\b|\bor\b|$)/gi;
const OTHER = [[/permission|consent|approval|comparable|contact the department/i, 'permission'], [/eligib|placement/i, 'placement'], [/standing|admitted|majors? only|must be in/i, 'standing']];

function tokenize(s) {
  const out = [];
  for (const m of s.matchAll(TOKEN)) {
    const t = m[0];
    if (m[1] && /^[A-Z]{4}$/.test(m[1])) out.push({ type: 'item', node: { code: m[1] + m[2] } });
    else if (t === '(' || t === ')' || t === ',') out.push({ type: t });
    else if (/^(and|or)$/i.test(t)) out.push({ type: 'sep', value: t.toLowerCase() });
    else if (t.trim()) {
      const kind = OTHER.find(([re]) => re.test(t))?.[1];
      // Words that mean "pick one": "1 course ... from", "one of", "either".
      out.push({ type: 'words', kind, orHint: /\bfrom\b|\bone of\b|\b1 course\b|\beither\b|\bany\b/i.test(t), text: t });
    }
  }
  return out;
}

/** Parse tokens at one parenthesis level. */
function level(tokens, i, orHint) {
  const parts = []; // items and separators, in order
  let hint = orHint;
  while (i < tokens.length) {
    const t = tokens[i++];
    if (t.type === ')') break;
    if (t.type === '(') { const [node, j] = level(tokens, i, hint); i = j; if (node) parts.push({ item: node }); continue; }
    if (t.type === 'item') { parts.push({ item: t.node }); continue; }
    if (t.type === ',' ) { parts.push({ sep: ',' }); continue; }
    if (t.type === 'sep') { parts.push({ sep: t.value }); continue; }
    if (t.type === 'words') {
      if (t.orHint) hint = true;
      if (t.kind) parts.push({ item: { other: t.kind } });
    }
  }
  return [combine(parts, hint), i];
}

function combine(parts, orHint) {
  // Keep only separators that sit between two items (", and" counts as "and").
  const seq = [];
  for (const p of parts) {
    if (p.item) {
      if (seq.length && seq.at(-1).item) seq.push({ sep: ',' });
      seq.push(p);
    } else if (seq.length && seq.at(-1).item) seq.push({ sep: p.sep });
    else if (seq.length && seq.at(-1).sep && p.sep !== ',') seq.at(-1).sep = p.sep;
  }
  while (seq.length && seq.at(-1).sep) seq.pop();
  const items = seq.filter(p => p.item).map(p => p.item);
  if (!items.length) return null;
  if (items.length === 1) return items[0];
  const seps = seq.filter(p => p.sep).map(p => p.sep);
  const hasAnd = seps.includes('and'), hasOr = seps.includes('or');
  // "A, B, or C" and "one of A, B, C": all OR. "A, B, and C" and "A, B": all AND.
  if (!hasAnd && (hasOr || orHint)) return { or: items };
  if (!hasOr) return { and: items };
  // Both: "or" binds tighter. "BSOS326 or SDSB326, INST327, and INST414 or SDSI414".
  const groups = [[]];
  seq.forEach(p => { if (p.item) groups.at(-1).push(p.item); else if (p.sep !== 'or') groups.push([]); });
  return { and: groups.filter(g => g.length).map(g => (g.length === 1 ? g[0] : { or: g })) };
}

const markConcurrent = n => {
  if (n.code) n.concurrent = true;
  for (const k of ['and', 'or']) (n[k] || []).forEach(markConcurrent);
  return n;
};

/** Prerequisite text -> { tree, text }. A null tree means no prerequisite. */
export function parsePrereq(text) {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  if (!t) return { tree: null, text: '' };
  const cleaned = t.replace(/math eligibility (?:of|for) [A-Z]{4}\s?\d{3}[A-Z]?( or higher)?/gi, 'math eligibility').replace(/\(formerly [^)]*\)/gi, '');
  // Semicolons separate whole requirements: "; and" (or just ";") adds one, "; or" starts another way in.
  const alternatives = [[]];
  for (const seg of cleaned.split(';')) {
    const s = seg.trim();
    if (!s) continue;
    if (/^or\b/i.test(s)) alternatives.push([]);
    const [node] = level(tokenize(s.replace(/^(and|or)\b/i, '')), 0, false);
    if (node) alternatives.at(-1).push(/concurrently/i.test(s) ? markConcurrent(node) : node);
  }
  const alts = alternatives.filter(a => a.length).map(a => (a.length === 1 ? a[0] : { and: a }));
  return { tree: alts.length ? (alts.length === 1 ? alts[0] : { or: alts }) : null, text: t };
}

/**
 * Can a course be taken, given courses finished before (`done`) and ones in the same semester (`now`)?
 * -> 'yes' | 'check' (only through a placement test, permission or similar) | 'no'
 */
export function prereqStatus(parsed, done, now = new Set()) {
  const tree = parsed?.tree === undefined ? parsed : parsed.tree;
  if (!tree) return 'yes';
  const RANK = { no: 0, check: 1, yes: 2 };
  const ev = n => {
    if (n.code) return done.has(n.code) || (n.concurrent && now.has(n.code)) ? 'yes' : 'no';
    if (n.other) return n.other === 'standing' ? 'yes' : 'check';
    const vals = (n.and || n.or).map(ev);
    if (n.and) return vals.reduce((a, b) => (RANK[a] <= RANK[b] ? a : b));
    return vals.reduce((a, b) => (RANK[a] >= RANK[b] ? a : b));
  };
  return ev(tree);
}

/** Every course a prerequisite names (for drawing chains). */
export function prereqCodes(parsed) {
  const out = new Set();
  const walk = n => { if (!n) return; if (n.code) out.add(n.code); (n.and || n.or || []).forEach(walk); };
  walk(parsed?.tree === undefined ? parsed : parsed.tree);
  return [...out];
}

/** A short readable form, e.g. "CMSC250 and CMSC216" or "(ECON306 or ECON326) and STAT400". */
export function prereqSummary(parsed) {
  const show = (n, top) => {
    if (n.code) return n.code;
    if (n.other) return n.other === 'permission' ? 'permission' : n.other === 'placement' ? 'placement test' : 'class standing';
    const s = (n.and || n.or).map(x => show(x)).join(n.and ? ' and ' : ' or ');
    return top ? s : `(${s})`;
  };
  const tree = parsed?.tree === undefined ? parsed : parsed.tree;
  return tree ? show(tree, true) : '';
}
