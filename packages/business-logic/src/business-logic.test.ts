import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildImmutableCommissionSnapshot,
  calculateQuotation,
  resolveApplicableCommissionRule,
  buildSettlementLedgerEntries,
  verifyLedgerBalance,
  canAccessPortal,
  hasPermission,
  doAssignmentsOverlap,
  SandboxTestPaymentAdapter,
} from '../dist/index.js';
import type { CommissionRule } from '@crewx/shared-types';

test('commission engine verifies prompt example: ₹20,000 payout @ 20% = ₹4,000 commission, ₹24,000 subtotal', () => {
  const quote = calculateQuotation({
    items: [
      { jobRole: 'Promoters', quantity: 10, workerPayoutPerPerson: 1500 },
      { jobRole: 'Hospitality Staff', quantity: 5, workerPayoutPerPerson: 1000 },
    ],
    commissionPercent: 20,
    taxPercent: 18,
    gatewayFeePercent: 0,
    advancePercent: 50,
  });

  assert.equal(quote.workerPayoutTotal, 20000);
  assert.equal(quote.crewxCommissionAmount, 4000);
  assert.equal(quote.clientSubtotal, 24000);
  assert.equal(quote.taxAmount, 720); // 18% GST on ₹4,000 commission
  assert.equal(quote.clientGrandTotal, 24720);
  assert.equal(quote.advanceAmount, 12360);
  assert.equal(quote.remainingBalance, 12360);
});

test('commission engine tests all required rates (10%, 15%, 20%, 25%, 30%, 35%, 40%) and preserves worker payout', () => {
  const rates = [10, 15, 20, 25, 30, 35, 40];
  for (const rate of rates) {
    const quote = calculateQuotation({
      items: [{ jobRole: 'Event Crew', quantity: 10, workerPayoutPerPerson: 2000 }],
      commissionPercent: rate,
      taxPercent: 18,
    });
    assert.equal(quote.workerPayoutTotal, 20000, 'Worker payout must stay ₹20,000 regardless of commission');
    assert.equal(quote.crewxCommissionAmount, (20000 * rate) / 100);
    assert.equal(quote.clientSubtotal, 20000 + (20000 * rate) / 100);
  }
});

test('commission engine rejects rates below 10% and above 40%', () => {
  assert.throws(() =>
    calculateQuotation({
      items: [{ jobRole: 'Promoter', quantity: 1, workerPayoutPerPerson: 1000 }],
      commissionPercent: 9.99,
    })
  );
  assert.throws(() =>
    calculateQuotation({
      items: [{ jobRole: 'Promoter', quantity: 1, workerPayoutPerPerson: 1000 }],
      commissionPercent: 40.01,
    })
  );
});

test('immutable commission snapshot retains original percentage when rules change later', () => {
  const quote = calculateQuotation({
    items: [{ jobRole: 'Tech Crew', quantity: 4, workerPayoutPerPerson: 2500 }],
    commissionPercent: 25,
    taxPercent: 18,
  });
  const snapshot = buildImmutableCommissionSnapshot({
    id: 'snap-1',
    quotationId: 'q-1',
    bookingId: 'b-1',
    eventId: 'e-1',
    commissionRuleId: 'rule-1',
    calculation: quote,
    createdBy: 'admin-1',
  });
  assert.equal(snapshot.is_locked, true);
  assert.equal(snapshot.commission_percent, 25);
  assert.equal(snapshot.worker_payout_total, 10000);
  assert.equal(snapshot.crewx_commission_amount, 2500);
});

test('commission rule precedence prioritizes event override over bulk/default', () => {
  const rules: CommissionRule[] = [
    {
      id: 'r-def',
      name: 'Default',
      category: 'default',
      event_id: null,
      client_id: null,
      commission_percent: 20,
      min_allowed_percent: 10,
      max_allowed_percent: 40,
      effective_from: '2026-01-01',
      effective_until: null,
      reason: 'Default',
      approval_status: 'approved',
      is_active: true,
      created_by: 'admin',
      approved_by: 'admin',
      created_at: '',
      updated_at: '',
    },
    {
      id: 'r-evt',
      name: 'Event Override',
      category: 'event_override',
      event_id: 'evt-123',
      client_id: null,
      commission_percent: 15,
      min_allowed_percent: 10,
      max_allowed_percent: 40,
      effective_from: '2026-01-01',
      effective_until: null,
      reason: 'Negotiated',
      approval_status: 'approved',
      is_active: true,
      created_by: 'admin',
      approved_by: 'admin',
      created_at: '',
      updated_at: '',
    },
  ];
  const resolved = resolveApplicableCommissionRule(rules, {
    eventId: 'evt-123',
    clientId: 'cli-1',
    totalWorkers: 5,
    isUrgent: false,
    recruitmentMode: 'direct_selection',
    asOfDate: '2026-12-19',
  });
  assert.equal(resolved.id, 'r-evt');
  assert.equal(resolved.commission_percent, 15);
});

test('financial ledger reconciliation balances debits and credits strictly', () => {
  const entries = buildSettlementLedgerEntries({
    referenceId: 'PAY-1001',
    eventId: 'e-1',
    bookingId: 'b-1',
    paymentId: 'p-1',
    workerPayoutTotal: 20000,
    crewxCommissionAmount: 4000,
    taxAmount: 720,
    gatewayFeeAmount: 494.4,
  });
  const check = verifyLedgerBalance(entries);
  assert.equal(check.isBalanced, true);
  assert.equal(check.difference, 0);
  assert.equal(check.totalDebits, 25214.4);
});

test('RBAC blocks operations from commission/financial mutation and blocks clients/freelancers from web portals', () => {
  assert.equal(hasPermission('operations_manager', 'commission.write'), false);
  assert.equal(hasPermission('operations_executive', 'payouts.approve'), false);
  assert.equal(hasPermission('finance_admin', 'commission.write'), true);
  assert.equal(hasPermission('super_admin', 'commission.approve'), true);

  assert.equal(canAccessPortal('client', 'admin_web'), false);
  assert.equal(canAccessPortal('freelancer', 'operations_web'), false);
  assert.equal(canAccessPortal('operations_manager', 'admin_web'), false);
  assert.equal(canAccessPortal('operations_manager', 'operations_web'), true);
  assert.equal(canAccessPortal('finance_admin', 'admin_web'), true);
});

test('availability overlap prevents double-booking freelancers', () => {
  assert.equal(
    doAssignmentsOverlap(
      { date: '2026-12-28', startTime: '09:00', endTime: '17:00' },
      { date: '2026-12-28', startTime: '16:00', endTime: '21:00' }
    ),
    true
  );
  assert.equal(
    doAssignmentsOverlap(
      { date: '2026-12-28', startTime: '09:00', endTime: '13:00' },
      { date: '2026-12-28', startTime: '14:00', endTime: '18:00' }
    ),
    false
  );
});

test('payment adapter never prematurely marks payout as paid without provider webhook confirmation', async () => {
  const adapter = new SandboxTestPaymentAdapter();
  const res = await adapter.dispatchWorkerPayout({
    payoutId: 'pout-1',
    freelancerId: 'fl-1',
    amountInr: 1500,
    accountHolder: 'Arjun Kumar',
    upiId: 'arjun@okicici',
    idempotencyKey: 'idem-1',
  });
  assert.equal(res.status, 'processing');
});
