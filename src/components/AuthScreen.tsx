import React, { useEffect, useMemo, useState } from 'react';
import { AUTHORITATIVE_SITELINKS } from '../lib/seo';
import { EgygramLockup } from './BrandLogo';
import type { LegalPageRoute } from './LegalPagesView';
import {
  CheckCircleIcon,
  ChevronRightIcon,
  EyeIcon,
  GoogleIcon,
  LockIcon,
  PhoneIcon,
  ShieldCheckIcon,
  StarIcon,
} from './Icons';

interface AuthScreenProps {
  theme: 'light' | 'dark';
  existingHandles: string[];
  isCloudEnabled?: boolean;
  isFirebaseEnabled?: boolean;
  isDemoMode?: boolean;
  onOpenLegalPage?: (page: LegalPageRoute) => void;
  onCheckHandleRemote?: (handle: string) => Promise<boolean | null>;
  onLoginCloud?: (email: string, password: string) => Promise<{ error?: string }>;
  onLoginGoogle?: () => Promise<{ error?: string }>;
  onSendPhoneOtp?: (phone: string, recaptchaContainerId: string) => Promise<{ error?: string }>;
  onConfirmPhoneOtp?: (code: string, fullName?: string) => Promise<{ error?: string }>;
  onRegisterCloud?: (payload: {
    name: string;
    handle: string;
    email: string;
    password: string;
    bio: string;
    goal: string;
  }) => Promise<{ error?: string; needsEmailConfirmation?: boolean }>;
  onForgotCloud?: (email: string) => Promise<{ error?: string }>;
  onConfirmOtpCloud?: (email: string, code: string, newPassword: string) => Promise<{ error?: string }>;
  onLoginExisting: (handleOrEmail: string) => void;
  onRegisterUser: (payload: { name: string; handle: string; bio: string; goal: string }) => void;
  onCancelPreview?: () => void;
  onNavigatePath?: (path: string) => void;
}

type AuthSubView = 'login' | 'signup' | 'forgot' | 'otp' | 'phone';

export const AuthScreen: React.FC<AuthScreenProps> = ({
  theme,
  existingHandles,
  isCloudEnabled = false,
  isFirebaseEnabled = false,
  isDemoMode = false,
  onOpenLegalPage,
  onCheckHandleRemote,
  onLoginCloud,
  onLoginGoogle,
  onSendPhoneOtp,
  onConfirmPhoneOtp,
  onRegisterCloud,
  onForgotCloud,
  onConfirmOtpCloud,
  onLoginExisting,
  onRegisterUser,
  onCancelPreview,
  onNavigatePath,
}) => {
  const [subView, setSubView] = useState<AuthSubView>('login');

  // Login form state
  const [loginIdentifier, setLoginIdentifier] = useState(() =>
    isCloudEnabled ? '' : 'ahmed.elmasry'
  );
  const [loginPassword, setLoginPassword] = useState(() =>
    isCloudEnabled ? '' : '••••••••••••'
  );
  const [showLoginPass, setShowLoginPass] = useState(false);

  // Signup form state
  const [fullName, setFullName] = useState('');
  const [handleDraft, setHandleDraft] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [showSignupPass, setShowSignupPass] = useState(false);
  const [userGoal, setUserGoal] = useState('إنشاء محتوى وبناء جمهور والهدايا');

  // Recovery / OTP state
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [authNotice, setAuthNotice] = useState('');
  const [authError, setAuthError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Firebase Phone Auth state
  const [phoneInput, setPhoneInput] = useState('+20');
  const [phoneDisplayName, setPhoneDisplayName] = useState('');
  const [phoneOtpCode, setPhoneOtpCode] = useState('');
  const [phoneOtpSent, setPhoneOtpSent] = useState(false);
  const [remoteHandleState, setRemoteHandleState] = useState<{
    handle: string;
    status: 'idle' | 'checking' | 'available' | 'taken';
  }>({ handle: '', status: 'idle' });

  const normalizedHandle = handleDraft.trim().toLowerCase().replace(/^@/, '');

  useEffect(() => {
    if (!isCloudEnabled || !onCheckHandleRemote) return;
    if (!/^[a-z0-9._]{3,24}$/.test(normalizedHandle)) return;

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setRemoteHandleState({ handle: normalizedHandle, status: 'checking' });
      const available = await onCheckHandleRemote(normalizedHandle);
      if (cancelled) return;
      if (available === true) {
        setRemoteHandleState({ handle: normalizedHandle, status: 'available' });
      } else if (available === false) {
        setRemoteHandleState({ handle: normalizedHandle, status: 'taken' });
      } else {
        setRemoteHandleState({ handle: normalizedHandle, status: 'idle' });
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isCloudEnabled, onCheckHandleRemote, normalizedHandle]);

  const handleStatus = useMemo(() => {
    if (!normalizedHandle) return { valid: false, message: '' };
    if (!/^[a-z0-9._]{3,24}$/.test(normalizedHandle)) {
      return {
        valid: false,
        message: 'استخدم 3 إلى 24 حرفاً إنجليزياً أو أرقاماً أو (. / _) بدون مسافات.',
      };
    }

    if (isCloudEnabled) {
      if (remoteHandleState.handle === normalizedHandle) {
        if (remoteHandleState.status === 'checking') {
          return { valid: false, message: 'جاري التحقق من توفر المعرّف على السيرفر...' };
        }
        if (remoteHandleState.status === 'taken') {
          return {
            valid: false,
            message: `المعرّف @${normalizedHandle} محجوز مسبقاً، جرّب إضافة رقم أو اسم فريد.`,
          };
        }
        if (remoteHandleState.status === 'available') {
          return {
            valid: true,
            message: `المعرّف @${normalizedHandle} متاح للحجز الآن`,
          };
        }
      }
      return {
        valid: true,
        message: `صيغة المعرّف @${normalizedHandle} صالحة`,
      };
    }

    if (existingHandles.map((h) => h.toLowerCase()).includes(normalizedHandle)) {
      return {
        valid: false,
        message: `المعرّف @${normalizedHandle} محجوز مسبقاً، جرّب إضافة رقم أو اسم فريد.`,
      };
    }
    return {
      valid: true,
      message: `المعرّف @${normalizedHandle} متاح للحجز الآن`,
    };
  }, [normalizedHandle, existingHandles, isCloudEnabled, remoteHandleState]);

  const passwordStrength = useMemo(() => {
    if (!signupPassword) return { score: 0, label: '', color: 'var(--border-hairline)' };
    let pts = 0;
    if (signupPassword.length >= 6) pts += 1;
    if (signupPassword.length >= 10) pts += 1;
    if (/[A-Z]/.test(signupPassword) || /[0-9]/.test(signupPassword)) pts += 1;
    if (/[^a-zA-Z0-9]/.test(signupPassword)) pts += 1;
    if (pts <= 1) return { score: 1, label: 'ضعيفة', color: 'var(--accent-red)' };
    if (pts === 2 || pts === 3) return { score: 2, label: 'متوسطة', color: 'var(--accent-gold)' };
    return { score: 3, label: 'قوية جداً', color: 'var(--accent-green)' };
  }, [signupPassword]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginIdentifier.trim()) return;
    setAuthError('');
    setAuthNotice('');

    if (isCloudEnabled && onLoginCloud) {
      setIsSubmitting(true);
      const res = await onLoginCloud(loginIdentifier.trim(), loginPassword);
      setIsSubmitting(false);
      if (res.error) {
        setAuthError(res.error);
      }
      return;
    }

    onLoginExisting(loginIdentifier.trim());
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthNotice('');

    if (!fullName.trim() || !handleStatus.valid || signupPassword.length < 6) {
      setAuthError('يرجى التأكد من الاسم، وتوفّر @username صالح، وكلمة مرور من 6 أحرف على الأقل.');
      return;
    }

    if (isCloudEnabled && onRegisterCloud) {
      if (!signupEmail.trim().includes('@')) {
        setAuthError('يرجى إدخال بريد إلكتروني صحيح.');
        return;
      }
      setIsSubmitting(true);
      const res = await onRegisterCloud({
        name: fullName.trim(),
        handle: normalizedHandle,
        email: signupEmail.trim(),
        password: signupPassword,
        bio: `عضو جديد على منصة Egygram · ${userGoal}`,
        goal: userGoal,
      });
      setIsSubmitting(false);
      if (res.error) {
        setAuthError(res.error);
        return;
      }
      if (res.needsEmailConfirmation) {
        setAuthNotice('تم إنشاء الحساب ومنحك +50 ★! يرجى فتح بريدك الإلكتروني وتأكيد الرابط ثم تسجيل الدخول.');
        setSubView('login');
        setLoginIdentifier(signupEmail.trim());
      }
      return;
    }

    onRegisterUser({
      name: fullName.trim(),
      handle: normalizedHandle,
      bio: `عضو جديد على منصة Egygram · ${userGoal}`,
      goal: userGoal,
    });
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recoveryEmail.trim()) return;
    setAuthError('');
    setAuthNotice('');

    if (isCloudEnabled && onForgotCloud) {
      setIsSubmitting(true);
      const res = await onForgotCloud(recoveryEmail.trim());
      setIsSubmitting(false);
      if (res.error) {
        setAuthError(res.error);
        return;
      }
      setAuthNotice('تم إرسال رابط ورمز استعادة كلمة المرور إلى بريدك الإلكتروني.');
      setSubView('otp');
      return;
    }

    setAuthNotice('تم إرسال رمز تحقق تجريبي مكون من 6 أرقام (استخدم: 123456 للمعاينة).');
    setSubView('otp');
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthNotice('');

    if (otpCode.trim().length < 6 || newPassword.trim().length < 6) {
      setAuthError('أدخل رمز التحقق المكون من 6 أرقام وكلمة مرور جديدة من 6 أحرف على الأقل.');
      return;
    }

    if (isCloudEnabled && onConfirmOtpCloud) {
      setIsSubmitting(true);
      const res = await onConfirmOtpCloud(recoveryEmail.trim(), otpCode.trim(), newPassword);
      setIsSubmitting(false);
      if (res.error) {
        setAuthError(res.error);
        return;
      }
      setAuthNotice('تم تحديث كلمة المرور بنجاح! يمكنك تسجيل الدخول الآن.');
      setSubView('login');
      return;
    }

    setAuthNotice('تم تحديث كلمة المرور بنجاح! يمكنك تسجيل الدخول الآن.');
    setSubView('login');
  };

  return (
    <div className="auth-stage">
      {/* Compact top bar on Auth Screen */}
      {onCancelPreview && (
        <div className="auth-topbar">
          <button className="btn-secondary" style={{ fontSize: 13 }} onClick={onCancelPreview}>
            <ChevronRightIcon size={16} />
            <span>العودة للمنصة كزائر مسجّل</span>
          </button>
        </div>
      )}

      <div className="auth-layout-grid">
        {/* Brand Identity & Platform Value Side Card */}
        <section className="auth-hero-panel">
          <div style={{ marginBottom: 20 }}>
            <EgygramLockup size="lg" theme={theme} showArabicTag />
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 700, lineHeight: 1.35, margin: '0 0 10px' }}>
            منصة التواصل المتكاملة: صفحتك، قنواتك، ومجتمعاتك في مكان واحد
          </h1>
          <p style={{ fontSize: 15, lineHeight: 1.55, color: 'var(--text-secondary)', margin: '0 0 18px' }}>
            اجمع بين بساطة التصفح اليومي ووضوح الخط في المنشورات، وأطلق صفحات أعمال ومجموعات نقاش وقنوات بث حصرية ومقاطع كليبس (Clips) سريعة.
          </p>

          <div className="auth-value-list">
            <div className="auth-value-item">
              <ShieldCheckIcon size={18} />
              <div>
                <strong>بيئة موثّقة بحسابات حقيقية:</strong>
                <span> التحقق الذكي من الحسابات وتأمين تجربة تواصل موثوقة وعالية الجودة.</span>
              </div>
            </div>
            <div className="auth-value-item">
              <StarIcon size={18} />
              <div>
                <strong>+50 نجمة هدية ترحيبية:</strong>
                <span> تُضاف تلقائياً لمحفظتك فور تسجيل حساب جديد وحجز معرّفك.</span>
              </div>
            </div>
            <div className="auth-value-item">
              <LockIcon size={18} />
              <div>
                <strong>حساب واحد لكل صفحاتك:</strong>
                <span> أنشئ صفحات رسمية وتبدّل بينها وبين حسابك الشخصي بضغطة واحدة.</span>
              </div>
            </div>
          </div>
        </section>

        {/* Auth Form Card */}
        <section className="auth-card">
          {/* Login / Signup Switcher */}
          {(subView === 'login' || subView === 'signup') && (
            <div className="auth-tabs" role="tablist">
              <button
                role="tab"
                aria-selected={subView === 'login'}
                className={`auth-tab-btn ${subView === 'login' ? 'is-active' : ''}`}
                onClick={() => {
                  setAuthNotice('');
                  setAuthError('');
                  setSubView('login');
                }}
              >
                تسجيل الدخول
              </button>
              <button
                role="tab"
                aria-selected={subView === 'signup'}
                className={`auth-tab-btn ${subView === 'signup' ? 'is-active' : ''}`}
                onClick={() => {
                  setAuthNotice('');
                  setAuthError('');
                  setSubView('signup');
                }}
              >
                حساب جديد وحجز <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>@username</span>
              </button>
            </div>
          )}

          {authError && (
            <div
              style={{
                background: 'rgba(237, 73, 86, 0.1)',
                color: 'var(--accent-red)',
                borderRadius: 10,
                padding: '10px 12px',
                fontSize: 13,
                fontWeight: 600,
                marginBottom: 14,
              }}
            >
              {authError}
            </div>
          )}

          {authNotice && (
            <div
              style={{
                background: 'var(--accent-blue-soft)',
                color: 'var(--accent-blue)',
                borderRadius: 10,
                padding: '10px 12px',
                fontSize: 13,
                fontWeight: 600,
                marginBottom: 14,
              }}
            >
              {authNotice}
            </div>
          )}

          {subView === 'login' && (
            <form onSubmit={handleLoginSubmit}>
              <div className="form-field">
                <label>{isCloudEnabled ? 'البريد الإلكتروني' : 'البريد الإلكتروني أو اسم المستخدم'}</label>
                <input
                  type={isCloudEnabled ? 'email' : 'text'}
                  className="form-input"
                  dir="ltr"
                  placeholder={isCloudEnabled ? 'name@example.com' : 'ahmed.elmasry'}
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  required
                />
              </div>

              <div className="form-field">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label>كلمة المرور</label>
                  <button
                    type="button"
                    style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent-blue)' }}
                    onClick={() => {
                      setAuthNotice('');
                      setAuthError('');
                      setSubView('forgot');
                    }}
                  >
                    نسيت كلمة المرور؟
                  </button>
                </div>
                <div dir="ltr" style={{ position: 'relative' }}>
                  <input
                    type={showLoginPass ? 'text' : 'password'}
                    className="form-input"
                    placeholder={isCloudEnabled ? '••••••••' : undefined}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                    style={{ paddingRight: 68 }}
                  />
                  <button
                    type="button"
                    dir="rtl"
                    onClick={() => setShowLoginPass((v) => !v)}
                    style={{
                      position: 'absolute',
                      right: 10,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      fontSize: 12,
                      fontWeight: 600,
                      color: 'var(--text-secondary)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    <EyeIcon size={14} />
                    <span>{showLoginPass ? 'إخفاء' : 'إظهار'}</span>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="btn-primary"
                style={{ width: '100%', padding: '11px 16px' }}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'جاري تسجيل الدخول...' : 'تسجيل الدخول إلى Egygram'}
              </button>

              {isFirebaseEnabled && (
                <>
                  <div className="auth-divider">أو الدخول الفوري عبر Firebase</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {onLoginGoogle && (
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ width: '100%', padding: '10px 14px', justifyContent: 'center' }}
                        disabled={isSubmitting}
                        onClick={async () => {
                          setAuthError('');
                          setAuthNotice('');
                          setIsSubmitting(true);
                          const res = await onLoginGoogle();
                          setIsSubmitting(false);
                          if (res.error) setAuthError(res.error);
                        }}
                      >
                        <GoogleIcon size={18} />
                        <span>المتابعة بحساب Google</span>
                      </button>
                    )}
                    {onSendPhoneOtp && (
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ width: '100%', padding: '10px 14px', justifyContent: 'center' }}
                        disabled={isSubmitting}
                        onClick={() => {
                          setAuthError('');
                          setAuthNotice('');
                          setPhoneOtpSent(false);
                          setSubView('phone');
                        }}
                      >
                        <PhoneIcon size={16} />
                        <span>الدخول برقم الهاتف (SMS)</span>
                      </button>
                    )}
                  </div>
                </>
              )}

              {isDemoMode && (
                <>
                  <div className="auth-divider">أو للمعاينة السريعة</div>

                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ width: '100%', padding: '10px 14px' }}
                    onClick={() => onLoginExisting('ahmed.elmasry')}
                  >
                    الدخول بوضع المعاينة (<span dir="ltr" style={{ unicodeBidi: 'isolate' }}>@ahmed.elmasry</span>)
                  </button>
                </>
              )}
            </form>
          )}

          {subView === 'signup' && (
            <form onSubmit={handleSignupSubmit}>
              <div className="form-field">
                <label>الاسم الكامل</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="مثال: كريم منصور"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>

              <div className="form-field">
                <label>احجز اسم المستخدم الفريد (@username)</label>
                <div className="handle-input-wrap">
                  <span className="handle-at">@</span>
                  <input
                    type="text"
                    className="form-input"
                    dir="ltr"
                    placeholder="kareem.official"
                    value={handleDraft}
                    onChange={(e) => setHandleDraft(e.target.value)}
                    required
                    style={{ paddingLeft: 32 }}
                  />
                </div>
                {handleStatus.message && (
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      color: handleStatus.valid ? 'var(--accent-green)' : 'var(--accent-red)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    {handleStatus.valid && <CheckCircleIcon size={13} />}
                    <span dir="rtl">{handleStatus.message}</span>
                  </div>
                )}
              </div>

              <div className="form-field">
                <label>البريد الإلكتروني</label>
                <input
                  type="email"
                  className="form-input"
                  dir="ltr"
                  placeholder="name@example.com"
                  value={signupEmail}
                  onChange={(e) => setSignupEmail(e.target.value)}
                  required
                />
              </div>

              <div className="form-field">
                <label>كلمة المرور</label>
                <div dir="ltr" style={{ position: 'relative' }}>
                  <input
                    type={showSignupPass ? 'text' : 'password'}
                    className="form-input"
                    placeholder="Min 6 characters"
                    value={signupPassword}
                    onChange={(e) => setSignupPassword(e.target.value)}
                    required
                    style={{ paddingRight: 68 }}
                  />
                  <button
                    type="button"
                    dir="rtl"
                    onClick={() => setShowSignupPass((v) => !v)}
                    style={{
                      position: 'absolute',
                      right: 10,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      fontSize: 12,
                      fontWeight: 600,
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {showSignupPass ? 'إخفاء' : 'إظهار'}
                  </button>
                </div>
                {passwordStrength.score > 0 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                    <div
                      style={{
                        flex: 1,
                        height: 5,
                        borderRadius: 999,
                        background: 'var(--bg-elevated)',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${(passwordStrength.score / 3) * 100}%`,
                          height: '100%',
                          background: passwordStrength.color,
                          transition: 'width 0.2s ease',
                        }}
                      />
                    </div>
                    <span style={{ fontSize: 11, fontWeight: 700, color: passwordStrength.color }}>
                      {passwordStrength.label}
                    </span>
                  </div>
                )}
              </div>

              <div className="form-field">
                <label>هدفك الأساسي على المنصة</label>
                <select
                  className="form-input"
                  value={userGoal}
                  onChange={(e) => setUserGoal(e.target.value)}
                >
                  <option value="إنشاء محتوى وبناء جمهور والهدايا">
                    إنشاء محتوى وبناء جمهور والهدايا والنجوم
                  </option>
                  <option value="إنشاء صفحة علامة تجارية وإطلاق حملات إعلانية">
                    إنشاء صفحة علامة تجارية وإطلاق حملات إعلانية
                  </option>
                  <option value="متابعة القنوات والمحتوى والمجتمعات">
                    متابعة القنوات والمحتوى والمجتمعات الحصرية
                  </option>
                </select>
              </div>

              <button
                type="submit"
                className="btn-primary"
                style={{ width: '100%', padding: '11px 16px' }}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'جاري إنشاء الحساب...' : 'إنشاء الحساب واستلام +50 ★ هدية'}
              </button>

              {isFirebaseEnabled && onLoginGoogle && (
                <>
                  <div className="auth-divider">أو التسجيل السريع</div>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ width: '100%', padding: '10px 14px', justifyContent: 'center' }}
                    disabled={isSubmitting}
                    onClick={async () => {
                      setAuthError('');
                      setAuthNotice('');
                      setIsSubmitting(true);
                      const res = await onLoginGoogle();
                      setIsSubmitting(false);
                      if (res.error) setAuthError(res.error);
                    }}
                  >
                    <GoogleIcon size={18} />
                    <span>التسجيل بحساب Google</span>
                  </button>
                </>
              )}
            </form>
          )}

          {subView === 'forgot' && (
            <form onSubmit={handleForgotSubmit}>
              <h2 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 6px' }}>استعادة الحساب</h2>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '0 0 16px' }}>
                {isCloudEnabled
                  ? 'أدخل بريدك الإلكتروني لإرسال رابط ورمز التحقق لإعادة تعيين كلمة المرور.'
                  : 'أدخل بريدك الإلكتروني أو معرّفك لإرسال رمز التحقق المكوّن من 6 أرقام.'}
              </p>
              <div className="form-field">
                <label>{isCloudEnabled ? 'البريد الإلكتروني' : 'البريد الإلكتروني أو @username'}</label>
                <input
                  type={isCloudEnabled ? 'email' : 'text'}
                  className="form-input"
                  dir="ltr"
                  placeholder="name@example.com"
                  value={recoveryEmail}
                  onChange={(e) => setRecoveryEmail(e.target.value)}
                  required
                />
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="submit" className="btn-primary" style={{ flex: 1 }} disabled={isSubmitting}>
                  {isSubmitting ? 'جاري الإرسال...' : 'إرسال رمز التحقق'}
                </button>
                <button type="button" className="btn-secondary" onClick={() => setSubView('login')}>
                  رجوع
                </button>
              </div>
            </form>
          )}

          {subView === 'otp' && (
            <form onSubmit={handleOtpSubmit}>
              <h2 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 6px' }}>تأكيد رمز التحقق (OTP)</h2>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '0 0 16px' }}>
                {isCloudEnabled ? (
                  'أدخل الرمز المرسل إلى بريدك الإلكتروني مع كلمة المرور الجديدة.'
                ) : (
                  <>
                    أدخل رمز التحقق المرسل (تجريبي: <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>123456</span>) مع كلمة المرور الجديدة.
                  </>
                )}
              </p>
              <div className="form-field">
                <label>رمز التحقق (6 أرقام)</label>
                <input
                  type="text"
                  className="form-input tabular-nums"
                  dir="ltr"
                  maxLength={6}
                  placeholder="123456"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  required
                />
              </div>
              <div className="form-field">
                <label>كلمة المرور الجديدة</label>
                <input
                  type="password"
                  className="form-input"
                  dir="ltr"
                  placeholder="••••••••"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="submit" className="btn-primary" style={{ flex: 1 }} disabled={isSubmitting}>
                  {isSubmitting ? 'جاري الحفظ...' : 'تأكيد وحفظ كلمة المرور'}
                </button>
                <button type="button" className="btn-secondary" onClick={() => setSubView('login')}>
                  إلغاء
                </button>
              </div>
            </form>
          )}

          {subView === 'phone' && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setAuthError('');
                setAuthNotice('');
                if (!phoneOtpSent) {
                  if (!onSendPhoneOtp || phoneInput.trim().length < 8) {
                    setAuthError('أدخل رقم هاتف دولي صحيح مثل +201012345678');
                    return;
                  }
                  setIsSubmitting(true);
                  const res = await onSendPhoneOtp(phoneInput.trim(), 'firebase-recaptcha-container');
                  setIsSubmitting(false);
                  if (res.error) {
                    setAuthError(res.error);
                    return;
                  }
                  setPhoneOtpSent(true);
                  setAuthNotice('تم إرسال رمز التحقق SMS إلى هاتفك.');
                  return;
                }

                if (!onConfirmPhoneOtp || phoneOtpCode.trim().length < 4) {
                  setAuthError('أدخل رمز التحقق المرسل في رسالة SMS.');
                  return;
                }
                setIsSubmitting(true);
                const verifyRes = await onConfirmPhoneOtp(phoneOtpCode.trim(), phoneDisplayName.trim() || undefined);
                setIsSubmitting(false);
                if (verifyRes.error) {
                  setAuthError(verifyRes.error);
                }
              }}
            >
              <h2 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 6px' }}>الدخول برقم الهاتف (Firebase SMS)</h2>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '0 0 14px' }}>
                سجّل الدخول برقم هاتفك الدولي ليتم التحقق عبر Firebase ثم ربط حسابك فوراً بقاعدة البيانات.
              </p>

              <div className="form-field">
                <label>الاسم (اختياري لأول تسجيل)</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="مثال: أحمد الجارحي"
                  value={phoneDisplayName}
                  onChange={(e) => setPhoneDisplayName(e.target.value)}
                  disabled={phoneOtpSent}
                />
              </div>

              <div className="form-field">
                <label>رقم الهاتف بالصيغة الدولية</label>
                <input
                  type="tel"
                  className="form-input"
                  dir="ltr"
                  placeholder="+201012345678"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  disabled={phoneOtpSent}
                  required
                />
              </div>

              {phoneOtpSent && (
                <div className="form-field">
                  <label>رمز التحقق SMS (6 أرقام)</label>
                  <input
                    type="text"
                    className="form-input tabular-nums"
                    dir="ltr"
                    maxLength={6}
                    placeholder="123456"
                    value={phoneOtpCode}
                    onChange={(e) => setPhoneOtpCode(e.target.value)}
                    required
                  />
                </div>
              )}

              <div id="firebase-recaptcha-container" />

              <div style={{ display: 'flex', gap: 8 }}>
                <button type="submit" className="btn-primary" style={{ flex: 1 }} disabled={isSubmitting}>
                  {isSubmitting
                    ? 'جاري المعالجة...'
                    : phoneOtpSent
                      ? 'تأكيد الرمز والدخول'
                      : 'إرسال رمز SMS'}
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setPhoneOtpSent(false);
                    setPhoneOtpCode('');
                    setSubView('login');
                  }}
                >
                  رجوع
                </button>
              </div>
            </form>
          )}
        </section>
      </div>

      {/* Compliance, Authoritative Sitelinks & Legal Footer (SEO / GEO / AEO / Sitelinks) */}
      <footer
        className="legal-footer-bar"
        aria-label="أقسام المنصة والروابط القانونية"
        style={{ flexDirection: 'column', gap: 6 }}
      >
        <nav
          aria-label="أقسام إيجي غرام الرسمية"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: '4px 12px',
          }}
        >
          {AUTHORITATIVE_SITELINKS.map((item) => (
            <a
              key={item.path}
              href={item.path}
              onClick={(e) => {
                if (!onNavigatePath) return;
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  onNavigatePath(item.path);
                }
              }}
            >
              {item.labelAr}
            </a>
          ))}
        </nav>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            alignItems: 'center',
            gap: '4px 8px',
          }}
        >
          <a
            href="/privacy"
            onClick={(e) => {
              if (!onOpenLegalPage) return;
              e.preventDefault();
              onOpenLegalPage('privacy');
            }}
          >
            سياسة الخصوصية
          </a>
          <span aria-hidden="true">·</span>
          <a
            href="/terms"
            onClick={(e) => {
              if (!onOpenLegalPage) return;
              e.preventDefault();
              onOpenLegalPage('terms');
            }}
          >
            شروط الاستخدام
          </a>
          <span aria-hidden="true">·</span>
          <a
            href="/refund-policy"
            onClick={(e) => {
              if (!onOpenLegalPage) return;
              e.preventDefault();
              onOpenLegalPage('refund-policy');
            }}
          >
            سياسة النجوم والاسترجاع
          </a>
          <span aria-hidden="true">·</span>
          <a
            href="/contact"
            onClick={(e) => {
              if (!onOpenLegalPage) return;
              e.preventDefault();
              onOpenLegalPage('contact');
            }}
          >
            الدعم والتواصل
          </a>
        </div>
      </footer>
    </div>
  );
};
