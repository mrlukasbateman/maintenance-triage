// Baseline classifier: weighted keywords. No AI.
// It exists so the AI version has something to beat, and so the demo still
// works with no API key and no cost.

const TRADE_KEYWORDS = {
  plumbing: ['leak', 'leaking', 'drip', 'dripping', 'toilet', 'sink', 'drain', 'clog', 'clogged', 'pipe', 'faucet', 'tap', 'shower', 'bathtub', 'tub', 'hot water', 'water heater', 'sewage', 'sewer', 'flood', 'flooding', 'running water', 'water pressure', 'backed up'],
  electrical: ['outlet', 'plug', 'breaker', 'electrical', 'power', 'light switch', 'switch', 'wiring', 'sparks', 'sparking', 'flicker', 'flickering', 'light fixture', 'gfci', 'electricity', 'burning smell'],
  hvac: ['heat', 'heating', 'furnace', 'thermostat', 'radiator', 'baseboard', 'boiler', 'air conditioning', 'a/c', 'ac unit', 'vent', 'cold air', 'freezing', 'too hot', 'humidifier', 'carbon monoxide', 'gas smell', 'smell of gas', 'smells like gas'],
  appliance: ['fridge', 'refrigerator', 'freezer', 'stove', 'oven', 'range', 'dishwasher', 'washer', 'dryer', 'washing machine', 'microwave', 'range hood', 'garburator', 'garbage disposal'],
  pest: ['mice', 'mouse', 'rats', 'rat', 'cockroach', 'cockroaches', 'roaches', 'bed bugs', 'bedbugs', 'ants', 'wasps', 'wasp nest', 'pests', 'droppings', 'silverfish'],
  locks_security: ['lock', 'locked', 'key', 'keys', 'deadbolt', 'fob', 'buzzer', 'intercom', 'entry door', 'break-in', 'broken into', 'security', 'lockout', 'locked out'],
  exterior: ['roof', 'gutter', 'eavestrough', 'siding', 'window', 'balcony', 'railing', 'stairs', 'parking', 'driveway', 'sidewalk', 'snow', 'ice', 'fence', 'foundation', 'ceiling', 'crack', 'shingles', 'downspout'],
  general: ['door', 'cabinet', 'drywall', 'paint', 'blind', 'blinds', 'closet', 'floor', 'flooring', 'carpet', 'tile', 'baseboard trim', 'hole in the wall', 'smoke detector', 'smoke alarm', 'bulb'],
};

const URGENT_KEYWORDS = [
  'no hot water', 'only toilet', 'toilet overflow', 'overflowing', "won't flush", 'not flushing', 'fridge not cooling', 'fridge stopped', "fridge isn't cold", 'refrigerator stopped', 'freezer stopped',
  'locked out', 'lockout', 'broken window', 'window broke', 'smoke alarm', 'smoke detector', 'beeping', 'leaking through the ceiling', 'water coming through', 'mold', 'no water', 'bed bugs', 'bedbugs',
  'stove not working', "stove won't", 'oven not working', 'oven is not working', 'stove is not working', 'buzzer', 'intercom', 'entry door', 'ice on the stairs', 'icy stairs', 'outlet sparking', 'half the outlets', 'breaker keeps',
];

function count(text, phrase) {
  // whole-word-ish match
  const esc = phrase.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
  const m = text.match(new RegExp(`(^|[^a-z])${esc}([^a-z]|$)`, 'gi'));
  return m ? m.length : 0;
}

export function classifyRules(text) {
  const t = text.toLowerCase();
  const scores = {};
  for (const [trade, words] of Object.entries(TRADE_KEYWORDS)) {
    // longer phrases are more specific, so they weigh more
    scores[trade] = words.reduce((s, w) => s + count(t, w) * (w.includes(' ') ? 2 : 1), 0);
  }
  // A named appliance is more specific than the bare word "heat", so on a tie
  // the appliance wins (e.g. "oven ... no heat" is an appliance job).
  const tieBreak = (a, b) => (a === 'appliance' && b === 'hvac' ? -1 : a === 'hvac' && b === 'appliance' ? 1 : 0);
  const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1] || tieBreak(a[0], b[0]));
  const [topTrade, topScore] = ranked[0];
  const second = ranked[1][1];
  const trade = topScore === 0 ? 'general' : topTrade;
  // crude confidence: how clearly the winner beat the runner-up
  const confidence = topScore === 0 ? 0.2 : Math.min(0.95, 0.4 + 0.15 * (topScore - second) + 0.05 * topScore);

  const urgentHits = URGENT_KEYWORDS.filter((k) => t.includes(k));
  const urgency = urgentHits.length ? 'urgent' : 'routine';

  return {
    trade,
    urgency,
    confidence: Number(confidence.toFixed(2)),
    rationale: topScore === 0
      ? 'No trade keywords matched; defaulted to general repair.'
      : `Matched ${trade} keywords${urgentHits.length ? `; urgent cue: "${urgentHits[0]}"` : ''}.`,
    source: 'rules',
  };
}
