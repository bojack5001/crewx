'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { advertisementSchema } from '@crewx/shared-validation';
import type { Advertisement } from '@crewx/shared-types';
import { z } from 'zod';
import { getSupabaseClient } from '@/lib/supabase';
import { useAdminAuth } from '@/components/auth-provider';
import { StatusBadge, LoadingState, ErrorBanner } from '@/components/ui';

type AdForm = z.infer<typeof advertisementSchema>;

export default function AdminAdsPage() {
  const { user } = useAdminAuth();
  const [ads, setAds] = useState<Advertisement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<AdForm>({
    resolver: zodResolver(advertisementSchema),
    defaultValues: {
      title: '',
      banner_url: '',
      target_url: '',
      placement: 'client_home',
      target_audience: 'all',
      starts_at: new Date().toISOString().slice(0, 10),
      ends_at: new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10),
      is_active: true,
    },
  });

  const loadAds = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = getSupabaseClient();
      const { data, error: aErr } = await supabase
        .from('advertisements')
        .select('*')
        .order('created_at', { ascending: false });
      if (aErr) throw aErr;
      setAds((data ?? []) as Advertisement[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load advertisements');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAds();
  }, [loadAds]);

  const onCreate = async (values: AdForm) => {
    const supabase = getSupabaseClient();
    await supabase.from('advertisements').insert({
      ...values,
      target_url: values.target_url || null,
      created_by: user?.id,
    });
    reset();
    loadAds();
  };

  const toggleAd = async (ad: Advertisement) => {
    const supabase = getSupabaseClient();
    await supabase.from('advertisements').update({ is_active: !ad.is_active }).eq('id', ad.id);
    loadAds();
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorBanner message={error} onRetry={loadAds} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111111]">Advertisement Campaign Manager</h1>
        <p className="text-sm text-gray-500">
          Manage banners across Client App, Manpower App, Job Listings, Event Discovery & Web
        </p>
      </div>

      <form onSubmit={handleSubmit(onCreate)} className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold mb-1">Campaign Title</label>
          <input {...register('title')} className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm" />
          {errors.title && <p className="text-xs text-red-600 mt-1">{errors.title.message}</p>}
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Banner Image URL</label>
          <input {...register('banner_url')} placeholder="https://..." className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm" />
          {errors.banner_url && <p className="text-xs text-red-600 mt-1">{errors.banner_url.message}</p>}
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Placement</label>
          <select {...register('placement')} className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm bg-white">
            <option value="client_home">Client App Home</option>
            <option value="manpower_home">Manpower App Home</option>
            <option value="job_listing">Job Listing Screen</option>
            <option value="event_discovery">Event Discovery Screen</option>
            <option value="web_banner">Website Banner</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Target Audience</label>
          <select {...register('target_audience')} className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm bg-white">
            <option value="all">All Users</option>
            <option value="client">Clients</option>
            <option value="freelancer">Freelancers</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Start Date</label>
          <input type="date" {...register('starts_at')} className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">End Date</label>
          <input type="date" {...register('ends_at')} className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm" />
        </div>
        <div className="md:col-span-3">
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-5 py-2.5 rounded-xl bg-[#FF6B2C] text-white text-xs font-semibold hover:bg-[#E85A1E]"
          >
            {isSubmitting ? 'Creating...' : 'Launch Campaign'}
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {ads.map((ad) => (
          <div key={ad.id} className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-bold text-[#111111]">{ad.title}</h3>
                <p className="text-xs text-gray-500">
                  {ad.placement} · Audience: {ad.target_audience}
                </p>
              </div>
              <StatusBadge status={ad.is_active ? 'active' : 'suspended'} label={ad.is_active ? 'Active' : 'Paused'} />
            </div>
            <div className="flex items-center justify-between text-xs text-gray-600 pt-2 border-t border-gray-100">
              <span>Impressions: <strong>{ad.impressions_count}</strong> · Clicks: <strong>{ad.clicks_count}</strong></span>
              <button
                onClick={() => toggleAd(ad)}
                className="px-3 py-1 rounded-lg border border-gray-300 font-semibold hover:bg-gray-50"
              >
                {ad.is_active ? 'Pause' : 'Activate'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
