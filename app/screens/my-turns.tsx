import { EstimatedTimeCard } from '@/components/cards/EstimatedTimeCard';
import { InfoCard } from '@/components/cards/InfoCard';
import { TurnNumberCard } from '@/components/cards/TurnNumberCard';
import { useAuth } from '@/contexts/AuthContext';
import { TurnDetails, turnService } from '@/services/turnService';
import { LinearGradient } from 'expo-linear-gradient';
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
      const day = date.getDate();
      const month = date.toLocaleDateString('es-ES', { month: 'long' });
      const year = date.getFullYear();
      const time = date.toLocaleTimeString('es-ES', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: true 
      });
      return `${day} de ${month.charAt(0).toUpperCase() + month.slice(1)}, ${year} - ${time}`;
    } catch {
      return dateString;
    }
  };

  const formatTurnNumber = (id: number) => {
    return `Q${String(id).padStart(3, '0')}`;
  };

  if (loading) {
    return (
      <LinearGradient
        colors={['#E3F2FD', '#FFFFFF', '#F3E5F5']}
        style={styles.container}
      >
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#15C4E9" />
            <Text style={styles.loadingText}>Cargando turno...</Text>
          </View>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  if (error && !turn) {
    return (
      <LinearGradient
        colors={['#E3F2FD', '#FFFFFF', '#F3E5F5']}
        style={styles.container}
      >
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={loadTurnDetails}>
              <Text style={styles.retryButtonText}>Reintentar</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  if (!turn) {
    return (
      <LinearGradient
        colors={['#E3F2FD', '#FFFFFF', '#F3E5F5']}
        style={styles.container}
      >
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>No se encontró información del turno</Text>
          </View>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient
      colors={['#E3F2FD', '#FFFFFF', '#F3E5F5']}
      style={styles.container}
      locations={[0, 0.5, 1]}
    >
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.titleContainer}>
              <Text style={styles.title}>Tu Turno</Text>
            </View>
            <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
              <Text style={styles.logoutButtonText}>Cerrar sesión</Text>
            </TouchableOpacity>
          </View>

          {/* Card Número de turno */}
          <TurnNumberCard turnNumber={formatTurnNumber(turn.id)} />

          {/* Card Detalles */}
          <View style={styles.detailsCard}>
            <InfoCard
              iconName="menu"
              label="Motivo de la visita"
              value={turn.service?.name || 'No especificado'}
            />
            <View style={styles.divider} />
            <InfoCard
              iconName="person"
              label="Nombre"
              value={turn.patientName || 'No especificado'}
            />
            <View style={styles.divider} />
            <InfoCard
              iconName="calendar-today"
              label="Fecha y hora"
              value={formatDate(turn.startTime)}
            />
          </View>

          {/* Card Tiempo Estimado */}
          {turn.estimatedWaitTime && (
            <EstimatedTimeCard time={turn.estimatedWaitTime} />
          )}
        </ScrollView>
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
  scrollContent: {
    padding: 20,
    paddingTop: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 30,
    marginTop: 10,
  },
  titleContainer: {
    flex: 1,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#1A1A2E',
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
    backgroundColor: '#15C4E9',
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  detailsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  divider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 4,
  },
});