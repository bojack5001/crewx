import type {
  CommissionRule,
  CommissionSnapshot,
  RecruitmentMode,
} from '@crewx/shared-types';
import { MAX_COMMISSION_PERCENT, MIN_COMMISSION_PERCENT } from '@crewx/shared-validation';

export interface RequirementLineInput {
  requirementId?: string;
  jobRole: string;
  quantity: number;
  workerPayoutPerPerson: number;
}

export interface QuotationCalculationInput {
  items: RequirementLineInput[];
  commissionPercent: number;
  taxPercent?: number;
  gatewayFeePercent?: number;
  advancePercent?: number;
}

export interface QuotationCalculationResult {
  workerPayoutTotal: number;
  commissionPercent: number;
  crewxCommissionAmount: number;
  clientSubtotal: number;
  taxPercent: number;
  taxAmount: number;
  gatewayFeeAmount: number;
  clientGrandTotal: number;
  advanceAmount: number;
  remainingBalance: number;
  lineBreakdowns: Array<{
    requirementId?: string;
    jobRole: string;
    quantity: number;
    workerPayoutPerPerson: number;
    workerPayoutLineTotal: number;
  }>;
  calculationBasis: string;
}

export function roundInr(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function assertValidCommissionPercent(commissionPercent: number): void {
  if (!Number.isFinite(commissionPercent)) {
    throw new Error('Commission percentage must be a finite number.');
  }
  if (commissionPercent < MIN_COMMISSION_PERCENT || commissionPercent > MAX_COMMISSION_PERCENT) {
    throw new Error(
      `Commission percentage ${commissionPercent}% is outside permitted range (${MIN_COMMISSION_PERCENT}%–${MAX_COMMISSION_PERCENT}%).`
    );
  }
}

/**
 * Computes client quotation and CREWX platform commission.
 * Worker payout total is NEVER reduced by CREWX commission.
 */
export function calculateQuotation(input: QuotationCalculationInput): QuotationCalculationResult {
  assertValidCommissionPercent(input.commissionPercent);

  if (!input.items.length) {
    throw new Error('At least one manpower requirement item is needed to calculate a quotation.');
  }

  const taxPercent = input.taxPercent ?? 18;
  const gatewayFeePercent = input.gatewayFeePercent ?? 0;
  const advancePercent = input.advancePercent ?? 50;

  if (taxPercent < 0 || taxPercent > 50) {
    throw new Error('Tax percentage must be between 0% and 50%.');
  }
  if (advancePercent < 0 || advancePercent > 100) {
    throw new Error('Advance percentage must be between 0% and 100%.');
  }

  const lineBreakdowns = input.items.map((item) => {
    if (item.quantity <= 0 || item.workerPayoutPerPerson <= 0) {
      throw new Error(`Invalid quantity or payout for role "${item.jobRole}".`);
    }
    const lineTotal = roundInr(item.quantity * item.workerPayoutPerPerson);
    return {
      requirementId: item.requirementId,
      jobRole: item.jobRole,
      quantity: item.quantity,
      workerPayoutPerPerson: roundInr(item.workerPayoutPerPerson),
      workerPayoutLineTotal: lineTotal,
    };
  });

  const workerPayoutTotal = roundInr(
    lineBreakdowns.reduce((sum, item) => sum + item.workerPayoutLineTotal, 0)
  );
  const crewxCommissionAmount = roundInr(workerPayoutTotal * (input.commissionPercent / 100));
  const clientSubtotal = roundInr(workerPayoutTotal + crewxCommissionAmount);
  // GST (18% default) applies on CREWX platform service commission
  const taxAmount = roundInr(crewxCommissionAmount * (taxPercent / 100));
  const gatewayFeeAmount = roundInr((clientSubtotal + taxAmount) * (gatewayFeePercent / 100));
  const clientGrandTotal = roundInr(clientSubtotal + taxAmount + gatewayFeeAmount);
  const advanceAmount = roundInr(clientGrandTotal * (advancePercent / 100));
  const remainingBalance = roundInr(clientGrandTotal - advanceAmount);

  return {
    workerPayoutTotal,
    commissionPercent: input.commissionPercent,
    crewxCommissionAmount,
    clientSubtotal,
    taxPercent,
    taxAmount,
    gatewayFeeAmount,
    clientGrandTotal,
    advanceAmount,
    remainingBalance,
    lineBreakdowns,
    calculationBasis: `worker_payout_total (${workerPayoutTotal}) + ${input.commissionPercent}% crewx_commission (${crewxCommissionAmount}) + ${taxPercent}% gst_on_commission (${taxAmount}) + gateway_fee (${gatewayFeeAmount})`,
  };
}

export interface ResolveCommissionContext {
  eventId: string;
  clientId: string;
  totalWorkers: number;
  isUrgent: boolean;
  recruitmentMode: RecruitmentMode;
  primaryRoleCategory?: 'regular_promoter' | 'hospitality_staffing' | 'technical_staffing' | 'other';
  asOfDate?: string;
}

/**
 * Resolves the highest-precedence approved & active commission rule.
 * Precedence:
 * 1. Event-specific override
 * 2. Enterprise client override
 * 3. Urgent recruitment
 * 4. Complex assisted recruitment
 * 5. Technical / Hospitality / Regular role category
 * 6. Bulk recruitment (>= 25 workers)
 * 7. Default platform commission
 */
export function resolveApplicableCommissionRule(
  rules: CommissionRule[],
  ctx: ResolveCommissionContext
): CommissionRule {
  const nowIso = ctx.asOfDate ?? new Date().toISOString().slice(0, 10);
  const eligible = rules.filter(
    (r) =>
      r.is_active &&
      r.approval_status === 'approved' &&
      r.effective_from <= nowIso &&
      (!r.effective_until || r.effective_until >= nowIso)
  );

  const eventOverride = eligible.find(
    (r) => r.category === 'event_override' && r.event_id === ctx.eventId
  );
  if (eventOverride) return eventOverride;

  const clientOverride = eligible.find(
    (r) => r.category === 'enterprise_client' && r.client_id === ctx.clientId
  );
  if (clientOverride) return clientOverride;

  if (ctx.isUrgent) {
    const urgentRule = eligible.find((r) => r.category === 'urgent_recruitment');
    if (urgentRule) return urgentRule;
  }

  if (ctx.recruitmentMode === 'crewx_assisted' && ctx.totalWorkers >= 15) {
    const complexRule = eligible.find((r) => r.category === 'complex_assisted');
    if (complexRule) return complexRule;
  }

  if (ctx.primaryRoleCategory && ctx.primaryRoleCategory !== 'other') {
    const roleRule = eligible.find((r) => r.category === ctx.primaryRoleCategory);
    if (roleRule) return roleRule;
  }

  if (ctx.totalWorkers >= 25) {
    const bulkRule = eligible.find((r) => r.category === 'bulk_recruitment');
    if (bulkRule) return bulkRule;
  }

  const defaultRule = eligible.find((r) => r.category === 'default');
  if (defaultRule) return defaultRule;

  throw new Error('No active approved default commission rule found.');
}

export function buildImmutableCommissionSnapshot(params: {
  id: string;
  quotationId: string | null;
  bookingId: string | null;
  eventId: string;
  commissionRuleId: string | null;
  calculation: QuotationCalculationResult;
  createdBy: string;
}): CommissionSnapshot {
  assertValidCommissionPercent(params.calculation.commissionPercent);
  return {
    id: params.id,
    quotation_id: params.quotationId,
    booking_id: params.bookingId,
    event_id: params.eventId,
    commission_rule_id: params.commissionRuleId,
    commission_percent: params.calculation.commissionPercent,
    worker_payout_total: params.calculation.workerPayoutTotal,
    crewx_commission_amount: params.calculation.crewxCommissionAmount,
    client_subtotal: params.calculation.clientSubtotal,
    tax_percent: params.calculation.taxPercent,
    tax_amount: params.calculation.taxAmount,
    gateway_fee_amount: params.calculation.gatewayFeeAmount,
    client_grand_total: params.calculation.clientGrandTotal,
    calculation_basis: params.calculation.calculationBasis,
    is_locked: true,
    locked_at: new Date().toISOString(),
    created_by: params.createdBy,
  };
}
