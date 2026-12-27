import { Platform } from 'react-native';
import Purchases, { LOG_LEVEL } from 'react-native-purchases';

const APPLE_IAP_API_KEY = process.env.EXPO_PUBLIC_RC_APPLE_KEY?.trim() || '';
const GOOGLE_IAP_API_KEY = process.env.EXPO_PUBLIC_RC_GOOGLE_KEY?.trim() || '';

let configured = false;

export async function initStoreIap(userId?: string | null): Promise<void> {
  const apiKey = Platform.OS === 'ios' ? APPLE_IAP_API_KEY : GOOGLE_IAP_API_KEY;
  if (!apiKey) return;

  try {
    if (!configured) {
      if (__DEV__) {
        await Purchases.setLogLevel(LOG_LEVEL.DEBUG);
      }
      Purchases.configure({
        apiKey,
        appUserID: userId || undefined,
      });
      configured = true;
    } else if (userId) {
      await Purchases.logIn(userId);
    }
  } catch {
    // Graceful fallback when running in Simulator without StoreKit keys
  }
}

export async function purchaseStoreProduct(productId: string): Promise<{
  ok: boolean;
  transactionId?: string;
  pendingStoreApproval?: boolean;
  error?: string;
}> {
  const apiKey = Platform.OS === 'ios' ? APPLE_IAP_API_KEY : GOOGLE_IAP_API_KEY;
  if (!apiKey || !configured) {
    return {
      ok: false,
      pendingStoreApproval: true,
      error:
        Platform.OS === 'ios'
          ? 'سيتم تفعيل الشراء الفوري عبر Apple StoreKit فور اعتماد منتجات الشراء داخل التطبيق في App Store Connect.'
          : 'سيتم تفعيل الشراء الفوري عبر Google Play Billing فور اعتماد منتجات الشراء في Google Play Console.',
    };
  }

  try {
    const products = await Purchases.getProducts([productId]);
    const product = products[0];
    if (!product) {
      return {
        ok: false,
        pendingStoreApproval: true,
        error: `المنتج (${productId}) قيد المراجعة في المتجر حالياً.`,
      };
    }

    const result = await Purchases.purchaseStoreProduct(product);
    return {
      ok: true,
      transactionId: result.transaction?.transactionIdentifier,
    };
  } catch (err: unknown) {
    const maybeErr = err as { userCancelled?: boolean; message?: string };
    if (maybeErr?.userCancelled) {
      return { ok: false, error: 'تم إلغاء عملية الشراء.' };
    }
    return {
      ok: false,
      error: maybeErr?.message || 'تعذر إتمام الشراء عبر المتجر حالياً.',
    };
  }
}

export async function restoreStorePurchases(): Promise<{ ok: boolean; error?: string }> {
  if (!configured) {
    return { ok: true };
  }
  try {
    await Purchases.restorePurchases();
    return { ok: true };
  } catch (err: unknown) {
    const maybeErr = err as { message?: string };
    return { ok: false, error: maybeErr?.message || 'تعذر استعادة المشتريات.' };
  }
}
