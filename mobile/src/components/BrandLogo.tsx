import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { BRAND_ASSETS } from '../theme/tokens';
import { useApp } from '../context/AppContext';

interface BrandLogoProps {
  iconSize?: number;
  showWordmark?: boolean;
  compact?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  iconSize = 30,
  showWordmark = true,
  compact = false,
}) => {
  const { themeMode, colors } = useApp();
  const wordmarkSource =
    themeMode === 'dark' ? BRAND_ASSETS.wordmarkDark : BRAND_ASSETS.wordmarkLight;

  return (
    <View style={[styles.row, compact && styles.rowCompact]}>
      <View
        style={[
          styles.iconFrame,
          {
            width: iconSize,
            height: iconSize,
            borderRadius: Math.round(iconSize * 0.27),
            borderColor: colors.borderHairline,
          },
        ]}
      >
        <Image
          source={BRAND_ASSETS.pyramidIcon}
          style={{ width: iconSize, height: iconSize }}
          resizeMode="cover"
        />
      </View>
      {showWordmark ? (
        <Image
          source={wordmarkSource}
          style={{
            width: Math.round(iconSize * 3.15),
            height: Math.round(iconSize * 0.88),
            opacity: themeMode === 'dark' ? 0.92 : 1,
          }}
          resizeMode="contain"
        />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rowCompact: {
    gap: 6,
  },
  iconFrame: {
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
  },
});
