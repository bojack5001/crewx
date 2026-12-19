import test from 'node:test';
import assert from 'node:assert/strict';
import {
  commissionRuleSchema,
  createEventSchema,
  eventRequirementSchema,
} from '../dist/index.js';

test('commissionRuleSchema rejects values below 10% and above 40%', () => {
  const tooLow = commissionRuleSchema.safeParse({
    name: 'Too Low',
    category: 'default',
    commission_percent: 9.5,
    effective_from: '2026-12-20',
    reason: 'Testing lower bound',
  });
  assert.equal(tooLow.success, false);

  const tooHigh = commissionRuleSchema.safeParse({
    name: 'Too High',
    category: 'default',
    commission_percent: 40.1,
    effective_from: '2026-12-20',
    reason: 'Testing upper bound',
  });
  assert.equal(tooHigh.success, false);

  for (const pct of [10, 15, 20, 25, 30, 35, 40]) {
    const valid = commissionRuleSchema.safeParse({
      name: `Rate ${pct}`,
      category: 'default',
      commission_percent: pct,
      effective_from: '2026-12-20',
      reason: 'Approved pilot rate',
    });
    assert.equal(valid.success, true, `Expected ${pct}% to pass validation`);
  }
});

test('eventRequirementSchema requires justification when gender eligibility is restricted', () => {
  const invalid = eventRequirementSchema.safeParse({
    job_role: 'Female Emcee',
    quantity_required: 2,
    gender_eligibility: 'female_only',
    working_hours: 6,
    worker_payout_per_person: 2500,
  });
  assert.equal(invalid.success, false);

  const valid = eventRequirementSchema.safeParse({
    job_role: 'Female Dressing Room Attendant',
    quantity_required: 2,
    gender_eligibility: 'female_only',
    gender_justification: 'Ladies backstage changing area privacy & compliance requirement',
    working_hours: 6,
    worker_payout_per_person: 1800,
  });
  assert.equal(valid.success, true);
});

test('createEventSchema accepts multiple manpower requirements', () => {
  const parsed = createEventSchema.safeParse({
    title: 'Chennai Corporate Annual Day',
    category_slug: 'corporate_events',
    description: 'Annual corporate gathering at Chennai Trade Centre for 1500 guests.',
    city: 'Chennai',
    venue_name: 'Chennai Trade Centre',
    full_address: 'Mount Poonamallee High Road, Nandambakkam, Chennai 600089',
    event_date: '2026-12-28',
    start_time: '09:00',
    end_time: '19:00',
    recruitment_mode: 'crewx_assisted',
    requirements: [
      { job_role: 'Promoters', quantity_required: 20, working_hours: 8, worker_payout_per_person: 1200 },
      { job_role: 'Hospitality Staff', quantity_required: 10, working_hours: 8, worker_payout_per_person: 1500 },
      { job_role: 'Technical Crew', quantity_required: 4, working_hours: 10, worker_payout_per_person: 2500 },
    ],
  });
  assert.equal(parsed.success, true);
});
