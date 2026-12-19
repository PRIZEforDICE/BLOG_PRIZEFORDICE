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

  const rawRole = typeof record.role === 'string' ? record.role.trim().toLowerCase() : '';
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

let lastSessionVerifiedAt = 0;
let lastVerifiedToken = '';

function markSessionVerified(): void {
  lastSessionVerifiedAt = Date.now();
  lastVerifiedToken = pb.authStore.token || '';
}

function clearSessionVerified(): void {
  lastSessionVerifiedAt = 0;
  lastVerifiedToken = '';
}

function explainInvalidAdminRecord(record: AuthRecord | null): string {
  if (!record || record.collectionName !== BLOG_ADMINS_COLLECTION) {
    return 'ขออภัย คุณไม่มีสิทธิ์ในฐานะแอดมิน';
  }
  if (record.isActive === false) {
    return 'บัญชีแอดมินนี้ถูกปิดใช้งาน (isActive = false ในคอลเลกชัน blog_admins)';
  }
  const rawRole = typeof record.role === 'string' ? record.role.trim().toLowerCase() : '';
  if (rawRole !== 'admin' && rawRole !== 'editor') {
    return 'บัญชียังไม่ได้ตั้งค่า role เป็น "admin" หรือ "editor" ในคอลเลกชัน blog_admins';
  }
  return 'ขออภัย คุณไม่มีสิทธิ์ในฐานะแอดมิน';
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
    clearSessionVerified();
    pb.authStore.clear();
    throw new Error(explainInvalidAdminRecord(authData.record));
  }

  markSessionVerified();
  return admin;
}

export async function signInBlogAdminWithOAuth2(): Promise<BlogAdminUser> {
  const authData = await pb
    .collection(BLOG_ADMINS_COLLECTION)
    .authWithOAuth2({ provider: 'google' });

  const admin = authRecordToBlogAdmin(authData.record);
  if (!admin) {
    clearSessionVerified();
    pb.authStore.clear();
    throw new Error(explainInvalidAdminRecord(authData.record));
  }

  markSessionVerified();
  return admin;
}

export async function refreshBlogAdminSession(): Promise<BlogAdminUser | null> {
  if (!pb.authStore.isValid || !pb.authStore.record) {
    clearSessionVerified();
    return null;
  }
  if (pb.authStore.record.collectionName !== BLOG_ADMINS_COLLECTION) {
    clearSessionVerified();
    pb.authStore.clear();
    return null;
  }

  const cachedAdmin = authRecordToBlogAdmin(pb.authStore.record);
  if (
    cachedAdmin &&
    lastVerifiedToken === pb.authStore.token &&
    Date.now() - lastSessionVerifiedAt < 15000
  ) {
    return cachedAdmin;
  }

  try {
    const refreshed = await withColdStartRetry(
      () => pb.collection(BLOG_ADMINS_COLLECTION).authRefresh(),
      { maxAttempts: 2, initialDelayMs: 600 }
    );
    const admin = authRecordToBlogAdmin(refreshed.record);
    if (!admin) {
      clearSessionVerified();
      pb.authStore.clear();
      return null;
    }
    markSessionVerified();
    return admin;
  } catch (err) {
    if (err instanceof ClientResponseError && (err.status === 401 || err.status === 403 || err.status === 404)) {
      clearSessionVerified();
      pb.authStore.clear();
      return null;
    }
    // On transient cold start error, fall back to cached auth store check
    return cachedAdmin;
  }
}

export function signOutAdmin(): void {
  clearSessionVerified();
  pb.authStore.clear();
}

function extractPocketBaseFieldErrors(response: unknown): string {
  if (!response || typeof response !== 'object') return '';
  const data = (response as { data?: unknown }).data;
  if (!data || typeof data !== 'object') return '';

  const entries = Object.entries(data as Record<string, unknown>);
  const parts: string[] = [];
  for (const [field, detail] of entries) {
    if (typeof detail === 'string' && detail.trim()) {
      parts.push(`${field}: ${detail.trim()}`);
      continue;
    }
    if (!detail || typeof detail !== 'object') continue;
    const msg = (detail as { message?: unknown }).message;
    const code = (detail as { code?: unknown }).code;
    if (typeof msg === 'string' && msg.trim()) {
      parts.push(`${field}: ${msg.trim()}`);
    } else if (typeof code === 'string' && code.trim()) {
      parts.push(`${field}: ${code.trim()}`);
    } else {
      try {
        parts.push(`${field}: ${JSON.stringify(detail)}`);
      } catch {
        // Ignore unserializable detail
      }
    }
  }
  return parts.join(' | ');
}

export function formatPocketBaseError(
  err: unknown,
  fallback: string,
  collectionName = BLOG_ADMINS_COLLECTION
): string {
  if (err instanceof ClientResponseError) {
    if (err.status === 404) {
      return `ไม่พบคอลเลกชัน PocketBase (/api/collections/${collectionName}) กรุณาตรวจสอบว่าสร้างคอลเลกชัน "${collectionName}" ในหน้า /_/ แล้ว หรือตั้งค่า VITE_POCKETBASE_URL ให้ตรงกับโดเมน PocketBase ของ Hostinger`;
    }
    if (err.status === 413) {
      return 'ไฟล์มีขนาดใหญ่เกินขีดจำกัดของเซิร์ฟเวอร์ (413) กรุณาลดขนาดไฟล์รูปแล้วลองใหม่อีกครั้ง';
    }
    if (err.status === 401) {
      return 'เซสชันแอดมินหมดอายุหรือไม่ได้ยืนยันตัวตน กรุณาออกจากระบบแล้วเข้าสู่ระบบแอดมินใหม่อีกครั้ง';
    }
    if (err.status === 400 || err.status === 403) {
      const dataMsg =
        err.response && typeof err.response.message === 'string'
          ? err.response.message
          : '';
      const fieldDetails = extractPocketBaseFieldErrors(err.response);
      if (dataMsg.toLowerCase().includes('failed to authenticate')) {
        return 'อีเมลหรือรหัสผ่านไม่ถูกต้อง หรือยังไม่มีบัญชีนี้ในคอลเลกชัน blog_admins';
      }
      if (err.status === 403) {
        return `ไม่มีสิทธิ์ดำเนินการในคอลเลกชัน "${collectionName}" (403) กรุณาตรวจสอบ API Rules ของคอลเลกชัน "${collectionName}" ใน PocketBase (/_/)`;
      }
      if (fieldDetails) {
        return `${dataMsg || fallback} (${fieldDetails})`;
      }
      if (dataMsg.toLowerCase().includes('failed to create record')) {
        return `สร้างรายการใน "${collectionName}" ไม่สำเร็จ (400: ${dataMsg}) — กรุณาตรวจสอบใน PocketBase (/_/) ว่า: 1) API Rules → Create ของ "${collectionName}" เปิดให้บัญชีแอดมินแล้ว 2) บัญชีใน "blog_admins" มีฟิลด์ isActive = true และ 3) ไฟล์ตรงตามข้อจำกัดของฟิลด์ file`;
      }
      if (dataMsg) return dataMsg;
    }
    if (isColdStartRetryableError(err)) {
      return 'ไม่สามารถเชื่อมต่อฐานข้อมูล PocketBase ได้ หรือระบบกำลังเริ่มต้นทำงาน กรุณาตรวจสอบ URL ของ PocketBase แล้วลองใหม่';
    }
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}
