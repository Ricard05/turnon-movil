import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import * as Linking from 'expo-linking';
import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import 'react-native-reanimated';

import SplashScreen from '@/components/splash-screen';
import { AuthProvider } from '@/contexts/AuthContext';
import { useColorScheme } from '@/hooks/use-color-scheme';

function RootLayoutNav() {
  const colorScheme = useColorScheme();

  useEffect(() => {
    const handleDeepLink = ({ url }: { url: string }) => {
      try {
        const { path, queryParams } = Linking.parse(url);
        const token = queryParams?.token as string | undefined;

        if (token) {
          router.replace({
            pathname: '/auth/verify',
            params: { token },
          });
          return;
        }

        Alert.alert(
          'Enlace no válido',
          'No se encontró un token en el enlace recibido. Por favor, solicita uno nuevo.'
        );
      } catch (error) {
        Alert.alert(
          'Error',
          error instanceof Error
            ? error.message
            : 'El enlace es inválido o ha expirado. Por favor, solicita uno nuevo.'
        );
      }
    };

    const subscription = Linking.addEventListener('url', handleDeepLink);

    Linking.getInitialURL().then((url) => {
      if (url) {
        handleDeepLink({ url });
      }
    });

    return () => {
      subscription.remove();
    };
  }, []);

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="misturnos" options={{ headerShown: false }} />
        <Stack.Screen name="screens/welcome" options={{ headerShown: false }} />
        <Stack.Screen name="screens/my-turns" options={{ headerShown: false }} />
        <Stack.Screen name="auth/verify" options={{ headerShown: false }} />
        <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  const [showSplash, setShowSplash] = useState(true);

  if (showSplash) {
    return <SplashScreen onFinish={() => setShowSplash(false)} />;
  }

  return (
    <AuthProvider>
      <RootLayoutNav />
    </AuthProvider>
  );
}
