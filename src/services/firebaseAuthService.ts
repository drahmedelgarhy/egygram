import {
  GoogleAuthProvider,
  RecaptchaVerifier,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import type { ConfirmationResult, User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { firebaseAuth, firebaseDb } from '../lib/firebase';
import { sanitizeTextInput } from '../lib/security';
import { supabase } from '../lib/supabase';

export function translateFirebaseError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: string }).code || '')
      : '';
  const msg = err instanceof Error ? err.message : String(err || '');

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
    case 'auth/email-already-in-use':
      return 'هذا البريد الإلكتروني مسجّل بالفعل في Firebase، يمكنك تسجيل الدخول مباشرة.';
    case 'auth/weak-password':
      return 'كلمة المرور ضعيفة، استخدم 6 أحرف على الأقل.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'تم إغلاق نافذة تسجيل الدخول بـ Google قبل إتمام العملية.';
    case 'auth/unauthorized-domain':
      return 'هذا النطاق غير مضاف في Authorized Domains بلوحة تحكم Firebase.';
    case 'auth/operation-not-allowed':
      return 'طريقة الدخول هذه غير مفعلة حالياً في Firebase Console (Authentication -> Sign-in method).';
    case 'auth/invalid-phone-number':
      return 'رقم الهاتف غير صالح. اكتبه بالصيغة الدولية مثل +201012345678.';
    case 'auth/invalid-verification-code':
      return 'رمز التحقق SMS غير صحيح، يرجى التأكد من الأرقام الستة.';
    case 'auth/too-many-requests':
      return 'طلبات كثيرة مؤقتاً، انتظر قليلاً ثم أعد المحاولة.';
    default:
      return msg || 'تعذر إتمام المصادقة عبر Firebase.';
  }
}

function buildValidFirestoreHandle(rawHandle?: string, email?: string | null, uid?: string): string {
  const base =
    rawHandle ||
    (email ? email.split('@')[0] : '') ||
    `eg_${(uid || 'member').slice(0, 8)}`;
  const cleaned = base
    .trim()
    .toLowerCase()
    .replace(/^@/, '')
    .replace(/[^a-zA-Z0-9._-]/g, '');
  if (cleaned.length >= 3) return cleaned.slice(0, 28);
  return `eg_${(uid || 'member123').slice(0, 10)}`;
}

export async function syncUserToFirestore(
  user: User,
  extra?: { fullName?: string; handle?: string; bio?: string }
): Promise<void> {
  if (!firebaseDb) return;

  try {
    const userRef = doc(firebaseDb, 'users', user.uid);
    const snap = await getDoc(userRef);
    const displayName = sanitizeTextInput(
      extra?.fullName || user.displayName || user.email?.split('@')[0] || 'عضو إيجي غرام',
      80
    );
    const handle = buildValidFirestoreHandle(extra?.handle, user.email, user.uid);
    const bio = sanitizeTextInput(extra?.bio || 'عضو على منصة Egygram', 280);
    const photoUrl = user.photoURL && user.photoURL.startsWith('http') ? user.photoURL.slice(0, 480) : '';

    const payload: Record<string, unknown> = {
      uid: user.uid,
      displayName: displayName || 'عضو إيجي غرام',
      handle,
      bio,
      avatarUrl: photoUrl,
      photoURL: photoUrl,
      updatedAt: serverTimestamp(),
    };

    if (user.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user.email)) {
      payload.email = user.email.toLowerCase().slice(0, 250);
    }

    if (!snap.exists()) {
      payload.platformRole = 'user';
      payload.verified = false;
      payload.isSuspended = false;
      payload.followersCount = 0;
      payload.followingCount = 0;
      payload.postsCount = 0;
      payload.createdAt = serverTimestamp();
    }

    await setDoc(userRef, payload, { merge: true });
  } catch {
    // Firestore API might still be disabled until enabled in Firebase Console; never block auth flow
  }
}

export async function bridgeFirebaseTokenToSupabase(
  user: User,
  extra?: { fullName?: string; handle?: string; bio?: string }
): Promise<{ userId?: string; isFounderAdmin?: boolean; error?: string }> {
  await syncUserToFirestore(user, extra);

  if (!supabase) {
    return { error: 'الاتصال السحابي بـ Supabase غير مهيأ.' };
  }

  try {
    const idToken = await user.getIdToken(true);
    const { data, error } = await supabase.functions.invoke('firebase-auth-bridge', {
      body: {
        idToken,
        fullName: extra?.fullName || user.displayName || undefined,
        handle: extra?.handle || undefined,
        bio: extra?.bio || undefined,
      },
    });

    if (error || !data?.ok || !data?.tokenHash) {
      return {
        error:
          (data as { error?: string } | null)?.error ||
          error?.message ||
          'تعذر ربط جلسة Firebase مع قاعدة بيانات Supabase.',
      };
    }

    const { data: verifiedSession, error: otpErr } = await supabase.auth.verifyOtp({
      token_hash: String(data.tokenHash),
      type: 'magiclink',
    });

    if (otpErr || !verifiedSession.user) {
      return { error: otpErr?.message || 'تعذر تفعيل جلسة المستخدم الموحدة.' };
    }

    return {
      userId: verifiedSession.user.id,
      isFounderAdmin: Boolean((data as { isFounderAdmin?: boolean }).isFounderAdmin),
    };
  } catch (err) {
    return { error: translateFirebaseError(err) };
  }
}

export async function signInWithGoogleFirebase(): Promise<{
  user?: User;
  error?: string;
}> {
  if (!firebaseAuth) {
    return { error: 'Firebase Auth غير مهيأ.' };
  }
  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const cred = await signInWithPopup(firebaseAuth, provider);
    return { user: cred.user };
  } catch (err) {
    return { error: translateFirebaseError(err) };
  }
}

export async function signInWithEmailFirebase(
  email: string,
  password: string
): Promise<{ user?: User; error?: string }> {
  if (!firebaseAuth) {
    return { error: 'Firebase Auth غير مهيأ.' };
  }
  try {
    const cred = await signInWithEmailAndPassword(firebaseAuth, email.trim(), password);
    return { user: cred.user };
  } catch (err) {
    return { error: translateFirebaseError(err) };
  }
}

export async function signUpWithEmailFirebase(payload: {
  email: string;
  password: string;
  fullName: string;
}): Promise<{ user?: User; error?: string }> {
  if (!firebaseAuth) {
    return { error: 'Firebase Auth غير مهيأ.' };
  }
  try {
    const cred = await createUserWithEmailAndPassword(
      firebaseAuth,
      payload.email.trim(),
      payload.password
    );
    if (payload.fullName.trim()) {
      await updateProfile(cred.user, { displayName: payload.fullName.trim() });
    }
    return { user: cred.user };
  } catch (err) {
    return { error: translateFirebaseError(err) };
  }
}

export async function resetPasswordFirebase(email: string): Promise<{ error?: string }> {
  if (!firebaseAuth) {
    return { error: 'Firebase Auth غير مهيأ.' };
  }
  try {
    await sendPasswordResetEmail(firebaseAuth, email.trim());
    return {};
  } catch (err) {
    return { error: translateFirebaseError(err) };
  }
}

export function createPhoneRecaptcha(containerId: string): RecaptchaVerifier | null {
  if (!firebaseAuth) return null;
  return new RecaptchaVerifier(firebaseAuth, containerId, {
    size: 'invisible',
  });
}

export async function sendPhoneOtpFirebase(
  phoneNumber: string,
  verifier: RecaptchaVerifier
): Promise<{ confirmation?: ConfirmationResult; error?: string }> {
  if (!firebaseAuth) {
    return { error: 'Firebase Auth غير مهيأ.' };
  }
  try {
    const confirmation = await signInWithPhoneNumber(firebaseAuth, phoneNumber.trim(), verifier);
    return { confirmation };
  } catch (err) {
    return { error: translateFirebaseError(err) };
  }
}

export async function confirmPhoneOtpFirebase(
  confirmation: ConfirmationResult,
  code: string
): Promise<{ user?: User; error?: string }> {
  try {
    const cred = await confirmation.confirm(code.trim());
    return { user: cred.user };
  } catch (err) {
    return { error: translateFirebaseError(err) };
  }
}

export async function signOutFirebase(): Promise<void> {
  if (!firebaseAuth) return;
  try {
    await signOut(firebaseAuth);
  } catch {
    // Ignore sign-out cleanup errors
  }
}
