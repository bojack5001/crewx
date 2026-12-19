import type { FinancialLedgerEntry } from '@crewx/shared-types';
import { roundInr } from './commission';

export interface SettlementAllocationInput {
  referenceId: string;
  eventId: string;
  bookingId: string;
  paymentId: string;
  workerPayoutTotal: number;
  crewxCommissionAmount: number;
  taxAmount: number;
  gatewayFeeAmount: number;
}

export type NewLedgerEntry = Omit<FinancialLedgerEntry, 'id' | 'created_at'>;

/**
 * Generates balanced financial ledger entries for a settled client payment.
 * Client collections are NEVER recorded solely as CREWX revenue;
 * worker payout liabilities, platform revenue, taxes, and gateway fees are strictly separated.
 */
export function buildSettlementLedgerEntries(input: SettlementAllocationInput): NewLedgerEntry[] {
  const grossCollected = roundInr(
    input.workerPayoutTotal +
      input.crewxCommissionAmount +
      input.taxAmount +
      input.gatewayFeeAmount
  );

  const entries: NewLedgerEntry[] = [
    {
      reference_id: `${input.referenceId}-COLL`,
      entry_type: 'client_funds_received',
      direction: 'debit',
      amount: grossCollected,
      currency: 'INR',
      event_id: input.eventId,
      booking_id: input.bookingId,
      payment_id: input.paymentId,
      worker_payout_id: null,
      description: 'Client escrow/collection funds received',
      metadata: { gross_collected: grossCollected },
    },
    {
      reference_id: `${input.referenceId}-WPL`,
      entry_type: 'worker_payout_liability',
      direction: 'credit',
      amount: roundInr(input.workerPayoutTotal),
      currency: 'INR',
      event_id: input.eventId,
      booking_id: input.bookingId,
      payment_id: input.paymentId,
      worker_payout_id: null,
      description: 'Dedicated worker payout liability (100% protected from commission)',
      metadata: {},
    },
    {
      reference_id: `${input.referenceId}-REV`,
      entry_type: 'crewx_platform_revenue',
      direction: 'credit',
      amount: roundInr(input.crewxCommissionAmount),
      currency: 'INR',
      event_id: input.eventId,
      booking_id: input.bookingId,
      payment_id: input.paymentId,
      worker_payout_id: null,
      description: 'CREWX platform service commission revenue',
      metadata: {},
    },
  ];

  if (input.taxAmount > 0) {
    entries.push({
      reference_id: `${input.referenceId}-TAX`,
      entry_type: 'tax_liability',
      direction: 'credit',
      amount: roundInr(input.taxAmount),
      currency: 'INR',
      event_id: input.eventId,
      booking_id: input.bookingId,
      payment_id: input.paymentId,
      worker_payout_id: null,
      description: 'GST tax liability on CREWX commission',
      metadata: {},
    });
  }

  if (input.gatewayFeeAmount > 0) {
    entries.push({
      reference_id: `${input.referenceId}-PG`,
      entry_type: 'gateway_charge',
      direction: 'credit',
      amount: roundInr(input.gatewayFeeAmount),
      currency: 'INR',
      event_id: input.eventId,
      booking_id: input.bookingId,
      payment_id: input.paymentId,
      worker_payout_id: null,
      description: 'Payment gateway processing charges',
      metadata: {},
    });
  }

  return entries;
}

export function verifyLedgerBalance(entries: Array<Pick<FinancialLedgerEntry, 'direction' | 'amount'>>): {
  totalDebits: number;
  totalCredits: number;
  difference: number;
  isBalanced: boolean;
} {
  const totalDebits = roundInr(
    entries.filter((e) => e.direction === 'debit').reduce((acc, e) => acc + e.amount, 0)
  );
  const totalCredits = roundInr(
    entries.filter((e) => e.direction === 'credit').reduce((acc, e) => acc + e.amount, 0)
  );
  const difference = roundInr(totalDebits - totalCredits);
  return {
    totalDebits,
    totalCredits,
    difference,
    isBalanced: Math.abs(difference) < 0.01,
  };
}
