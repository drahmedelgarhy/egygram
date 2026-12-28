import * as SecureStore from 'expo-secure-store';

const ACCOUNTS_INDEX_KEY = 'egygram_saved_accounts_index_v1';
const ACCOUNT_TOKEN_PREFIX = 'egygram_acct_tok_v1_';

export interface SavedAccountMeta {
  userId: string;
  handle: string;
  fullName: string;
  avatarUrl: string | null;
  email: string | null;
  verified: boolean;
  updatedAt: number;
}

export interface SavedAccountTokens {
  accessToken: string;
  refreshToken: string;
}

function tokenKey(userId: string): string {
  // SecureStore keys allow only alphanumeric, '.', '-', '_'
  const safe = userId.replace(/[^a-zA-Z0-9._-]/g, '_');
  return `${ACCOUNT_TOKEN_PREFIX}${safe}`;
}

export async function listSavedAccounts(): Promise<SavedAccountMeta[]> {
  try {
    const raw = await SecureStore.getItemAsync(ACCOUNTS_INDEX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return (parsed as SavedAccountMeta[])
      .filter((a) => Boolean(a && typeof a.userId === 'string'))
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  } catch {
    return [];
  }
}

async function writeAccountsIndex(accounts: SavedAccountMeta[]): Promise<void> {
  const trimmed = accounts.slice(0, 8);
  await SecureStore.setItemAsync(ACCOUNTS_INDEX_KEY, JSON.stringify(trimmed));
}

export async function upsertSavedAccount(
  meta: Omit<SavedAccountMeta, 'updatedAt'>,
  tokens?: SavedAccountTokens
): Promise<SavedAccountMeta[]> {
  try {
    if (tokens && tokens.accessToken && tokens.refreshToken) {
      await SecureStore.setItemAsync(tokenKey(meta.userId), JSON.stringify(tokens));
    }
    const existing = await listSavedAccounts();
    const nextEntry: SavedAccountMeta = {
      ...meta,
      updatedAt: Date.now(),
    };
    const filtered = existing.filter((a) => a.userId !== meta.userId);
    const updated = [nextEntry, ...filtered];
    await writeAccountsIndex(updated);
    return updated;
  } catch {
    return listSavedAccounts();
  }
}

export async function updateSavedAccountTokens(
  userId: string,
  tokens: SavedAccountTokens
): Promise<void> {
  try {
    if (!tokens.accessToken || !tokens.refreshToken) return;
    await SecureStore.setItemAsync(tokenKey(userId), JSON.stringify(tokens));
  } catch {
    // Ignore storage error gracefully
  }
}

export async function getSavedAccountTokens(
  userId: string
): Promise<SavedAccountTokens | null> {
  try {
    const raw = await SecureStore.getItemAsync(tokenKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedAccountTokens>;
    if (parsed.accessToken && parsed.refreshToken) {
      return {
        accessToken: parsed.accessToken,
        refreshToken: parsed.refreshToken,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function removeSavedAccountFromVault(
  userId: string
): Promise<SavedAccountMeta[]> {
  try {
    await SecureStore.deleteItemAsync(tokenKey(userId)).catch(() => {});
    const existing = await listSavedAccounts();
    const updated = existing.filter((a) => a.userId !== userId);
    await writeAccountsIndex(updated);
    return updated;
  } catch {
    return listSavedAccounts();
  }
}
