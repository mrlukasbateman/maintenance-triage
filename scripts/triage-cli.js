// Usage:
//   node scripts/triage-cli.js "The kitchen sink is leaking under the cabinet"
//   node scripts/triage-cli.js --llm "..."   (uses the Claude API; costs money)
import { triageRules, finalize } from '../src/triage.js';

const args = process.argv.slice(2);
const useLLM = args[0] === '--llm';
const text = (useLLM ? args.slice(1) : args).join(' ').trim();
if (!text) { console.error('Give the request text in quotes.'); process.exit(1); }

let ticket;
if (useLLM) {
  const { classifyLLM } = await import('../src/llm.js');
  ticket = finalize(text, await classifyLLM(text));
} else {
  ticket = triageRules(text);
}
console.log(JSON.stringify(ticket, null, 2));
