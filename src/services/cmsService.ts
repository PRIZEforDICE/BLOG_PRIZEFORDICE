import { ClientResponseError } from 'pocketbase';
import { EditorialEntry } from '../data/candycloverData';
import {
  authRecordToBlogAdmin,
  BLOG_ADMINS_COLLECTION,
  BlogAdminUser,
  formatPocketBaseError,
  getCurrentBlogAdmin,
  pb,
  refreshBlogAdminSession,
  withColdStartRetry,
} from '../pocketbase';
import {
  ActivityLogAction,
  ActivityLogEntry,
  ActivityLogTargetType,
  ADMIN_BOOTSTRAP_EMAIL,
  AdminProfile,
  ArticleStatus,
  CategoryPlacement,
  CmsArticle,
  ContentVisibility,
  DEFAULT_CATEGORIES,
  DEFAULT_SITE_SETTINGS,
  EMPTY_CONTENT_VISIBILITY,
  normalizeEditorialCategory,
  SiteCategoryItem,
  SiteSettings,
} from '../types/cms';

export const SITE_SETTINGS_COLLECTION = 'site_settings';
export const ARTICLES_COLLECTION = 'articles';
export const ACTIVITY_LOGS_COLLECTION = 'activity_logs';
export const CONTENT_VISIBILITY_KEY = 'content_visibility';

const VALID_PLACEMENTS: ReadonlySet<CategoryPlacement> = new Set([
  'latest',
  'lyrics',
  'story',
  'critic',
  'all_things',
  'general',
]);

function sanitizeSlug(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_\-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
  return cleaned || `article-${Date.now()}`;
}

function clampString(val: unknown, fallback: string, maxLen: number): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen);
}

function sanitizeOptionalHttpsUrl(val: unknown, maxLen = 300): string {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim().slice(0, maxLen);
  if (!trimmed) return '';
  return trimmed.startsWith('https://') ? trimmed : '';
}

export function isValidImagePath(val: unknown): boolean {
  if (typeof val !== 'string') return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  return (
    trimmed.startsWith('/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://127.0.0.1') ||
    trimmed.startsWith('http://localhost')
  );
}

function sanitizeImagePath(val: unknown, maxLen = 500): string {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim().slice(0, maxLen);
  if (!trimmed) return '';
  return isValidImagePath(trimmed) ? trimmed : '';
}

function sanitizeCategories(raw: unknown): SiteCategoryItem[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return DEFAULT_CATEGORIES;
  }
  const seen = new Set<string>();
  const cleaned: SiteCategoryItem[] = [];
  for (const item of raw.slice(0, 40)) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Partial<SiteCategoryItem>;
    const id = clampString(rec.id, '', 80);
    const label = clampString(rec.label, id, 80);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const placement: CategoryPlacement = VALID_PLACEMENTS.has(rec.placement as CategoryPlacement)
      ? (rec.placement as CategoryPlacement)
      : 'general';
    cleaned.push({ id, label, placement });
  }
  return cleaned.length > 0 ? cleaned : DEFAULT_CATEGORIES;
}

function safeJsonSnapshot(value: unknown): string | undefined {
  try {
    const json = JSON.stringify(value);
    if (!json || json.length > 59000) return undefined;
    return json;
  } catch {
    return undefined;
  }
}

function escapePbFilterValue(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function mapPocketBaseRecordToArticle(rec: Record<string, unknown>): CmsArticle {
  const slug =
    typeof rec.slug === 'string' && rec.slug.trim()
      ? rec.slug.trim()
      : String(rec.id || '');
  const bodyArr = Array.isArray(rec.body)
    ? rec.body.filter((x): x is string => typeof x === 'string')
    : [''];

  return {
    id: slug,
    pbRecordId: typeof rec.id === 'string' ? rec.id : undefined,
    title: typeof rec.title === 'string' ? rec.title : 'บทความ PRIZE FOR DICE',
    category: normalizeEditorialCategory(String(rec.category || 'THE LATEST')),
    status: rec.status === 'draft' ? 'draft' : 'published',
    author: typeof rec.author === 'string' && rec.author ? rec.author : 'PRIZE FOR DICE',
    date: typeof rec.date === 'string' && rec.date ? rec.date : '',
    readTime: typeof rec.readTime === 'string' && rec.readTime ? rec.readTime : '4 min read',
    image: typeof rec.image === 'string' ? rec.image : '',
    inlineImage: typeof rec.inlineImage === 'string' ? rec.inlineImage : undefined,
    inlineCaption: typeof rec.inlineCaption === 'string' ? rec.inlineCaption : undefined,
    heroBgText: typeof rec.heroBgText === 'string' ? rec.heroBgText : undefined,
    leadHeading: typeof rec.leadHeading === 'string' ? rec.leadHeading : undefined,
    excerpt: typeof rec.excerpt === 'string' ? rec.excerpt : '',
    body: bodyArr.length > 0 ? bodyArr : [''],
    callouts: Array.isArray(rec.callouts) ? (rec.callouts as CmsArticle['callouts']) : undefined,
    bulletHighlights: Array.isArray(rec.bulletHighlights)
      ? (rec.bulletHighlights as CmsArticle['bulletHighlights'])
      : undefined,
    originalLyrics: Array.isArray(rec.originalLyrics)
      ? (rec.originalLyrics as CmsArticle['originalLyrics'])
      : undefined,
    thaiLyrics: Array.isArray(rec.thaiLyrics)
      ? (rec.thaiLyrics as CmsArticle['thaiLyrics'])
      : undefined,
    tags: Array.isArray(rec.tags) ? (rec.tags as string[]) : undefined,
    translations:
      rec.translations && typeof rec.translations === 'object'
        ? (rec.translations as CmsArticle['translations'])
        : undefined,
    sortOrder: typeof rec.sortOrder === 'number' ? rec.sortOrder : undefined,
    ownerUid: typeof rec.ownerId === 'string' ? rec.ownerId : undefined,
    isFromPocketBase: true,
  };
}

export async function recordActivityLog(input: {
  targetType: ActivityLogTargetType;
  targetId: string;
  targetTitle: string;
  action: ActivityLogAction;
  summary: string;
  beforeSnapshot?: unknown;
  afterSnapshot?: unknown;
  actorUid?: string;
}): Promise<void> {
  try {
    const currentAdmin = getCurrentBlogAdmin();
    const actorUid = (input.actorUid || currentAdmin?.id || '')
      .trim()
      .replace(/[^a-zA-Z0-9_\-]/g, '')
      .slice(0, 128);
    if (!actorUid) return;

    const actorEmail = clampString(
      currentAdmin?.email,
      ADMIN_BOOTSTRAP_EMAIL,
      160
    );
    const actorName = clampString(
      currentAdmin?.displayName,
      actorEmail.split('@')[0],
      120
    );

    const payload: Record<string, unknown> = {
      targetType: input.targetType,
      targetId: clampString(input.targetId, 'unknown', 128),
      targetTitle: clampString(input.targetTitle, 'รายการเปลี่ยนแปลง', 240),
      action: input.action,
      summary: clampString(input.summary, 'อัปเดตข้อมูล', 500),
      actorId: actorUid,
      actorEmail,
      actorName,
      createdAtMs: Date.now(),
    };

    const beforeStr =
      typeof input.beforeSnapshot === 'string'
        ? input.beforeSnapshot.slice(0, 59000)
        : safeJsonSnapshot(input.beforeSnapshot);
    if (beforeStr) payload.beforeSnapshot = beforeStr;

    const afterStr =
      typeof input.afterSnapshot === 'string'
        ? input.afterSnapshot.slice(0, 59000)
        : safeJsonSnapshot(input.afterSnapshot);
    if (afterStr) payload.afterSnapshot = afterStr;

    await pb.collection(ACTIVITY_LOGS_COLLECTION).create(payload);
  } catch (err) {
    console.warn('Activity log write skipped:', err);
  }
}

export async function fetchActivityLogs(maxItems = 80): Promise<ActivityLogEntry[]> {
  try {
    const result = await withColdStartRetry(() =>
      pb.collection(ACTIVITY_LOGS_COLLECTION).getList(1, Math.min(100, Math.max(10, maxItems)), {
        sort: '-createdAtMs,-created',
      })
    );
    return result.items.map((d) => ({
      id: d.id,
      targetType: (d.targetType as ActivityLogTargetType) || 'article',
      targetId: typeof d.targetId === 'string' ? d.targetId : '',
      targetTitle: typeof d.targetTitle === 'string' ? d.targetTitle : '',
      action: (d.action as ActivityLogAction) || 'update',
      summary: typeof d.summary === 'string' ? d.summary : '',
      beforeSnapshot:
        typeof d.beforeSnapshot === 'string' ? d.beforeSnapshot : undefined,
      afterSnapshot:
        typeof d.afterSnapshot === 'string' ? d.afterSnapshot : undefined,
      actorUid: typeof d.actorId === 'string' ? d.actorId : '',
      actorEmail: typeof d.actorEmail === 'string' ? d.actorEmail : '',
      actorName: typeof d.actorName === 'string' ? d.actorName : undefined,
      createdAtMs:
        typeof d.createdAtMs === 'number'
          ? d.createdAtMs
          : d.created
            ? Date.parse(String(d.created)) || 0
            : 0,
    }));
  } catch (error) {
    throw new Error(formatPocketBaseError(error, 'โหลดประวัติการแก้ไขไม่สำเร็จ'));
  }
}

export async function verifyAdminAccess(): Promise<BlogAdminUser | null> {
  return refreshBlogAdminSession();
}

export async function fetchAdminProfiles(): Promise<AdminProfile[]> {
  try {
    const list = await withColdStartRetry(() =>
      pb.collection(BLOG_ADMINS_COLLECTION).getFullList({
        sort: 'created',
      })
    );
    return list.map((d) => ({
      uid: d.id,
      email: typeof d.email === 'string' ? d.email : '',
      displayName: typeof d.name === 'string' ? d.name : '',
      role: d.role === 'editor' ? 'editor' : 'admin',
      isActive: d.isActive !== false,
    }));
  } catch (error) {
    throw new Error(formatPocketBaseError(error, 'โหลดรายชื่อแอดมินไม่สำเร็จ'));
  }
}

export async function createBlogAdminAccount(input: {
  email: string;
  password: string;
  displayName?: string;
  role?: 'admin' | 'editor';
}): Promise<AdminProfile> {
  const cleanEmail = clampString(input.email, '', 160);
  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('กรุณากรอกอีเมลที่ถูกต้อง');
  }
  const cleanPassword = (input.password || '').trim();
  if (cleanPassword.length < 8) {
    throw new Error('รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร');
  }
  const cleanName = clampString(input.displayName, cleanEmail.split('@')[0], 120);
  const role: 'admin' | 'editor' = input.role === 'editor' ? 'editor' : 'admin';

  try {
    const created = await pb.collection(BLOG_ADMINS_COLLECTION).create({
      email: cleanEmail,
      emailVisibility: true,
      password: cleanPassword,
      passwordConfirm: cleanPassword,
      name: cleanName,
      role,
      isActive: true,
      verified: true,
    });

    const profile: AdminProfile = {
      uid: created.id,
      email: cleanEmail,
      displayName: cleanName,
      role,
      isActive: true,
    };

    await recordActivityLog({
      targetType: 'adminRole',
      targetId: created.id,
      targetTitle: cleanEmail,
      action: 'create',
      summary: `เพิ่มบัญชีทีมงานแอดมิน: ${cleanEmail} (${role})`,
      afterSnapshot: profile,
    });

    return profile;
  } catch (error) {
    throw new Error(formatPocketBaseError(error, 'เพิ่มบัญชีแอดมินไม่สำเร็จ'));
  }
}

export async function toggleBlogAdminActive(
  adminId: string,
  nextActive: boolean
): Promise<void> {
  const current = authRecordToBlogAdmin(pb.authStore.record);
  if (current && current.id === adminId && !nextActive) {
    throw new Error('ไม่สามารถปิดสิทธิ์บัญชีของตัวเองที่กำลังใช้งานอยู่ได้');
  }
  try {
    const before = await pb.collection(BLOG_ADMINS_COLLECTION).getOne(adminId);
    if (before.email === ADMIN_BOOTSTRAP_EMAIL && !nextActive) {
      throw new Error('ไม่สามารถปิดสิทธิ์บัญชีแอดมินหลักได้');
    }
    await pb.collection(BLOG_ADMINS_COLLECTION).update(adminId, {
      isActive: nextActive,
    });
    await recordActivityLog({
      targetType: 'adminRole',
      targetId: adminId,
      targetTitle: String(before.email || adminId),
      action: 'update',
      summary: `${nextActive ? 'เปิดสิทธิ์' : 'ระงับสิทธิ์'}แอดมินของ ${before.email || adminId}`,
      beforeSnapshot: { uid: adminId, email: before.email, isActive: before.isActive },
      afterSnapshot: { uid: adminId, email: before.email, isActive: nextActive },
    });
  } catch (error) {
    throw new Error(formatPocketBaseError(error, 'อัปเดตสิทธิ์แอดมินไม่สำเร็จ'));
  }
}

export async function revokeAdminRole(adminId: string): Promise<void> {
  const current = authRecordToBlogAdmin(pb.authStore.record);
  if (current && current.id === adminId) {
    throw new Error('ไม่สามารถลบบัญชีของตัวเองที่กำลังใช้งานอยู่ได้');
  }
  try {
    const beforeData = await pb.collection(BLOG_ADMINS_COLLECTION).getOne(adminId);
    if (beforeData.email === ADMIN_BOOTSTRAP_EMAIL) {
      throw new Error('ไม่สามารถลบบัญชีแอดมินหลักได้');
    }
    await pb.collection(BLOG_ADMINS_COLLECTION).delete(adminId);

    await recordActivityLog({
      targetType: 'adminRole',
      targetId: adminId,
      targetTitle: String(beforeData.email || adminId),
      action: 'delete',
      summary: `ลบบัญชีแอดมินของ ${beforeData.email || adminId}`,
      beforeSnapshot: {
        uid: adminId,
        email: beforeData.email,
        displayName: beforeData.name,
        role: beforeData.role,
      },
    });
  } catch (error) {
    throw new Error(formatPocketBaseError(error, 'ลบบัญชีแอดมินไม่สำเร็จ'));
  }
}

export async function fetchSiteSettings(): Promise<SiteSettings> {
  try {
    const record = await withColdStartRetry(async () => {
      try {
        return await pb
          .collection(SITE_SETTINGS_COLLECTION)
          .getFirstListItem('key="main"');
      } catch (err) {
        if (err instanceof ClientResponseError && err.status === 404) {
          return null;
        }
        throw err;
      }
    });

    if (!record) {
      return DEFAULT_SITE_SETTINGS;
    }

    const data = record as unknown as Partial<SiteSettings>;
    const merged: SiteSettings = {
      ...DEFAULT_SITE_SETTINGS,
      ...data,
      categories: sanitizeCategories(data.categories),
    };
    if (merged.navStoryLabel === 'THE STORY') {
      merged.navStoryLabel = DEFAULT_SITE_SETTINGS.navStoryLabel;
    }
    if (merged.lyricsHeading === 'BTS’ ‘ARIRANG’ Lyrics') {
      merged.lyricsHeading = DEFAULT_SITE_SETTINGS.lyricsHeading;
    }
    if (merged.allThingsHeading === 'ALL THINGS BTS') {
      merged.allThingsHeading = DEFAULT_SITE_SETTINGS.allThingsHeading;
    }
    if (merged.socialXUrl === 'https://x.com/_candyclover') {
      merged.socialXUrl = DEFAULT_SITE_SETTINGS.socialXUrl;
    }
    if (merged.socialFacebookUrl === 'https://www.facebook.com/bts.candyclover') {
      merged.socialFacebookUrl = DEFAULT_SITE_SETTINGS.socialFacebookUrl;
    }
    if (merged.socialInstagramUrl === 'https://www.instagram.com/_candyclover/') {
      merged.socialInstagramUrl = DEFAULT_SITE_SETTINGS.socialInstagramUrl;
    }
    if (merged.defaultPhotoCredit === 'Cr. Unkown') {
      merged.defaultPhotoCredit = DEFAULT_SITE_SETTINGS.defaultPhotoCredit;
    }
    if (
      merged.footerCopyright === '© 2013-2026 PRIZE FOR DICE. All rights reserved.' ||
      merged.footerCopyright === '© 2024-2026 PRIZE FOR DICE. All rights reserved.'
    ) {
      merged.footerCopyright = DEFAULT_SITE_SETTINGS.footerCopyright;
    }
    if (merged.manifestoQuote === '“เพราะเราไม่มีช้อยส์ไม่สำเร็จ เราต้องสำเร็จให้ได้สักทาง”') {
      merged.manifestoQuote = DEFAULT_SITE_SETTINGS.manifestoQuote;
    }
    if (merged.bannerKicker === 'www.prizefordice.com') {
      merged.bannerKicker = DEFAULT_SITE_SETTINGS.bannerKicker;
    }
    return merged;
  } catch (error) {
    console.warn('Could not load site settings from PocketBase, using defaults:', error);
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function saveSiteSettings(
  settings: SiteSettings,
  uid: string,
  options?: { logSummary?: string; logTargetType?: 'siteSettings' | 'category'; skipLog?: boolean }
): Promise<SiteSettings> {
  const sanitized: SiteSettings = {
    navStoryLabel: clampString(settings.navStoryLabel, DEFAULT_SITE_SETTINGS.navStoryLabel, 40),
    socialXUrl: sanitizeOptionalHttpsUrl(settings.socialXUrl, 300),
    socialFacebookUrl: sanitizeOptionalHttpsUrl(settings.socialFacebookUrl, 300),
    socialInstagramUrl: sanitizeOptionalHttpsUrl(settings.socialInstagramUrl, 300),
    showLatestSection: Boolean(settings.showLatestSection),
    latestHeading: clampString(settings.latestHeading, DEFAULT_SITE_SETTINGS.latestHeading, 80),
    showLyricsSection: Boolean(settings.showLyricsSection),
    lyricsHeading: clampString(settings.lyricsHeading, DEFAULT_SITE_SETTINGS.lyricsHeading, 100),
    showStorySection: Boolean(settings.showStorySection),
    marqueeTopText: clampString(settings.marqueeTopText, DEFAULT_SITE_SETTINGS.marqueeTopText, 60),
    marqueeBottomRightPrefix: clampString(
      settings.marqueeBottomRightPrefix,
      DEFAULT_SITE_SETTINGS.marqueeBottomRightPrefix,
      30
    ),
    showCriticSection: Boolean(settings.showCriticSection),
    criticHeading: clampString(settings.criticHeading, DEFAULT_SITE_SETTINGS.criticHeading, 80),
    showAllThingsSection: Boolean(settings.showAllThingsSection),
    allThingsHeading: clampString(
      settings.allThingsHeading,
      DEFAULT_SITE_SETTINGS.allThingsHeading,
      80
    ),
    showManifestoQuote: Boolean(settings.showManifestoQuote),
    manifestoQuote: clampString(
      settings.manifestoQuote,
      DEFAULT_SITE_SETTINGS.manifestoQuote,
      240
    ),
    showExpandingBanner: Boolean(settings.showExpandingBanner),
    bannerKicker: clampString(settings.bannerKicker, DEFAULT_SITE_SETTINGS.bannerKicker, 80),
    bannerLineOne: clampString(settings.bannerLineOne, DEFAULT_SITE_SETTINGS.bannerLineOne, 60),
    bannerLineTwoPrefix: clampString(
      settings.bannerLineTwoPrefix,
      DEFAULT_SITE_SETTINGS.bannerLineTwoPrefix,
      60
    ),
    bannerLineTwoAccent: clampString(
      settings.bannerLineTwoAccent,
      DEFAULT_SITE_SETTINGS.bannerLineTwoAccent,
      30
    ),
    defaultPhotoCredit: clampString(
      settings.defaultPhotoCredit,
      DEFAULT_SITE_SETTINGS.defaultPhotoCredit,
      60
    ),
    footerCopyright: clampString(
      settings.footerCopyright,
      DEFAULT_SITE_SETTINGS.footerCopyright,
      140
    ),
    categories: sanitizeCategories(settings.categories),
  };

  try {
    let existingRecord: Record<string, unknown> | null = null;
    try {
      existingRecord = await pb
        .collection(SITE_SETTINGS_COLLECTION)
        .getFirstListItem('key="main"');
    } catch (err) {
      if (!(err instanceof ClientResponseError && err.status === 404)) {
        throw err;
      }
    }

    const payload = {
      key: 'main',
      ...sanitized,
      updatedBy: uid,
    };

    if (existingRecord && typeof existingRecord.id === 'string') {
      await pb.collection(SITE_SETTINGS_COLLECTION).update(existingRecord.id, payload);
    } else {
      await pb.collection(SITE_SETTINGS_COLLECTION).create(payload);
    }

    if (!options?.skipLog) {
      const targetType = options?.logTargetType || 'siteSettings';
      const beforeNormalized: SiteSettings = existingRecord
        ? {
            ...DEFAULT_SITE_SETTINGS,
            ...(existingRecord as unknown as Partial<SiteSettings>),
            categories: sanitizeCategories(existingRecord.categories),
          }
        : DEFAULT_SITE_SETTINGS;

      await recordActivityLog({
        targetType,
        targetId: 'main',
        targetTitle:
          targetType === 'category'
            ? 'หมวดหมู่บทความเว็บไซต์'
            : 'การตั้งค่าหน้าเว็บไซต์หลัก',
        action: existingRecord ? 'update' : 'create',
        summary:
          options?.logSummary ||
          (targetType === 'category'
            ? 'แก้ไข / อัปเดตรายการหมวดหมู่'
            : 'แก้ไขการตั้งค่าหน้าเว็บหลัก / แบนเนอร์'),
        beforeSnapshot: beforeNormalized,
        afterSnapshot: sanitized,
        actorUid: uid,
      });
    }

    return sanitized;
  } catch (error) {
    throw new Error(formatPocketBaseError(error, 'บันทึกการตั้งค่าเว็บไซต์ไม่สำเร็จ'));
  }
}

function normalizeVisibilityPayload(raw: unknown): ContentVisibility {
  if (!raw || typeof raw !== 'object') {
    return { hiddenIds: [], deletedIds: [] };
  }
  const rec = raw as { hiddenIds?: unknown; deletedIds?: unknown };
  const cleanList = (arr: unknown): string[] => {
    if (!Array.isArray(arr)) return [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const item of arr) {
      if (typeof item !== 'string') continue;
      const slug = sanitizeSlug(item);
      if (!slug || seen.has(slug)) continue;
      seen.add(slug);
      out.push(slug);
    }
    return out;
  };
  return {
    hiddenIds: cleanList(rec.hiddenIds),
    deletedIds: cleanList(rec.deletedIds),
  };
}

export async function fetchContentVisibility(): Promise<ContentVisibility> {
  try {
    const record = await withColdStartRetry(async () => {
      try {
        return await pb
          .collection(SITE_SETTINGS_COLLECTION)
          .getFirstListItem(`key="${CONTENT_VISIBILITY_KEY}"`);
      } catch (err) {
        if (err instanceof ClientResponseError && err.status === 404) {
          return null;
        }
        throw err;
      }
    });
    if (!record) return { hiddenIds: [], deletedIds: [] };
    return normalizeVisibilityPayload((record as Record<string, unknown>).categories);
  } catch (error) {
    console.warn('Could not load content visibility from PocketBase:', error);
    return { ...EMPTY_CONTENT_VISIBILITY, hiddenIds: [], deletedIds: [] };
  }
}

export async function saveContentVisibility(
  visibility: ContentVisibility,
  uid: string
): Promise<ContentVisibility> {
  const sanitized = normalizeVisibilityPayload(visibility);
  try {
    let existingRecord: Record<string, unknown> | null = null;
    try {
      existingRecord = await pb
        .collection(SITE_SETTINGS_COLLECTION)
        .getFirstListItem(`key="${CONTENT_VISIBILITY_KEY}"`);
    } catch (err) {
      if (!(err instanceof ClientResponseError && err.status === 404)) {
        throw err;
      }
    }

    const payload = {
      key: CONTENT_VISIBILITY_KEY,
      categories: sanitized,
      updatedBy: uid,
    };

    if (existingRecord && typeof existingRecord.id === 'string') {
      await pb.collection(SITE_SETTINGS_COLLECTION).update(existingRecord.id, payload);
    } else {
      await pb.collection(SITE_SETTINGS_COLLECTION).create(payload);
    }
    return sanitized;
  } catch (error) {
    throw new Error(formatPocketBaseError(error, 'บันทึกสถานะการซ่อน/ลบเนื้อหาไม่สำเร็จ'));
  }
}

export async function setArticleVisibilityState(
  articleId: string,
  state: 'visible' | 'hidden' | 'deleted',
  uid: string
): Promise<ContentVisibility> {
  const slug = sanitizeSlug(articleId);
  const current = await fetchContentVisibility();
  const nextHidden = new Set(current.hiddenIds);
  const nextDeleted = new Set(current.deletedIds);

  const hadHidden = nextHidden.has(slug);
  const hadDeleted = nextDeleted.has(slug);

  if (state === 'visible') {
    nextHidden.delete(slug);
    nextDeleted.delete(slug);
  } else if (state === 'hidden') {
    nextHidden.add(slug);
    nextDeleted.delete(slug);
  } else {
    nextHidden.delete(slug);
    nextDeleted.add(slug);
  }

  const changed =
    hadHidden !== nextHidden.has(slug) || hadDeleted !== nextDeleted.has(slug);
  if (!changed) return current;

  return saveContentVisibility(
    {
      hiddenIds: Array.from(nextHidden),
      deletedIds: Array.from(nextDeleted),
    },
    uid
  );
}

export async function fetchPublishedArticles(): Promise<CmsArticle[]> {
  try {
    const result = await withColdStartRetry(() =>
      pb.collection(ARTICLES_COLLECTION).getList(1, 200, {
        filter: 'status = "published"',
        sort: 'sortOrder,-created',
      })
    );
    return result.items.map((d) => mapPocketBaseRecordToArticle(d as Record<string, unknown>));
  } catch (error) {
    console.warn('Could not load published articles from PocketBase:', error);
    return [];
  }
}

export async function fetchAllArticlesForAdmin(): Promise<CmsArticle[]> {
  try {
    const list = await withColdStartRetry(() =>
      pb.collection(ARTICLES_COLLECTION).getFullList({
        sort: 'sortOrder,-created',
      })
    );
    return list.map((d) => mapPocketBaseRecordToArticle(d as Record<string, unknown>));
  } catch (error) {
    throw new Error(formatPocketBaseError(error, 'โหลดรายการบทความแอดมินไม่สำเร็จ'));
  }
}

function buildArticlePayload(input: CmsArticle, slug: string, ownerId: string) {
  const validCategory = normalizeEditorialCategory(input.category);

  const status: ArticleStatus = input.status === 'draft' ? 'draft' : 'published';
  const cleanBody = (input.body || [])
    .map((p) => p.trim().slice(0, 5000))
    .filter(Boolean)
    .slice(0, 80);

  if (cleanBody.length === 0) {
    cleanBody.push(clampString(input.excerpt, 'เนื้อหาบทความ PRIZE FOR DICE', 500));
  }

  const payload: Record<string, unknown> = {
    slug,
    title: clampString(input.title, 'บทความใหม่ PRIZE FOR DICE', 240),
    category: validCategory,
    status,
    author: clampString(input.author, 'PRIZE FOR DICE', 80),
    date: clampString(input.date, 'December 18, 2026', 60),
    readTime: clampString(input.readTime, '4 min read', 40),
    excerpt: clampString(input.excerpt, cleanBody[0], 500),
    body: cleanBody,
    ownerId,
    image: sanitizeImagePath(input.image, 500),
    inlineImage: sanitizeImagePath(input.inlineImage, 500),
    inlineCaption: clampString(input.inlineCaption, '', 120),
    heroBgText: clampString(input.heroBgText, '', 40),
    leadHeading: clampString(input.leadHeading, '', 320),
    callouts: Array.isArray(input.callouts)
      ? input.callouts.slice(0, 10).map((c) => ({
          title: clampString(c.title, 'ICYMI', 200),
          body: clampString(c.body, '', 2000),
        }))
      : [],
    bulletHighlights: Array.isArray(input.bulletHighlights)
      ? input.bulletHighlights.slice(0, 20).map((b) => ({
          bold: clampString(b.bold, '', 160),
          text: clampString(b.text, '', 1000),
        }))
      : [],
    originalLyrics: Array.isArray(input.originalLyrics) ? input.originalLyrics.slice(0, 30) : [],
    thaiLyrics: Array.isArray(input.thaiLyrics) ? input.thaiLyrics.slice(0, 30) : [],
    tags: Array.isArray(input.tags)
      ? input.tags
          .map((t) => t.trim().slice(0, 60))
          .filter(Boolean)
          .slice(0, 10)
      : [],
    sortOrder:
      typeof input.sortOrder === 'number' && Number.isFinite(input.sortOrder)
        ? input.sortOrder
        : 0,
  };

  if (input.translations && typeof input.translations === 'object') {
    const allowedLangs = ['th', 'en', 'zh', 'ja', 'ko'] as const;
    const cleanTranslations: Record<string, Record<string, unknown>> = {};
    for (const code of allowedLangs) {
      const entry = input.translations[code];
      if (!entry || typeof entry !== 'object') continue;
      const locObj: Record<string, unknown> = {};
      const tTitle = clampString(entry.title, '', 240);
      const tLead = clampString(entry.leadHeading, '', 320);
      const tExcerpt = clampString(entry.excerpt, '', 500);
      const tBody = Array.isArray(entry.body)
        ? entry.body
            .map((p) => (typeof p === 'string' ? p.trim().slice(0, 5000) : ''))
            .filter(Boolean)
            .slice(0, 40)
        : [];
      if (tTitle) locObj.title = tTitle;
      if (tLead) locObj.leadHeading = tLead;
      if (tExcerpt) locObj.excerpt = tExcerpt;
      if (tBody.length > 0) locObj.body = tBody;
      if (Object.keys(locObj).length > 0) {
        cleanTranslations[code] = locObj;
      }
    }
    if (Object.keys(cleanTranslations).length > 0) {
      payload.translations = cleanTranslations;
    }
  }

  return payload;
}

async function findArticleRecordBySlug(slug: string): Promise<Record<string, unknown> | null> {
  try {
    return await pb
      .collection(ARTICLES_COLLECTION)
      .getFirstListItem(`slug = "${escapePbFilterValue(slug)}"`);
  } catch (err) {
    if (err instanceof ClientResponseError && err.status === 404) {
      return null;
    }
    throw err;
  }
}

export async function saveArticleToPocketBase(
  article: CmsArticle,
  uid: string,
  options?: { skipLog?: boolean; customSummary?: string }
): Promise<CmsArticle> {
  const slug = sanitizeSlug(article.id);

  try {
    const existingData = article.pbRecordId
      ? await pb
          .collection(ARTICLES_COLLECTION)
          .getOne(article.pbRecordId)
          .catch(() => findArticleRecordBySlug(slug))
      : await findArticleRecordBySlug(slug);

    const ownerId =
      existingData && typeof existingData.ownerId === 'string' && existingData.ownerId
        ? existingData.ownerId
        : uid;

    const payload = buildArticlePayload(article, slug, ownerId);
    const savedRec =
      existingData && typeof existingData.id === 'string'
        ? await pb.collection(ARTICLES_COLLECTION).update(existingData.id, payload)
        : await pb.collection(ARTICLES_COLLECTION).create(payload);

    const savedResult = mapPocketBaseRecordToArticle(savedRec as Record<string, unknown>);

    await setArticleVisibilityState(
      slug,
      savedResult.status === 'draft' ? 'hidden' : 'visible',
      uid
    );

    if (!options?.skipLog) {
      const action: ActivityLogAction = existingData ? 'update' : 'create';
      await recordActivityLog({
        targetType: 'article',
        targetId: slug,
        targetTitle: savedResult.title,
        action,
        summary:
          options?.customSummary ||
          (action === 'create'
            ? `เพิ่มบทความใหม่ “${savedResult.title}” (${savedResult.category})`
            : `แก้ไขบทความ “${savedResult.title}”`),
        beforeSnapshot: existingData
          ? mapPocketBaseRecordToArticle(existingData)
          : undefined,
        afterSnapshot: savedResult,
        actorUid: uid,
      });
    }

    return savedResult;
  } catch (error) {
    throw new Error(formatPocketBaseError(error, 'บันทึกบทความไม่สำเร็จ'));
  }
}

export async function deleteArticleFromPocketBase(
  articleId: string,
  options?: {
    skipLog?: boolean;
    customSummary?: string;
    uid?: string;
    fallbackSnapshot?: CmsArticle;
    markAsDeletedDefault?: boolean;
  }
): Promise<void> {
  const slug = sanitizeSlug(articleId);
  try {
    const existing = await findArticleRecordBySlug(slug);
    let beforeSnapshot: CmsArticle | undefined = options?.fallbackSnapshot;

    if (existing && typeof existing.id === 'string') {
      beforeSnapshot = mapPocketBaseRecordToArticle(existing);
      await pb.collection(ARTICLES_COLLECTION).delete(existing.id);
    }

    if (options?.markAsDeletedDefault !== false && options?.uid) {
      await setArticleVisibilityState(slug, 'deleted', options.uid);
    }

    if (!options?.skipLog && (existing || beforeSnapshot)) {
      const title = beforeSnapshot?.title || slug;
      await recordActivityLog({
        targetType: 'article',
        targetId: slug,
        targetTitle: title,
        action: 'delete',
        summary: options?.customSummary || `ลบบทความ “${title}”`,
        beforeSnapshot,
        actorUid: options?.uid,
      });
    }
  } catch (error) {
    throw new Error(formatPocketBaseError(error, 'ลบบทความไม่สำเร็จ'));
  }
}

export async function restoreFromActivityLog(
  log: ActivityLogEntry,
  uid: string
): Promise<{ message: string; updatedSettings?: SiteSettings }> {
  if (log.targetType === 'siteSettings' || log.targetType === 'category') {
    const rawJson = log.beforeSnapshot || log.afterSnapshot;
    if (!rawJson) {
      throw new Error('ไม่มีข้อมูลสแนปช็อตสำหรับการกู้คืนรายการนี้');
    }
    const parsed = JSON.parse(rawJson) as SiteSettings;
    const saved = await saveSiteSettings(parsed, uid, { skipLog: true });
    await recordActivityLog({
      targetType: log.targetType,
      targetId: log.targetId,
      targetTitle: log.targetTitle,
      action: 'restore',
      summary: `กู้คืน${log.targetType === 'category' ? 'หมวดหมู่' : 'การตั้งค่าเว็บ'}จากประวัติ: ${log.summary}`,
      afterSnapshot: saved,
      actorUid: uid,
    });
    return {
      message: `กู้คืน ${log.targetTitle} สำเร็จแล้ว`,
      updatedSettings: saved,
    };
  }

  if (log.targetType === 'adminRole') {
    throw new Error(
      'เพื่อความปลอดภัย บัญชีแอดมินที่ถูกลบไม่สามารถกู้คืนรหัสผ่านอัตโนมัติได้ กรุณาสร้างบัญชีใหม่ในแท็บทีมงาน'
    );
  }

  if (log.action === 'create') {
    await deleteArticleFromPocketBase(log.targetId, {
      skipLog: true,
      uid,
      markAsDeletedDefault: true,
    });
    await recordActivityLog({
      targetType: 'article',
      targetId: log.targetId,
      targetTitle: log.targetTitle,
      action: 'restore',
      summary: `ย้อนกลับการเพิ่มบทความ “${log.targetTitle}”`,
      beforeSnapshot: log.afterSnapshot,
      actorUid: uid,
    });
    return { message: `ย้อนกลับการเพิ่มบทความ “${log.targetTitle}” แล้ว` };
  }

  const snapshotStr = log.beforeSnapshot || log.afterSnapshot;
  if (!snapshotStr) {
    throw new Error('ไม่มีข้อมูลสำรองในประวัติสำหรับบทความนี้');
  }
  const restoredArticle = JSON.parse(snapshotStr) as CmsArticle;
  const saved = await saveArticleToPocketBase(restoredArticle, uid, { skipLog: true });
  await recordActivityLog({
    targetType: 'article',
    targetId: saved.id,
    targetTitle: saved.title,
    action: 'restore',
    summary: `กู้คืนบทความ “${saved.title}” จากประวัติ (${log.action === 'delete' ? 'ที่ถูกลบ' : 'ก่อนแก้ไข'})`,
    afterSnapshot: saved,
    actorUid: uid,
  });
  return { message: `กู้คืนบทความ “${saved.title}” เรียบร้อยแล้ว` };
}

export async function seedDefaultArticlesToPocketBase(
  entries: EditorialEntry[],
  uid: string
): Promise<number> {
  try {
    const [existingList, visibility] = await Promise.all([
      pb.collection(ARTICLES_COLLECTION).getFullList({
        fields: 'id,slug',
      }),
      fetchContentVisibility(),
    ]);
    const existingSlugs = new Set(
      existingList.map((d) => (typeof d.slug === 'string' ? d.slug : d.id))
    );
    const deletedSet = new Set(visibility.deletedIds);
    const hiddenSet = new Set(visibility.hiddenIds);

    let count = 0;
    for (const [idx, entry] of entries.entries()) {
      const slug = sanitizeSlug(entry.id);
      if (existingSlugs.has(slug) || deletedSet.has(slug)) continue;

      const payload = buildArticlePayload(
        {
          ...entry,
          status: hiddenSet.has(slug) ? 'draft' : 'published',
          sortOrder: idx + 1,
        },
        slug,
        uid
      );
      await pb.collection(ARTICLES_COLLECTION).create(payload);
      count += 1;
    }

    if (count > 0) {
      await recordActivityLog({
        targetType: 'article',
        targetId: 'seed-defaults',
        targetTitle: `นำเข้าบทความตั้งต้น ${count} รายการ`,
        action: 'create',
        summary: `นำเข้าบทความตั้งต้นเข้าสู่ฐานข้อมูล PocketBase จำนวน ${count} รายการ`,
        actorUid: uid,
      });
    }
    return count;
  } catch (error) {
    throw new Error(formatPocketBaseError(error, 'นำเข้าบทความตั้งต้นไม่สำเร็จ'));
  }
}

export async function saveArticleCoverImageToPocketBase(
  article: CmsArticle,
  imageUrl: string,
  uid: string,
  caption?: string
): Promise<CmsArticle> {
  const cleanUrl = sanitizeImagePath(imageUrl, 500);
  if (!cleanUrl) {
    throw new Error('ลิงก์รูปภาพไม่ถูกต้อง (ต้องขึ้นต้นด้วย https:// หรือ /)');
  }
  const updated: CmsArticle = {
    ...article,
    image: cleanUrl,
    inlineImage: cleanUrl,
    inlineCaption: caption !== undefined ? caption : article.inlineCaption,
  };
  return saveArticleToPocketBase(updated, uid, {
    customSummary: `อัปเดตรูปปกบทความ “${article.title || article.id}”`,
  });
}

export interface CmsBackupPayload {
  version: 1;
  exportedAt: string;
  sourceOrigin: string;
  siteSettings: SiteSettings;
  contentVisibility: ContentVisibility;
  articles: CmsArticle[];
}

export function buildCmsBackupPayload(input: {
  siteSettings: SiteSettings;
  contentVisibility: ContentVisibility;
  articles: CmsArticle[];
}): CmsBackupPayload {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    sourceOrigin: typeof window !== 'undefined' ? window.location.origin : '',
    siteSettings: input.siteSettings,
    contentVisibility: input.contentVisibility,
    articles: input.articles,
  };
}

export async function importCmsBackupToPocketBase(
  raw: unknown,
  uid: string
): Promise<{
  articlesCount: number;
  settingsImported: boolean;
  visibilityImported: boolean;
  siteSettings?: SiteSettings;
  contentVisibility?: ContentVisibility;
}> {
  if (!raw || typeof raw !== 'object') {
    throw new Error('รูปแบบไฟล์สำรองไม่ถูกต้อง');
  }
  const data = raw as Partial<CmsBackupPayload>;

  let settingsImported = false;
  let savedSettings: SiteSettings | undefined;
  if (data.siteSettings && typeof data.siteSettings === 'object') {
    savedSettings = await saveSiteSettings(data.siteSettings as SiteSettings, uid, {
      skipLog: true,
    });
    settingsImported = true;
  }

  let visibilityImported = false;
  let savedVisibility: ContentVisibility | undefined;
  if (data.contentVisibility && typeof data.contentVisibility === 'object') {
    savedVisibility = await saveContentVisibility(
      data.contentVisibility as ContentVisibility,
      uid
    );
    visibilityImported = true;
  }

  let articlesCount = 0;
  if (Array.isArray(data.articles)) {
    for (const item of data.articles) {
      if (!item || typeof item !== 'object' || typeof item.id !== 'string') continue;
      await saveArticleToPocketBase(
        {
          ...item,
          pbRecordId: undefined,
        } as CmsArticle,
        uid,
        { skipLog: true }
      );
      articlesCount += 1;
    }
  }

  await recordActivityLog({
    targetType: 'siteSettings',
    targetId: 'json-import',
    targetTitle: 'นำเข้าข้อมูลสำรอง (JSON)',
    action: 'restore',
    summary: `นำเข้าข้อมูลสำรอง: บทความ ${articlesCount} รายการ${settingsImported ? ' + ตั้งค่าเว็บ' : ''}${visibilityImported ? ' + สถานะซ่อน/ลบ' : ''}`,
    actorUid: uid,
  });

  return {
    articlesCount,
    settingsImported,
    visibilityImported,
    siteSettings: savedSettings,
    contentVisibility: savedVisibility,
  };
}

