import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

type PermissionScreenProps = {
  canAskAgain: boolean;
  onRequestPermission: () => void;
};

export function PermissionScreen({
  canAskAgain,
  onRequestPermission,
}: PermissionScreenProps) {
  return (
    <View style={styles.container}>
      <Ionicons name="mic-outline" size={80} color="#6C63FF" />
      <Text style={styles.title}>Microphone Access</Text>
      <Text style={styles.description}>
        {canAskAgain
          ? 'The app needs microphone access to record your voice and play it back.'
          : 'Microphone access was denied. Please enable it in your device settings to use this app.'}
      </Text>
      <TouchableOpacity
        style={styles.button}
        onPress={canAskAgain ? onRequestPermission : () => Linking.openSettings()}
      >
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
    backgroundColor: '#d6e2ea',
    paddingHorizontal: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    marginTop: 24,
    marginBottom: 12,
  },
  description: {
    fontSize: 16,
    color: '#B0B0C0',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
  },
  button: {
    backgroundColor: '#6C63FF',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
