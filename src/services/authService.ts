import { supabase } from '../lib/supabase';

export function translateAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
  }
  if (lower.includes('email not confirmed')) {
    return 'يرجى تأكيد بريدك الإلكتروني أولاً عبر الرابط المرسل إليك.';
  }
  if (lower.includes('user already registered') || lower.includes('already been registered')) {
    return 'هذا البريد الإلكتروني مسجّل بالفعل، يمكنك تسجيل الدخول أو استعادة كلمة المرور.';
  }
  if (lower.includes('password should be at least')) {
    return 'كلمة المرور يجب أن تكون 6 أحرف على الأقل.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'تم إرسال طلبات كثيرة مؤقتاً، يرجى الانتظار دقيقة والمحاولة مجدداً.';
  }
  if (lower.includes('token has expired') || lower.includes('invalid token') || lower.includes('otp')) {
    return 'رمز التحقق غير صحيح أو انتهت صلاحيته.';
  }
  if (lower.includes('unable to validate email address') || lower.includes('invalid email')) {
    return 'صيغة البريد الإلكتروني غير صالحة.';
  }
  return message;
}

export async function checkHandleAvailableRemote(handle: string): Promise<boolean | null> {
  if (!supabase) return null;
  const clean = handle.trim().toLowerCase().replace(/^@/, '');
  if (!/^[a-z0-9._]{3,24}$/.test(clean)) return false;

  const { data, error } = await supabase.rpc('check_handle_available', { p_handle: clean });
  if (error) return null;
  return Boolean(data);
}

export async function signUpAccount(payload: {
  email: string;
  password: string;
  fullName: string;
  handle: string;
  bio: string;
}): Promise<{ userId?: string; needsEmailConfirmation?: boolean; error?: string }> {
  if (!supabase) {
    return { error: 'الربط السحابي غير مفعّل في هذه البيئة.' };
  }

  const cleanHandle = payload.handle.trim().toLowerCase().replace(/^@/, '');
  const available = await checkHandleAvailableRemote(cleanHandle);
  if (available === false) {
    return { error: `المعرّف @${cleanHandle} محجوز مسبقاً، يرجى اختيار معرّف آخر.` };
  }

  const { data, error } = await supabase.auth.signUp({
    email: payload.email.trim(),
    password: payload.password,
    options: {
      data: {
        full_name: payload.fullName.trim(),
        handle: cleanHandle,
        bio: payload.bio.trim(),
      },
      emailRedirectTo: window.location.origin + window.location.pathname,
    },
  });

  if (error) {
    return { error: translateAuthError(error.message) };
  }

  const hasSession = Boolean(data.session);
  return {
    userId: data.user?.id,
    needsEmailConfirmation: !hasSession,
  };
}

export async function signInAccount(
  email: string,
  password: string
): Promise<{ userId?: string; error?: string }> {
  if (!supabase) {
    return { error: 'الربط السحابي غير مفعّل في هذه البيئة.' };
  }

  const cleanEmail = email.trim();
  if (!cleanEmail.includes('@')) {
    return { error: 'يرجى إدخال البريد الإلكتروني المسجّل لتسجيل الدخول.' };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: cleanEmail,
    password,
  });

  if (error) {
    return { error: translateAuthError(error.message) };
  }

  return { userId: data.user?.id };
}

export async function requestPasswordReset(email: string): Promise<{ error?: string }> {
  if (!supabase) {
    return { error: 'الربط السحابي غير مفعّل في هذه البيئة.' };
  }

  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: window.location.origin + window.location.pathname,
  });

  if (error) {
    return { error: translateAuthError(error.message) };
  }
  return {};
}

export async function verifyRecoveryOtpAndUpdatePassword(
  email: string,
  token: string,
  newPassword: string
): Promise<{ error?: string }> {
  if (!supabase) {
    return { error: 'الربط السحابي غير مفعّل في هذه البيئة.' };
  }

  const { error: otpError } = await supabase.auth.verifyOtp({
    email: email.trim(),
    token: token.trim(),
    type: 'recovery',
  });

  if (otpError) {
    return { error: translateAuthError(otpError.message) };
  }

  const { error: updateError } = await supabase.auth.updateUser({
    password: newPassword,
  });

  if (updateError) {
    return { error: translateAuthError(updateError.message) };
  }

  return {};
}

export async function signOutAccount(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function deleteMyAccountCloud(): Promise<{ ok?: boolean; error?: string }> {
  if (!supabase) {
    return { error: 'الربط السحابي غير مفعّل في هذه البيئة.' };
  }

  const { error } = await supabase.rpc('delete_my_account');
  if (error) {
    if (error.message.includes('CANNOT_DELETE_SOLE_SUPER_ADMIN')) {
      return {
        error: 'لا يمكن حذف حساب المدير العام الوحيد قبل تعيين Super Admin آخر من لوحة الإدارة.',
      };
    }
    return { error: translateAuthError(error.message) };
  }

  await supabase.auth.signOut();
  return { ok: true };
}
