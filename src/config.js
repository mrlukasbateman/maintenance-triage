// Policy and routing for a demo landlord.
// These response targets are examples. Set your own to match your lease terms
// and local law; nothing here is a legal standard.

export const URGENCY = {
  emergency: { label: 'Emergency', target: 'Respond within 1 hour, 24/7 (on-call)' },
  urgent: { label: 'Urgent', target: 'Respond within 24 hours' },
  routine: { label: 'Routine', target: 'Schedule within 5 business days' },
};

export const ON_CALL = 'On-call property manager';

// Roles, not people.
export const TRADES = {
  plumbing: { label: 'Plumbing', assignTo: 'Plumbing contractor' },
  electrical: { label: 'Electrical', assignTo: 'Electrician (contractor)' },
  hvac: { label: 'Heating / cooling', assignTo: 'HVAC contractor' },
  appliance: { label: 'Appliance', assignTo: 'Maintenance team' },
  pest: { label: 'Pest control', assignTo: 'Pest control vendor' },
  locks_security: { label: 'Locks / security', assignTo: 'Maintenance team' },
  exterior: { label: 'Exterior / structural', assignTo: 'Site manager to assess' },
  general: { label: 'General repair', assignTo: 'Maintenance team' },
};

// Edmonton heating season, roughly. "No heat" is an emergency in these months.
export const HEATING_SEASON_MONTHS = [10, 11, 12, 1, 2, 3, 4, 5];

// Below this confidence a person checks the result before it is sent anywhere.
export const REVIEW_THRESHOLD = 0.5;
