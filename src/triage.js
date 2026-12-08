import { URGENCY, TRADES, ON_CALL, HEATING_SEASON_MONTHS, REVIEW_THRESHOLD } from './config.js';
import { classifyRules } from './rules.js';
import { safetyCheck, applySafety } from './safety.js';

export { URGENCY, TRADES };

// Turn a classification into a ticket: route it, apply the safety layer,
// decide whether a person must review it, and draft the tenant acknowledgement.
export function finalize(text, cls, { month = new Date().getMonth() + 1 } = {}) {
  const flags = safetyCheck(text, { month, heatingSeasonMonths: HEATING_SEASON_MONTHS });
  const urgency = applySafety(cls.urgency, flags);
  const escalated = urgency !== cls.urgency;
  const trade = TRADES[cls.trade] ? cls.trade : 'general';

  const assignTo = [TRADES[trade].assignTo];
  if (urgency === 'emergency') assignTo.unshift(ON_CALL);

  const lifeSafety = flags.filter((f) => f.level === 'life_safety');
  const needsReview = cls.confidence < REVIEW_THRESHOLD || escalated || cls.source === 'rules-fallback';

  return {
    trade,
    tradeLabel: TRADES[trade].label,
    urgency,
    urgencyLabel: URGENCY[urgency].label,
    responseTarget: URGENCY[urgency].target,
    assignTo,
    confidence: cls.confidence,
    rationale: cls.rationale,
    source: cls.source,
    safetyFlags: flags,
    escalatedBySafetyLayer: escalated,
    needsHumanReview: needsReview,
    tenantReply: tenantReply(urgency, TRADES[trade].label, lifeSafety),
  };
}

// Template, not AI: the message a tenant gets should be predictable.
export function tenantReply(urgency, tradeLabel, lifeSafety = []) {
  const safety = lifeSafety.length ? `${lifeSafety[0].advice} ` : '';
  if (urgency === 'emergency') {
    return `${safety}We've marked your request as an emergency and paged our on-call manager, who will contact you within the hour.`;
  }
  if (urgency === 'urgent') {
    return `Thanks for letting us know. We've logged this as urgent (${tradeLabel.toLowerCase()}) and someone will contact you within 24 hours.`;
  }
  return `Thanks, we've received your request (${tradeLabel.toLowerCase()}). We'll be in touch to book a time within 5 business days.`;
}

export function triageRules(text, opts) {
  return finalize(text, classifyRules(text), opts);
}
