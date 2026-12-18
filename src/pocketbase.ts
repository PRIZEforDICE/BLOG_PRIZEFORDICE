import PocketBase, { ClientResponseError, type AuthRecord } from 'pocketbase';

export const BLOG_ADMINS_COLLECTION = 'blog_admins';

export interface BlogAdminUser {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  role: 'admin' | 'editor';
  isActive: boolean;
  verified: boolean;
}

export function getPocketBaseBaseUrl(): string {
  const configured = (import.meta.env.VITE_POCKETBASE_URL as string | undefined)?.trim();
  if (configured) {
    return configured.replace(/\/+$/, '').replace(/\/api$/i, '');
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return 'http://127.0.0.1:8090';
}

export const pb = new PocketBase(getPocketBaseBaseUrl());
pb.autoCancellation(false);

type ColdStartListener = (waking: boolean) => void;
const coldStartListeners = new Set<ColdStartListener>();
let activeWakeCount = 0;

function setWakeState(delta: 1 | -1): void {
  activeWakeCount = Math.max(0, activeWakeCount + delta);
  const waking = activeWakeCount > 0;
  for (const listener of coldStartListeners) {
    listener(waking);
  }
}

export function subscribeColdStartStatus(listener: ColdStartListener): () => void {
  coldStartListeners.add(listener);
  listener(activeWakeCount > 0);
  return () => {
    coldStartListeners.delete(listener);
  };
}

export function isColdStartRetryableError(err: unknown): boolean {
  if (err instanceof ClientResponseError) {
    if (err.isAbort) return false;
    return (
      err.status === 0 ||
      err.status === 408 ||
      err.status === 502 ||
      err.status === 503 ||
      err.status === 504
    );
  }
  if (err instanceof TypeError) {
    return true;
  }
  if (err instanceof Error) {
    const msg = err.message.toLowerCase();
    return (
      msg.includes('failed to fetch') ||
      msg.includes('network') ||
      msg.includes('timeout') ||
      msg.includes('aborted')
    );
  }
  return false;
}

function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

/**
 * Execute safe idempotent read queries against Hostinger Managed PocketBase
 * with limited exponential backoff for sleep/cold-start wake delays.
 * Never performs background polling or keep-alive requests.
 */
export async function withColdStartRetry<T>(
  operation: () => Promise<T>,
  options?: { maxAttempts?: number; initialDelayMs?: number }
): Promise<T> {
  const maxAttempts = Math.min(4, Math.max(1, options?.maxAttempts ?? 3));
  const initialDelayMs = options?.initialDelayMs ?? 650;

  let delayIndicatorTimer: number | null = null;
  let wokeTriggered = false;

  if (typeof window !== 'undefined') {
    delayIndicatorTimer = window.setTimeout(() => {
      wokeTriggered = true;
      setWakeState(1);
    }, 850);
  }

  try {
    let lastError: unknown;
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        return await operation();
      } catch (err) {
        lastError = err;
        if (attempt >= maxAttempts || !isColdStartRetryableError(err)) {
          throw err;
        }
        if (!wokeTriggered) {
          wokeTriggered = true;
          setWakeState(1);
        }
        const backoff = initialDelayMs * Math.pow(2, attempt - 1);
        await waitMs(backoff);
      }
    }
    throw lastError;
  } finally {
    if (delayIndicatorTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(delayIndicatorTimer);
    }
    if (wokeTriggered) {
      setWakeState(-1);
    }
  }
}

export function authRecordToBlogAdmin(record: AuthRecord | null): BlogAdminUser | null {
  if (!record || typeof record !== 'object') return null;

  // Never allow superusers or non-admin auth collections in frontend admin context
  if (record.collectionName !== BLOG_ADMINS_COLLECTION) {
    return null;
  }

  const rawRole = record.role;
  const role: 'admin' | 'editor' | null =
    rawRole === 'editor' ? 'editor' : rawRole === 'admin' ? 'admin' : null;
  const isActive = record.isActive !== false;

  if (!role || !isActive) {
    return null;
  }

  const email = typeof record.email === 'string' ? record.email : '';
  const name =
    typeof record.name === 'string' && record.name.trim()
      ? record.name.trim()
      : email.split('@')[0] || 'PRIZE FOR DICE Admin';

  return {
    id: record.id,
    uid: record.id,
    email,
    displayName: name,
    role,
    isActive,
    verified: Boolean(record.verified),
  };
}

export function getCurrentAuthRecord(): AuthRecord | null {
  if (!pb.authStore.isValid || !pb.authStore.record) return null;
  return pb.authStore.record;
}

export function getCurrentBlogAdmin(): BlogAdminUser | null {
  if (!pb.authStore.isValid) return null;
  return authRecordToBlogAdmin(pb.authStore.record);
}

export function subscribePocketBaseAuth(
  listener: (record: AuthRecord | null) => void
): () => void {
  return pb.authStore.onChange((_token, record) => {
    listener(pb.authStore.isValid ? record : null);
  }, true);
}

export async function signInBlogAdminWithPassword(
  email: string,
  password: string
): Promise<BlogAdminUser> {
  const cleanEmail = email.trim();
  if (!cleanEmail || !password) {
    throw new Error('กรุณากรอกอีเมลและรหัสผ่านแอดมิน');
  }

  const authData = await pb
    .collection(BLOG_ADMINS_COLLECTION)
    .authWithPassword(cleanEmail, password);

  const admin = authRecordToBlogAdmin(authData.record);
  if (!admin) {
    pb.authStore.clear();
    throw new Error('ขออภัย คุณไม่มีสิทธิ์ในฐานะแอดมิน');
  }

  return admin;
}

export async function signInBlogAdminWithOAuth2(): Promise<BlogAdminUser> {
  const authData = await pb
    .collection(BLOG_ADMINS_COLLECTION)
    .authWithOAuth2({ provider: 'google' });

  const admin = authRecordToBlogAdmin(authData.record);
  if (!admin) {
    pb.authStore.clear();
    throw new Error('ขออภัย คุณไม่มีสิทธิ์ในฐานะแอดมิน');
  }

  return admin;
}

export async function refreshBlogAdminSession(): Promise<BlogAdminUser | null> {
  if (!pb.authStore.isValid || !pb.authStore.record) {
    return null;
  }
  if (pb.authStore.record.collectionName !== BLOG_ADMINS_COLLECTION) {
    pb.authStore.clear();
    return null;
  }

  try {
    const refreshed = await withColdStartRetry(
      () => pb.collection(BLOG_ADMINS_COLLECTION).authRefresh(),
      { maxAttempts: 2, initialDelayMs: 600 }
    );
    const admin = authRecordToBlogAdmin(refreshed.record);
    if (!admin) {
      pb.authStore.clear();
      return null;
    }
    return admin;
  } catch (err) {
    if (err instanceof ClientResponseError && (err.status === 401 || err.status === 403 || err.status === 404)) {
      pb.authStore.clear();
      return null;
    }
    // On transient cold start error, fall back to cached auth store check
    return authRecordToBlogAdmin(pb.authStore.record);
  }
}

export function signOutAdmin(): void {
  pb.authStore.clear();
}

export function formatPocketBaseError(err: unknown, fallback: string): string {
  if (err instanceof ClientResponseError) {
    if (err.status === 400 || err.status === 401 || err.status === 403) {
      const dataMsg =
        err.response && typeof err.response.message === 'string'
          ? err.response.message
          : '';
      if (dataMsg.toLowerCase().includes('failed to authenticate')) {
        return 'อีเมลหรือรหัสผ่านไม่ถูกต้อง หรือบัญชีนี้ไม่มีสิทธิ์แอดมิน';
      }
      if (err.status === 403) {
        return 'ขออภัย คุณไม่มีสิทธิ์ดำเนินการนี้ในฐานะแอดมิน';
      }
      if (dataMsg) return dataMsg;
    }
    if (isColdStartRetryableError(err)) {
      return 'ระบบฐานข้อมูลกำลังเริ่มต้นทำงาน กรุณารอสักครู่แล้วลองใหม่อีกครั้ง';
    }
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}
