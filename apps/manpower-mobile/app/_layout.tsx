import React, { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import { ManpowerAuthProvider, useManpowerAuth } from '@/providers/auth-provider';

SplashScreen.preventAutoHideAsync().catch(() => {});

const queryClient = new QueryClient();

function RootNavigator() {
  const { user, freelancerProfile, isDemoMode, loading } = useManpowerAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    const timer = setTimeout(() => {
      SplashScreen.hideAsync().catch(() => {});
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (loading) return;
    SplashScreen.hideAsync().catch(() => {});
    const segs = segments as string[];
    const inAuthGroup = segs[0] === '(auth)';

    try {
      if (isDemoMode) {
        if (inAuthGroup || segs.length === 0) router.replace('/(tabs)');
        return;
      }
      if (!user && !inAuthGroup) {
        router.replace('/(auth)/login');
      } else if (user && !freelancerProfile && segs[1] !== 'onboarding') {
        router.replace('/(auth)/onboarding');
      } else if (user && freelancerProfile && inAuthGroup) {
        router.replace('/(tabs)');
      }
    } catch {
      // Navigator may still be mounting on initial tick; index.tsx handles initial route.
    }
  }, [user, freelancerProfile, isDemoMode, loading, segments, router]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="(auth)/login" />
      <Stack.Screen name="(auth)/onboarding" />
      <Stack.Screen name="(tabs)" />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <ManpowerAuthProvider>
          <RootNavigator />
        </ManpowerAuthProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
