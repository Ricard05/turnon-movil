import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

import { useAuth } from '@/contexts/AuthContext';

export default function MagicLinkVerifyScreen() {
  const { token } = useLocalSearchParams<{ token?: string | string[] }>();
  const { verifyMagicLink } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const hasStarted = useRef(false);

  const tokenValue = Array.isArray(token) ? token[0] : token;

  useEffect(() => {
    if (hasStarted.current) {
      return;
    }

    if (!tokenValue) {
      setError('No se encontró un token válido en el enlace.');
      return;
    }

    hasStarted.current = true;

    verifyMagicLink(tokenValue).catch((err) => {
      console.error('Error verifying magic link (route):', err);
      const message =
        err instanceof Error
          ? err.message
          : 'El enlace es inválido o ha expirado. Por favor, solicita uno nuevo.';
      setError(message);
    });
  }, [tokenValue, verifyMagicLink]);

  if (error) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>No se pudo verificar el enlace</Text>
        <Text style={styles.message}>{error}</Text>
        <TouchableOpacity
          style={styles.button}
          onPress={() => router.replace('/')}
          accessibilityRole="button"
        >
          <Text style={styles.buttonText}>Volver al inicio</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#2D6CEE" />
      <Text style={styles.message}>Verificando enlace...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#E8EAF6',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1A1A2E',
    textAlign: 'center',
    marginBottom: 16,
  },
  message: {
    fontSize: 16,
    color: '#4B5563',
    textAlign: 'center',
  },
  button: {
    marginTop: 24,
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#2D6CEE',
    borderRadius: 10,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
});

