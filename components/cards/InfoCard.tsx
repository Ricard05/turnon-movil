import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { IconButton } from '../icons/IconButton';

interface InfoCardProps {
  iconName: keyof typeof MaterialIcons.glyphMap;
  label: string;
  value: string;
}

export function InfoCard({ iconName, label, value }: InfoCardProps) {
  return (
    <View style={styles.row}>
      <IconButton iconName={iconName} />
      <View style={styles.content}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 16,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    marginLeft: 16,
  },
  label: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 4,
  },
  value: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A2E',
  },
});

