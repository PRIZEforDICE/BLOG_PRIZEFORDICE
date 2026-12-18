import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import type { BlogAdminUser } from '../pocketbase';
import {
  Check,
  Eye,
  EyeOff,
  LayoutDashboard,
  LogOut,
  Pencil,
  Plus,
  ShieldCheck,
  Sliders,
  X,
} from 'lucide-react';

interface InlineTextEditorProps {
  value: string;
  editMode: boolean;
  onSave: (nextValue: string) => Promise<void> | void;
  className?: string;
  multiline?: boolean;
  maxLength?: number;
  placeholder?: string;
  as?: 'h2' | 'blockquote' | 'span' | 'div';
  darkSurface?: boolean;
}

export const InlineTextEditor: React.FC<InlineTextEditorProps> = ({
  value,
  editMode,
  onSave,
  className = '',
  multiline = false,
  maxLength = 120,
  placeholder = '',
  as = 'span',
  darkSurface = false,
}) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  useEffect(() => {
    if (!editMode) setEditing(false);
  }, [editMode]);

  const commitSave = async () => {
    const trimmed = draft.trim();
    if (!trimmed || trimmed === value) {
      setDraft(value);
      setEditing(false);
      return;
    }
    setSaving(true);
    try {
      await onSave(trimmed.slice(0, maxLength));
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  if (!editMode) {
    const Tag = as;
    return <Tag className={className}>{value}</Tag>;
  }

  if (editing) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.98, y: 4 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="inline-flex flex-wrap items-center gap-2 max-w-full"
        onClick={(e) => e.stopPropagation()}
      >
        {multiline ? (
          <textarea
            autoFocus
            rows={2}
            maxLength={maxLength}
            value={draft}
            placeholder={placeholder}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setDraft(value);
                setEditing(false);
              }
            }}
            className="w-full min-w-[260px] sm:min-w-[420px] px-3 py-2 text-base font-medium text-[#111111] bg-white border-2 border-[#7C3AED] rounded-xl shadow-sm focus:outline-none"
          />
        ) : (
          <input
            autoFocus
            type="text"
            maxLength={maxLength}
            value={draft}
            placeholder={placeholder}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                commitSave();
              } else if (e.key === 'Escape') {
                setDraft(value);
                setEditing(false);
              }
            }}
            className="min-w-[200px] sm:min-w-[300px] px-3 py-1.5 text-base font-semibold text-[#111111] bg-white border-2 border-[#7C3AED] rounded-xl shadow-sm focus:outline-none"
          />
        )}
        <button
          type="button"
          disabled={saving}
          onClick={commitSave}
          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#7C3AED] text-white text-xs font-semibold hover:bg-[#6D28D9] active:scale-[0.97] transition-all cursor-pointer disabled:opacity-60"
        >
          <Check className="w-3.5 h-3.5" />
          <span>{saving ? 'กำลังบันทึก...' : 'บันทึก'}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setDraft(value);
            setEditing(false);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-neutral-300 bg-white text-neutral-700 text-xs font-medium hover:bg-neutral-50 active:scale-[0.97] transition-all cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
          <span>ยกเลิก</span>
        </button>
      </motion.div>
    );
  }

  const Tag = as;
  return (
    <span className="group/inline relative inline-flex items-center gap-2 max-w-full">
      <Tag
        onClick={(e) => {
          e.stopPropagation();
          setEditing(true);
        }}
        title="คลิกเพื่อแก้ไขข้อความนี้"
        className={`${className} cursor-pointer rounded-xl px-1.5 -mx-1.5 transition-all ${
          darkSurface
            ? 'hover:bg-white/10 hover:ring-1 hover:ring-[#A855F7]/70'
            : 'hover:bg-purple-50/70 hover:ring-1 hover:ring-[#7C3AED]/50'
        }`}
      >
        {value}
      </Tag>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setEditing(true);
        }}
        aria-label="แก้ไขข้อความ"
        className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#7C3AED] text-white shadow-xs opacity-90 hover:opacity-100 hover:scale-105 active:scale-95 transition-all cursor-pointer shrink-0"
      >
        <Pencil className="w-3 h-3" />
      </button>
    </span>
  );
};

interface AdminSectionBarProps {
  label: string;
  visible: boolean;
  onToggleVisible: () => void;
  onAddArticle?: () => void;
  onEditExtra?: () => void;
  extraLabel?: string;
}

export const AdminSectionBar: React.FC<AdminSectionBarProps> = ({
  label,
  visible,
  onToggleVisible,
  onAddArticle,
  onEditExtra,
  extraLabel = 'ตั้งค่า Section',
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: [0.12, 1, 0.24, 1] }}
      className="w-full px-3 sm:px-5 lg:px-6 xl:px-7 pt-2 pb-1"
    >
      <div
        className={`flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-[12px] border text-xs transition-colors ${
          visible
            ? 'bg-purple-50/75 border-purple-200 text-[#111111]'
            : 'bg-neutral-100 border-dashed border-neutral-300 text-neutral-600'
        }`}
      >
        <div className="flex items-center gap-2 font-semibold">
          <span className="w-2 h-2 rounded-full bg-[#7C3AED]" />
          <span>ส่วน: {label}</span>
          {!visible && (
            <span className="text-[11px] font-medium text-amber-700">
              (ซ่อนจากผู้ชมทั่วไปอยู่)
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onAddArticle && (
            <button
              type="button"
              onClick={onAddArticle}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#111111] text-white font-medium hover:bg-[#7C3AED] active:scale-[0.97] transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>เพิ่มบทความ</span>
            </button>
          )}
          {onEditExtra && (
            <button
              type="button"
              onClick={onEditExtra}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-neutral-200 text-neutral-800 font-medium hover:border-[#7C3AED] hover:text-[#7C3AED] active:scale-[0.97] transition-all cursor-pointer"
            >
              <Pencil className="w-3 h-3" />
              <span>{extraLabel}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleVisible}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-neutral-200 text-neutral-700 font-medium hover:border-[#7C3AED] hover:text-[#7C3AED] active:scale-[0.97] transition-all cursor-pointer"
          >
            {visible ? (
              <>
                <EyeOff className="w-3.5 h-3.5" />
                <span>ซ่อนส่วนนี้</span>
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5" />
                <span>แสดงส่วนนี้</span>
              </>
            )}
          </button>
        </div>
      </div>
    </motion.div>
  );
};

interface AdminCardOverlayProps {
  onEdit: () => void;
  compact?: boolean;
}

export const AdminCardOverlay: React.FC<AdminCardOverlayProps> = ({
  onEdit,
  compact = false,
}) => {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onEdit();
      }}
      onPointerDown={(e) => e.stopPropagation()}
      className={`inline-flex items-center gap-1 rounded-full bg-[#7C3AED] text-white font-semibold shadow-md hover:bg-[#6D28D9] active:scale-95 transition-all cursor-pointer ${
        compact ? 'px-2.5 py-1 text-[11px]' : 'px-3.5 py-1.5 text-xs'
      }`}
    >
      <Pencil className="w-3 h-3" />
      <span>แก้ไข</span>
    </button>
  );
};

interface AdminFloatingBarProps {
  user: BlogAdminUser;
  editMode: boolean;
  onToggleEditMode: () => void;
  onAddArticle: () => void;
  onOpenSettings: () => void;
  onOpenDashboard: () => void;
  onSignOut: () => void;
}

export const AdminFloatingBar: React.FC<AdminFloatingBarProps> = ({
  user,
  editMode,
  onToggleEditMode,
  onAddArticle,
  onOpenSettings,
  onOpenDashboard,
  onSignOut,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      role="region"
      aria-label="Admin Live Toolbar"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[min(96vw,780px)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-full bg-[#111111]/95 backdrop-blur-md text-white border border-white/15 shadow-2xl">
        <div className="flex items-center gap-2.5 min-w-0 pl-1">
          <div className="w-8 h-8 rounded-full bg-[#7C3AED] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4 text-white" />
          </div>
          <div className="leading-tight min-w-0">
            <div className="text-[11px] font-bold tracking-wider uppercase text-purple-300">
              ยศแอดมิน
            </div>
            <div className="text-[11px] text-white/75 truncate max-w-[140px] sm:max-w-[180px]">
              {user.email}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onToggleEditMode}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold active:scale-[0.97] transition-all cursor-pointer ${
              editMode
                ? 'bg-[#7C3AED] text-white ring-2 ring-purple-300/60'
                : 'bg-white text-[#111111] hover:bg-purple-100'
            }`}
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>{editMode ? 'โหมดแก้ไข: เปิดอยู่' : 'แก้ไขหน้าเว็บไซต์'}</span>
          </button>

          <button
            type="button"
            onClick={onAddArticle}
            className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-medium active:scale-[0.97] transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">เพิ่มบทความ</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-medium active:scale-[0.97] transition-all cursor-pointer"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">ตั้งค่า &amp; ยศ</span>
          </button>

          <button
            type="button"
            onClick={onOpenDashboard}
            className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-medium active:scale-[0.97] transition-all cursor-pointer"
            title="เปิดหน้าจัดการเต็ม (/admin)"
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span className="hidden md:inline">หน้าจัดการเต็ม</span>
          </button>

          <button
            type="button"
            onClick={onSignOut}
            aria-label="ออกจากระบบแอดมิน"
            title="ออกจากระบบ"
            className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/10 hover:bg-red-500/80 text-white active:scale-95 transition-all cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </motion.div>
  );
};
