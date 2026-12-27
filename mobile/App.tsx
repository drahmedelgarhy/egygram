import React from 'react';
import { ActivityIndicator, I18nManager, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
} from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import {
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
import { ChatRoomScreen } from './src/screens/ChatRoomScreen';
import { CreateScreen } from './src/screens/CreateScreen';
import { ExploreScreen } from './src/screens/ExploreScreen';
import { FeedScreen } from './src/screens/FeedScreen';
import { MessagesScreen } from './src/screens/MessagesScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { ReelsScreen } from './src/screens/ReelsScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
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
  const { colors } = useApp();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: true,
        tabBarActiveTintColor: colors.textPrimary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.bgSurface,
          borderTopColor: colors.borderSubtle,
          borderTopWidth: StyleSheet.hairlineWidth,
          height: 62,
          paddingBottom: 6,
          paddingTop: 4,
        },
        tabBarLabelStyle: {
          fontSize: 10.5,
          fontWeight: '600',
        },
      }}
    >
      <Tab.Screen
        name="FeedTab"
        component={FeedScreen}
        options={{
          title: 'الرئيسية',
          tabBarIcon: ({ color, focused }) => (
            <HomeIcon size={23} color={color} active={focused} />
          ),
        }}
      />
      <Tab.Screen
        name="ExploreTab"
        component={ExploreScreen}
        options={{
          title: 'استكشاف',
          tabBarIcon: ({ color, focused }) => (
            <SearchIcon size={23} color={color} active={focused} />
          ),
        }}
      />
      <Tab.Screen
        name="ReelsTab"
        component={ReelsScreen}
        options={{
          title: 'ريلز',
          tabBarIcon: ({ color, focused }) => (
            <ReelsIcon size={23} color={color} active={focused} />
          ),
        }}
      />
      <Tab.Screen
        name="MessagesTab"
        component={MessagesScreen}
        options={{
          title: 'الرسائل',
          tabBarIcon: ({ color, focused }) => (
            <MessagesIcon size={23} color={color} active={focused} />
          ),
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileScreen}
        options={{
          title: 'حسابي',
          tabBarIcon: ({ color, focused }) => (
            <UserIcon size={23} color={color} active={focused} />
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
              options={{ title: 'الإعدادات والخصوصية' }}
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
});
