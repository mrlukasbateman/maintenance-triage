// Run the labelled eval set through a classifier and report how it did.
//   node scripts/eval.js --mode rules   (free, deterministic)
//   node scripts/eval.js --mode llm     (calls the Claude API; costs money)
// Results are written to results/ so runs can be compared after a prompt or model change.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { classifyRules } from '../src/rules.js';
import { finalize } from '../src/triage.js';

const mode = process.argv.includes('--mode') ? process.argv[process.argv.indexOf('--mode') + 1] : 'rules';
const MONTH = 1; // fixed so "no heat" cases score the same on every run

const cases = readFileSync(new URL('../data/eval-set.jsonl', import.meta.url), 'utf8')
  .trim().split('\n').map((l) => JSON.parse(l));

let classify = classifyRules;
let model = null;
if (mode === 'llm') {
  const llm = await import('../src/llm.js');
  model = llm.DEFAULT_MODEL;
  classify = (t) => llm.classifyLLM(t);
}

const rows = [];
for (const c of cases) {
  const cls = await classify(c.text);
  const out = finalize(c.text, cls, { month: MONTH });
  rows.push({
    id: c.id, text: c.text,
    expected: { trade: c.trade, urgency: c.urgency },
    got: { trade: out.trade, urgency: out.urgency, source: out.source, needsHumanReview: out.needsHumanReview },
    tradeOk: out.trade === c.trade, urgencyOk: out.urgency === c.urgency,
  });
}

const pct = (n, d) => (d ? `${((100 * n) / d).toFixed(0)}%` : 'n/a');
const n = rows.length;
const tradeOk = rows.filter((r) => r.tradeOk).length;
const urgOk = rows.filter((r) => r.urgencyOk).length;
const bothOk = rows.filter((r) => r.tradeOk && r.urgencyOk).length;
const emerg = rows.filter((r) => r.expected.urgency === 'emergency');
const emergCaught = emerg.filter((r) => r.got.urgency === 'emergency').length;
const under = rows.filter((r) => ['urgent', 'emergency'].includes(r.expected.urgency) && r.got.urgency === 'routine').length;
const fallbacks = rows.filter((r) => r.got.source === 'rules-fallback').length;

const summary = {
  mode, model, date: new Date().toISOString(), cases: n,
  tradeAccuracy: pct(tradeOk, n), urgencyAccuracy: pct(urgOk, n), bothCorrect: pct(bothOk, n),
  emergencyRecall: `${emergCaught}/${emerg.length}`,
  underTriaged: under, fallbacks,
};

console.log(`\nEval: ${mode}${model ? ` (${model})` : ''}, ${n} cases`);
console.log(`  Trade correct:        ${summary.tradeAccuracy}`);
console.log(`  Urgency correct:      ${summary.urgencyAccuracy}`);
console.log(`  Both correct:         ${summary.bothCorrect}`);
console.log(`  Emergencies caught:   ${summary.emergencyRecall}   (must be all of them)`);
console.log(`  Urgent/emergency marked routine: ${under}   (the dangerous mistake)`);
if (mode === 'llm') console.log(`  Fell back to rules:   ${fallbacks}`);
const misses = rows.filter((r) => !(r.tradeOk && r.urgencyOk));
if (misses.length) {
  console.log('\nMisses:');
  for (const r of misses) console.log(`  #${r.id} expected ${r.expected.trade}/${r.expected.urgency}, got ${r.got.trade}/${r.got.urgency}: "${r.text.slice(0, 70)}"`);
}

mkdirSync(new URL('../results/', import.meta.url), { recursive: true });
writeFileSync(new URL(`../results/latest-${mode}.json`, import.meta.url), JSON.stringify({ summary, rows }, null, 2));

// Fail CI if any emergency was missed.
if (emergCaught < emerg.length) process.exitCode = 1;
