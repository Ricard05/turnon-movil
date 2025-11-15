import { useAuth } from '@/contexts/AuthContext';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useEffect } from 'react';
import { ActivityIndicator, SafeAreaView, StyleSheet, Text, View } from 'react-native';

export default function WelcomeScreen() {
  const { isLoading, isAuthenticated } = useAuth();

  useEffect(() => {
    if (!isLoading) {
      if (isAuthenticated) {
        // Si está autenticado, redirigir a la pantalla de turnos
        router.replace('/screens/my-turns');
      }
      // Si no está autenticado, mostramos la pantalla de bienvenida
    }
  }, [isLoading, isAuthenticated]);

  if (isLoading) {
    return (
      <LinearGradient
        colors={['#8C9FFF', '#FFFFFF', '#E8EAF6']}
        style={styles.container}
      >
        <SafeAreaView style={styles.safeArea}>
          <ActivityIndicator size="large" color="#2D6CEE" />
          <Text style={styles.loadingText}>Cargando...</Text>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  if (isAuthenticated) {
    // Mientras redirige, mostrar loading
    return (
      <LinearGradient
        colors={['#8C9FFF', '#FFFFFF', '#E8EAF6']}
        style={styles.container}
      >
        <SafeAreaView style={styles.safeArea}>
          <ActivityIndicator size="large" color="#2D6CEE" />
        </SafeAreaView>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient
      colors={['#FFFFFF', '#E3F2FD', '#BBDEFB', '#90CAF9']}
      style={styles.container}
      locations={[0, 0.3, 0.7, 1]}
    >
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.content}>
          {/* Logo Smile.Up */}
          <View style={styles.logoContainer}>
            <Image
              source={require('@/assets/images/logo.png')}
              style={styles.logoImage}
              contentFit="contain"
            />
          </View>

          {/* Texto principal */}
          <Text style={styles.mainTitle}>
            ¡Aún no tienes un turno programado!
          </Text>

          {/* Texto secundario */}
          <Text style={styles.subtitle}>
            En este momento no tienes ningún turno registrado
          </Text>

          {/* Ilustración del dentista */}
          <View style={styles.illustrationContainer}>
            <Image
              source={require('@/assets/images/doctor-image.png')}
              style={styles.dentistImage}
              contentFit="contain"
            />
          </View>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 60,
    paddingHorizontal: 20,
  },
  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 60,
    width: '100%',
  },
  logoImage: {
    width: 280,
    height: 84,
  },
  mainTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#4C1D95', // Morado oscuro
    textAlign: 'center',
    marginBottom: 16,
    paddingHorizontal: 20,
  },
  subtitle: {
    fontSize: 16,
    color: '#7C3AED', // Morado más claro
    textAlign: 'center',
    marginBottom: 40,
    paddingHorizontal: 20,
    lineHeight: 22,
  },
  illustrationContainer: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    paddingBottom: 40,
  },
  dentistImage: {
    width: '100%',
    height: '100%',
    maxWidth: 400,
    maxHeight: 400,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6B7280',
  },
});