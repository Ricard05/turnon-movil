import { useAuth } from '@/contexts/AuthContext';
import { router } from 'expo-router';
import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

export default function WelcomeScreen() {
  const { isLoading, isAuthenticated } = useAuth();

  useEffect(() => {
    if (!isLoading) {
      if (isAuthenticated) {
        // Si está autenticado, el AuthContext ya lo redirige a /misturnos
        // pero por si acaso, redirigimos aquí también
        router.replace('/misturnos');
      }
      // Si no está autenticado, mostramos la pantalla de bienvenida
    }
  }, [isLoading, isAuthenticated]);

  if (isLoading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#2D6CEE" />
        <Text style={styles.loadingText}>Cargando...</Text>
      </View>
    );
  }

  if (isAuthenticated) {
    // Mientras redirige, mostrar loading
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#2D6CEE" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Bienvenido a TurnOn</Text>
        <Text style={styles.subtitle}>
          Para acceder a tu turno, por favor utiliza el enlace que recibiste por SMS o Email
        </Text>
        <View style={styles.infoBox}>
          <Text style={styles.infoText}>
            📱 Haz clic en el enlace que recibiste para ver los detalles de tu turno
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#E8EAF6',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  content: {
    alignItems: 'center',
    maxWidth: 400,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#1A1A2E',
    textAlign: 'center',
    marginBottom: 16,
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 24,
  },
  infoBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  infoText: {
    fontSize: 14,
    color: '#1A1A2E',
    textAlign: 'center',
    lineHeight: 20,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6B7280',
  },
});