import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FolderOpen,
  HardDrive,
  Loader2,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  deleteMediaAssetSafely,
  fetchMediaAssets,
  IMAGE_FILE_INPUT_ACCEPT,
  uploadImageToPocketBase,
  validateImageFileOnly,
} from '../services/mediaUploadService';
import { MediaAssetItem } from '../types/cms';

interface ImageDeviceUploaderProps {
  onUploaded: (url: string, originalFileName: string) => void;
  variant?: 'compact' | 'panel';
  buttonLabel?: string;
}

function formatBytesCompact(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const ImageDeviceUploader: React.FC<ImageDeviceUploaderProps> = ({
  onUploaded,
  variant = 'compact',
  buttonLabel = 'อัปโหลดรูปจากเครื่อง (PocketBase)',
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Existing PocketBase media library reuse
  const [showLibrary, setShowLibrary] = useState(false);
  const [loadingLibrary, setLoadingLibrary] = useState(false);
  const [assets, setAssets] = useState<MediaAssetItem[]>([]);
  const [deletingAssetId, setDeletingAssetId] = useState<string | null>(null);

  const loadLibrary = async () => {
    setLoadingLibrary(true);
    setErrorMsg(null);
    try {
      const list = await fetchMediaAssets(48);
      setAssets(list);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'โหลดคลังสื่อจาก PocketBase ไม่สำเร็จ'
      );
    } finally {
      setLoadingLibrary(false);
    }
  };

  const handleToggleLibrary = () => {
    const next = !showLibrary;
    setShowLibrary(next);
    if (next) {
      void loadLibrary();
    }
  };

  const processSelectedFile = async (file: File | undefined | null) => {
    if (!file || uploading) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      validateImageFileOnly(file);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'ไม่รองรับไฟล์นี้ กรุณาเลือกไฟล์รูปภาพเท่านั้น'
      );
      return;
    }

    setUploading(true);
    setProgress(8);
    try {
      const result = await uploadImageToPocketBase(file, setProgress);
      onUploaded(result.url, file.name);
      const sizeStr = formatBytesCompact(result.asset.sizeBytes);
      setSuccessMsg(
        result.reused
          ? `พบรูปนี้ในคลังแล้ว ใช้รูปเดิมซ้ำทันที (${sizeStr}) เพื่อประหยัดพื้นที่`
          : `บีบอัด WebP (${sizeStr}) และอัปโหลดขึ้น PocketBase แล้ว`
      );
      if (showLibrary) {
        setAssets((prev) => {
          const rest = prev.filter((a) => a.id !== result.asset.id);
          return [result.asset, ...rest];
        });
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'อัปโหลดรูปภาพไม่สำเร็จ กรุณาลองใหม่'
      );
    } finally {
      setUploading(false);
      setProgress(0);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDeleteAsset = async (
    e: React.MouseEvent,
    asset: MediaAssetItem
  ) => {
    e.stopPropagation();
    if (deletingAssetId) return;
    setDeletingAssetId(asset.id);
    setErrorMsg(null);
    try {
      await deleteMediaAssetSafely(asset);
      setAssets((prev) => prev.filter((a) => a.id !== asset.id));
      setSuccessMsg(`ลบไฟล์ “${asset.originalName}” ออกจาก PocketBase แล้ว`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'ไม่สามารถลบไฟล์นี้ได้'
      );
    } finally {
      setDeletingAssetId(null);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    void processSelectedFile(file);
  };

  const totalBytes = assets.reduce((sum, item) => sum + (item.sizeBytes || 0), 0);

  return (
    <div className="space-y-2.5">
      <input
        ref={fileInputRef}
        type="file"
        accept={IMAGE_FILE_INPUT_ACCEPT}
        onChange={(e) => {
          void processSelectedFile(e.target.files?.[0]);
        }}
        className="hidden"
      />

      {/* Dropzone / Click Upload Surface */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (!uploading) setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsDragging(false);
        }}
        onDrop={handleDrop}
        onClick={() => {
          if (!uploading) fileInputRef.current?.click();
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !uploading) {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        className={`rounded-xl border border-dashed transition-all cursor-pointer select-none ${
          variant === 'compact' ? 'px-3 py-3' : 'px-4 py-3.5'
        } ${
          isDragging
            ? 'border-[#7C3AED] bg-purple-50/70'
            : 'border-neutral-300 bg-[#FAFAFA] hover:border-[#7C3AED] hover:bg-purple-50/30'
        } ${uploading ? 'opacity-80 pointer-events-none' : ''}`}
      >
        <div className="flex items-center justify-center gap-2 text-center">
          {uploading ? (
            <Loader2 className="w-4 h-4 text-[#7C3AED] animate-spin shrink-0" />
          ) : (
            <Upload className="w-4 h-4 text-[#7C3AED] shrink-0" />
          )}
          <div className="text-xs font-semibold text-[#111111]">
            {uploading
              ? `กำลังบีบอัดและอัปโหลด (${progress}%)`
              : buttonLabel}
          </div>
        </div>
        <div className="mt-1 text-[10px] text-neutral-500 text-center leading-relaxed">
          แปลงเป็น WebP อัตโนมัติ (100–250 KB) · ป้องกันไฟล์ซ้ำ · ไม่รองรับคลิปวิดีโอ
        </div>

        {uploading && (
          <div className="mt-2 h-1.5 w-full rounded-full bg-neutral-200 overflow-hidden">
            <div
              className="h-full bg-[#7C3AED] transition-all duration-200"
              style={{ width: `${Math.max(8, progress)}%` }}
            />
          </div>
        )}
      </div>

      {/* PocketBase Media Library Reuse Toggle */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleToggleLibrary}
          className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-neutral-700 hover:text-[#7C3AED] transition-colors cursor-pointer"
        >
          <FolderOpen className="w-3.5 h-3.5" />
          <span>
            {showLibrary
              ? 'ซ่อนคลังสื่อ PocketBase'
              : 'ใช้รูปที่เคยอัปโหลดแล้ว (PocketBase)'}
          </span>
        </button>

        {showLibrary && assets.length > 0 && (
          <span className="inline-flex items-center gap-1 text-[10px] text-neutral-500 tabular-nums">
            <HardDrive className="w-3 h-3" />
            <span>
              {assets.length} ไฟล์ · {formatBytesCompact(totalBytes)}
            </span>
          </span>
        )}
      </div>

      {showLibrary && (
        <div className="rounded-xl border border-neutral-200 bg-[#FAFAFA] p-2.5 space-y-2">
          {loadingLibrary ? (
            <div className="py-4 text-center text-[11px] text-neutral-500">
              กำลังโหลดคลังรูปภาพ...
            </div>
          ) : assets.length === 0 ? (
            <div className="py-3 text-center text-[11px] text-neutral-500">
              ยังไม่มีรูปภาพในคลัง media_assets
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto pr-0.5">
              {assets.map((asset) => (
                <div
                  key={asset.id}
                  onClick={() => {
                    onUploaded(asset.url, asset.originalName);
                    setSuccessMsg(
                      `เลือกใช้รูป “${asset.originalName}” (${formatBytesCompact(
                        asset.sizeBytes
                      )}) จากคลังเดิมแล้ว`
                    );
                    setErrorMsg(null);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onUploaded(asset.url, asset.originalName);
                    }
                  }}
                  title={`${asset.originalName} (${formatBytesCompact(asset.sizeBytes)})`}
                  className="group relative aspect-[4/3] rounded-lg overflow-hidden border border-neutral-200 hover:border-[#7C3AED] bg-white cursor-pointer"
                >
                  <img
                    src={asset.url}
                    alt={asset.originalName}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 px-1.5 py-0.5 bg-black/60 text-[9px] text-white tabular-nums truncate">
                    {formatBytesCompact(asset.sizeBytes)}
                  </div>
                  <button
                    type="button"
                    disabled={deletingAssetId === asset.id}
                    onClick={(e) => handleDeleteAsset(e, asset)}
                    title="ลบรูป (ระบบจะป้องกันหากถูกใช้งานในบทความ)"
                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white opacity-0 group-hover:opacity-100 hover:bg-red-600 inline-flex items-center justify-center transition-all cursor-pointer"
                  >
                    <Trash2 className="w-2.5 h-2.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {errorMsg && (
        <div className="rounded-lg bg-red-50/80 border border-red-200/80 p-2.5 flex items-start gap-1.5 text-[11px] text-red-700 leading-relaxed">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && !errorMsg && (
        <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 leading-snug">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}
    </div>
  );
};
