import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';

export const ToastBanner: React.FC = () => {
  const { toast, colors } = useApp();
  const insets = useSafeAreaInsets();

  if (!toast) return null;

  return (
    <View
      pointerEvents="none"
      style={[
        styles.wrapper,
        {
          top: insets.top + 12,
        },
      ]}
    >
      <View
        style={[
          styles.pill,
          {
            backgroundColor: colors.mode === 'dark' ? '#F5F5F5' : '#121212',
          },
        ]}
      >
        <Text
          style={[
            styles.text,
            { color: colors.mode === 'dark' ? '#050505' : '#FFFFFF' },
          ]}
          numberOfLines={2}
        >
          {toast}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
    zIndex: 9999,
  },
  pill: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    maxWidth: '94%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 8,
  },
  text: {
    fontSize: 13.5,
    fontWeight: '600',
    textAlign: 'center',
  },
});
