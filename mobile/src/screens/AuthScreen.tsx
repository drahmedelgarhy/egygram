import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Haptics from 'expo-haptics';
import * as WebBrowser from 'expo-web-browser';
import { BrandLogo } from '../components/BrandLogo';
import { ShieldIcon } from '../components/Icons';
import { useApp } from '../context/AppContext';
import {
  checkHandleAvailable,
  signInWithAppleNative,
  signInWithEmail,
  signUpWithEmail,
} from '../services/egygramApi';

export const AuthScreen: React.FC = () => {
  const { colors, showToast } = useApp();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [handle, setHandle] = useState('');
  const [handleState, setHandleState] = useState<'idle' | 'checking' | 'ok' | 'taken'>('idle');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [appleAvailable, setAppleAvailable] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'ios') {
      void AppleAuthentication.isAvailableAsync().then(setAppleAvailable).catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (mode !== 'signup') return;
    const clean = handle.trim().toLowerCase().replace(/^@/, '');
    if (clean.length < 3) {
      setHandleState('idle');
      return;
    }
    setHandleState('checking');
    const timer = setTimeout(() => {
      void checkHandleAvailable(clean).then((ok) => {
        setHandleState(ok ? 'ok' : 'taken');
      });
    }, 400);
    return () => clearTimeout(timer);
  }, [handle, mode]);

  const onSubmit = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim() || !password) {
      setErrorMsg('يرجى إدخال البريد الإلكتروني وكلمة المرور.');
      return;
    }
    setSubmitting(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      if (mode === 'login') {
        const res = await signInWithEmail(email, password);
        if (res.error) setErrorMsg(res.error);
      } else {
        if (!fullName.trim() || handle.trim().length < 3) {
          setErrorMsg('يرجى إدخال الاسم الكامل ومعرّف @username من 3 أحرف على الأقل.');
          return;
        }
        const res = await signUpWithEmail({
          email,
          password,
          fullName,
          handle,
        });
        if (res.error) {
          setErrorMsg(res.error);
        } else if (res.needsConfirmation) {
          setInfoMsg('تم إنشاء حسابك! افتح بريدك الإلكتروني لتأكيد الحساب ثم سجّل الدخول.');
          setMode('login');
        } else {
          showToast('مرحباً بك في إيجي غرام!');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const onAppleSignIn = async () => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await signInWithAppleNative();
      if (res.error) setErrorMsg(res.error);
    } finally {
      setSubmitting(false);
    }
  };

  const openLegal = (hash: string) => {
    void WebBrowser.openBrowserAsync(`https://egygram.com/#/${hash}`);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgPage }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.brandBlock}>
            <BrandLogo iconSize={44} showWordmark />
            <Text style={[styles.tagline, { color: colors.textSecondary }]}>
              تواصل، شارك الريلز، ابنِ قنواتك وصفحاتك، وأرسل الهدايا ثلاثية الأبعاد
            </Text>
          </View>

          <View
            style={[
              styles.card,
              {
                backgroundColor: colors.bgSurface,
                borderColor: colors.borderHairline,
              },
            ]}
          >
            <View style={[styles.segment, { backgroundColor: colors.bgElevated }]}>
              <Pressable
                onPress={() => {
                  setMode('login');
                  setErrorMsg(null);
                }}
                style={[
                  styles.segBtn,
                  mode === 'login' && { backgroundColor: colors.bgSurface },
                ]}
              >
                <Text
                  style={[
                    styles.segText,
                    { color: mode === 'login' ? colors.textPrimary : colors.textSecondary },
                  ]}
                >
                  تسجيل الدخول
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setMode('signup');
                  setErrorMsg(null);
                }}
                style={[
                  styles.segBtn,
                  mode === 'signup' && { backgroundColor: colors.bgSurface },
                ]}
              >
                <Text
                  style={[
                    styles.segText,
                    { color: mode === 'signup' ? colors.textPrimary : colors.textSecondary },
                  ]}
                >
                  إنشاء حساب جديد
                </Text>
              </Pressable>
            </View>

            {mode === 'signup' ? (
              <>
                <Text style={[styles.label, { color: colors.textSecondary }]}>الاسم الكامل</Text>
                <TextInput
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="مثال: أحمد الجارحي"
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.bgElevated,
                      color: colors.textPrimary,
                      borderColor: colors.borderSubtle,
                    },
                  ]}
                />

                <View style={styles.handleHeader}>
                  <Text style={[styles.label, { color: colors.textSecondary }]}>
                    اسم المستخدم (@handle)
                  </Text>
                  {handleState === 'checking' ? (
                    <Text style={[styles.handleStatus, { color: colors.textMuted }]}>
                      جارٍ الفحص...
                    </Text>
                  ) : handleState === 'ok' ? (
                    <Text style={[styles.handleStatus, { color: colors.accentGreen }]}>
                      متاح
                    </Text>
                  ) : handleState === 'taken' ? (
                    <Text style={[styles.handleStatus, { color: colors.accentRed }]}>
                      محجوز أو غير صالح
                    </Text>
                  ) : null}
                </View>
                <TextInput
                  value={handle}
                  onChangeText={setHandle}
                  autoCapitalize="none"
                  autoCorrect={false}
                  placeholder="ahmed.eg"
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.input,
                    styles.ltrInput,
                    {
                      backgroundColor: colors.bgElevated,
                      color: colors.textPrimary,
                      borderColor: colors.borderSubtle,
                    },
                  ]}
                />
              </>
            ) : null}

            <Text style={[styles.label, { color: colors.textSecondary }]}>البريد الإلكتروني</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="name@example.com"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                styles.ltrInput,
                {
                  backgroundColor: colors.bgElevated,
                  color: colors.textPrimary,
                  borderColor: colors.borderSubtle,
                },
              ]}
            />

            <Text style={[styles.label, { color: colors.textSecondary }]}>كلمة المرور</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="••••••••"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                styles.ltrInput,
                {
                  backgroundColor: colors.bgElevated,
                  color: colors.textPrimary,
                  borderColor: colors.borderSubtle,
                },
              ]}
            />

            {errorMsg ? (
              <View style={[styles.alertBox, { backgroundColor: colors.accentRedSoft }]}>
                <Text style={[styles.alertText, { color: colors.accentRed }]}>{errorMsg}</Text>
              </View>
            ) : null}

            {infoMsg ? (
              <View style={[styles.alertBox, { backgroundColor: colors.accentGreenSoft }]}>
                <Text style={[styles.alertText, { color: colors.accentGreen }]}>{infoMsg}</Text>
              </View>
            ) : null}

            <Pressable
              onPress={() => void onSubmit()}
              disabled={submitting}
              style={[styles.primaryBtn, { backgroundColor: colors.textPrimary }]}
            >
              {submitting ? (
                <ActivityIndicator color={colors.bgSurface} />
              ) : (
                <Text style={[styles.primaryBtnText, { color: colors.bgSurface }]}>
                  {mode === 'login' ? 'دخول إلى إيجي غرام' : 'إنشاء الحساب والبدء'}
                </Text>
              )}
            </Pressable>

            {appleAvailable ? (
              <View style={styles.appleWrap}>
                <View style={styles.dividerRow}>
                  <View style={[styles.dividerLine, { backgroundColor: colors.borderHairline }]} />
                  <Text style={[styles.dividerText, { color: colors.textMuted }]}>أو</Text>
                  <View style={[styles.dividerLine, { backgroundColor: colors.borderHairline }]} />
                </View>

                <AppleAuthentication.AppleAuthenticationButton
                  buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
                  buttonStyle={
                    colors.mode === 'dark'
                      ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
                      : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK
                  }
                  cornerRadius={14}
                  style={styles.appleBtn}
                  onPress={() => void onAppleSignIn()}
                />
              </View>
            ) : null}
          </View>

          <View style={styles.securityNote}>
            <ShieldIcon size={15} color={colors.textMuted} />
            <Text style={[styles.securityText, { color: colors.textMuted }]}>
              جلسات مشفّرة بالكامل عبر Keychain · يمكنك حذف حسابك وبياناتك في أي وقت
            </Text>
          </View>

          <View style={styles.legalRow}>
            <Pressable onPress={() => openLegal('privacy')}>
              <Text style={[styles.legalLink, { color: colors.textSecondary }]}>الخصوصية</Text>
            </Pressable>
            <Text style={{ color: colors.textMuted }}>·</Text>
            <Pressable onPress={() => openLegal('terms')}>
              <Text style={[styles.legalLink, { color: colors.textSecondary }]}>الشروط</Text>
            </Pressable>
            <Text style={{ color: colors.textMuted }}>·</Text>
            <Pressable onPress={() => openLegal('refund-policy')}>
              <Text style={[styles.legalLink, { color: colors.textSecondary }]}>سياسة المشتريات</Text>
            </Pressable>
            <Text style={{ color: colors.textMuted }}>·</Text>
            <Pressable onPress={() => openLegal('contact')}>
              <Text style={[styles.legalLink, { color: colors.textSecondary }]}>الدعم</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 28,
  },
  brandBlock: {
    alignItems: 'center',
    marginBottom: 24,
  },
  tagline: {
    marginTop: 10,
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 300,
  },
  card: {
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 18,
  },
  segment: {
    flexDirection: 'row',
    borderRadius: 14,
    padding: 4,
    marginBottom: 16,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 11,
    alignItems: 'center',
  },
  segText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  handleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  handleStatus: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  label: {
    fontSize: 12.5,
    fontWeight: '600',
    marginBottom: 6,
    marginTop: 8,
  },
  input: {
    borderRadius: 13,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  ltrInput: {
    textAlign: 'left',
  },
  alertBox: {
    borderRadius: 12,
    padding: 11,
    marginTop: 12,
  },
  alertText: {
    fontSize: 12.5,
    fontWeight: '600',
    lineHeight: 18,
  },
  primaryBtn: {
    marginTop: 16,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
  appleWrap: {
    marginTop: 14,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  dividerLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  dividerText: {
    fontSize: 12,
    fontWeight: '600',
  },
  appleBtn: {
    width: '100%',
    height: 48,
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 18,
  },
  securityText: {
    fontSize: 11.5,
    textAlign: 'center',
  },
  legalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
  },
  legalLink: {
    fontSize: 12,
    fontWeight: '600',
  },
});
