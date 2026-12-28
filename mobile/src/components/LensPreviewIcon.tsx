import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Polygon, Rect } from 'react-native-svg';
import type { CameraFunnyOverlay } from '../data/cameraFilters';

interface LensPreviewIconProps {
  renderKind: CameraFunnyOverlay['renderKind'];
  accent: string;
  badge: string;
  size?: number;
}

/**
 * Miniature bespoke SVG medallion artwork for all 48 Funny/Face/Frame/Stamp lenses
 * (Snapchat / Instagram Effects visual standard — zero cheap solid color blocks).
 */
export const LensPreviewIcon: React.FC<LensPreviewIconProps> = ({
  renderKind,
  accent,
  badge,
  size = 28,
}) => {
  switch (renderKind) {
    case 'none':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28" fill="none">
          <Circle cx="14" cy="14" r="9.5" stroke="#FFFFFF" strokeWidth={1.9} />
          <Line x1="7.5" y1="20.5" x2="20.5" y2="7.5" stroke="#FFFFFF" strokeWidth={1.9} strokeLinecap="round" />
        </Svg>
      );

    case 'royal_crown':
    case 'vip_gold':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28" fill="none">
          <Path
            d="M4 20L6.5 9.5L11 14L14 7L17 14L21.5 9.5L24 20H4Z"
            fill="#FACC15"
            stroke="#FEF08A"
            strokeWidth={1.4}
            strokeLinejoin="round"
          />
          <Circle cx="14" cy="6" r="1.6" fill="#FEF9C3" />
          <Circle cx="6.2" cy="8.5" r="1.3" fill="#FEF9C3" />
          <Circle cx="21.8" cy="8.5" r="1.3" fill="#FEF9C3" />
        </Svg>
      );

    case 'pharaoh_crown':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28" fill="none">
          <Path d="M4 22L8 6.5L14 4L20 6.5L24 22H4Z" fill="#0B224E" stroke="#F5B82E" strokeWidth={1.6} />
          <Line x1="7" y1="12" x2="21" y2="12" stroke="#F5B82E" strokeWidth={1.6} />
          <Line x1="6" y1="16.5" x2="22" y2="16.5" stroke="#F5B82E" strokeWidth={1.6} />
          <Circle cx="14" cy="9" r="1.8" fill="#38BDF8" />
        </Svg>
      );

    case 'shades_classic':
    case 'hero_mask':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28" fill="none">
          <Rect x="2.5" y="10" width="10" height="7" rx="2.5" fill="#09090B" stroke="#E4E4E7" strokeWidth={1.5} />
          <Rect x="15.5" y="10" width="10" height="7" rx="2.5" fill="#09090B" stroke="#E4E4E7" strokeWidth={1.5} />
          <Line x1="12.5" y1="13" x2="15.5" y2="13" stroke="#E4E4E7" strokeWidth={1.7} />
          <Line x1="5" y1="12" x2="7.5" y2="15" stroke="rgba(255,255,255,0.55)" strokeWidth={1.3} strokeLinecap="round" />
          <Line x1="18" y1="12" x2="20.5" y2="15" stroke="rgba(255,255,255,0.55)" strokeWidth={1.3} strokeLinecap="round" />
        </Svg>
      );

    case 'shades_pixel':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28" fill="none">
          <Rect x="2" y="10" width="24" height="2.4" fill="#FFFFFF" />
          <Rect x="4" y="12.4" width="8.5" height="5" fill="#FFFFFF" />
          <Rect x="15.5" y="12.4" width="8.5" height="5" fill="#FFFFFF" />
          <Rect x="5.5" y="13.5" width="2" height="1.8" fill="#000000" />
          <Rect x="17" y="13.5" width="2" height="1.8" fill="#000000" />
        </Svg>
      );

    case 'shades_hearts':
    case 'heart_eyes':
    case 'floating_hearts':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28" fill="none">
          <Path
            d="M14 22.5S5.5 17 4.2 12C3.2 8.2 6 5.5 9.2 5.5c2 0 3.7 1.1 4.8 2.8 1.1-1.7 2.8-2.8 4.8-2.8 3.2 0 6 2.7 5 6.5-1.3 5-9.8 10.5-9.8 10.5Z"
            fill="#F43F5E"
            stroke="#FDA4AF"
            strokeWidth={1.2}
          />
        </Svg>
      );

    case 'shades_stars':
    case 'star_card':
    case 'sparkle_frame':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28" fill="none">
          <Polygon
            points="14,3.5 17.1,10.2 24.4,11 19,16 20.5,23.2 14,19.6 7.5,23.2 9,16 3.6,11 10.9,10.2"
            fill="#FACC15"
            stroke="#FEF08A"
            strokeWidth={1.2}
          />
        </Svg>
      );

    case 'cat_ears':
    case 'bunny_ears':
    case 'puppy_ears':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28" fill="none">
          <Polygon points="4,22 7.5,6 13,18" fill="#FFFFFF" stroke="#F472B6" strokeWidth={1.5} strokeLinejoin="round" />
          <Polygon points="24,22 20.5,6 15,18" fill="#FFFFFF" stroke="#F472B6" strokeWidth={1.5} strokeLinejoin="round" />
          <Polygon points="6.5,19 8.2,11 11.2,17.5" fill="#F9A8D4" />
          <Polygon points="21.5,19 19.8,11 16.8,17.5" fill="#F9A8D4" />
        </Svg>
      );

    case 'angel_halo':
    case 'ring_light':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28" fill="none">
          <Circle cx="14" cy="14" r="9" stroke="#FDE047" strokeWidth={2.5} />
          <Circle cx="14" cy="14" r="5" stroke="rgba(255,255,255,0.45)" strokeWidth={1.2} />
        </Svg>
      );

    case 'fire_aura':
    case 'energy_100':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28" fill="none">
          <Path
            d="M14.5 3.5C15.8 8.2 11 10.2 11 14c0 2 1.4 3.2 3 3.2 2.2 0 3.8-1.9 3.8-4.5 2.4 2.1 3.7 4.7 3.7 7.1A7.5 7.5 0 0 1 6.5 19.8c0-5.4 4.2-9.6 8-16.3Z"
            fill="#FB923C"
            stroke="#FDE047"
            strokeWidth={1.2}
          />
        </Svg>
      );

    case 'flower_crown':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28" fill="none">
          <Circle cx="8" cy="15" r="3.5" fill="#F472B6" />
          <Circle cx="20" cy="15" r="3.5" fill="#38BDF8" />
          <Circle cx="14" cy="11.5" r="4" fill="#FACC15" />
          <Circle cx="14" cy="11.5" r="1.5" fill="#FFFFFF" />
        </Svg>
      );

    case 'pasha_mustache':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28" fill="none">
          <Path
            d="M3 16c2.5 2.5 6.5 2.5 9-0.5 1-1.2 1.8-1.5 2-1.5s1 0.3 2 1.5c2.5 3 6.5 3 9 0.5-1.5 0.5-3.2-0.4-4.5-2.2-1.6-2.2-4.2-2.6-6.5-0.8-2.3-1.8-4.9-1.4-6.5 0.8C6.2 15.6 4.5 16.5 3 16Z"
            fill="#FFFFFF"
          />
        </Svg>
      );

    case 'breaking_news':
    case 'live_badge':
    case 'rec_4k':
      return (
        <View style={styles.recPill}>
          <View style={styles.recDot} />
          <Text style={styles.recText}>{renderKind === 'rec_4k' ? '4K' : 'LIVE'}</Text>
        </View>
      );

    case 'vhs_1998':
    case 'film_strip':
    case 'cinema_bars':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28" fill="none">
          <Rect x="3.5" y="6" width="21" height="16" rx="2.5" stroke="#FFFFFF" strokeWidth={1.7} />
          <Line x1="3.5" y1="10" x2="24.5" y2="10" stroke="rgba(255,255,255,0.65)" strokeWidth={1.2} />
          <Line x1="3.5" y1="18" x2="24.5" y2="18" stroke="rgba(255,255,255,0.65)" strokeWidth={1.2} />
          <Polygon points="12,11.5 17,14 12,16.5" fill="#FFFFFF" />
        </Svg>
      );

    case 'polaroid_frame':
    case 'white_border':
    case 'gold_border':
    case 'neon_frame':
    case 'magazine_cover':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28" fill="none">
          <Rect
            x="5"
            y="4"
            width="18"
            height="20"
            rx="2.5"
            stroke={renderKind === 'gold_border' ? '#FACC15' : renderKind === 'neon_frame' ? '#38BDF8' : '#FFFFFF'}
            strokeWidth={1.8}
          />
          <Rect
            x="7.5"
            y="6.8"
            width="13"
            height="11"
            rx="1"
            fill="rgba(255,255,255,0.22)"
          />
        </Svg>
      );

    case 'live_clock':
    case 'live_date':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28" fill="none">
          <Circle cx="14" cy="14" r="9.5" stroke="#FFFFFF" strokeWidth={1.7} />
          <Path d="M14 9v5.2l3.5 2" stroke="#FFFFFF" strokeWidth={1.7} strokeLinecap="round" />
        </Svg>
      );

    case 'music_vinyl':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28" fill="none">
          <Circle cx="14" cy="14" r="9.5" stroke="#FFFFFF" strokeWidth={1.8} />
          <Circle cx="14" cy="14" r="3" fill="#38BDF8" />
        </Svg>
      );

    case 'verified_stamp':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28" fill="none">
          <Circle cx="14" cy="14" r="9.5" fill="#0EA5E9" />
          <Path d="M10 14.2l2.8 2.8 5.4-5.6" stroke="#FFFFFF" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );

    case 'sun_flare':
    case 'warm_leak':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28" fill="none">
          <Circle cx="14" cy="14" r="5" fill="#FDBA74" />
          <Circle cx="14" cy="14" r="9.5" stroke="rgba(253,186,116,0.55)" strokeWidth={1.6} />
        </Svg>
      );

    default:
      return (
        <View style={[styles.fallbackPill, { borderColor: accent }]}>
          <Text style={styles.fallbackText} numberOfLines={1}>
            {badge.slice(0, 4)}
          </Text>
        </View>
      );
  }
};

const styles = StyleSheet.create({
  recPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(220,38,38,0.9)',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
  },
  recDot: { width: 5, height: 5, borderRadius: 2.5, backgroundColor: '#FFFFFF' },
  recText: { color: '#FFFFFF', fontSize: 9, fontWeight: '900' },
  fallbackPill: {
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  fallbackText: { color: '#FFFFFF', fontSize: 9.5, fontWeight: '800' },
});
