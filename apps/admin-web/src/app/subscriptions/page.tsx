'use client';

import React, { useEffect, useState, useCallback } from 'react';
import type { SubscriptionPlan } from '@crewx/shared-types';
import { formatInr } from '@crewx/business-logic';
import { getSupabaseClient } from '@/lib/supabase';
import { StatusBadge, LoadingState, ErrorBanner } from '@/components/ui';

export default function AdminSubscriptionsPage() {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingPrice, setEditingPrice] = useState<Record<string, number>>({});

  const loadPlans = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = getSupabaseClient();
      const { data, error: pErr } = await supabase
        .from('subscription_plans')
        .select('*')
        .order('price_monthly_inr', { ascending: true });
      if (pErr) throw pErr;
      setPlans((data ?? []) as SubscriptionPlan[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load subscription plans');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  const updatePlan = async (plan: SubscriptionPlan, updates: Partial<SubscriptionPlan>) => {
    const supabase = getSupabaseClient();
    await supabase.from('subscription_plans').update(updates).eq('id', plan.id);
    loadPlans();
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorBanner message={error} onRetry={loadPlans} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111111]">Client Subscription Management</h1>
        <p className="text-sm text-gray-500">
          Optional client tiers (Starter Free, Business ₹999, Professional ₹2,499, Enterprise Custom). Workers never pay subscriptions in MVP.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {plans.map((plan) => (
          <div key={plan.id} className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-[#111111]">{plan.name}</h3>
                <StatusBadge status={plan.is_active ? 'active' : 'suspended'} label={plan.is_active ? 'Active' : 'Inactive'} />
              </div>
              <p className="text-2xl font-black text-[#FF6B2C] mt-2">
                {plan.is_custom_pricing ? 'Custom Pricing' : plan.price_monthly_inr === 0 ? 'Free' : `${formatInr(plan.price_monthly_inr)}/mo`}
              </p>
              <ul className="mt-4 space-y-2 text-xs text-gray-600">
                {(plan.features ?? []).map((f, i) => (
                  <li key={i}>• {f}</li>
                ))}
              </ul>
            </div>

            <div className="mt-5 pt-4 border-t border-gray-100 space-y-2">
              {!plan.is_custom_pricing && (
                <div className="flex gap-2">
                  <input
                    type="number"
                    placeholder={String(plan.price_monthly_inr)}
                    onChange={(e) =>
                      setEditingPrice((prev) => ({ ...prev, [plan.id]: Number(e.target.value) }))
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 text-xs"
                  />
                  <button
                    onClick={() =>
                      updatePlan(plan, { price_monthly_inr: editingPrice[plan.id] ?? plan.price_monthly_inr })
                    }
                    className="px-3 py-1.5 rounded-lg bg-[#111111] text-white text-xs font-semibold"
                  >
                    Save
                  </button>
                </div>
              )}
              <button
                onClick={() => updatePlan(plan, { is_active: !plan.is_active })}
                className="w-full py-2 rounded-xl border border-gray-300 text-xs font-semibold hover:bg-gray-50"
              >
                {plan.is_active ? 'Deactivate Tier' : 'Activate Tier'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
