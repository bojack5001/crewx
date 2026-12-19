import React, { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import { ClientAuthProvider, useClientAuth } from '@/providers/auth-provider';
import { LoadingView } from '@/components/crewx-ui';

SplashScreen.preventAutoHideAsync().catch(() => {});

const queryClient = new QueryClient();

function RootNavigator() {
  const { user, clientProfile, loading } = useClientAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      SplashScreen.hideAsync().catch(() => {});
      const inAuthGroup = segments[0] === '(auth)';
      if (!user && !inAuthGroup) {
        router.replace('/(auth)/login');
      } else if (user && !clientProfile && (segments as string[])[1] !== 'onboarding') {
        router.replace('/(auth)/onboarding');
      } else if (user && clientProfile && inAuthGroup) {
        router.replace('/(tabs)');
      }
    }
  }, [user, clientProfile, loading, segments, router]);

  if (loading) return <LoadingView message="Starting CREWX Client..." />;

  return (
    <Stack screenOptions={{ headerShown: false }}>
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
        <ClientAuthProvider>
          <RootNavigator />
        </ClientAuthProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
