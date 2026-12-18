import { ClientResponseError } from 'pocketbase';
import {
  formatPocketBaseError,
  getCurrentBlogAdmin,
  pb,
  withColdStartRetry,
} from '../pocketbase';
import { MediaAssetItem } from '../types/cms';
import { ARTICLES_COLLECTION } from './cmsService';

export const MEDIA_ASSETS_COLLECTION = 'media_assets';

export interface MediaUploadResult {
  url: string;
  asset: MediaAssetItem;
  reused: boolean;
}

export const IMAGE_FILE_INPUT_ACCEPT =
  'image/jpeg,image/png,image/webp,image/gif,image/avif';

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
]);

const ALLOWED_IMAGE_EXT_REGEX = /\.(jpe?g|png|webp|gif|avif)$/i;
const VIDEO_FILE_REGEX =
  /^video\/|\.(mp4|mov|m4v|webm|avi|mkv|wmv|flv|3gp|ogv|mpeg|mpg)$/i;

const MAX_RAW_FILE_BYTES = 15 * 1024 * 1024; // 15 MB input limit
const TARGET_MAX_BYTES = 250 * 1024; // 250 KB target ceiling (100-250 KB sweet spot)
const MAX_DIMENSION_PX = 1600;

export function buildPocketBaseFileUrl(record: {
  id: string;
  collectionId?: string;
  collectionName?: string;
  file: string;
}): string {
  const configuredEnv = (import.meta.env.VITE_POCKETBASE_URL as string | undefined)?.trim();
  if (configuredEnv) {
    return pb.files.getURL(record, record.file);
  }
  const collectionSegment = record.collectionName || record.collectionId || MEDIA_ASSETS_COLLECTION;
  return `/api/files/${encodeURIComponent(collectionSegment)}/${encodeURIComponent(
    record.id
  )}/${encodeURIComponent(record.file)}`;
}

function mapRecordToMediaAsset(rec: Record<string, unknown>): MediaAssetItem {
  const file = typeof rec.file === 'string' ? rec.file : '';
  const id = typeof rec.id === 'string' ? rec.id : '';
  return {
    id,
    file,
    url: buildPocketBaseFileUrl({
      id,
      collectionId: typeof rec.collectionId === 'string' ? rec.collectionId : undefined,
      collectionName:
        typeof rec.collectionName === 'string' ? rec.collectionName : MEDIA_ASSETS_COLLECTION,
      file,
    }),
    sha256: typeof rec.sha256 === 'string' ? rec.sha256 : '',
    originalName: typeof rec.originalName === 'string' ? rec.originalName : file,
    mimeType: typeof rec.mimeType === 'string' ? rec.mimeType : 'image/webp',
    sizeBytes: typeof rec.sizeBytes === 'number' ? rec.sizeBytes : 0,
    width: typeof rec.width === 'number' ? rec.width : 0,
    height: typeof rec.height === 'number' ? rec.height : 0,
    uploadedBy: typeof rec.uploadedBy === 'string' ? rec.uploadedBy : '',
    created: typeof rec.created === 'string' ? rec.created : '',
  };
}

export function validateImageFileOnly(file: File): void {
  const mime = (file.type || '').toLowerCase();
  const name = file.name || '';

  if (VIDEO_FILE_REGEX.test(mime) || VIDEO_FILE_REGEX.test(name)) {
    throw new Error(
      'ไม่รองรับไฟล์วิดีโอหรือคลิป กรุณาเลือกเฉพาะไฟล์รูปภาพเท่านั้น (.jpg, .png, .webp, .gif, .avif)'
    );
  }

  const mimeOk = mime ? ALLOWED_IMAGE_MIME_TYPES.has(mime) : true;
  const extOk = ALLOWED_IMAGE_EXT_REGEX.test(name);

  if (!mimeOk || !extOk) {
    throw new Error(
      'รองรับเฉพาะไฟล์รูปภาพ .jpg, .jpeg, .png, .webp, .gif และ .avif เท่านั้น (ไม่รองรับคลิปวิดีโอหรือไฟล์ประเภทอื่น)'
    );
  }

  if (file.size <= 0) {
    throw new Error('ไฟล์รูปภาพไม่ถูกต้องหรือมีขนาด 0 ไบต์');
  }

  if (file.size > MAX_RAW_FILE_BYTES) {
    throw new Error('ไฟล์รูปภาพมีขนาดใหญ่เกิน 15 MB กรุณาย่อขนาดไฟล์ก่อนอัปโหลด');
  }
}

function sanitizeBaseFilename(rawName: string): string {
  const withoutExt = rawName.replace(/\.[^.]+$/, '');
  const slug = withoutExt
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
  return slug || 'dice-photo';
}

function getFileExtension(file: File): string {
  const match = file.name.toLowerCase().match(/\.([a-z0-9]+)$/);
  if (match && ['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif'].includes(match[1])) {
    return match[1] === 'jpeg' ? 'jpg' : match[1];
  }
  if (file.type === 'image/png') return 'png';
  if (file.type === 'image/webp') return 'webp';
  if (file.type === 'image/gif') return 'gif';
  if (file.type === 'image/avif') return 'avif';
  return 'jpg';
}

async function renderCanvasBlob(
  img: HTMLImageElement,
  targetW: number,
  targetH: number,
  mime: string,
  quality: number
): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, targetW, targetH);
  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob((res) => resolve(res), mime, quality);
  });
}

/**
 * Compress & convert images to WebP targeting 100-250 KB to optimize Hostinger shared disk & inodes.
 */
async function prepareOptimizedWebpImage(file: File): Promise<{
  blob: Blob;
  ext: string;
  contentType: string;
  width: number;
  height: number;
}> {
  validateImageFileOnly(file);

  const originalExt = getFileExtension(file);
  const originalMime =
    file.type || `image/${originalExt === 'jpg' ? 'jpeg' : originalExt}`;

  // Preserve animated GIFs directly (capped at 4 MB)
  if (originalExt === 'gif') {
    if (file.size > 4 * 1024 * 1024) {
      throw new Error('ไฟล์ GIF ต้องมีขนาดไม่เกิน 4 MB');
    }
    return {
      blob: file,
      ext: 'gif',
      contentType: 'image/gif',
      width: 0,
      height: 0,
    };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('ไม่สามารถอ่านข้อมูลไฟล์รูปภาพนี้ได้'));
      el.src = objectUrl;
    });

    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;

    // Keep already-compact WebP/AVIF untouched
    if (
      (originalExt === 'webp' || originalExt === 'avif') &&
      file.size <= TARGET_MAX_BYTES &&
      natW <= MAX_DIMENSION_PX &&
      natH <= MAX_DIMENSION_PX
    ) {
      return {
        blob: file,
        ext: originalExt,
        contentType: originalMime,
        width: natW,
        height: natH,
      };
    }

    const baseScale =
      natW > MAX_DIMENSION_PX || natH > MAX_DIMENSION_PX
        ? Math.min(MAX_DIMENSION_PX / natW, MAX_DIMENSION_PX / natH)
        : 1;
    let targetW = Math.max(1, Math.round(natW * baseScale));
    let targetH = Math.max(1, Math.round(natH * baseScale));

    const qualities = [0.84, 0.74, 0.64, 0.52];
    let bestBlob: Blob | null = null;
    let finalW = targetW;
    let finalH = targetH;

    for (const quality of qualities) {
      const candidate = await renderCanvasBlob(img, targetW, targetH, 'image/webp', quality);
      if (!candidate || candidate.size === 0) continue;
      bestBlob = candidate;
      finalW = targetW;
      finalH = targetH;
      if (candidate.size <= TARGET_MAX_BYTES) {
        break;
      }
    }

    // Extra downscale pass if high-detail image still exceeds 250 KB
    if (bestBlob && bestBlob.size > TARGET_MAX_BYTES && Math.max(targetW, targetH) > 1200) {
      const compactScale = 1200 / Math.max(targetW, targetH);
      targetW = Math.max(1, Math.round(targetW * compactScale));
      targetH = Math.max(1, Math.round(targetH * compactScale));
      const compactCandidate = await renderCanvasBlob(
        img,
        targetW,
        targetH,
        'image/webp',
        0.72
      );
      if (compactCandidate && compactCandidate.size < bestBlob.size) {
        bestBlob = compactCandidate;
        finalW = targetW;
        finalH = targetH;
      }
    }

    if (!bestBlob) {
      return {
        blob: file,
        ext: originalExt,
        contentType: originalMime,
        width: natW,
        height: natH,
      };
    }

    const outExt = bestBlob.type === 'image/webp' ? 'webp' : originalExt;
    return {
      blob: bestBlob,
      ext: outExt,
      contentType: bestBlob.type || 'image/webp',
      width: finalW,
      height: finalH,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function computeBlobSha256(blob: Blob): Promise<string> {
  const buf = await blob.arrayBuffer();
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const hashBuf = await crypto.subtle.digest('SHA-256', buf);
    const bytes = Array.from(new Uint8Array(hashBuf));
    return bytes.map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `len-${blob.size}`;
}

export async function uploadImageToPocketBase(
  file: File,
  onProgress?: (percent: number) => void
): Promise<MediaUploadResult> {
  const admin = getCurrentBlogAdmin();
  if (!admin) {
    throw new Error('กรุณาเข้าสู่ระบบแอดมินก่อนอัปโหลดรูปภาพ');
  }

  onProgress?.(12);
  const { blob, ext, contentType, width, height } = await prepareOptimizedWebpImage(file);
  onProgress?.(38);

  const sha256 = await computeBlobSha256(blob);
  onProgress?.(55);

  // Deduplication check: reuse existing PocketBase media record with identical hash
  try {
    const existing = await withColdStartRetry(async () => {
      try {
        return await pb
          .collection(MEDIA_ASSETS_COLLECTION)
          .getFirstListItem(`sha256 = "${sha256}"`);
      } catch (err) {
        if (err instanceof ClientResponseError && err.status === 404) {
          return null;
        }
        throw err;
      }
    });

    if (existing) {
      const asset = mapRecordToMediaAsset(existing as Record<string, unknown>);
      onProgress?.(100);
      return { url: asset.url, asset, reused: true };
    }
  } catch {
    // Proceed with upload if dedupe lookup fails softly
  }

  const cleanSlug = sanitizeBaseFilename(file.name);
  const finalFileName = `${cleanSlug}-${Date.now().toString(36)}.${ext}`;
  const uploadFile = new File([blob], finalFileName, { type: contentType });

  const formData = new FormData();
  formData.append('file', uploadFile);
  formData.append('sha256', sha256);
  formData.append('originalName', file.name.slice(0, 180));
  formData.append('mimeType', contentType);
  formData.append('sizeBytes', String(blob.size));
  formData.append('width', String(width));
  formData.append('height', String(height));
  formData.append('uploadedBy', admin.id);

  onProgress?.(78);
  try {
    const created = await pb.collection(MEDIA_ASSETS_COLLECTION).create(formData);
    const asset = mapRecordToMediaAsset(created as Record<string, unknown>);
    onProgress?.(100);
    return { url: asset.url, asset, reused: false };
  } catch (error) {
    throw new Error(formatPocketBaseError(error, 'อัปโหลดรูปภาพไปยัง PocketBase ไม่สำเร็จ'));
  }
}

export async function fetchMediaAssets(maxItems = 60): Promise<MediaAssetItem[]> {
  try {
    const result = await withColdStartRetry(() =>
      pb.collection(MEDIA_ASSETS_COLLECTION).getList(1, Math.min(100, Math.max(10, maxItems)), {
        sort: '-created',
      })
    );
    return result.items.map((d) => mapRecordToMediaAsset(d as Record<string, unknown>));
  } catch (error) {
    if (error instanceof ClientResponseError && error.status === 404) {
      return [];
    }
    throw new Error(formatPocketBaseError(error, 'โหลดคลังสื่อไม่สำเร็จ'));
  }
}

/**
 * Protect referenced media files from accidental deletion by scanning all articles first.
 */
export async function deleteMediaAssetSafely(asset: MediaAssetItem): Promise<void> {
  try {
    const articles = await withColdStartRetry(() =>
      pb.collection(ARTICLES_COLLECTION).getFullList({
        fields: 'id,slug,title,image,inlineImage,body',
      })
    );

    const needles = [asset.url, asset.file].filter(Boolean);
    for (const art of articles) {
      const textParts = [
        typeof art.image === 'string' ? art.image : '',
        typeof art.inlineImage === 'string' ? art.inlineImage : '',
        Array.isArray(art.body) ? art.body.join('\n') : '',
      ].join('\n');

      if (needles.some((needle) => textParts.includes(needle))) {
        const title =
          typeof art.title === 'string' && art.title ? art.title : String(art.slug || art.id);
        throw new Error(
          `ไม่สามารถลบรูปนี้ได้ เนื่องจากกำลังถูกใช้งานอยู่ในบทความ “${title}”`
        );
      }
    }

    await pb.collection(MEDIA_ASSETS_COLLECTION).delete(asset.id);
  } catch (error) {
    throw new Error(formatPocketBaseError(error, 'ไม่สามารถลบรูปภาพออกจากคลังได้'));
  }
}
