import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import * as Haptics from 'expo-haptics';
import * as SecureStore from 'expo-secure-store';
import { supabase } from '../lib/supabase';
import { initStoreIap } from '../services/iapService';
import {
  getSavedAccountTokens,
  listSavedAccounts,
  removeSavedAccountFromVault,
  updateSavedAccountTokens,
  upsertSavedAccount,
  type SavedAccountMeta,
} from '../services/accountVault';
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
  isPreview?: boolean;
  liveTransparent?: boolean;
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
  // Multi-Account Vault & Egygram Account Center
  savedAccounts: SavedAccountMeta[];
  switchingAccount: boolean;
  accountCenterOpen: boolean;
  openAccountCenter: () => void;
  closeAccountCenter: () => void;
  addAccountOpen: boolean;
  addAccountPrefillEmail: string;
  openAddAccount: (prefillEmail?: string) => Promise<void>;
  closeAddAccount: () => void;
  switchSavedAccount: (targetUserId: string) => Promise<void>;
  removeSavedAccount: (targetUserId: string) => Promise<void>;
  // Global modals & feedback
  toast: string | null;
  showToast: (msg: string) => void;
  giftModal: ActiveGiftModal;
  openGiftModal: (payload: Omit<ActiveGiftModal, 'open'>) => void;
  closeGiftModal: () => void;
  handleSendGift: (gift: NativeGiftItem) => Promise<void>;
  activeBurst: ActiveBurst | null;
  triggerBurst: (burst: ActiveBurst) => void;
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
  const [savedAccounts, setSavedAccounts] = useState<SavedAccountMeta[]>([]);
  const [switchingAccount, setSwitchingAccount] = useState(false);
  const [accountCenterOpen, setAccountCenterOpen] = useState(false);
  const [addAccountOpen, setAddAccountOpen] = useState(false);
  const [addAccountPrefillEmail, setAddAccountPrefillEmail] = useState('');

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

  const snapshotCurrentSessionTokens = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    const s = data.session;
    if (s?.user?.id && s.access_token && s.refresh_token) {
      await updateSavedAccountTokens(s.user.id, {
        accessToken: s.access_token,
        refreshToken: s.refresh_token,
      });
    }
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
    setAddAccountOpen(false);
    setAddAccountPrefillEmail('');

    // Save/refresh encrypted session tokens + latest profile info into Keychain Account Vault
    const { data: sessRes } = await supabase.auth.getSession();
    const s = sessRes.session;
    const personal = ws.identities[0];
    if (personal) {
      const updatedList = await upsertSavedAccount(
        {
          userId: uid,
          handle: personal.handle,
          fullName: personal.name,
          avatarUrl: personal.avatarUrl,
          email: s?.user?.email || null,
          verified: personal.verified,
        },
        s?.access_token && s?.refresh_token
          ? { accessToken: s.access_token, refreshToken: s.refresh_token }
          : undefined
      );
      setSavedAccounts(updatedList);
    }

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
    void listSavedAccounts().then(setSavedAccounts);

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
      if (
        event === 'TOKEN_REFRESHED' &&
        session?.user?.id &&
        session.access_token &&
        session.refresh_token
      ) {
        void updateSavedAccountTokens(session.user.id, {
          accessToken: session.access_token,
          refreshToken: session.refresh_token,
        });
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

  const openAccountCenter = useCallback(() => {
    void Haptics.selectionAsync();
    void listSavedAccounts().then(setSavedAccounts);
    setAccountCenterOpen(true);
  }, []);

  const closeAccountCenter = useCallback(() => {
    setAccountCenterOpen(false);
  }, []);

  const openAddAccount = useCallback(
    async (prefillEmail = '') => {
      void Haptics.selectionAsync();
      await snapshotCurrentSessionTokens();
      setAccountCenterOpen(false);
      setAddAccountPrefillEmail(prefillEmail);
      setAddAccountOpen(true);
    },
    [snapshotCurrentSessionTokens]
  );

  const closeAddAccount = useCallback(() => {
    setAddAccountOpen(false);
    setAddAccountPrefillEmail('');
  }, []);

  const switchSavedAccount = useCallback(
    async (targetUserId: string) => {
      if (!targetUserId || switchingAccount) return;
      if (targetUserId === userId) {
        setAccountCenterOpen(false);
        return;
      }

      setSwitchingAccount(true);
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      try {
        // 1. Always preserve the current account's freshest tokens first!
        await snapshotCurrentSessionTokens();

        // 2. Read target account's encrypted Keychain tokens
        const targetMeta = savedAccounts.find((a) => a.userId === targetUserId);
        const tokens = await getSavedAccountTokens(targetUserId);
        if (!tokens) {
          setAccountCenterOpen(false);
          setAddAccountPrefillEmail(targetMeta?.email || '');
          setAddAccountOpen(true);
          showToast('أعد تسجيل الدخول لتجديد جلسة هذا الحساب.');
          return;
        }

        // 3. Activate target account's Supabase session
        const { data, error } = await supabase.auth.setSession({
          access_token: tokens.accessToken,
          refresh_token: tokens.refreshToken,
        });

        if (error || !data.session?.user?.id) {
          setAccountCenterOpen(false);
          setAddAccountPrefillEmail(targetMeta?.email || '');
          setAddAccountOpen(true);
          showToast(
            targetMeta?.handle
              ? `انتهت جلسة @${targetMeta.handle} — سجّل الدخول لتجديدها.`
              : 'انتهت الجلسة — يرجى إعادة تسجيل الدخول.'
          );
          return;
        }

        // 4. Persist refreshed tokens & hydrate new workspace cleanly
        await updateSavedAccountTokens(data.session.user.id, {
          accessToken: data.session.access_token,
          refreshToken: data.session.refresh_token,
        });
        await hydrate(data.session.user.id);
        setAccountCenterOpen(false);
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        showToast(
          targetMeta?.handle
            ? `تم التبديل إلى @${targetMeta.handle}`
            : 'تم تبديل الحساب بنجاح'
        );
      } finally {
        setSwitchingAccount(false);
      }
    },
    [switchingAccount, userId, savedAccounts, snapshotCurrentSessionTokens, hydrate, showToast]
  );

  const removeSavedAccount = useCallback(
    async (targetUserId: string) => {
      if (targetUserId === userId) return;
      void Haptics.selectionAsync();
      const remaining = await removeSavedAccountFromVault(targetUserId);
      setSavedAccounts(remaining);
      showToast('تمت إزالة الحساب من هذا الجهاز.');
    },
    [userId, showToast]
  );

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
    const leavingId = userId;
    if (leavingId) {
      const remaining = await removeSavedAccountFromVault(leavingId);
      setSavedAccounts(remaining);

      // If another saved account exists in Keychain, switch directly to it seamlessly
      for (const candidate of remaining) {
        const tok = await getSavedAccountTokens(candidate.userId);
        if (!tok) continue;
        const { data, error } = await supabase.auth.setSession({
          access_token: tok.accessToken,
          refresh_token: tok.refreshToken,
        });
        if (!error && data.session?.user?.id) {
          await hydrate(data.session.user.id);
          showToast(`تم تسجيل الخروج والتبديل إلى @${candidate.handle}`);
          return;
        }
      }
    }

    await supabase.auth.signOut();
    setUserId(null);
    setWorkspace(null);
  }, [userId, hydrate, showToast]);

  const deleteAccount = useCallback(async () => {
    const leavingId = userId;
    const res = await deleteMyAccountNative();
    if (!res.error) {
      if (leavingId) {
        const remaining = await removeSavedAccountFromVault(leavingId);
        setSavedAccounts(remaining);
      }
      setUserId(null);
      setWorkspace(null);
      showToast('تم حذف حسابك وبياناتك نهائياً.');
    }
    return res;
  }, [userId, showToast]);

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
        savedAccounts,
        switchingAccount,
        accountCenterOpen,
        openAccountCenter,
        closeAccountCenter,
        addAccountOpen,
        addAccountPrefillEmail,
        openAddAccount,
        closeAddAccount,
        switchSavedAccount,
        removeSavedAccount,
        toast,
        showToast,
        giftModal,
        openGiftModal,
        closeGiftModal,
        handleSendGift,
        activeBurst,
        triggerBurst: (burst: ActiveBurst) => setActiveBurst(burst),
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
