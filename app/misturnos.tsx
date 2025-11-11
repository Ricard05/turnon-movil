import { useAuth } from '@/contexts/AuthContext';
import { TurnDetails, turnService } from '@/services/turnService';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

// Icon components
const MenuIcon = () => (
  <View style={styles.icon}>
    <Text style={styles.iconText}>☰</Text>
  </View>
);

const CalendarIcon = () => (
  <View style={styles.icon}>
    <Text style={styles.iconText}>📅</Text>
  </View>
);

const ClockIcon = () => (
  <View style={styles.icon}>
    <Text style={styles.iconText}>🕐</Text>
  </View>
);

const UsersIcon = () => (
  <View style={styles.icon}>
    <Text style={styles.iconText}>👥</Text>
  </View>
);

export default function MisTurnos() {
  const { turnId, logout, isAuthenticated } = useAuth();
  const [turn, setTurn] = useState<TurnDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated || !turnId) {
      router.replace('/');
      return;
    }
    loadTurnDetails();
  }, [turnId, isAuthenticated]);

  const loadTurnDetails = async () => {
    if (!turnId) return;

    try {
      setLoading(true);
      setError(null);
      const turnData = await turnService.getTurnDetails(turnId);
      setTurn(turnData);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : 'Error al cargar los datos del turno';
      setError(errorMessage);
      
      // Si el error es de sesión expirada, el servicio ya limpió los datos
      // y el AuthContext debería redirigir automáticamente
      if (errorMessage.includes('Sesión expirada')) {
        Alert.alert(
          'Sesión expirada',
          'Tu sesión ha expirado. Por favor, accede nuevamente desde el enlace que recibiste.',
          [
            {
              text: 'OK',
              onPress: () => router.replace('/'),
            },
          ]
        );
      } else {
        Alert.alert('Error', errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    Alert.alert(
      'Cerrar sesión',
      '¿Estás seguro de que deseas cerrar sesión?',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Cerrar sesión',
          style: 'destructive',
          onPress: async () => {
            await logout();
          },
        },
      ]
    );
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return new Intl.DateTimeFormat('es-ES', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(date);
    } catch {
      return dateString;
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2D6CEE" />
          <Text style={styles.loadingText}>Cargando turno...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error && !turn) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadTurnDetails}>
            <Text style={styles.retryButtonText}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (!turn) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>No se encontró información del turno</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header with Logout */}
        <View style={styles.header}>
          <Text style={styles.title}>Mis Turnos</Text>
          <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
            <Text style={styles.logoutButtonText}>Cerrar sesión</Text>
          </TouchableOpacity>
        </View>

        {/* Card Container */}
        <View style={styles.card}>
          {/* Número de turno */}
          <View style={styles.turnoSection}>
            <Text style={styles.label}>Número de turno</Text>
            <Text style={styles.turnoNumber}>#{turn.id}</Text>
          </View>

          {/* Motivo de la visita */}
          <View style={styles.infoRow}>
            <View style={styles.iconContainer}>
              <MenuIcon />
            </View>
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Motivo de la visita</Text>
              <Text style={styles.infoValue}>
                {turn.service?.name || 'No especificado'}
              </Text>
            </View>
          </View>

          {/* Divider */}
          <View style={styles.divider} />

          {/* Fecha y hora */}
          <View style={styles.infoRow}>
            <View style={styles.iconContainer}>
              <CalendarIcon />
            </View>
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Fecha y hora</Text>
              <Text style={styles.infoValue}>{formatDate(turn.startTime)}</Text>
            </View>
          </View>

          {/* Divider */}
          <View style={styles.divider} />

          {/* Empresa */}
          {turn.company && (
            <>
              <View style={styles.infoRow}>
                <View style={styles.iconContainer}>
                  <MenuIcon />
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Empresa</Text>
                  <Text style={styles.infoValue}>{turn.company.name}</Text>
                </View>
              </View>
              <View style={styles.divider} />
            </>
          )}

          {/* Status */}
          {turn.status && (
            <>
              <View style={styles.infoRow}>
                <View style={styles.iconContainer}>
                  <ClockIcon />
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Estado</Text>
                  <Text style={styles.infoValue}>{turn.status}</Text>
                </View>
              </View>
              <View style={styles.divider} />
            </>
          )}

          {/* Posición en la fila */}
          {turn.queuePosition !== undefined && (
            <View style={styles.infoRow}>
              <View style={styles.iconContainer}>
                <UsersIcon />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Posición en la Fila</Text>
                <Text style={styles.infoValue}>{turn.queuePosition}</Text>
                {turn.estimatedWaitTime && (
                  <Text style={styles.waitTime}>
                    Espera estimada: {turn.estimatedWaitTime} minutos
                  </Text>
                )}
              </View>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#E8EAF6',
  },
  scrollContent: {
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 30,
    marginTop: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1A1A2E',
    flex: 1,
  },
  logoutButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  logoutButtonText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6B7280',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    color: '#EF4444',
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#2D6CEE',
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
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
  turnoSection: {
    backgroundColor: '#F5F7FF',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    marginBottom: 20,
  },
  label: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 8,
  },
  turnoNumber: {
    fontSize: 36,
    fontWeight: '700',
    color: '#2D6CEE',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 16,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#2D6CEE',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  icon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: {
    fontSize: 24,
    color: '#FFFFFF',
  },
  infoContent: {
    flex: 1,
    justifyContent: 'center',
  },
  infoLabel: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A2E',
  },
  waitTime: {
    fontSize: 13,
    color: '#9CA3AF',
    marginTop: 4,
  },
  divider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 4,
  },
});