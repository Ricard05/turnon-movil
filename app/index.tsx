import React from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

// Puedes usar react-native-vector-icons o cualquier librería de iconos
// Este ejemplo usa componentes básicos para los iconos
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
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <Text style={styles.title}>Mis Turnos</Text>

        {/* Card Container */}
        <View style={styles.card}>
          {/* Número de turno */}
          <View style={styles.turnoSection}>
            <Text style={styles.label}>Número de turno</Text>
            <Text style={styles.turnoNumber}>#12345</Text>
          </View>

          {/* Motivo de la visita */}
          <View style={styles.infoRow}>
            <View style={styles.iconContainer}>
              <MenuIcon />
            </View>
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Motivo de la visita</Text>
              <Text style={styles.infoValue}>Consulta general</Text>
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
              <Text style={styles.infoValue}>15 de Julio, 2024 -10:00 AM</Text>
            </View>
          </View>

          {/* Divider */}
          <View style={styles.divider} />

          {/* Hora de la solicitud */}
          <View style={styles.infoRow}>
            <View style={styles.iconContainer}>
              <ClockIcon />
            </View>
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Hora de la solicitud</Text>
              <Text style={styles.infoValue}>Solicitado a las 9:30 AM</Text>
            </View>
          </View>

          {/* Divider */}
          <View style={styles.divider} />

          {/* Posición en la fila */}
          <View style={styles.infoRow}>
            <View style={styles.iconContainer}>
              <UsersIcon />
            </View>
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Posición en la Fila</Text>
              <Text style={styles.infoValue}>2</Text>
              <Text style={styles.waitTime}>Espera estimada: 30 minutos</Text>
            </View>
          </View>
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
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1A1A2E',
    textAlign: 'center',
    marginBottom: 30,
    marginTop: 10,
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

