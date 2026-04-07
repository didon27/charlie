import React, { useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { COLORS } from '@/constants/colors';

type PermissionScreenProps = {
  canAskAgain: boolean;
  onRequestPermission: () => void;
};

export function PermissionScreen({
  canAskAgain,
  onRequestPermission,
}: PermissionScreenProps) {
  const handlePress = useCallback(() => {
    if (canAskAgain) {
      onRequestPermission();
    } else {
      Linking.openSettings().catch((err) => {
        if (__DEV__) console.error('Failed to open settings:', err);
      });
    }
  }, [canAskAgain, onRequestPermission]);

  return (
    <View style={styles.container}>
      <Ionicons name="mic-outline" size={80} color={COLORS.primary} />
      <Text style={styles.title}>Microphone Access</Text>
      <Text style={styles.description}>
        {canAskAgain
          ? 'The app needs microphone access to record your voice and play it back.'
          : 'Microphone access was denied. Please enable it in your device settings to use this app.'}
      </Text>
      <TouchableOpacity style={styles.button} onPress={handlePress}>
        <Text style={styles.buttonText}>
          {canAskAgain ? 'Allow Microphone' : 'Open Settings'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    paddingHorizontal: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 24,
    marginBottom: 12,
  },
  description: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
  },
  button: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.white,
  },
});
