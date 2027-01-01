import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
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
import { LinearGradient } from 'expo-linear-gradient';
import {
  ChevronBackIcon,
  CloseIcon,
  EyeIcon,
  GoogleGIcon,
  MailIcon,
  PhoneIcon,
  ShieldIcon,
} from '../components/Icons';
import { useApp } from '../context/AppContext';
import { BRAND_ASSETS } from '../theme/tokens';
import {
  checkHandleAvailable,
  sendEmailOtpNative,
  sendPasswordResetNative,
  sendPhoneOtpNative,
  signInWithAppleNative,
  signInWithEmail,
  signInWithGoogleNative,
  signUpWithEmail,
  verifyEmailOtpNative,
  verifyPhoneOtpNative,
} from '../services/egygramApi';

type AuthStep = 'welcome' | 'email-login' | 'email-signup' | 'phone';
type EmailLoginMethod = 'password' | 'otp';

const COUNTRY_CODES = [
  { code: '+20', label: 'مصر +20' },
  { code: '+966', label: 'السعودية +966' },
  { code: '+971', label: 'الإمارات +971' },
  { code: '+965', label: 'الكويت +965' },
  { code: '+974', label: 'قطر +974' },
  { code: '+962', label: 'الأردن +962' },
  { code: '+212', label: 'المغرب +212' },
  { code: '+1', label: 'US +1' },
];

interface AuthScreenProps {
  mode?: 'primary' | 'add_account';
  prefillEmail?: string;
  onCancel?: () => void;
  onAuthenticated?: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  mode = 'primary',
  prefillEmail = '',
  onCancel,
  onAuthenticated,
}) => {
  const { colors, themeMode, showToast } = useApp();
  const isAddMode = mode === 'add_account';
  const [step, setStep] = useState<AuthStep>(prefillEmail ? 'email-login' : 'welcome');
  const [emailMethod, setEmailMethod] = useState<EmailLoginMethod>('password');

  const [email, setEmail] = useState(prefillEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [emailOtpCode, setEmailOtpCode] = useState('');

  const [fullName, setFullName] = useState('');
  const [handle, setHandle] = useState('');
  const [handleState, setHandleState] = useState<'idle' | 'checking' | 'ok' | 'taken'>('idle');

  const [countryCode, setCountryCode] = useState('+20');
  const [phoneLocal, setPhoneLocal] = useState('');
  const [phoneOtpSent, setPhoneOtpSent] = useState(false);
  const [phoneOtpCode, setPhoneOtpCode] = useState('');

  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<'none' | 'apple' | 'google' | 'submit'>('none');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [appleAvailable, setAppleAvailable] = useState(false);

  const isDark = themeMode === 'dark';
  const wordmarkSource = isDark ? BRAND_ASSETS.wordmarkDark : BRAND_ASSETS.wordmarkLight;

  useEffect(() => {
    if (Platform.OS === 'ios') {
      void AppleAuthentication.isAvailableAsync().then(setAppleAvailable).catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (step !== 'email-signup') return;
    const clean = handle.trim().toLowerCase().replace(/^@/, '');
    if (clean.length < 3) {
      return;
    }
    const timer = setTimeout(() => {
      setHandleState('checking');
      void checkHandleAvailable(clean).then((ok) => {
        setHandleState(ok ? 'ok' : 'taken');
      });
    }, 380);
    return () => clearTimeout(timer);
  }, [handle, step]);

  const goStep = (next: AuthStep) => {
    void Haptics.selectionAsync();
    setErrorMsg(null);
    setInfoMsg(null);
    setStep(next);
  };

  const onAppleSignIn = async () => {
    if (busyAction !== 'none') return;
    setErrorMsg(null);
    setInfoMsg(null);
    setBusyAction('apple');
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const res = await signInWithAppleNative();
      if (res.error) setErrorMsg(res.error);
      else onAuthenticated?.();
    } finally {
      setBusyAction('none');
    }
  };

  const onGoogleSignIn = async () => {
    if (busyAction !== 'none') return;
    setErrorMsg(null);
    setInfoMsg(null);
    setBusyAction('google');
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const res = await signInWithGoogleNative();
      if (res.error) setErrorMsg(res.error);
      else onAuthenticated?.();
    } finally {
      setBusyAction('none');
    }
  };

  const onEmailLogin = async () => {
    if (busyAction !== 'none') return;
    setErrorMsg(null);
    setInfoMsg(null);

    if (emailMethod === 'otp') {
      if (!emailOtpSent) {
        if (!email.trim().includes('@')) {
          setErrorMsg('أدخل بريدك الإلكتروني أولاً.');
          return;
        }
        setBusyAction('submit');
        try {
          const res = await sendEmailOtpNative(email);
          if (res.error) setErrorMsg(res.error);
          else {
            setEmailOtpSent(true);
            setInfoMsg('أرسلنا رمز التحقق إلى بريدك الإلكتروني — أدخله أدناه للدخول فوراً.');
          }
        } finally {
          setBusyAction('none');
        }
        return;
      }

      if (emailOtpCode.trim().length < 6) {
        setErrorMsg('أدخل رمز التحقق المكون من 6 أرقام.');
        return;
      }
      setBusyAction('submit');
      try {
        const res = await verifyEmailOtpNative(email, emailOtpCode);
        if (res.error) setErrorMsg(res.error);
        else onAuthenticated?.();
      } finally {
        setBusyAction('none');
      }
      return;
    }

    if (!email.trim() || !password) {
      setErrorMsg('يرجى إدخال البريد الإلكتروني وكلمة المرور.');
      return;
    }
    setBusyAction('submit');
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const res = await signInWithEmail(email, password);
      if (res.error) setErrorMsg(res.error);
      else onAuthenticated?.();
    } finally {
      setBusyAction('none');
    }
  };

  const onForgotPassword = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setBusyAction('submit');
    try {
      const res = await sendPasswordResetNative(email);
      if (res.error) setErrorMsg(res.error);
      else setInfoMsg('تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني.');
    } finally {
      setBusyAction('none');
    }
  };

  const onEmailSignUp = async () => {
    if (busyAction !== 'none') return;
    setErrorMsg(null);
    setInfoMsg(null);
    if (!fullName.trim() || handle.trim().length < 3 || !email.trim() || password.length < 6) {
      setErrorMsg('أكمل جميع الحقول (كلمة المرور 6 أحرف على الأقل واسم المستخدم 3 أحرف+).');
      return;
    }
    setBusyAction('submit');
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const res = await signUpWithEmail({ email, password, fullName, handle });
      if (res.error) {
        setErrorMsg(res.error);
      } else if (res.needsConfirmation) {
        setInfoMsg('تم إنشاء حسابك! افتح بريدك لتأكيد الحساب ثم سجّل الدخول.');
        setStep('email-login');
      } else {
        showToast(isAddMode ? 'تمت إضافة الحساب الجديد بنجاح!' : 'مرحباً بك في إيجي غرام!');
        onAuthenticated?.();
      }
    } finally {
      setBusyAction('none');
    }
  };

  const fullE164Phone = `${countryCode}${phoneLocal.replace(/^0+/, '').replace(/\D/g, '')}`;

  const onPhoneSubmit = async () => {
    if (busyAction !== 'none') return;
    setErrorMsg(null);
    setInfoMsg(null);
    setBusyAction('submit');
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      if (!phoneOtpSent) {
        const res = await sendPhoneOtpNative(fullE164Phone);
        if (res.error) setErrorMsg(res.error);
        else {
          setPhoneOtpSent(true);
          setInfoMsg(`تم إرسال رمز التحقق عبر رسالة SMS إلى ${fullE164Phone}`);
        }
      } else {
        if (phoneOtpCode.trim().length < 6) {
          setErrorMsg('أدخل رمز التحقق المكون من 6 أرقام.');
          return;
        }
        const res = await verifyPhoneOtpNative(fullE164Phone, phoneOtpCode);
        if (res.error) setErrorMsg(res.error);
        else onAuthenticated?.();
      }
    } finally {
      setBusyAction('none');
    }
  };

  const openLegal = (hash: string) => {
    void WebBrowser.openBrowserAsync(`https://egygram.com/#/${hash}`);
  };

  const inputStyle = (key: string) => [
    styles.input,
    {
      backgroundColor: isDark ? '#141414' : '#F4F5F7',
      color: colors.textPrimary,
      borderColor:
        focusedField === key ? colors.accentBlue : isDark ? '#262626' : '#E5E7EB',
    },
  ];

  const renderFeedback = () => (
    <>
      {errorMsg ? (
        <View style={[styles.feedbackBox, { backgroundColor: colors.accentRedSoft }]}>
          <Text style={[styles.feedbackText, { color: colors.accentRed }]}>{errorMsg}</Text>
        </View>
      ) : null}
      {infoMsg ? (
        <View style={[styles.feedbackBox, { backgroundColor: colors.accentGreenSoft }]}>
          <Text style={[styles.feedbackText, { color: colors.accentGreen }]}>{infoMsg}</Text>
        </View>
      ) : null}
    </>
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgSurface }]}>
      <LinearGradient
        colors={
          isDark
            ? ['#0D1117', '#000000', '#000000']
            : ['#F4F6FA', '#FFFFFF', '#FFFFFF']
        }
        locations={[0, 0.38, 1]}
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        {isAddMode ? (
          <View
            style={{
              height: 52,
              paddingHorizontal: 16,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottomWidth: StyleSheet.hairlineWidth,
              borderBottomColor: colors.borderSubtle,
            }}
          >
            <Pressable
              onPress={onCancel}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6 }}
              hitSlop={10}
            >
              <CloseIcon size={20} color={colors.textPrimary} />
              <Text style={{ color: colors.textPrimary, fontSize: 14.5, fontWeight: '700' }}>
                إلغاء
              </Text>
            </Pressable>
            <Text style={{ color: colors.textPrimary, fontSize: 15, fontWeight: '800' }}>
              إضافة حساب إيجي غرام آخر
            </Text>
            <View style={{ width: 52 }} />
          </View>
        ) : null}

        {step === 'welcome' ? (
          <ScrollView
            contentContainerStyle={styles.welcomeScroll}
            showsVerticalScrollIndicator={false}
          >
            {/* Hero Brand Stage */}
            <View style={styles.heroCenter}>
              <View
                style={[
                  styles.prismGlow,
                  {
                    backgroundColor: isDark ? '#0B0F19' : '#FFFFFF',
                    borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(11,34,78,0.1)',
                  },
                ]}
              >
                <Image
                  source={BRAND_ASSETS.pyramidIcon}
                  style={styles.heroIcon}
                  resizeMode="cover"
                />
              </View>

              <Image
                source={wordmarkSource}
                style={[styles.heroWordmark, isDark && { opacity: 0.94 }]}
                resizeMode="contain"
              />

              <Text style={[styles.heroHeadline, { color: colors.textPrimary }]}>
                عالمك الاجتماعي في مكان واحد
              </Text>
              <Text style={[styles.heroSub, { color: colors.textSecondary }]}>
                كليبس 9:16، قنوات ومجموعات فورية، رادار القريبين، وهدايا ثلاثية الأبعاد.
              </Text>

              <View style={styles.featurePills}>
                {['كليبس 9:16', 'قنوات ومحادثات', 'هدايا 3D'].map((tag) => (
                  <View
                    key={tag}
                    style={[
                      styles.featurePill,
                      {
                        backgroundColor: isDark ? '#141414' : '#F3F4F6',
                        borderColor: colors.borderSubtle,
                      },
                    ]}
                  >
                    <Text style={[styles.featurePillText, { color: colors.textSecondary }]}>
                      {tag}
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Primary Instant Social Auth Stack */}
            <View style={styles.authStack}>
              {renderFeedback()}

              {appleAvailable ? (
                <View style={styles.appleContainer}>
                  <AppleAuthentication.AppleAuthenticationButton
                    buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
                    buttonStyle={
                      isDark
                        ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
                        : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK
                    }
                    cornerRadius={27}
                    style={styles.applePill}
                    onPress={() => void onAppleSignIn()}
                  />
                  {busyAction === 'apple' ? (
                    <View style={styles.appleBusyOverlay}>
                      <ActivityIndicator color={isDark ? '#000000' : '#FFFFFF'} />
                    </View>
                  ) : null}
                </View>
              ) : null}

              <Pressable
                onPress={() => void onGoogleSignIn()}
                disabled={busyAction !== 'none'}
                style={({ pressed }) => [
                  styles.socialPill,
                  {
                    backgroundColor: isDark ? '#141414' : '#FFFFFF',
                    borderColor: isDark ? '#2C2C2E' : '#DADCE0',
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                {busyAction === 'google' ? (
                  <ActivityIndicator color={colors.textPrimary} />
                ) : (
                  <>
                    <GoogleGIcon size={20} />
                    <Text style={[styles.socialPillText, { color: colors.textPrimary }]}>
                      المتابعة باستخدام Google
                    </Text>
                  </>
                )}
              </Pressable>

              <Pressable
                onPress={() => goStep('phone')}
                disabled={busyAction !== 'none'}
                style={({ pressed }) => [
                  styles.socialPill,
                  {
                    backgroundColor: isDark ? '#141414' : '#F4F5F7',
                    borderColor: isDark ? '#262626' : '#E5E7EB',
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <PhoneIcon size={19} color={colors.textPrimary} />
                <Text style={[styles.socialPillText, { color: colors.textPrimary }]}>
                  المتابعة برقم الهاتف
                </Text>
              </Pressable>

              <View style={styles.dividerRow}>
                <View style={[styles.dividerLine, { backgroundColor: colors.borderSubtle }]} />
                <Text style={[styles.dividerText, { color: colors.textMuted }]}>
                  أو عبر البريد الإلكتروني
                </Text>
                <View style={[styles.dividerLine, { backgroundColor: colors.borderSubtle }]} />
              </View>

              <View style={styles.dualRow}>
                <Pressable
                  onPress={() => goStep('email-login')}
                  style={({ pressed }) => [
                    styles.dualBtn,
                    {
                      backgroundColor: colors.textPrimary,
                      opacity: pressed ? 0.88 : 1,
                    },
                  ]}
                >
                  <MailIcon size={17} color={colors.bgSurface} />
                  <Text style={[styles.dualBtnText, { color: colors.bgSurface }]}>
                    تسجيل الدخول
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => goStep('email-signup')}
                  style={({ pressed }) => [
                    styles.dualBtn,
                    {
                      backgroundColor: 'transparent',
                      borderWidth: 1.2,
                      borderColor: colors.borderHairline,
                      opacity: pressed ? 0.82 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.dualBtnText, { color: colors.textPrimary }]}>
                    إنشاء حساب جديد
                  </Text>
                </Pressable>
              </View>
            </View>

            {/* Footer Legal */}
            <View style={styles.footerBlock}>
              <View style={styles.securityNote}>
                <ShieldIcon size={14} color={colors.textMuted} />
                <Text style={[styles.securityText, { color: colors.textMuted }]}>
                  حماية مشفّرة عبر Keychain وتحكم كامل ببياناتك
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
                  <Text style={[styles.legalLink, { color: colors.textSecondary }]}>المشتريات</Text>
                </Pressable>
                <Text style={{ color: colors.textMuted }}>·</Text>
                <Pressable onPress={() => openLegal('contact')}>
                  <Text style={[styles.legalLink, { color: colors.textSecondary }]}>الدعم</Text>
                </Pressable>
              </View>
            </View>
          </ScrollView>
        ) : (
          <ScrollView
            contentContainerStyle={styles.subScroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Clean Native Back Header */}
            <Pressable
              onPress={() => goStep('welcome')}
              style={styles.backBar}
              hitSlop={10}
            >
              <ChevronBackIcon size={22} color={colors.textPrimary} />
              <Text style={[styles.backText, { color: colors.textPrimary }]}>رجوع</Text>
            </Pressable>

            {step === 'email-login' ? (
              <View style={styles.formWrap}>
                <Text style={[styles.formTitle, { color: colors.textPrimary }]}>
                  تسجيل الدخول
                </Text>
                <Text style={[styles.formSub, { color: colors.textSecondary }]}>
                  سجّل دخولك بكلمة المرور أو برمز تحقق فوري على بريدك الإلكتروني.
                </Text>

                <View style={[styles.methodSwitch, { backgroundColor: colors.bgElevated }]}>
                  <Pressable
                    onPress={() => {
                      setEmailMethod('password');
                      setErrorMsg(null);
                    }}
                    style={[
                      styles.methodBtn,
                      emailMethod === 'password' && { backgroundColor: colors.bgSurface },
                    ]}
                  >
                    <Text
                      style={[
                        styles.methodText,
                        {
                          color:
                            emailMethod === 'password' ? colors.textPrimary : colors.textSecondary,
                        },
                      ]}
                    >
                      كلمة المرور
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      setEmailMethod('otp');
                      setErrorMsg(null);
                    }}
                    style={[
                      styles.methodBtn,
                      emailMethod === 'otp' && { backgroundColor: colors.bgSurface },
                    ]}
                  >
                    <Text
                      style={[
                        styles.methodText,
                        {
                          color: emailMethod === 'otp' ? colors.textPrimary : colors.textSecondary,
                        },
                      ]}
                    >
                      رمز سريع على البريد (OTP)
                    </Text>
                  </Pressable>
                </View>

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                  البريد الإلكتروني
                </Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  placeholder="name@example.com"
                  placeholderTextColor={colors.textMuted}
                  onFocus={() => setFocusedField('email')}
                  onBlur={() => setFocusedField(null)}
                  style={[...inputStyle('email'), styles.ltrInput]}
                />

                {emailMethod === 'password' ? (
                  <>
                    <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                      كلمة المرور
                    </Text>
                    <View style={styles.passwordBox}>
                      <TextInput
                        value={password}
                        onChangeText={setPassword}
                        secureTextEntry={!showPassword}
                        placeholder="••••••••"
                        placeholderTextColor={colors.textMuted}
                        onFocus={() => setFocusedField('password')}
                        onBlur={() => setFocusedField(null)}
                        style={[...inputStyle('password'), styles.ltrInput, styles.passwordInput]}
                      />
                      <Pressable
                        onPress={() => setShowPassword((v) => !v)}
                        style={styles.eyeBtn}
                        hitSlop={10}
                      >
                        <EyeIcon size={20} color={colors.textMuted} off={showPassword} />
                      </Pressable>
                    </View>
                    <Pressable onPress={() => void onForgotPassword()} style={styles.forgotLink}>
                      <Text style={[styles.forgotText, { color: colors.accentBlue }]}>
                        نسيت كلمة المرور؟
                      </Text>
                    </Pressable>
                  </>
                ) : emailOtpSent ? (
                  <>
                    <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                      رمز التحقق (6 أرقام)
                    </Text>
                    <TextInput
                      value={emailOtpCode}
                      onChangeText={setEmailOtpCode}
                      keyboardType="number-pad"
                      maxLength={8}
                      placeholder="123456"
                      placeholderTextColor={colors.textMuted}
                      onFocus={() => setFocusedField('emailOtp')}
                      onBlur={() => setFocusedField(null)}
                      style={[...inputStyle('emailOtp'), styles.otpInput]}
                    />
                  </>
                ) : null}

                {renderFeedback()}

                <Pressable
                  onPress={() => void onEmailLogin()}
                  disabled={busyAction !== 'none'}
                  style={[styles.primaryPill, { backgroundColor: colors.textPrimary }]}
                >
                  {busyAction === 'submit' ? (
                    <ActivityIndicator color={colors.bgSurface} />
                  ) : (
                    <Text style={[styles.primaryPillText, { color: colors.bgSurface }]}>
                      {emailMethod === 'otp'
                        ? emailOtpSent
                          ? 'تأكيد الرمز والدخول'
                          : 'إرسال رمز التحقق على البريد'
                        : 'تسجيل الدخول'}
                    </Text>
                  )}
                </Pressable>
              </View>
            ) : null}

            {step === 'email-signup' ? (
              <View style={styles.formWrap}>
                <Text style={[styles.formTitle, { color: colors.textPrimary }]}>
                  إنشاء حساب جديد
                </Text>
                <Text style={[styles.formSub, { color: colors.textSecondary }]}>
                  اختر اسمك ومعرّفك الفريد على إيجي غرام في ثوانٍ.
                </Text>

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>الاسم الكامل</Text>
                <TextInput
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="مثال: أحمد الجارحي"
                  placeholderTextColor={colors.textMuted}
                  onFocus={() => setFocusedField('fullName')}
                  onBlur={() => setFocusedField(null)}
                  style={inputStyle('fullName')}
                />

                <View style={styles.handleLabelRow}>
                  <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                    اسم المستخدم (@username)
                  </Text>
                  {handle.trim().length >= 3 && handleState === 'checking' ? (
                    <Text style={[styles.handleBadge, { color: colors.textMuted }]}>
                      جارٍ الفحص...
                    </Text>
                  ) : handle.trim().length >= 3 && handleState === 'ok' ? (
                    <Text style={[styles.handleBadge, { color: colors.accentGreen }]}>متاح ✓</Text>
                  ) : handle.trim().length >= 3 && handleState === 'taken' ? (
                    <Text style={[styles.handleBadge, { color: colors.accentRed }]}>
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
                  onFocus={() => setFocusedField('handle')}
                  onBlur={() => setFocusedField(null)}
                  style={[...inputStyle('handle'), styles.ltrInput]}
                />

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                  البريد الإلكتروني
                </Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  placeholder="name@example.com"
                  placeholderTextColor={colors.textMuted}
                  onFocus={() => setFocusedField('signupEmail')}
                  onBlur={() => setFocusedField(null)}
                  style={[...inputStyle('signupEmail'), styles.ltrInput]}
                />

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>كلمة المرور</Text>
                <View style={styles.passwordBox}>
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    placeholder="6 أحرف على الأقل"
                    placeholderTextColor={colors.textMuted}
                    onFocus={() => setFocusedField('signupPass')}
                    onBlur={() => setFocusedField(null)}
                    style={[...inputStyle('signupPass'), styles.ltrInput, styles.passwordInput]}
                  />
                  <Pressable
                    onPress={() => setShowPassword((v) => !v)}
                    style={styles.eyeBtn}
                    hitSlop={10}
                  >
                    <EyeIcon size={20} color={colors.textMuted} off={showPassword} />
                  </Pressable>
                </View>

                {renderFeedback()}

                <Pressable
                  onPress={() => void onEmailSignUp()}
                  disabled={busyAction !== 'none'}
                  style={[styles.primaryPill, { backgroundColor: colors.textPrimary }]}
                >
                  {busyAction === 'submit' ? (
                    <ActivityIndicator color={colors.bgSurface} />
                  ) : (
                    <Text style={[styles.primaryPillText, { color: colors.bgSurface }]}>
                      إنشاء الحساب والبدء
                    </Text>
                  )}
                </Pressable>
              </View>
            ) : null}

            {step === 'phone' ? (
              <View style={styles.formWrap}>
                <Text style={[styles.formTitle, { color: colors.textPrimary }]}>
                  المتابعة برقم الهاتف
                </Text>
                <Text style={[styles.formSub, { color: colors.textSecondary }]}>
                  سنرسل لك رسالة SMS تحتوي على رمز تحقق مكوّن من 6 أرقام.
                </Text>

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>رمز الدولة</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.countryRow}
                >
                  {COUNTRY_CODES.map((c) => {
                    const active = countryCode === c.code;
                    return (
                      <Pressable
                        key={c.code}
                        onPress={() => setCountryCode(c.code)}
                        style={[
                          styles.countryChip,
                          {
                            backgroundColor: active ? colors.textPrimary : colors.bgElevated,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.countryText,
                            { color: active ? colors.bgSurface : colors.textPrimary },
                          ]}
                        >
                          {c.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>رقم الهاتف</Text>
                <View style={styles.phoneInputRow}>
                  <View
                    style={[
                      styles.codeBox,
                      {
                        backgroundColor: isDark ? '#141414' : '#F4F5F7',
                        borderColor: isDark ? '#262626' : '#E5E7EB',
                      },
                    ]}
                  >
                    <Text style={[styles.codeText, { color: colors.textPrimary }]}>
                      {countryCode}
                    </Text>
                  </View>
                  <TextInput
                    value={phoneLocal}
                    onChangeText={setPhoneLocal}
                    keyboardType="phone-pad"
                    placeholder="10xxxxxxxx"
                    placeholderTextColor={colors.textMuted}
                    onFocus={() => setFocusedField('phone')}
                    onBlur={() => setFocusedField(null)}
                    style={[...inputStyle('phone'), styles.ltrInput, { flex: 1 }]}
                  />
                </View>

                {phoneOtpSent ? (
                  <>
                    <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                      رمز التحقق (SMS OTP)
                    </Text>
                    <TextInput
                      value={phoneOtpCode}
                      onChangeText={setPhoneOtpCode}
                      keyboardType="number-pad"
                      maxLength={6}
                      placeholder="123456"
                      placeholderTextColor={colors.textMuted}
                      onFocus={() => setFocusedField('phoneOtp')}
                      onBlur={() => setFocusedField(null)}
                      style={[...inputStyle('phoneOtp'), styles.otpInput]}
                    />
                  </>
                ) : null}

                {renderFeedback()}

                <Pressable
                  onPress={() => void onPhoneSubmit()}
                  disabled={busyAction !== 'none'}
                  style={[styles.primaryPill, { backgroundColor: colors.textPrimary }]}
                >
                  {busyAction === 'submit' ? (
                    <ActivityIndicator color={colors.bgSurface} />
                  ) : (
                    <Text style={[styles.primaryPillText, { color: colors.bgSurface }]}>
                      {phoneOtpSent ? 'تأكيد الرمز والدخول' : 'إرسال رمز التحقق SMS'}
                    </Text>
                  )}
                </Pressable>
              </View>
            ) : null}
          </ScrollView>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  welcomeScroll: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 34,
    paddingBottom: 20,
  },
  heroCenter: {
    alignItems: 'center',
    paddingTop: 18,
  },
  prismGlow: {
    width: 82,
    height: 82,
    borderRadius: 24,
    borderWidth: 1,
    padding: 3,
    overflow: 'hidden',
    shadowColor: '#0B224E',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 20,
    elevation: 8,
  },
  heroIcon: {
    width: '100%',
    height: '100%',
    borderRadius: 20,
  },
  heroWordmark: {
    width: 158,
    height: 40,
    marginTop: 14,
  },
  heroHeadline: {
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 14,
    letterSpacing: -0.3,
  },
  heroSub: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 21,
    marginTop: 8,
    maxWidth: 310,
  },
  featurePills: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  featurePill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  featurePillText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  authStack: {
    gap: 11,
    marginTop: 28,
    marginBottom: 18,
  },
  appleContainer: {
    position: 'relative',
    width: '100%',
    height: 54,
  },
  applePill: {
    width: '100%',
    height: 54,
  },
  appleBusyOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 27,
    backgroundColor: 'rgba(0,0,0,0.28)',
  },
  socialPill: {
    height: 54,
    borderRadius: 27,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 20,
  },
  socialPillText: {
    fontSize: 15.5,
    fontWeight: '700',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 6,
  },
  dividerLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  dividerText: {
    fontSize: 12,
    fontWeight: '600',
  },
  dualRow: {
    flexDirection: 'row',
    gap: 10,
  },
  dualBtn: {
    flex: 1,
    height: 52,
    borderRadius: 26,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  dualBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  footerBlock: {
    alignItems: 'center',
    gap: 10,
    paddingTop: 6,
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  securityText: {
    fontSize: 11.5,
  },
  legalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  legalLink: {
    fontSize: 12,
    fontWeight: '600',
  },
  subScroll: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 32,
  },
  backBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    paddingVertical: 8,
    marginBottom: 14,
  },
  backText: {
    fontSize: 15.5,
    fontWeight: '700',
  },
  formWrap: {
    gap: 6,
  },
  formTitle: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  formSub: {
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 14,
  },
  methodSwitch: {
    flexDirection: 'row',
    borderRadius: 14,
    padding: 4,
    marginBottom: 10,
  },
  methodBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 11,
    alignItems: 'center',
  },
  methodText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 8,
    marginBottom: 4,
  },
  handleLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  handleBadge: {
    fontSize: 12,
    fontWeight: '700',
  },
  input: {
    height: 54,
    borderRadius: 16,
    borderWidth: 1.2,
    paddingHorizontal: 16,
    fontSize: 15.5,
  },
  ltrInput: {
    textAlign: 'left',
  },
  passwordBox: {
    position: 'relative',
    justifyContent: 'center',
  },
  passwordInput: {
    paddingEnd: 46,
  },
  eyeBtn: {
    position: 'absolute',
    end: 14,
  },
  forgotLink: {
    alignSelf: 'flex-start',
    paddingVertical: 6,
  },
  forgotText: {
    fontSize: 13,
    fontWeight: '700',
  },
  otpInput: {
    textAlign: 'center',
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 8,
  },
  countryRow: {
    gap: 8,
    paddingVertical: 4,
  },
  countryChip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
  },
  countryText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  phoneInputRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  codeBox: {
    height: 54,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeText: {
    fontSize: 15,
    fontWeight: '700',
  },
  feedbackBox: {
    borderRadius: 14,
    padding: 12,
    marginTop: 10,
  },
  feedbackText: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 19,
  },
  primaryPill: {
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
  },
  primaryPillText: {
    fontSize: 15.5,
    fontWeight: '700',
  },
});
