import React from 'react';
import Svg, { Circle, Path, Polyline, Rect } from 'react-native-svg';

interface IconProps {
  size?: number;
  color?: string;
  active?: boolean;
}

export const HomeIcon: React.FC<IconProps> = ({ size = 24, color = '#050505', active }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1v-9.5Z"
      stroke={color}
      strokeWidth={active ? 2.2 : 1.8}
      fill={active ? color : 'none'}
      strokeLinejoin="round"
    />
  </Svg>
);

export const SearchIcon: React.FC<IconProps> = ({ size = 24, color = '#050505', active }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="11" cy="11" r="7" stroke={color} strokeWidth={active ? 2.4 : 1.8} />
    <Path d="M20 20l-3.8-3.8" stroke={color} strokeWidth={active ? 2.4 : 1.8} strokeLinecap="round" />
  </Svg>
);

export const ReelsIcon: React.FC<IconProps> = ({ size = 24, color = '#050505', active }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="3" y="3" width="18" height="18" rx="5" stroke={color} strokeWidth={active ? 2.2 : 1.8} />
    <Path d="M3 8.5h18M9 3l2 5.5M15 3l2 5.5" stroke={color} strokeWidth={1.6} />
    <Path d="M10 11.8l5 2.7-5 2.7v-5.4Z" fill={color} />
  </Svg>
);

export const MessagesIcon: React.FC<IconProps> = ({ size = 24, color = '#050505', active }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5c-1.4 0-2.7-.3-3.9-.9L3 20.5l1.4-4.9A8.5 8.5 0 1 1 21 11.5Z"
      stroke={color}
      strokeWidth={active ? 2.2 : 1.8}
      fill={active ? color : 'none'}
      strokeLinejoin="round"
    />
  </Svg>
);

export const PlusSquareIcon: React.FC<IconProps> = ({ size = 24, color = '#050505' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="3" y="3" width="18" height="18" rx="5" stroke={color} strokeWidth={1.9} />
    <Path d="M12 8v8M8 12h8" stroke={color} strokeWidth={1.9} strokeLinecap="round" />
  </Svg>
);

export const HeartIcon: React.FC<IconProps> = ({ size = 22, color = '#050505', active }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 20.5s-7.5-4.7-9.2-9.2C1.6 8 3.6 4.5 7.2 4.5c2 0 3.6 1 4.8 2.6 1.2-1.6 2.8-2.6 4.8-2.6 3.6 0 5.6 3.5 4.4 6.8-1.7 4.5-9.2 9.2-9.2 9.2Z"
      stroke={active ? '#ED4956' : color}
      fill={active ? '#ED4956' : 'none'}
      strokeWidth={1.85}
      strokeLinejoin="round"
    />
  </Svg>
);

export const CommentIcon: React.FC<IconProps> = ({ size = 21, color = '#050505' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M20.5 11.8a8.4 8.4 0 0 1-8.5 8.2c-1.4 0-2.7-.3-3.8-.9L3.5 20.5l1.3-4.6a8.3 8.3 0 1 1 15.7-4.1Z"
      stroke={color}
      strokeWidth={1.85}
      strokeLinejoin="round"
    />
  </Svg>
);

export const RepostIcon: React.FC<IconProps> = ({ size = 20, color = '#050505', active }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M17 2l3 3-3 3M20 5H8a4 4 0 0 0-4 4v2M7 22l-3-3 3-3M4 19h12a4 4 0 0 0 4-4v-2"
      stroke={active ? '#0E9F6E' : color}
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const ShareIcon: React.FC<IconProps> = ({ size = 20, color = '#050505' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M21 3L10 14M21 3l-6.5 18-4.5-7L3 9.5 21 3Z"
      stroke={color}
      strokeWidth={1.8}
      strokeLinejoin="round"
    />
  </Svg>
);

export const BookmarkIcon: React.FC<IconProps> = ({ size = 21, color = '#050505', active }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M6 4h12v17l-6-4.5L6 21V4Z"
      stroke={color}
      fill={active ? color : 'none'}
      strokeWidth={1.85}
      strokeLinejoin="round"
    />
  </Svg>
);

export const GiftIcon: React.FC<IconProps> = ({ size = 21, color = '#050505' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="3" y="8" width="18" height="4" rx="1" stroke={color} strokeWidth={1.8} />
    <Path d="M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8M12 8v13" stroke={color} strokeWidth={1.8} />
    <Path
      d="M12 8H8.5a2.2 2.2 0 1 1 0-4.4C11 3.6 12 8 12 8Zm0 0h3.5a2.2 2.2 0 1 0 0-4.4C13 3.6 12 8 12 8Z"
      stroke={color}
      strokeWidth={1.7}
    />
  </Svg>
);

export const MegaphoneIcon: React.FC<IconProps> = ({ size = 20, color = '#050505' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M19 5L8 9.5H5a2 2 0 0 0-2 2v1a2 2 0 0 0 2 2h3L19 19V5Z"
      stroke={color}
      strokeWidth={1.8}
      strokeLinejoin="round"
    />
    <Path d="M8 14.5l1.5 5" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
  </Svg>
);

/**
 * Facebook Stars-inspired circular Star emblem (Unified with Web Star3D)
 */
export const StarIcon: React.FC<IconProps> = ({ size = 16 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="11" fill="#1877F2" />
    <Path
      d="M12 5.4l1.92 3.88 4.28.62-3.1 3.02.73 4.26L12 15.16l-3.83 2.02.73-4.26-3.1-3.02 4.28-.62L12 5.4Z"
      fill="#FFFFFF"
    />
  </Svg>
);

export const VerifiedBadge: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" fill="#0095F6" />
    <Polyline
      points="8 12.2 10.8 15 16.5 9.2"
      stroke="#FFFFFF"
      strokeWidth={2.3}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const LocationPinIcon: React.FC<IconProps> = ({ size = 18, color = '#050505' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11Z"
      stroke={color}
      strokeWidth={1.8}
      strokeLinejoin="round"
    />
    <Circle cx="12" cy="10" r="2.5" stroke={color} strokeWidth={1.8} />
  </Svg>
);

export const SettingsIcon: React.FC<IconProps> = ({ size = 21, color = '#050505' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="3.2" stroke={color} strokeWidth={1.8} />
    <Path
      d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"
      stroke={color}
      strokeWidth={1.6}
    />
  </Svg>
);

export const UserIcon: React.FC<IconProps> = ({ size = 23, color = '#050505', active }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="8" r="4" stroke={color} fill={active ? color : 'none'} strokeWidth={1.9} />
    <Path
      d="M4.5 20c.8-3.8 3.8-6 7.5-6s6.7 2.2 7.5 6"
      stroke={color}
      strokeWidth={1.9}
      strokeLinecap="round"
    />
  </Svg>
);

export const ShieldIcon: React.FC<IconProps> = ({ size = 18, color = '#050505' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 3l7 3v5c0 4.7-3 8.8-7 10-4-1.2-7-5.3-7-10V6l7-3Z"
      stroke={color}
      strokeWidth={1.8}
      strokeLinejoin="round"
    />
    <Polyline points="9 12 11 14 15.5 9.5" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const VolumeIcon: React.FC<IconProps & { muted?: boolean }> = ({
  size = 18,
  color = '#FFFFFF',
  muted,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M11 5L6 9H3v6h3l5 4V5Z" stroke={color} strokeWidth={1.9} strokeLinejoin="round" />
    {muted ? (
      <Path d="M16 9l5 6M21 9l-5 6" stroke={color} strokeWidth={1.9} strokeLinecap="round" />
    ) : (
      <Path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    )}
  </Svg>
);

export const CloseIcon: React.FC<IconProps> = ({ size = 20, color = '#050505' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M6 6l12 12M18 6L6 18" stroke={color} strokeWidth={2} strokeLinecap="round" />
  </Svg>
);

export const LockIcon: React.FC<IconProps> = ({ size = 16, color = '#050505' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="5" y="11" width="14" height="10" rx="2" stroke={color} strokeWidth={1.8} />
    <Path d="M8 11V7a4 4 0 1 1 8 0v4" stroke={color} strokeWidth={1.8} />
  </Svg>
);

export const SendIcon: React.FC<IconProps> = ({ size = 19, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7Z" stroke={color} strokeWidth={2} strokeLinejoin="round" />
  </Svg>
);

export const GoogleGIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M21.805 10.023H12v4.194h5.615c-.242 1.356-1.01 2.504-2.15 3.273v2.719h3.48c2.037-1.875 3.211-4.636 3.211-7.925 0-.772-.07-1.515-.351-2.261Z"
      fill="#4285F4"
    />
    <Path
      d="M12 22c2.916 0 5.36-.967 7.147-2.617l-3.48-2.719c-.967.648-2.204 1.031-3.667 1.031-2.82 0-5.208-1.904-6.062-4.462H2.345v2.805A10.793 10.793 0 0 0 12 22Z"
      fill="#34A853"
    />
    <Path
      d="M5.938 13.233a6.487 6.487 0 0 1 0-4.132V6.296H2.345a10.798 10.798 0 0 0 0 9.742l3.593-2.805Z"
      fill="#FBBC05"
    />
    <Path
      d="M12 4.639c1.586 0 3.01.545 4.131 1.616l3.099-3.099C17.353 1.404 14.909.333 12 .333A10.793 10.793 0 0 0 2.345 6.296l3.593 2.805C6.792 6.543 9.18 4.639 12 4.639Z"
      fill="#EA4335"
    />
  </Svg>
);

export const PhoneIcon: React.FC<IconProps> = ({ size = 19, color = '#050505' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="6" y="2.5" width="12" height="19" rx="3" stroke={color} strokeWidth={1.85} />
    <Path d="M10.5 18h3" stroke={color} strokeWidth={1.85} strokeLinecap="round" />
  </Svg>
);

export const MailIcon: React.FC<IconProps> = ({ size = 19, color = '#050505' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="3" y="5" width="18" height="14" rx="3" stroke={color} strokeWidth={1.8} />
    <Path d="M4.5 7l7.5 5.5L19.5 7" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const EyeIcon: React.FC<IconProps & { off?: boolean }> = ({
  size = 19,
  color = '#65676B',
  off,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z"
      stroke={color}
      strokeWidth={1.75}
      strokeLinejoin="round"
    />
    <Circle cx="12" cy="12" r="2.8" stroke={color} strokeWidth={1.75} />
    {off ? <Path d="M4 4l16 16" stroke={color} strokeWidth={1.85} strokeLinecap="round" /> : null}
  </Svg>
);

export const ChevronBackIcon: React.FC<IconProps> = ({ size = 20, color = '#050505' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M9.5 6l6 6-6 6" stroke={color} strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const CameraIcon: React.FC<IconProps> = ({ size = 23, color = '#050505', active }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.6l1.3-2h5.2l1.3 2h1.6A2.5 2.5 0 0 1 20 8.5v9A2.5 2.5 0 0 1 17.5 20h-11A2.5 2.5 0 0 1 4 17.5v-9Z"
      stroke={color}
      fill={active ? color : 'none'}
      strokeWidth={1.85}
      strokeLinejoin="round"
    />
    <Circle
      cx="12"
      cy="12.8"
      r="3.2"
      stroke={active ? '#FFFFFF' : color}
      strokeWidth={1.85}
    />
  </Svg>
);

export const GridIcon: React.FC<IconProps> = ({ size = 20, color = '#050505' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="3" y="3" width="7.5" height="7.5" rx="1.5" stroke={color} strokeWidth={1.8} />
    <Rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5" stroke={color} strokeWidth={1.8} />
    <Rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5" stroke={color} strokeWidth={1.8} />
    <Rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5" stroke={color} strokeWidth={1.8} />
  </Svg>
);

export const VaultIcon: React.FC<IconProps> = ({ size = 20, color = '#050505' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="3" y="4" width="18" height="16" rx="3" stroke={color} strokeWidth={1.8} />
    <Circle cx="12" cy="12" r="3" stroke={color} strokeWidth={1.8} />
    <Path d="M12 9v-2M12 17v-2M9 12H7M17 12h-2" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
  </Svg>
);

export const LinkChainIcon: React.FC<IconProps> = ({ size = 16, color = '#0095F6' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1.5 1.5M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1.5-1.5"
      stroke={color}
      strokeWidth={1.9}
      strokeLinecap="round"
    />
  </Svg>
);

export const ChartIcon: React.FC<IconProps> = ({ size = 20, color = '#050505' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M4 20h16M7 16v-5M12 16V7M17 16v-8" stroke={color} strokeWidth={2} strokeLinecap="round" />
  </Svg>
);

export const PinIcon: React.FC<IconProps> = ({ size = 14, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M16 3l5 5-2 2-2-1-4 4 1 4-2 2-4-4-5 5-1-1 5-5-4-4 2-2 4 1 4-4-1-2 2-2Z" />
  </Svg>
);

export const SparklesIcon: React.FC<IconProps> = ({ size = 20, color = '#050505' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3ZM19 15l.9 2.6L22.5 18.5l-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9L19 15Z"
      stroke={color}
      strokeWidth={1.7}
      strokeLinejoin="round"
    />
  </Svg>
);

export const FlipCameraIcon: React.FC<IconProps> = ({ size = 22, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M20 11a8 8 0 0 0-14.5-4.6M4 4v3.5h3.5M4 13a8 8 0 0 0 14.5 4.6M20 20v-3.5h-3.5"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const FlashIcon: React.FC<IconProps & { off?: boolean }> = ({ size = 21, color = '#FFFFFF', off }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M13 2L4 14h7l-1 8 9-12h-7l1-8Z" stroke={color} strokeWidth={1.85} strokeLinejoin="round" />
    {off ? <Path d="M4 4l16 16" stroke={color} strokeWidth={2} strokeLinecap="round" /> : null}
  </Svg>
);

export const ArchiveIcon: React.FC<IconProps> = ({ size = 20, color = '#050505' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="3" y="4" width="18" height="4.5" rx="1.5" stroke={color} strokeWidth={1.8} />
    <Path d="M5 8.5v9.5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.5M10 13h4" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
  </Svg>
);

export const BellIcon: React.FC<IconProps> = ({ size = 20, color = '#050505' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M18 16v-5a6 6 0 1 0-12 0v5l-2 2h16l-2-2ZM10 20a2 2 0 0 0 4 0"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const BanIcon: React.FC<IconProps> = ({ size = 20, color = '#050505' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="9" stroke={color} strokeWidth={1.8} />
    <Path d="M5.6 5.6l12.8 12.8" stroke={color} strokeWidth={1.8} />
  </Svg>
);

export const MenuLinesIcon: React.FC<IconProps> = ({ size = 23, color = '#050505' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M4 7h16M4 12h16M4 17h16" stroke={color} strokeWidth={2} strokeLinecap="round" />
  </Svg>
);

export const EyeSmallIcon: React.FC<IconProps> = ({ size = 14, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" stroke={color} strokeWidth={1.9} />
    <Circle cx="12" cy="12" r="2.6" fill={color} />
  </Svg>
);

export const FaceIdIcon: React.FC<IconProps> = ({ size = 32, color = '#0A0A0A' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
    />
    <Path
      d="M9 10v1.2M15 10v1.2M12 9.8v3.6h-1M9 15.6c.8.9 1.9 1.3 3 1.3s2.2-.4 3-1.3"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const ChevronDownIcon: React.FC<IconProps> = ({ size = 14, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M6 9l6 6 6-6" stroke={color} strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const MusicNoteIcon: React.FC<IconProps> = ({ size = 14, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M9 18V5l12-2v13" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    <Circle cx="6" cy="18" r="3" stroke={color} strokeWidth={2} />
    <Circle cx="18" cy="16" r="3" stroke={color} strokeWidth={2} />
  </Svg>
);

export const PlaySmallIcon: React.FC<IconProps> = ({ size = 11, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M8 5v14l11-7-11-7Z" />
  </Svg>
);

export const GalleryFrameIcon: React.FC<IconProps> = ({ size = 20, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="3" y="4" width="18" height="16" rx="3.5" stroke={color} strokeWidth={1.9} />
    <Circle cx="8.5" cy="9.5" r="1.6" fill={color} />
    <Path
      d="M4.5 17.5l4.8-4.8a1.4 1.4 0 0 1 2 0l2.2 2.2 2.5-2.5a1.4 1.4 0 0 1 2 0l1.5 1.6"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const ExposureSunIcon: React.FC<IconProps> = ({ size = 19, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="4.2" stroke={color} strokeWidth={1.9} />
    <Path
      d="M12 2.8v2.2M12 19v2.2M2.8 12H5M19 12h2.2M5.5 5.5l1.6 1.6M16.9 16.9l1.6 1.6M18.5 5.5l-1.6 1.6M7.1 16.9l-1.6 1.6"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
    />
  </Svg>
);

export const TimerClockIcon: React.FC<IconProps> = ({ size = 19, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="13.5" r="7.5" stroke={color} strokeWidth={1.85} />
    <Path d="M12 13.5V9.5M9.5 3h5M18 6.5l1.3-1.3" stroke={color} strokeWidth={1.85} strokeLinecap="round" />
  </Svg>
);

export const GridLinesIcon: React.FC<IconProps> = ({ size = 18, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="3.5" y="3.5" width="17" height="17" rx="2.5" stroke={color} strokeWidth={1.8} />
    <Path d="M9.2 3.5v17M14.8 3.5v17M3.5 9.2h17M3.5 14.8h17" stroke={color} strokeWidth={1.5} />
  </Svg>
);

export const MoreDotsIcon: React.FC<IconProps> = ({ size = 20, color = '#050505' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="5" cy="12" r="1.8" fill={color} />
    <Circle cx="12" cy="12" r="1.8" fill={color} />
    <Circle cx="19" cy="12" r="1.8" fill={color} />
  </Svg>
);

export const FlagIcon: React.FC<IconProps> = ({ size = 19, color = '#050505' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M5 3v18M5 4.5h11.5l-2.2 4.5 2.2 4.5H5"
      stroke={color}
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const TrashIcon: React.FC<IconProps> = ({ size = 19, color = '#ED4956' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M4 6.5h16M9.5 6.5V4.5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2M6.5 6.5l1 13a1.5 1.5 0 0 0 1.5 1.5h6a1.5 1.5 0 0 0 1.5-1.5l1-13"
      stroke={color}
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);
