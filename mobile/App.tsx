import React from 'react';
import {
  ActivityIndicator,
  I18nManager,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  createNavigationContainerRef,
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
} from '@react-navigation/native';
import {
  createBottomTabNavigator,
  type BottomTabBarProps,
} from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import { AccountCenterModal } from './src/components/AccountCenterModal';
import {
  CameraIcon,
  HomeIcon,
  LockIcon,
  ReelsIcon,
  UserIcon,
} from './src/components/Icons';
import { GiftBurstOverlay, GiftModal } from './src/components/GiftModal';
import { PromoteModal } from './src/components/PromoteModal';
import { ToastBanner } from './src/components/ToastBanner';
import { AppProvider, useApp } from './src/context/AppContext';
import { AuthScreen } from './src/screens/AuthScreen';
import { CameraStudioScreen } from './src/screens/CameraStudioScreen';
import { ChatRoomScreen } from './src/screens/ChatRoomScreen';
import { CreatePageScreen } from './src/screens/CreatePageScreen';
import { CreateScreen } from './src/screens/CreateScreen';
import { EditProfileScreen } from './src/screens/EditProfileScreen';
import { ExploreScreen } from './src/screens/ExploreScreen';
import { FeedScreen } from './src/screens/FeedScreen';
import { LiveScreen } from './src/screens/LiveScreen';
import { MessagesScreen } from './src/screens/MessagesScreen';
import { NativeLegalScreen } from './src/screens/NativeLegalScreen';
import { NotificationsScreen } from './src/screens/NotificationsScreen';
import { PostDetailScreen } from './src/screens/PostDetailScreen';
import { PrivacyCenterScreen } from './src/screens/PrivacyCenterScreen';
import { ProDashboardScreen } from './src/screens/ProDashboardScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { PublicProfileScreen } from './src/screens/PublicProfileScreen';
import { ReelsScreen } from './src/screens/ReelsScreen';
import { SavedArchiveScreen } from './src/screens/SavedArchiveScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { VaultScreen } from './src/screens/VaultScreen';
import { WalletScreen } from './src/screens/WalletScreen';
import type { RootStackParamList, RootTabParamList } from './src/navigation/types';

// Arabic RTL first-class experience
if (!I18nManager.isRTL) {
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(true);
}

const Tab = createBottomTabNavigator<RootTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();
const navigationRef = createNavigationContainerRef<RootStackParamList>();

/**
 * Exact Egygram v11/v12 iOS 26 Floating Liquid-Glass 5-Icon Pill Dock:
 * [ Home | Reels | Camera Pill | Only Me Lock | Profile Avatar (long-press -> Account Center!) ]
 */
const LiquidGlassDock: React.FC<BottomTabBarProps> = ({ state, navigation }) => {
  const { themeMode, activeIdentity, openAccountCenter } = useApp();
  const insets = useSafeAreaInsets();
  const currentRoute = state.routes[state.index]?.name;

  if (currentRoute === 'CameraTab') {
    return null;
  }

  const forceDarkGlass = currentRoute === 'ReelsTab' || themeMode === 'dark';
  const bottomOffset = Math.max(insets.bottom, 12) + 4;
  const iconColor = forceDarkGlass ? '#FFFFFF' : '#0A0A0A';
  const activePillBg = forceDarkGlass
    ? 'rgba(255,255,255,0.16)'
    : 'rgba(0,0,0,0.08)';
  const dockBorder = forceDarkGlass
    ? 'rgba(255,255,255,0.16)'
    : 'rgba(0,0,0,0.09)';

  const onPressTab = (routeName: string, routeKey: string, isFocused: boolean) => {
    void Haptics.selectionAsync();
    const event = navigation.emit({
      type: 'tabPress',
      target: routeKey,
      canPreventDefault: true,
    });
    if (!isFocused && !event.defaultPrevented) {
      navigation.navigate(routeName as never);
    }
  };

  return (
    <View
      pointerEvents="box-none"
      style={[styles.dockWrapper, { bottom: bottomOffset }]}
    >
      <View
        style={[
          styles.dockPill,
          {
            borderColor: dockBorder,
            shadowOpacity: forceDarkGlass ? 0.42 : 0.14,
            backgroundColor:
              Platform.OS === 'ios'
                ? 'transparent'
                : forceDarkGlass
                  ? 'rgba(18,18,20,0.92)'
                  : 'rgba(255,255,255,0.94)',
          },
        ]}
      >
        {Platform.OS === 'ios' ? (
          <BlurView
            tint={forceDarkGlass ? 'dark' : 'light'}
            intensity={82}
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: forceDarkGlass
                  ? 'rgba(16,16,18,0.68)'
                  : 'rgba(255,255,255,0.76)',
              },
            ]}
          />
        ) : null}

        {state.routes.map((route, idx) => {
          const focused = state.index === idx;

          if (route.name === 'CameraTab') {
            return (
              <Pressable
                key={route.key}
                accessibilityLabel="الكاميرا والاستوديو"
                onPress={() => onPressTab(route.name, route.key, focused)}
                style={styles.dockItem}
              >
                <View
                  style={[
                    styles.cameraCircle,
                    {
                      backgroundColor: forceDarkGlass ? '#FFFFFF' : '#0A0A0A',
                    },
                  ]}
                >
                  <CameraIcon
                    size={19}
                    color={forceDarkGlass ? '#0A0A0A' : '#FFFFFF'}
                  />
                </View>
              </Pressable>
            );
          }

          return (
            <Pressable
              key={route.key}
              accessibilityLabel={
                route.name === 'FeedTab'
                  ? 'الرئيسية'
                  : route.name === 'ReelsTab'
                    ? 'كليبس'
                    : route.name === 'VaultTab'
                      ? 'خزنة أنا فقط'
                      : 'الملف الشخصي'
              }
              onPress={() => onPressTab(route.name, route.key, focused)}
              onLongPress={
                route.name === 'ProfileTab'
                  ? () => {
                      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                      openAccountCenter();
                    }
                  : undefined
              }
              style={[
                styles.dockItem,
                focused && { backgroundColor: activePillBg },
              ]}
            >
              {route.name === 'FeedTab' ? (
                <HomeIcon size={23} color={iconColor} active={focused} />
              ) : route.name === 'ReelsTab' ? (
                <ReelsIcon size={22} color={iconColor} active={focused} />
              ) : route.name === 'VaultTab' ? (
                <LockIcon size={21} color={iconColor} />
              ) : activeIdentity?.avatarUrl ? (
                <View
                  style={[
                    styles.dockAvatarRing,
                    { borderColor: iconColor },
                  ]}
                >
                  <Image
                    source={{ uri: activeIdentity.avatarUrl }}
                    style={styles.dockAvatarImg}
                    contentFit="cover"
                  />
                </View>
              ) : (
                <View
                  style={[
                    styles.dockAvatarRing,
                    styles.dockAvatarFallback,
                    {
                      borderColor: iconColor,
                      backgroundColor: forceDarkGlass
                        ? 'rgba(255,255,255,0.16)'
                        : 'rgba(0,0,0,0.08)',
                    },
                  ]}
                >
                  {activeIdentity?.name ? (
                    <Text
                      style={{
                        color: iconColor,
                        fontSize: 12,
                        fontWeight: '800',
                      }}
                    >
                      {activeIdentity.name.slice(0, 1)}
                    </Text>
                  ) : (
                    <UserIcon size={17} color={iconColor} active={focused} />
                  )}
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const MainTabs: React.FC = () => {
  return (
    <Tab.Navigator
      tabBar={(props) => <LiquidGlassDock {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tab.Screen name="FeedTab" component={FeedScreen} />
      <Tab.Screen name="ReelsTab" component={ReelsScreen} />
      <Tab.Screen name="CameraTab" component={CameraStudioScreen} />
      <Tab.Screen name="VaultTab" component={VaultScreen} />
      <Tab.Screen name="ProfileTab" component={ProfileScreen} />
    </Tab.Navigator>
  );
};

const RootNavigator: React.FC = () => {
  const {
    authReady,
    userId,
    colors,
    themeMode,
    addAccountOpen,
    addAccountPrefillEmail,
    closeAddAccount,
  } = useApp();

  const navTheme =
    themeMode === 'dark'
      ? {
          ...DarkTheme,
          colors: {
            ...DarkTheme.colors,
            background: colors.bgPage,
            card: colors.bgSurface,
            text: colors.textPrimary,
            border: colors.borderSubtle,
            primary: colors.accentBlue,
          },
        }
      : {
          ...DefaultTheme,
          colors: {
            ...DefaultTheme.colors,
            background: colors.bgPage,
            card: colors.bgSurface,
            text: colors.textPrimary,
            border: colors.borderSubtle,
            primary: colors.accentBlue,
          },
        };

  if (!authReady) {
    return (
      <View style={[styles.splash, { backgroundColor: colors.bgPage }]}>
        <ActivityIndicator size="large" color={colors.textPrimary} />
      </View>
    );
  }

  return (
    <NavigationContainer ref={navigationRef} theme={navTheme}>
      <StatusBar style={themeMode === 'dark' ? 'light' : 'dark'} />
      {!userId ? (
        <AuthScreen />
      ) : (
        <>
          <Stack.Navigator
            screenOptions={{
              headerStyle: { backgroundColor: colors.bgSurface },
              headerTintColor: colors.textPrimary,
              headerTitleStyle: { fontWeight: '700', fontSize: 16 },
              headerShadowVisible: false,
            }}
          >
            <Stack.Screen
              name="MainTabs"
              component={MainTabs}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="Notifications"
              component={NotificationsScreen}
              options={{ title: 'الإشعارات والتفاعلات' }}
            />
            <Stack.Screen
              name="PublicProfile"
              component={PublicProfileScreen}
              options={{ title: 'الملف الشخصي' }}
            />
            <Stack.Screen
              name="PostDetail"
              component={PostDetailScreen}
              options={{ title: 'المنشور' }}
            />
            <Stack.Screen
              name="Explore"
              component={ExploreScreen}
              options={{ title: 'استكشاف وقريبون منك' }}
            />
            <Stack.Screen
              name="Messages"
              component={MessagesScreen}
              options={{ title: 'الرسائل والقنوات' }}
            />
            <Stack.Screen
              name="Live"
              component={LiveScreen}
              options={{ headerShown: false, presentation: 'fullScreenModal' }}
            />
            <Stack.Screen
              name="Create"
              component={CreateScreen}
              options={{ title: 'إنشاء محتوى جديد', presentation: 'modal' }}
            />
            <Stack.Screen
              name="CreatePage"
              component={CreatePageScreen}
              options={{ title: 'إنشاء صفحة جديدة', presentation: 'modal' }}
            />
            <Stack.Screen
              name="CameraStudio"
              component={CameraStudioScreen}
              options={{ headerShown: false, presentation: 'fullScreenModal' }}
            />
            <Stack.Screen
              name="Vault"
              component={VaultScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="EditProfile"
              component={EditProfileScreen}
              options={{ title: 'تعديل الملف الشخصي' }}
            />
            <Stack.Screen
              name="ProDashboard"
              component={ProDashboardScreen}
              options={{ title: 'لوحة المحترفين' }}
            />
            <Stack.Screen
              name="SavedArchive"
              component={SavedArchiveScreen}
              options={{ title: 'المحفوظات والأرشيف والنشاط' }}
            />
            <Stack.Screen
              name="PrivacyCenter"
              component={PrivacyCenterScreen}
              options={{ title: 'الخصوصية والأصدقاء المقربون' }}
            />
            <Stack.Screen
              name="NativeLegal"
              component={NativeLegalScreen}
              options={{ title: 'المعلومات والسياسات' }}
            />
            <Stack.Screen
              name="ChatRoom"
              component={ChatRoomScreen}
              options={{ title: 'المحادثة' }}
            />
            <Stack.Screen
              name="Wallet"
              component={WalletScreen}
              options={{ title: 'محفظة النجوم والهدايا' }}
            />
            <Stack.Screen
              name="Settings"
              component={SettingsScreen}
              options={{ title: 'الإعدادات والنشاط' }}
            />
          </Stack.Navigator>

          {/* Global Egygram Account Center Bottom Sheet */}
          <AccountCenterModal
            onCreatePage={() => {
              if (navigationRef.isReady()) {
                navigationRef.navigate('CreatePage');
              }
            }}
          />

          {/* Full-screen Add Another Account Modal (preserves current account in Keychain!) */}
          <Modal
            visible={addAccountOpen}
            animationType="slide"
            presentationStyle="fullScreen"
            onRequestClose={closeAddAccount}
          >
            <AuthScreen
              mode="add_account"
              prefillEmail={addAccountPrefillEmail}
              onCancel={closeAddAccount}
              onAuthenticated={closeAddAccount}
            />
          </Modal>

          <GiftModal />
          <GiftBurstOverlay />
          <PromoteModal />
        </>
      )}
      <ToastBanner />
    </NavigationContainer>
  );
};

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AppProvider>
          <RootNavigator />
        </AppProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dockWrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 40,
  },
  dockPill: {
    height: 58,
    borderRadius: 29,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 8,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 24,
    elevation: 14,
  },
  dockItem: {
    width: 52,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dockAvatarRing: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.8,
    overflow: 'hidden',
  },
  dockAvatarImg: {
    width: '100%',
    height: '100%',
  },
  dockAvatarFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
