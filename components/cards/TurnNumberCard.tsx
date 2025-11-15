import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface TurnNumberCardProps {
  turnNumber: string;
}

export function TurnNumberCard({ turnNumber }: TurnNumberCardProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.label}>Número de turno</Text>
      <Text style={styles.value}>{turnNumber}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#15C4E9',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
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
  label: {
    fontSize: 14,
    color: '#FFFFFF',
    marginBottom: 12,
    opacity: 0.9,
  },
  value: {
    fontSize: 48,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

