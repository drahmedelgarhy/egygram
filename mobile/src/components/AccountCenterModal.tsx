import React from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import {
  CloseIcon,
  PlusSquareIcon,
  UserIcon,
  VerifiedBadge,
} from './Icons';
import { useApp } from '../context/AppContext';

interface AccountCenterModalProps {
  onCreatePage: () => void;
}

/**
 * Egygram Signature Account Center (Native Bottom Sheet):
 * - Multi-Account Personal Switcher (Keychain-encrypted sessions)
 * - Managed Business Pages instant switcher
 * - Add another Egygram account (Login or Create New) without losing current session
 */
export const AccountCenterModal: React.FC<AccountCenterModalProps> = ({ onCreatePage }) => {
  const {
    colors,
    userId,
    workspace,
    activeIdentity,
    switchIdentity,
    savedAccounts,
    switchingAccount,
    accountCenterOpen,
    closeAccountCenter,
    openAddAccount,
    switchSavedAccount,
    removeSavedAccount,
    showToast,
  } = useApp();

  const pages = (workspace?.identities || []).filter((i) => i.kind === 'page');
  const personalIdentity = workspace?.identities[0];

  // Ensure current active personal account is always visible even before Keychain sync finishes
  const accountsList =
    savedAccounts.length > 0
      ? savedAccounts
      : personalIdentity && userId
        ? [
            {
              userId,
              handle: personalIdentity.handle,
              fullName: personalIdentity.name,
              avatarUrl: personalIdentity.avatarUrl,
              email: null,
              verified: personalIdentity.verified,
              updatedAt: Date.now(),
            },
          ]
        : [];

  return (
    <Modal
      visible={accountCenterOpen}
      transparent
      animationType="slide"
      onRequestClose={closeAccountCenter}
    >
      <View style={styles.backdrop}>
        <Pressable style={styles.scrim} onPress={closeAccountCenter} />

        <View
          style={[
            styles.sheet,
            { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
          ]}
        >
          {/* Native Drag Handle */}
          <View style={[styles.handleBar, { backgroundColor: colors.borderHairline }]} />

          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={[styles.title, { color: colors.textPrimary }]}>
                مركز حسابات إيجي غرام
              </Text>
              <Text style={[styles.subtitle, { color: colors.textMuted }]}>
                التبديل الفوري بين حساباتك الشخصية وصفحاتك
              </Text>
            </View>
            <Pressable
              onPress={closeAccountCenter}
              style={[styles.closeCircle, { backgroundColor: colors.bgElevated }]}
              hitSlop={8}
            >
              <CloseIcon size={17} color={colors.textPrimary} />
            </Pressable>
          </View>

          <ScrollView
            style={{ maxHeight: 380 }}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Section 1: Saved Personal Accounts (Multi-Account Keychain) */}
            <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
              الحسابات المسجّلة على هذا الجهاز ({accountsList.length})
            </Text>

            {accountsList.map((acct) => {
              const isCurrentUser =
                acct.userId === userId && activeIdentity?.kind === 'personal';
              return (
                <Pressable
                  key={acct.userId}
                  disabled={switchingAccount}
                  onPress={() => {
                    if (acct.userId === userId && activeIdentity?.kind === 'page' && personalIdentity) {
                      void Haptics.selectionAsync();
                      switchIdentity(personalIdentity.id);
                      closeAccountCenter();
                      showToast(`تم التبديل إلى حسابك الشخصي @${acct.handle}`);
                      return;
                    }
                    void switchSavedAccount(acct.userId);
                  }}
                  style={[
                    styles.accountRow,
                    {
                      backgroundColor: isCurrentUser ? colors.bgElevated : 'transparent',
                      borderColor: isCurrentUser ? colors.borderHairline : colors.borderSubtle,
                    },
                  ]}
                >
                  {acct.avatarUrl ? (
                    <Image
                      source={{ uri: acct.avatarUrl }}
                      style={styles.avatar}
                      contentFit="cover"
                    />
                  ) : (
                    <View
                      style={[
                        styles.avatar,
                        styles.avatarFallback,
                        { backgroundColor: colors.textPrimary },
                      ]}
                    >
                      <Text style={{ color: colors.bgSurface, fontWeight: '800', fontSize: 16 }}>
                        {(acct.fullName || acct.handle || 'E').slice(0, 1).toUpperCase()}
                      </Text>
                    </View>
                  )}

                  <View style={styles.accountMeta}>
                    <View style={styles.nameRow}>
                      <Text style={[styles.accountName, { color: colors.textPrimary }]} numberOfLines={1}>
                        {acct.fullName}
                      </Text>
                      {acct.verified ? <VerifiedBadge size={14} /> : null}
                    </View>
                    <Text style={[styles.accountHandle, { color: colors.textMuted }]} numberOfLines={1}>
                      @{acct.handle}
                    </Text>
                  </View>

                  {switchingAccount && acct.userId !== userId ? (
                    <ActivityIndicator size="small" color={colors.textPrimary} />
                  ) : isCurrentUser ? (
                    <View style={styles.activeCheckCircle}>
                      <Text style={styles.activeCheckText}>✓</Text>
                    </View>
                  ) : (
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        void removeSavedAccount(acct.userId);
                      }}
                      style={[styles.removePill, { backgroundColor: colors.bgElevated }]}
                      hitSlop={6}
                    >
                      <Text style={{ color: colors.textSecondary, fontSize: 11, fontWeight: '700' }}>
                        إزالة
                      </Text>
                    </Pressable>
                  )}
                </Pressable>
              );
            })}

            {/* Section 2: Business Pages */}
            {pages.length > 0 ? (
              <>
                <Text style={[styles.sectionLabel, { color: colors.textSecondary, marginTop: 10 }]}>
                  صفحاتك التجارية ({pages.length})
                </Text>
                {pages.map((pg) => {
                  const isSelectedPage = activeIdentity?.id === pg.id;
                  return (
                    <Pressable
                      key={pg.id}
                      onPress={() => {
                        void Haptics.selectionAsync();
                        switchIdentity(pg.id);
                        closeAccountCenter();
                        showToast(`أنت تتصفح الآن بصفتك: ${pg.name}`);
                      }}
                      style={[
                        styles.accountRow,
                        {
                          backgroundColor: isSelectedPage ? colors.bgElevated : 'transparent',
                          borderColor: isSelectedPage ? colors.borderHairline : colors.borderSubtle,
                        },
                      ]}
                    >
                      {pg.avatarUrl ? (
                        <Image source={{ uri: pg.avatarUrl }} style={styles.pageAvatar} contentFit="cover" />
                      ) : (
                        <View
                          style={[
                            styles.pageAvatar,
                            styles.avatarFallback,
                            { backgroundColor: colors.bgElevated },
                          ]}
                        >
                          <Text style={{ color: colors.textPrimary, fontWeight: '800', fontSize: 15 }}>
                            {pg.name.slice(0, 1)}
                          </Text>
                        </View>
                      )}
                      <View style={styles.accountMeta}>
                        <Text style={[styles.accountName, { color: colors.textPrimary }]} numberOfLines={1}>
                          {pg.name}
                        </Text>
                        <Text style={[styles.accountHandle, { color: colors.textMuted }]} numberOfLines={1}>
                          صفحة أعمال · @{pg.handle}
                        </Text>
                      </View>
                      {isSelectedPage ? (
                        <View style={styles.activeCheckCircle}>
                          <Text style={styles.activeCheckText}>✓</Text>
                        </View>
                      ) : null}
                    </Pressable>
                  );
                })}
              </>
            ) : null}
          </ScrollView>

          {/* Action Buttons: Add Another Account + Create Business Page */}
          <View style={[styles.actionsWrap, { borderTopColor: colors.borderSubtle }]}>
            <Pressable
              onPress={() => void openAddAccount()}
              style={[styles.primaryActionBtn, { backgroundColor: colors.textPrimary }]}
            >
              <UserIcon size={18} color={colors.bgSurface} />
              <Text style={[styles.primaryActionText, { color: colors.bgSurface }]}>
                إضافة حساب إيجي غرام آخر
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                closeAccountCenter();
                onCreatePage();
              }}
              style={[
                styles.secondaryActionBtn,
                { backgroundColor: colors.bgElevated, borderColor: colors.borderSubtle },
              ]}
            >
              <PlusSquareIcon size={17} color={colors.textPrimary} />
              <Text style={[styles.secondaryActionText, { color: colors.textPrimary }]}>
                إنشاء صفحة أعمال جديدة
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.52)',
    justifyContent: 'flex-end',
  },
  scrim: { flex: 1 },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 34,
    gap: 12,
  },
  handleBar: {
    width: 40,
    height: 4.5,
    borderRadius: 99,
    alignSelf: 'center',
    marginBottom: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: { fontSize: 17, fontWeight: '800' },
  subtitle: { fontSize: 12, marginTop: 2 },
  closeCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: { gap: 8, paddingVertical: 4 },
  sectionLabel: { fontSize: 12, fontWeight: '700', marginBottom: 2 },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 11,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  avatar: { width: 44, height: 44, borderRadius: 22 },
  pageAvatar: { width: 44, height: 44, borderRadius: 12 },
  avatarFallback: { alignItems: 'center', justifyContent: 'center' },
  accountMeta: { flex: 1, gap: 2 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  accountName: { fontSize: 14.5, fontWeight: '800' },
  accountHandle: { fontSize: 12.5 },
  activeCheckCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#0EA5E9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeCheckText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  removePill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  actionsWrap: {
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 9,
  },
  primaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 14,
  },
  primaryActionText: { fontSize: 14.5, fontWeight: '800' },
  secondaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  secondaryActionText: { fontSize: 14, fontWeight: '700' },
});
