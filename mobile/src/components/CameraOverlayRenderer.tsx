import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Polygon, Rect } from 'react-native-svg';
import type { CameraFunnyOverlay } from '../data/cameraFilters';

interface CameraOverlayRendererProps {
  overlay: CameraFunnyOverlay;
  customText?: string;
}

export const CameraOverlayRenderer: React.FC<CameraOverlayRendererProps> = ({
  overlay,
  customText,
}) => {
  if (overlay.renderKind === 'none' && !customText?.trim()) return null;

  const now = new Date();
  const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  const dateStr = now.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' });

  const renderGraphic = () => {
    switch (overlay.renderKind) {
      case 'pharaoh_crown':
        return (
          <View style={styles.topFaceSlot}>
            <Svg width={210} height={110} viewBox="0 0 210 110">
              <Path d="M25 98 L48 22 L105 8 L162 22 L185 98 Z" fill="#0B224E" stroke="#F5B82E" strokeWidth={4} />
              <Path d="M40 42 H170 M34 62 H176 M29 82 H181" stroke="#F5B82E" strokeWidth={5} />
              <Polygon points="105,18 117,46 105,54 93,46" fill="#FFD166" stroke="#B45309" strokeWidth={2} />
              <Circle cx="105" cy="40" r="5" fill="#00E5FF" />
            </Svg>
          </View>
        );
      case 'royal_crown':
        return (
          <View style={styles.topFaceSlot}>
            <Svg width={180} height={95} viewBox="0 0 180 95">
              <Path d="M20 80 L30 28 L65 55 L90 14 L115 55 L150 28 L160 80 Z" fill="#F5B82E" stroke="#92400E" strokeWidth={3} />
              <Circle cx="30" cy="24" r="6" fill="#FEF08A" />
              <Circle cx="90" cy="12" r="8" fill="#FEF08A" />
              <Circle cx="150" cy="24" r="6" fill="#FEF08A" />
              <Circle cx="90" cy="60" r="6" fill="#EF4444" />
              <Circle cx="56" cy="64" r="4.5" fill="#0EA5E9" />
              <Circle cx="124" cy="64" r="4.5" fill="#0EA5E9" />
            </Svg>
          </View>
        );
      case 'shades_classic':
        return (
          <View style={styles.eyeSlot}>
            <Svg width={230} height={74} viewBox="0 0 230 74">
              <Rect x="12" y="14" width="88" height="48" rx="14" fill="#09090B" stroke="#E5E7EB" strokeWidth={3} />
              <Rect x="130" y="14" width="88" height="48" rx="14" fill="#09090B" stroke="#E5E7EB" strokeWidth={3} />
              <Path d="M100 28 H130 M4 26 H12 M218 26 H226" stroke="#E5E7EB" strokeWidth={4} />
              <Path d="M26 24 L48 24 L34 46 L22 46 Z" fill="rgba(255,255,255,0.22)" />
              <Path d="M144 24 L166 24 L152 46 L140 46 Z" fill="rgba(255,255,255,0.22)" />
            </Svg>
          </View>
        );
      case 'shades_pixel':
        return (
          <View style={styles.eyeSlot}>
            <Svg width={236} height={64} viewBox="0 0 236 64">
              <Rect x="6" y="10" width="224" height="12" fill="#000000" />
              <Rect x="18" y="22" width="76" height="32" fill="#000000" />
              <Rect x="142" y="22" width="76" height="32" fill="#000000" />
              <Rect x="28" y="26" width="12" height="10" fill="#FFFFFF" />
              <Rect x="44" y="34" width="10" height="10" fill="#FFFFFF" />
              <Rect x="152" y="26" width="12" height="10" fill="#FFFFFF" />
              <Rect x="168" y="34" width="10" height="10" fill="#FFFFFF" />
            </Svg>
          </View>
        );
      case 'shades_hearts':
      case 'heart_eyes':
        return (
          <View style={styles.eyeSlot}>
            <Svg width={230} height={82} viewBox="0 0 230 82">
              <Path d="M56 70 C24 48 16 28 28 16 C39 6 51 14 56 24 C61 14 73 6 84 16 C96 28 88 48 56 70 Z" fill="#EF4444" stroke="#FFFFFF" strokeWidth={3} />
              <Path d="M174 70 C142 48 134 28 146 16 C157 6 169 14 174 24 C179 14 191 6 202 16 C214 28 206 48 174 70 Z" fill="#EF4444" stroke="#FFFFFF" strokeWidth={3} />
              {overlay.renderKind === 'shades_hearts' ? (
                <Path d="M92 30 H138" stroke="#FFFFFF" strokeWidth={4} />
              ) : null}
            </Svg>
          </View>
        );
      case 'shades_stars':
        return (
          <View style={styles.eyeSlot}>
            <Svg width={230} height={82} viewBox="0 0 230 82">
              <Polygon points="56,6 68,30 94,33 74,50 80,76 56,63 32,76 38,50 18,33 44,30" fill="#F5B82E" stroke="#FFFFFF" strokeWidth={3} />
              <Polygon points="174,6 186,30 212,33 192,50 198,76 174,63 150,76 156,50 136,33 162,30" fill="#F5B82E" stroke="#FFFFFF" strokeWidth={3} />
              <Path d="M90 38 H140" stroke="#FFFFFF" strokeWidth={4} />
            </Svg>
          </View>
        );
      case 'cat_ears':
        return (
          <View style={styles.topFaceSlot}>
            <Svg width={230} height={100} viewBox="0 0 230 100">
              <Polygon points="24,90 48,14 96,76" fill="#18181B" stroke="#FFFFFF" strokeWidth={3} />
              <Polygon points="38,78 52,32 82,70" fill="#F472B6" />
              <Polygon points="206,90 182,14 134,76" fill="#18181B" stroke="#FFFFFF" strokeWidth={3} />
              <Polygon points="192,78 178,32 148,70" fill="#F472B6" />
            </Svg>
          </View>
        );
      case 'bunny_ears':
        return (
          <View style={styles.topFaceSlot}>
            <Svg width={220} height={135} viewBox="0 0 220 135">
              <Path d="M56 125 C34 80 34 15 62 12 C88 10 88 76 76 125 Z" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth={3} />
              <Path d="M60 112 C48 76 48 32 62 30 C74 30 74 76 68 112 Z" fill="#F9A8D4" />
              <Path d="M164 125 C186 80 186 15 158 12 C132 10 132 76 144 125 Z" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth={3} />
              <Path d="M160 112 C172 76 172 32 158 30 C146 30 146 76 152 112 Z" fill="#F9A8D4" />
            </Svg>
          </View>
        );
      case 'puppy_ears':
        return (
          <>
            <View style={styles.topFaceSlot}>
              <Svg width={250} height={110} viewBox="0 0 250 110">
                <Path d="M62 24 C22 24 8 68 24 102 C44 108 66 78 68 42 Z" fill="#92400E" stroke="#451A03" strokeWidth={3} />
                <Path d="M188 24 C228 24 242 68 226 102 C206 108 184 78 182 42 Z" fill="#92400E" stroke="#451A03" strokeWidth={3} />
              </Svg>
            </View>
            <View style={styles.noseSlot}>
              <Svg width={78} height={58} viewBox="0 0 78 58">
                <Path d="M16 14 C16 4 62 4 62 14 C62 30 48 38 39 38 C30 38 16 30 16 14 Z" fill="#27272A" />
                <Circle cx="30" cy="14" r="4" fill="rgba(255,255,255,0.45)" />
                <Path d="M26 38 C26 56 52 56 52 38 Z" fill="#FB7185" />
              </Svg>
            </View>
          </>
        );
      case 'angel_halo':
        return (
          <View style={styles.topFaceSlot}>
            <Svg width={200} height={64} viewBox="0 0 200 64">
              <Path d="M22 34 C22 14 178 14 178 34 C178 52 22 52 22 34 Z" stroke="#FDE047" strokeWidth={9} fill="none" />
              <Path d="M26 34 C26 18 174 18 174 34 C174 48 26 48 26 34 Z" stroke="#FFFFFF" strokeWidth={3} fill="none" />
            </Svg>
          </View>
        );
      case 'party_horns':
        return (
          <View style={styles.topFaceSlot}>
            <Svg width={210} height={90} viewBox="0 0 210 90">
              <Path d="M68 82 C34 74 22 44 36 10 C50 38 66 52 84 68 Z" fill="#DC2626" stroke="#7F1D1D" strokeWidth={3} />
              <Path d="M142 82 C176 74 188 44 174 10 C160 38 144 52 126 68 Z" fill="#DC2626" stroke="#7F1D1D" strokeWidth={3} />
            </Svg>
          </View>
        );
      case 'pasha_mustache':
        return (
          <View style={styles.mouthSlot}>
            <Svg width={200} height={64} viewBox="0 0 200 64">
              <Path
                d="M100 22 C84 6 56 12 36 30 C24 40 12 36 8 26 C10 48 34 56 62 46 C78 40 90 36 100 30 C110 36 122 40 138 46 C166 56 190 48 192 26 C188 36 176 40 164 30 C144 12 116 6 100 22 Z"
                fill="#111827"
                stroke="#374151"
                strokeWidth={2}
              />
            </Svg>
          </View>
        );
      case 'flower_crown':
        return (
          <View style={styles.topFaceSlot}>
            <Svg width={230} height={80} viewBox="0 0 230 80">
              <Path d="M22 54 Q115 18 208 54" stroke="#16A34A" strokeWidth={6} fill="none" />
              {[42, 78, 115, 152, 188].map((cx, idx) => (
                <React.Fragment key={cx}>
                  <Circle cx={cx} cy={idx === 2 ? 32 : idx === 1 || idx === 3 ? 38 : 48} r={14} fill={idx % 2 === 0 ? '#F472B6' : '#FDE047'} stroke="#FFFFFF" strokeWidth={2} />
                  <Circle cx={cx} cy={idx === 2 ? 32 : idx === 1 || idx === 3 ? 38 : 48} r={5} fill="#FFFFFF" />
                </React.Fragment>
              ))}
            </Svg>
          </View>
        );
      case 'hero_mask':
        return (
          <View style={styles.eyeSlot}>
            <Svg width={240} height={84} viewBox="0 0 240 84">
              <Path d="M12 34 L58 14 L120 30 L182 14 L228 34 L208 68 L142 54 L120 68 L98 54 L32 68 Z" fill="#0B224E" stroke="#38BDF8" strokeWidth={3} />
              <Path d="M48 34 L94 40 L84 52 L44 46 Z" fill="#FFFFFF" />
              <Path d="M192 34 L146 40 L156 52 L196 46 Z" fill="#FFFFFF" />
            </Svg>
          </View>
        );
      case 'fire_aura':
        return (
          <View style={[StyleSheet.absoluteFill, styles.fireBorder]} pointerEvents="none">
            <View style={styles.firePill}>
              <Text style={styles.firePillText}>ON FIRE · إيجي غرام</Text>
            </View>
          </View>
        );
      case 'breaking_news':
        return (
          <View style={styles.breakingWrap} pointerEvents="none">
            <View style={styles.breakingTag}>
              <Text style={styles.breakingTagText}>عاجل · BREAKING NEWS</Text>
            </View>
            <View style={styles.breakingBar}>
              <Text style={styles.breakingHeadline}>
                {customText?.trim() || 'لقطة حصرية مباشرة عبر إيجي غرام الآن!'}
              </Text>
            </View>
          </View>
        );
      case 'magazine_cover':
        return (
          <View style={styles.magWrap} pointerEvents="none">
            <Text style={styles.magTitle}>EGYGRAM</Text>
            <Text style={styles.magSub}>EDITION 2026 · STAR OF THE DAY</Text>
          </View>
        );
      case 'vhs_1998':
        return (
          <View style={styles.vhsWrap} pointerEvents="none">
            <Text style={styles.vhsTop}>PLAY ▶  SP   VHS-HQ</Text>
            <Text style={styles.vhsBottom}>DEC 28 1998   {timeStr}</Text>
          </View>
        );
      case 'rec_4k':
        return (
          <View style={styles.recWrap} pointerEvents="none">
            <View style={styles.recRow}>
              <View style={styles.recDot} />
              <Text style={styles.recText}>REC  4K 60FPS</Text>
            </View>
            <Text style={styles.recMeta}>ISO 200 · F1.8 · EGYGRAM PRO</Text>
          </View>
        );
      case 'cinema_bars':
        return (
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <View style={[styles.cinemaBar, { top: 0 }]} />
            <View style={[styles.cinemaBar, { bottom: 0 }]} />
          </View>
        );
      case 'polaroid_frame':
        return (
          <View style={styles.polaroidFrame} pointerEvents="none">
            <Text style={styles.polaroidText}>{customText?.trim() || `Egygram · ${dateStr}`}</Text>
          </View>
        );
      case 'wanted_poster':
        return (
          <View style={styles.wantedFrame} pointerEvents="none">
            <Text style={styles.wantedTop}>WANTED</Text>
            <Text style={styles.wantedBottom}>REWARD · 10,000 ★</Text>
          </View>
        );
      case 'vip_gold':
      case 'gold_border':
        return (
          <View style={styles.goldFrame} pointerEvents="none">
            <View style={styles.goldChip}>
              <Text style={styles.goldChipText}>
                {overlay.renderKind === 'vip_gold' ? 'VIP MEMBER · EGYGRAM' : 'EGYGRAM GOLD'}
              </Text>
            </View>
          </View>
        );
      case 'neon_frame':
        return <View style={styles.neonFrame} pointerEvents="none" />;
      case 'white_border':
        return <View style={styles.whiteFrame} pointerEvents="none" />;
      case 'ring_light':
        return <View style={styles.ringLight} pointerEvents="none" />;
      case 'live_clock':
        return (
          <View style={styles.stampCenter}>
            <Text style={styles.bigClock}>{timeStr}</Text>
          </View>
        );
      case 'live_date':
        return (
          <View style={styles.stampCenter}>
            <View style={styles.glassStamp}>
              <Text style={styles.glassStampText}>{dateStr}</Text>
            </View>
          </View>
        );
      case 'live_badge':
        return (
          <View style={styles.topLeftStamp}>
            <View style={[styles.badgePill, { backgroundColor: '#EF4444' }]}>
              <Text style={styles.badgePillText}>● LIVE</Text>
            </View>
          </View>
        );
      case 'warm_leak':
        return <View style={styles.warmLeak} pointerEvents="none" />;
      case 'sun_flare':
        return <View style={styles.sunFlare} pointerEvents="none" />;
      case 'sparkle_frame':
      case 'floating_hearts':
        return (
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <Svg width="100%" height="100%" viewBox="0 0 360 640">
              {overlay.renderKind === 'sparkle_frame' ? (
                <>
                  <Polygon points="56,110 61,126 77,131 61,136 56,152 51,136 35,131 51,126" fill="#FDE047" />
                  <Polygon points="300,150 304,162 316,166 304,170 300,182 296,170 284,166 296,162" fill="#FFFFFF" />
                  <Polygon points="76,470 80,482 92,486 80,490 76,502 72,490 60,486 72,482" fill="#FDE047" />
                  <Polygon points="292,430 297,446 313,451 297,456 292,472 287,456 271,451 287,446" fill="#FFFFFF" />
                </>
              ) : (
                <>
                  <Path d="M64 170 C44 154 40 138 50 130 C57 125 62 130 64 136 C66 130 71 125 78 130 C88 138 84 154 64 170 Z" fill="rgba(244,63,94,0.85)" />
                  <Path d="M294 210 C274 194 270 178 280 170 C287 165 292 170 294 176 C296 170 301 165 308 170 C318 178 314 194 294 210 Z" fill="rgba(251,113,133,0.85)" />
                  <Path d="M276 470 C256 454 252 438 262 430 C269 425 274 430 276 436 C278 430 283 425 290 430 C300 438 296 454 276 470 Z" fill="rgba(244,63,94,0.8)" />
                </>
              )}
            </Svg>
          </View>
        );
      default: {
        const labelMap: Record<string, string> = {
          cairo_postcard: 'CAIRO · القاهرة · EGYGRAM',
          film_strip: '35MM KODAK · EGYGRAM STUDIO',
          verified_stamp: 'VERIFIED CREATOR ✓',
          star_card: '★ STAR OF THE DAY',
          travel_boarding: 'BOARDING PASS · EGYGRAM',
          music_vinyl: 'NOW PLAYING · EGYGRAM SOUND',
          mood_chill: 'مود: رايق 100%',
          mood_focus: 'وضع التركيز · DO NOT DISTURB',
          coffee_stamp: 'وقت القهوة · COFFEE TIME',
          energy_100: 'الطاقة 100% · FULL POWER',
          egygram_stamp: 'EGYGRAM STUDIO · 2026',
          minimal_caption: customText?.trim() || 'إيجي غرام',
        };
        const text = labelMap[overlay.renderKind];
        if (!text) return null;
        return (
          <View style={styles.bottomStampWrap} pointerEvents="none">
            <View style={[styles.glassStamp, { borderColor: overlay.accent }]}>
              <Text style={styles.glassStampText}>{text}</Text>
            </View>
          </View>
        );
      }
    }
  };

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {renderGraphic()}
      {customText?.trim() &&
      overlay.renderKind !== 'breaking_news' &&
      overlay.renderKind !== 'polaroid_frame' ? (
        <View style={styles.customTextBadge}>
          <Text style={styles.customTextValue}>{customText.trim()}</Text>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  topFaceSlot: {
    position: 'absolute',
    top: '13%',
    alignSelf: 'center',
    alignItems: 'center',
  },
  eyeSlot: {
    position: 'absolute',
    top: '35%',
    alignSelf: 'center',
    alignItems: 'center',
  },
  noseSlot: {
    position: 'absolute',
    top: '46%',
    alignSelf: 'center',
    alignItems: 'center',
  },
  mouthSlot: {
    position: 'absolute',
    top: '54%',
    alignSelf: 'center',
    alignItems: 'center',
  },
  fireBorder: {
    borderWidth: 6,
    borderColor: 'rgba(249,115,22,0.75)',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: 120,
  },
  firePill: {
    backgroundColor: 'rgba(234,88,12,0.9)',
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 999,
  },
  firePillText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },
  breakingWrap: {
    position: 'absolute',
    bottom: 120,
    left: 14,
    right: 14,
  },
  breakingTag: {
    alignSelf: 'flex-start',
    backgroundColor: '#DC2626',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
  },
  breakingTagText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 11.5,
  },
  breakingBar: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    borderTopEndRadius: 8,
  },
  breakingHeadline: {
    color: '#09090B',
    fontWeight: '800',
    fontSize: 14.5,
  },
  magWrap: {
    position: 'absolute',
    top: 78,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  magTitle: {
    color: '#FFFFFF',
    fontSize: 44,
    fontWeight: '900',
    letterSpacing: 7,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 8,
  },
  magSub: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 3,
    marginTop: 2,
  },
  vhsWrap: {
    position: 'absolute',
    top: 86,
    bottom: 120,
    left: 18,
    right: 18,
    justifyContent: 'space-between',
  },
  vhsTop: {
    color: '#4ADE80',
    fontWeight: '800',
    fontSize: 15,
    letterSpacing: 2,
  },
  vhsBottom: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
    letterSpacing: 2,
  },
  recWrap: {
    position: 'absolute',
    top: 86,
    left: 18,
    right: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  recRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  recDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#EF4444',
  },
  recText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },
  recMeta: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 11,
    fontWeight: '600',
  },
  cinemaBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 76,
    backgroundColor: '#000000',
  },
  polaroidFrame: {
    position: 'absolute',
    top: 72,
    bottom: 108,
    left: 16,
    right: 16,
    borderTopWidth: 14,
    borderLeftWidth: 14,
    borderRightWidth: 14,
    borderBottomWidth: 56,
    borderColor: '#FFFFFF',
    borderRadius: 6,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  polaroidText: {
    color: '#111827',
    fontWeight: '700',
    fontSize: 14,
    marginBottom: -40,
  },
  wantedFrame: {
    position: 'absolute',
    top: 80,
    bottom: 115,
    left: 20,
    right: 20,
    borderWidth: 5,
    borderColor: '#D97706',
    borderRadius: 10,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
  },
  wantedTop: {
    color: '#FDE68A',
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: 6,
    backgroundColor: 'rgba(120,53,15,0.82)',
    paddingHorizontal: 16,
    borderRadius: 6,
  },
  wantedBottom: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
    backgroundColor: 'rgba(120,53,15,0.85)',
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 6,
  },
  goldFrame: {
    position: 'absolute',
    top: 76,
    bottom: 112,
    left: 14,
    right: 14,
    borderWidth: 3,
    borderColor: '#F5B82E',
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 14,
  },
  goldChip: {
    backgroundColor: 'rgba(15,15,15,0.85)',
    borderColor: '#F5B82E',
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 999,
  },
  goldChipText: {
    color: '#F5B82E',
    fontWeight: '800',
    fontSize: 12,
    letterSpacing: 1.2,
  },
  neonFrame: {
    position: 'absolute',
    top: 76,
    bottom: 112,
    left: 14,
    right: 14,
    borderWidth: 3,
    borderColor: '#00E5FF',
    borderRadius: 20,
  },
  whiteFrame: {
    position: 'absolute',
    top: 76,
    bottom: 112,
    left: 14,
    right: 14,
    borderWidth: 6,
    borderColor: '#FFFFFF',
    borderRadius: 12,
  },
  ringLight: {
    position: 'absolute',
    top: 10,
    bottom: 10,
    left: 10,
    right: 10,
    borderWidth: 16,
    borderColor: 'rgba(255,255,255,0.42)',
    borderRadius: 48,
  },
  stampCenter: {
    position: 'absolute',
    bottom: 140,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  bigClock: {
    color: '#FFFFFF',
    fontSize: 42,
    fontWeight: '800',
    letterSpacing: 1,
    textShadowColor: 'rgba(0,0,0,0.65)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  topLeftStamp: {
    position: 'absolute',
    top: 88,
    start: 18,
  },
  badgePill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  badgePillText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 12,
  },
  warmLeak: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    start: 0,
    width: '36%',
    backgroundColor: 'rgba(249,115,22,0.22)',
  },
  sunFlare: {
    position: 'absolute',
    top: -40,
    end: -40,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(251,191,36,0.26)',
  },
  bottomStampWrap: {
    position: 'absolute',
    bottom: 126,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  glassStamp: {
    backgroundColor: 'rgba(0,0,0,0.58)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
  },
  glassStampText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
  customTextBadge: {
    position: 'absolute',
    bottom: 180,
    alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.62)',
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 14,
    maxWidth: '86%',
  },
  customTextValue: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
  },
});
