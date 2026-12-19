export type PaymentProviderMode = 'sandbox_test' | 'razorpay_route' | 'cashfree_easy_split';

export interface CreateOrderRequest {
  orderId: string;
  amountInr: number;
  currency: 'INR';
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  idempotencyKey: string;
  splitConfig?: {
    workerLiabilityInr: number;
    platformCommissionInr: number;
  };
}

export interface CreateOrderResult {
  provider: PaymentProviderMode;
  providerOrderId: string;
  status: 'created';
  checkoutPayload: Record<string, unknown>;
  isLiveProduction: boolean;
}

export interface PayoutDispatchRequest {
  payoutId: string;
  freelancerId: string;
  amountInr: number;
  accountHolder: string;
  ifsc?: string;
  accountNumber?: string;
  upiId?: string;
  idempotencyKey: string;
}

export interface PayoutDispatchResult {
  provider: PaymentProviderMode;
  providerPayoutId: string;
  // Never immediately returns 'paid' from dispatch; requires confirmed provider webhook/reconciliation
  status: 'processing' | 'failed';
  message: string;
}

export interface PaymentProviderAdapter {
  readonly mode: PaymentProviderMode;
  createCollectionOrder(req: CreateOrderRequest): Promise<CreateOrderResult>;
  dispatchWorkerPayout(req: PayoutDispatchRequest): Promise<PayoutDispatchResult>;
  verifyWebhookSignature(payload: string, signature: string, secret: string): Promise<boolean>;
}

/**
 * Sandbox/test adapter for local & staging pilot testing.
 * Explicitly marks all transactions as sandbox_test and leaves payouts in 'processing'
 * until confirmed via webhook/reconciliation callback.
 */
export class SandboxTestPaymentAdapter implements PaymentProviderAdapter {
  readonly mode: PaymentProviderMode = 'sandbox_test';

  async createCollectionOrder(req: CreateOrderRequest): Promise<CreateOrderResult> {
    if (req.amountInr <= 0) {
      throw new Error('Order amount must be positive.');
    }
    return {
      provider: this.mode,
      providerOrderId: `sbx_ord_${req.orderId.slice(0, 8)}_${Date.now()}`,
      status: 'created',
      checkoutPayload: {
        mode: 'sandbox_test',
        amount_paise: Math.round(req.amountInr * 100),
        currency: req.currency,
        idempotency_key: req.idempotencyKey,
        notice: 'Test payment credentials only. Confirm via payment-webhook to mark settled.',
      },
      isLiveProduction: false,
    };
  }

  async dispatchWorkerPayout(req: PayoutDispatchRequest): Promise<PayoutDispatchResult> {
    if (req.amountInr <= 0) {
      return {
        provider: this.mode,
        providerPayoutId: '',
        status: 'failed',
        message: 'Payout amount must be greater than zero.',
      };
    }
    if (!req.upiId && !(req.accountNumber && req.ifsc)) {
      return {
        provider: this.mode,
        providerPayoutId: '',
        status: 'failed',
        message: 'Valid UPI ID or Bank Account + IFSC is required before payout dispatch.',
      };
    }
    return {
      provider: this.mode,
      providerPayoutId: `sbx_pout_${req.payoutId.slice(0, 8)}_${Date.now()}`,
      status: 'processing',
      message: 'Dispatched to sandbox payout queue. Awaiting provider settlement confirmation.',
    };
  }

  async verifyWebhookSignature(payload: string, signature: string, secret: string): Promise<boolean> {
    if (!secret || !signature || !payload) return false;
    // Standard HMAC-SHA256 verification using Web Crypto API
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      enc.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    const sigBuffer = await crypto.subtle.sign('HMAC', key, enc.encode(payload));
    const expectedHex = Array.from(new Uint8Array(sigBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    return expectedHex === signature;
  }
}

export function createPaymentAdapter(mode: PaymentProviderMode): PaymentProviderAdapter {
  if (mode === 'sandbox_test') {
    return new SandboxTestPaymentAdapter();
  }
  throw new Error(
    `Live marketplace adapter "${mode}" requires verified KYC/split-settlement credentials and merchant onboarding before enabling production collections.`
  );
}
