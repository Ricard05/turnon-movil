import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import * as Linking from 'expo-linking';
import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import 'react-native-reanimated';

import SplashScreen from '@/components/splash-screen';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { useColorScheme } from '@/hooks/use-color-scheme';

function RootLayoutNav() {
  const colorScheme = useColorScheme();
  const { verifyMagicLink } = useAuth();

  useEffect(() => {
    const handleDeepLink = ({ url }: { url: string }) => {
      console.log('Deep link received:', url);

      try {
        const { path, queryParams } = Linking.parse(url);
        const token = queryParams?.token as string | undefined;

        if (path === 'auth/verify' && token) {
          router.replace({
            pathname: '/auth/verify',
            params: { token },
          });
          return;
        }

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
        console.error('Error handling deep link:', error);
        Alert.alert(
          'Error',
          error instanceof Error
            ? error.message
            : 'El enlace es inválido o ha expirado. Por favor, solicita uno nuevo.'
        );
      }
    };

    // Handler para deep links cuando la app está abierta
    const subscription = Linking.addEventListener('url', handleDeepLink);

    // Verificar si la app se abrió desde un deep link
    Linking.getInitialURL().then((url) => {
      if (url) {
        handleDeepLink({ url });
      }
    });

    return () => {
      subscription.remove();
    };
  }, [verifyMagicLink]);

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="misturnos" options={{ headerShown: false }} />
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
