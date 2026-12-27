import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import * as Haptics from 'expo-haptics';
import * as SecureStore from 'expo-secure-store';
import { supabase } from '../lib/supabase';
import { initStoreIap } from '../services/iapService';
import {
  deleteMyAccountNative,
  fetchWorkspace,
  sendGiftNative,
  type MobileIdentity,
  type MobileWorkspace,
} from '../services/egygramApi';
import {
  DARK_COLORS,
  LIGHT_COLORS,
  type AppThemeColors,
  type ThemeMode,
} from '../theme/tokens';
import type { NativeGiftItem } from '../data/gifts';

const THEME_STORAGE_KEY = 'egygram_mobile_theme_v1';

export interface ActiveGiftModal {
  open: boolean;
  targetName: string;
  recipientUserId?: string;
  postId?: string;
}

export interface ActivePromoteModal {
  open: boolean;
  targetTitle: string;
  targetKind: 'post' | 'reel';
}

export interface ActiveBurst {
  gift: NativeGiftItem;
  targetName: string;
  editionLabel?: string;
}

interface AppContextValue {
  themeMode: ThemeMode;
  colors: AppThemeColors;
  setThemeMode: (mode: ThemeMode) => void;
  authReady: boolean;
  userId: string | null;
  workspace: MobileWorkspace | null;
  activeIdentity: MobileIdentity | null;
  switchIdentity: (id: string) => void;
  refreshWorkspace: () => Promise<void>;
  toast: string | null;
  showToast: (msg: string) => void;
  giftModal: ActiveGiftModal;
  openGiftModal: (payload: Omit<ActiveGiftModal, 'open'>) => void;
  closeGiftModal: () => void;
  handleSendGift: (gift: NativeGiftItem) => Promise<void>;
  activeBurst: ActiveBurst | null;
  closeBurst: () => void;
  promoteModal: ActivePromoteModal;
  openPromoteModal: (targetTitle: string, targetKind: 'post' | 'reel') => void;
  closePromoteModal: () => void;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<{ error?: string }>;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [themeMode, setThemeModeState] = useState<ThemeMode>('light');
  const [authReady, setAuthReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [workspace, setWorkspace] = useState<MobileWorkspace | null>(null);
  const [activeIdentityId, setActiveIdentityId] = useState<string>('');
  const [toast, setToast] = useState<string | null>(null);
  const [giftModal, setGiftModal] = useState<ActiveGiftModal>({ open: false, targetName: '' });
  const [activeBurst, setActiveBurst] = useState<ActiveBurst | null>(null);
  const [promoteModal, setPromoteModal] = useState<ActivePromoteModal>({
    open: false,
    targetTitle: '',
    targetKind: 'post',
  });

  const colors = themeMode === 'dark' ? DARK_COLORS : LIGHT_COLORS;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    setThemeModeState(mode);
    void SecureStore.setItemAsync(THEME_STORAGE_KEY, mode).catch(() => {});
  }, []);

  const hydrate = useCallback(async (uid: string) => {
    const ws = await fetchWorkspace(uid);
    if (!ws) {
      await supabase.auth.signOut();
      setUserId(null);
      setWorkspace(null);
      return;
    }
    setUserId(uid);
    setWorkspace(ws);
    setActiveIdentityId((prev) =>
      ws.identities.some((i) => i.id === prev) ? prev : ws.identities[0]?.id || ''
    );
    void initStoreIap(uid);
    void supabase.rpc('record_daily_checkin');
  }, []);

  const refreshWorkspace = useCallback(async () => {
    if (!userId) return;
    await hydrate(userId);
  }, [userId, hydrate]);

  useEffect(() => {
    void SecureStore.getItemAsync(THEME_STORAGE_KEY).then((saved) => {
      if (saved === 'dark' || saved === 'light') {
        setThemeModeState(saved);
      }
    });

    let active = true;
    void supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      const uid = data.session?.user?.id;
      if (uid) {
        await hydrate(uid);
      }
      if (active) setAuthReady(true);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === 'SIGNED_OUT') {
        setUserId(null);
        setWorkspace(null);
        setActiveIdentityId('');
        return;
      }
      const uid = session?.user?.id;
      if (uid && (event === 'SIGNED_IN' || event === 'USER_UPDATED')) {
        void hydrate(uid);
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [hydrate]);

  const activeIdentity =
    workspace?.identities.find((i) => i.id === activeIdentityId) ||
    workspace?.identities[0] ||
    null;

  const openGiftModal = useCallback((payload: Omit<ActiveGiftModal, 'open'>) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setGiftModal({ ...payload, open: true });
  }, []);

  const closeGiftModal = useCallback(() => {
    setGiftModal((prev) => ({ ...prev, open: false }));
  }, []);

  const handleSendGift = useCallback(
    async (gift: NativeGiftItem) => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const res = await sendGiftNative({
        giftId: gift.id,
        recipientUserId: giftModal.recipientUserId,
        postId: giftModal.postId,
      });
      if (res.error) {
        showToast(res.error);
        return;
      }
      if (typeof res.newStarsBalance === 'number') {
        setWorkspace((prev) =>
          prev ? { ...prev, starsBalance: res.newStarsBalance! } : prev
        );
      }
      setGiftModal((prev) => ({ ...prev, open: false }));
      setActiveBurst({
        gift,
        targetName: giftModal.targetName,
        editionLabel: res.editionLabel,
      });
      showToast(`تم إرسال "${gift.name}" (${gift.starsCost} ★)`);
    },
    [giftModal, showToast]
  );

  const openPromoteModal = useCallback((targetTitle: string, targetKind: 'post' | 'reel') => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPromoteModal({ open: true, targetTitle, targetKind });
  }, []);

  const closePromoteModal = useCallback(() => {
    setPromoteModal((prev) => ({ ...prev, open: false }));
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setUserId(null);
    setWorkspace(null);
  }, []);

  const deleteAccount = useCallback(async () => {
    const res = await deleteMyAccountNative();
    if (!res.error) {
      setUserId(null);
      setWorkspace(null);
      showToast('تم حذف حسابك وبياناتك نهائياً.');
    }
    return res;
  }, [showToast]);

  return (
    <AppContext.Provider
      value={{
        themeMode,
        colors,
        setThemeMode,
        authReady,
        userId,
        workspace,
        activeIdentity,
        switchIdentity: setActiveIdentityId,
        refreshWorkspace,
        toast,
        showToast,
        giftModal,
        openGiftModal,
        closeGiftModal,
        handleSendGift,
        activeBurst,
        closeBurst: () => setActiveBurst(null),
        promoteModal,
        openPromoteModal,
        closePromoteModal,
        signOut,
        deleteAccount,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
