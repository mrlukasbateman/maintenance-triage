// Deterministic safety layer.
// Runs on every request, whichever classifier was used, and can only raise
// urgency. A model can never talk its way out of an emergency.

const LIFE_SAFETY = [
  { re: /\b(smell(s|ing)? (of )?gas|gas (smell|leak)|smells? like gas|rotten egg)/i, reason: 'Possible gas leak', advice: 'Leave the unit now and call the gas utility emergency line or 911 from outside.' },
  { re: /\b(carbon monoxide|co (alarm|detector)|co2? alarm)\b/i, reason: 'Carbon monoxide alarm', advice: 'Get everyone outside and call 911.' },
  { re: /\b(fire|flames?|smoke coming|burning smell|sparks?|sparking)\b/i, reason: 'Fire or electrical burning', advice: 'If there is fire or smoke, get out and call 911.' },
];

const PROPERTY_EMERGENCY = [
  { re: /\b(flood(ed|ing)?|water (is )?(pouring|gushing|everywhere)|burst (pipe|line)|(pipe|water line|supply line)s?\b[^.!?]{0,40}?\b(burst|broke|split|exploded))\b/i, reason: 'Active flooding' },
  { re: /\b(sewage|sewer)( water)? (is |was )?(back(ing|ed)? ?up|coming (up|out|in)|overflow(ing)?)|backed[- ]up sewer/i, reason: 'Sewage backup' },
  { re: /\b(no (power|electricity)|power is out|lost power)\b/i, reason: 'Loss of power' },
  { re: /\b(can'?t lock|won'?t lock|door (won'?t|will not) (close|lock)|broken into|break[- ]?in|forced entry)\b/i, reason: 'Unit cannot be secured' },
  { re: /\b(ceiling (is )?(collaps|falling|caving)|collapsed)\b/i, reason: 'Structural failure' },
];

const NO_HEAT = /\b(no heat|heat(ing)? (is )?(not working|isn'?t working|out|off|broken)|furnace (is )?(not working|isn'?t working|out|off|broken|died|stopped)|freezing in here|house is freezing|boiler (is )?(out|broken|not working))\b/i;

// "No heat" from an appliance (oven, dryer) is not a heating failure, unless
// the text also names the building's heating system.
const APPLIANCE = /\b(oven|stove|range|dryer|microwave|dishwasher|kettle|toaster)\b/i;
const HEATING_SYSTEM = /\b(furnace|boiler|radiator|baseboard|thermostat|heating|house|apartment|unit|suite)\b/i;

export function safetyCheck(text, { month, heatingSeasonMonths }) {
  const flags = [];
  for (const r of LIFE_SAFETY) if (r.re.test(text)) flags.push({ level: 'life_safety', reason: r.reason, advice: r.advice });
  for (const r of PROPERTY_EMERGENCY) if (r.re.test(text)) flags.push({ level: 'emergency', reason: r.reason });
  if (NO_HEAT.test(text) && !(APPLIANCE.test(text) && !HEATING_SYSTEM.test(text))) {
    if (heatingSeasonMonths.includes(month)) flags.push({ level: 'emergency', reason: 'No heat during heating season' });
    else flags.push({ level: 'urgent', reason: 'No heat outside heating season' });
  }
  return flags;
}

const RANK = { routine: 0, urgent: 1, emergency: 2 };

// Raise urgency to the highest level any flag calls for. Never lowers it.
export function applySafety(urgency, flags) {
  let out = urgency;
  for (const f of flags) {
    const lvl = f.level === 'life_safety' ? 'emergency' : f.level;
    if (RANK[lvl] > RANK[out]) out = lvl;
  }
  return out;
}
