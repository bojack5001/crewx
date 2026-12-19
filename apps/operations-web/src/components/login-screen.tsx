'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { emailLoginSchema } from '@crewx/shared-validation';
import { z } from 'zod';
import { getSupabaseClient } from '@/lib/supabase';
import { useOperationsAuth } from './auth-provider';
import { CrewxLogo } from './ui';

type LoginForm = z.infer<typeof emailLoginSchema>;

export function OperationsLoginScreen() {
  const { error: configError } = useOperationsAuth();
  const [authError, setAuthError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(emailLoginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: LoginForm) => {
    setAuthError(null);
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });
      if (error) {
        setAuthError(error.message);
      }
    } catch (e) {
      setAuthError(e instanceof Error ? e.message : 'Supabase is not configured yet.');
    }
  };

  return (
    <div className="min-h-screen bg-[#111111] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl p-8 shadow-2xl">
        <div className="mb-8 flex justify-center">
          <div className="bg-[#111111] px-5 py-3 rounded-2xl">
            <CrewxLogo subtitle="OPERATIONS" />
          </div>
        </div>
        <h1 className="text-2xl font-bold text-[#111111] text-center">Operations Portal</h1>
        <p className="text-sm text-gray-500 text-center mt-1">
          Sign in with your authorised CREWX Operations credentials.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          {(authError || configError) && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-medium text-amber-800">
              {authError || configError}
              {!authError && configError && (
                <p className="mt-1 text-[11px] text-amber-700">
                  Add them in <code className="font-mono">apps/operations-web/.env.local</code> and restart the server.
                </p>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">Work Email</label>
            <input
              type="email"
              placeholder="jagan@crewx.in"
              {...register('email')}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B2C]"
            />
            {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">Password</label>
            <input
              type="password"
              placeholder="••••••••"
              {...register('password')}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B2C]"
            />
            {errors.password && (
              <p className="text-xs text-red-600 mt-1">{errors.password.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 rounded-xl bg-[#FF6B2C] hover:bg-[#E85A1E] text-white font-semibold text-sm transition-colors disabled:opacity-60"
          >
            {isSubmitting ? 'Signing in...' : 'Sign In to Operations'}
          </button>
        </form>
      </div>
    </div>
  );
}
