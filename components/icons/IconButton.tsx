import { MaterialIcons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

interface IconButtonProps {
  iconName: keyof typeof MaterialIcons.glyphMap;
  size?: number;
  iconColor?: string;
  backgroundColor?: string;
}

export function IconButton({
  iconName,
  size = 24,
  iconColor = '#FFFFFF',
  backgroundColor = '#15C4E9',
}: IconButtonProps) {
  return (
    <View style={[styles.container, { backgroundColor }]}>
      <MaterialIcons name={iconName} size={size} color={iconColor} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

