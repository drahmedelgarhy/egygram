import React from 'react';
import { ActivityIndicator, I18nManager, Platform, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
} from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { BlurView } from 'expo-blur';
import { StatusBar } from 'expo-status-bar';
import {
  CameraIcon,
  HomeIcon,
  MessagesIcon,
  ReelsIcon,
  SearchIcon,
  UserIcon,
} from './src/components/Icons';
import { GiftBurstOverlay, GiftModal } from './src/components/GiftModal';
import { PromoteModal } from './src/components/PromoteModal';
import { ToastBanner } from './src/components/ToastBanner';
import { AppProvider, useApp } from './src/context/AppContext';
import { AuthScreen } from './src/screens/AuthScreen';
import { CameraStudioScreen } from './src/screens/CameraStudioScreen';
import { ChatRoomScreen } from './src/screens/ChatRoomScreen';
import { CreateScreen } from './src/screens/CreateScreen';
import { EditProfileScreen } from './src/screens/EditProfileScreen';
import { ExploreScreen } from './src/screens/ExploreScreen';
import { FeedScreen } from './src/screens/FeedScreen';
import { MessagesScreen } from './src/screens/MessagesScreen';
import { NativeLegalScreen } from './src/screens/NativeLegalScreen';
import { PrivacyCenterScreen } from './src/screens/PrivacyCenterScreen';
import { ProDashboardScreen } from './src/screens/ProDashboardScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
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

const MainTabs: React.FC = () => {
  const { colors, themeMode } = useApp();
  const insets = useSafeAreaInsets();
  const bottomOffset = Math.max(insets.bottom, 12);

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarActiveTintColor: colors.textPrimary,
        tabBarInactiveTintColor: colors.textMuted,
        // Floating iOS 26 Liquid Glass Pill Tab Bar — NEVER collides with Home Indicator!
        tabBarStyle: {
          position: 'absolute',
          left: 16,
          right: 16,
          bottom: bottomOffset,
          height: 60,
          borderRadius: 30,
          borderTopWidth: 0,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor:
            themeMode === 'dark' ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.08)',
          backgroundColor:
            Platform.OS === 'ios'
              ? 'transparent'
              : themeMode === 'dark'
                ? 'rgba(18,18,18,0.94)'
                : 'rgba(255,255,255,0.95)',
          elevation: 12,
          shadowColor: '#000000',
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: themeMode === 'dark' ? 0.4 : 0.12,
          shadowRadius: 18,
          overflow: 'hidden',
          paddingBottom: 0,
        },
        tabBarItemStyle: {
          height: 60,
          justifyContent: 'center',
          alignItems: 'center',
        },
        tabBarBackground: () =>
          Platform.OS === 'ios' ? (
            <BlurView
              tint={themeMode === 'dark' ? 'dark' : 'light'}
              intensity={85}
              style={[
                StyleSheet.absoluteFill,
                {
                  backgroundColor:
                    themeMode === 'dark'
                      ? 'rgba(18,18,18,0.68)'
                      : 'rgba(255,255,255,0.74)',
                },
              ]}
            />
          ) : null,
      }}
    >
      <Tab.Screen
        name="FeedTab"
        component={FeedScreen}
        options={{
          tabBarAccessibilityLabel: 'الرئيسية',
          tabBarIcon: ({ color, focused }) => (
            <HomeIcon size={24} color={color} active={focused} />
          ),
        }}
      />
      <Tab.Screen
        name="ReelsTab"
        component={ReelsScreen}
        options={{
          tabBarAccessibilityLabel: 'ريلز',
          tabBarIcon: ({ color, focused }) => (
            <ReelsIcon size={24} color={color} active={focused} />
          ),
        }}
      />
      <Tab.Screen
        name="CameraTab"
        component={CameraStudioScreen}
        options={{
          tabBarAccessibilityLabel: 'الكاميرا والفلاتر',
          tabBarIcon: ({ focused }) => (
            <View
              style={[
                styles.cameraTabCircle,
                {
                  backgroundColor: focused ? colors.accentBlue : colors.textPrimary,
                },
              ]}
            >
              <CameraIcon size={21} color={focused ? '#FFFFFF' : colors.bgSurface} />
            </View>
          ),
        }}
      />
      <Tab.Screen
        name="MessagesTab"
        component={MessagesScreen}
        options={{
          tabBarAccessibilityLabel: 'الرسائل',
          tabBarIcon: ({ color, focused }) => (
            <MessagesIcon size={24} color={color} active={focused} />
          ),
        }}
      />
      <Tab.Screen
        name="ExploreTab"
        component={ExploreScreen}
        options={{
          tabBarAccessibilityLabel: 'استكشاف وقريبون',
          tabBarIcon: ({ color, focused }) => (
            <SearchIcon size={24} color={color} active={focused} />
          ),
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileScreen}
        options={{
          tabBarAccessibilityLabel: 'حسابي',
          tabBarIcon: ({ color, focused }) => (
            <UserIcon size={24} color={color} active={focused} />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

const RootNavigator: React.FC = () => {
  const { authReady, userId, colors, themeMode } = useApp();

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
    <NavigationContainer theme={navTheme}>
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
              name="Create"
              component={CreateScreen}
              options={{ title: 'إنشاء محتوى جديد', presentation: 'modal' }}
            />
            <Stack.Screen
              name="CameraStudio"
              component={CameraStudioScreen}
              options={{ headerShown: false, presentation: 'fullScreenModal' }}
            />
            <Stack.Screen
              name="Vault"
              component={VaultScreen}
              options={{ title: 'خزنة الذكريات (Memories)' }}
            />
            <Stack.Screen
              name="EditProfile"
              component={EditProfileScreen}
              options={{ title: 'تعديل الملف الشخصي' }}
            />
            <Stack.Screen
              name="ProDashboard"
              component={ProDashboardScreen}
              options={{ title: 'لوحة التحكم الاحترافية' }}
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
  cameraTabCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
