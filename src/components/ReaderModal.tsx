import React, { useEffect, useState } from 'react';
import { X, Check, Copy, ArrowUpRight, Search } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { EditorialEntry, BTS_SPEECHES } from '../data/candycloverData';
import { getUiCopy, localizeCategoryLabel, SiteLanguage } from '../i18n/translations';
import { getArticleShareUrl, SiteCategoryItem } from '../types/cms';
import { EditorialArtwork } from './EditorialArtwork';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import { renderRichBodyBlocks } from '../utils/richText';

interface ReaderModalProps {
  entry: EditorialEntry | null;
  onClose: () => void;
}

export const ReaderModal: React.FC<ReaderModalProps> = ({ entry, onClose }) => {
  const [copied, setCopied] = useState(false);

  useBodyScrollLock(Boolean(entry));

  useEffect(() => {
    if (!entry) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [entry, onClose]);

  const handleCopy = () => {
    if (!entry) return;
    navigator.clipboard?.writeText(getArticleShareUrl(entry.id));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <AnimatePresence>
      {entry && (
        <motion.div
          key="reader-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45, ease: [0.12, 1, 0.24, 1] }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reader-modal-title"
          onClick={onClose}
        >
          <motion.div
            key="reader-modal-panel"
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.85, ease: [0.12, 1, 0.24, 1] }}
            className="relative w-full max-w-3xl max-h-[88vh] overflow-y-auto overscroll-contain bg-white text-[#111111] border border-neutral-200 rounded-[22px] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 py-4 bg-white/95 backdrop-blur-md border-b border-neutral-200">
          <div className="flex items-center gap-2 text-xs text-neutral-500 min-w-0">
            <span className="text-[#7C3AED] font-semibold tracking-wider uppercase truncate">{entry.category}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{entry.author}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums whitespace-nowrap">{entry.date}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-neutral-700 hover:text-white hover:bg-[#111111] border border-neutral-200 rounded-full hover:border-[#111111] active:scale-[0.97] transition-all cursor-pointer whitespace-nowrap"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'คัดลอกแล้ว' : 'แชร์บทความ'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close reader"
              className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-neutral-200 text-neutral-600 hover:text-[#111111] hover:border-neutral-400 hover:bg-neutral-50 active:scale-[0.95] transition-all cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          <div className="space-y-3">
            <h2
              id="reader-modal-title"
              className="text-2xl sm:text-3xl font-semibold text-[#111111] leading-snug text-balance"
            >
              {entry.title}
            </h2>
            <p className="text-sm text-neutral-600 leading-relaxed">{entry.excerpt}</p>
          </div>

          <div className="group w-full aspect-[4/3] sm:aspect-[16/10] rounded-[20px] overflow-hidden isolate border border-neutral-200 bg-[#F5F2FC]">
            <div className="w-full h-full will-change-transform transition-transform duration-[2200ms] ease-[cubic-bezier(0.12,1,0.24,1)] group-hover:scale-[1.08]">
              <EditorialArtwork
                image={entry.image}
                alt={entry.title}
                variant={entry.artworkVariant}
                accentTone={entry.accentTone}
              />
            </div>
          </div>

          {entry.originalLyrics || entry.thaiLyrics ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              {entry.originalLyrics && (
                <div className="p-5 rounded-lg bg-[#FAF8FF] border border-purple-100 space-y-4">
                  <div className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                    Original Lyrics
                  </div>
                  {entry.originalLyrics.map((block, idx) => (
                    <div key={idx} className="space-y-1.5">
                      <div className="text-xs text-[#7C3AED] font-semibold">{block.label}</div>
                      {block.lines.map((line, lIdx) => (
                        <p key={lIdx} className="text-sm text-neutral-800 leading-relaxed">
                          {line}
                        </p>
                      ))}
                    </div>
                  ))}
                </div>
              )}

              {entry.thaiLyrics && (
                <div className="p-5 rounded-lg bg-[#FAF8FF] border border-purple-100 space-y-4">
                  <div className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                    เรื่องราวและโน้ตเพลง (PRIZE FOR DICE)
                  </div>
                  {entry.thaiLyrics.map((block, idx) => (
                    <div key={idx} className="space-y-1.5">
                      <div className="text-xs text-[#7C3AED] font-semibold">{block.label}</div>
                      {block.lines.map((line, lIdx) => (
                        <p key={lIdx} className="text-sm text-[#111111] leading-relaxed">
                          {line}
                        </p>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}

          <div className="space-y-4 text-[15px] sm:text-base text-neutral-800 leading-[1.8] max-w-prose">
            {renderRichBodyBlocks(entry.body)}
          </div>
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

interface ArchiveModalProps {
  title: string;
  items: EditorialEntry[];
  categories?: SiteCategoryItem[];
  lang?: SiteLanguage;
  isOpen: boolean;
  onClose: () => void;
  onSelectEntry: (entry: EditorialEntry) => void;
}

export const ArchiveModal: React.FC<ArchiveModalProps> = ({
  title,
  items,
  categories,
  lang = 'th',
  isOpen,
  onClose,
  onSelectEntry,
}) => {
  const [query, setQuery] = useState('');
  const ui = getUiCopy(lang);

  useBodyScrollLock(isOpen);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const filtered = items.filter(
    (item) =>
      item.title.toLowerCase().includes(query.toLowerCase()) ||
      item.category.toLowerCase().includes(query.toLowerCase()) ||
      item.author.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="archive-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45, ease: [0.12, 1, 0.24, 1] }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={title}
          onClick={onClose}
        >
          <motion.div
            key="archive-modal-panel"
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.85, ease: [0.12, 1, 0.24, 1] }}
            className="w-full max-w-3xl max-h-[85vh] overflow-y-auto overscroll-contain bg-white text-[#111111] border border-neutral-200 rounded-[22px] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
        <div className="sticky top-0 z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 bg-white/95 backdrop-blur-md border-b border-neutral-200">
          <div className="flex items-center justify-between gap-4 min-w-0">
            <div className="min-w-0">
              <div className="text-[11px] font-medium tracking-wider text-neutral-500">
                {ui.archiveSubtitle}
              </div>
              <h3 className="text-base sm:text-lg font-bold text-[#111111] truncate">{title}</h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close archive"
              className="sm:hidden inline-flex items-center justify-center w-9 h-9 rounded-full border border-neutral-200 text-neutral-600 hover:text-[#111111] hover:bg-neutral-50 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={ui.searchPlaceholder}
                className="w-full pl-9 pr-4 py-2 text-xs bg-neutral-100/80 focus:bg-white border border-neutral-200 rounded-full text-[#111111] placeholder:text-neutral-400 focus:outline-none focus:border-[#111111] transition-colors"
              />
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close archive"
              className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-full border border-neutral-200 text-neutral-600 hover:text-[#111111] hover:border-neutral-400 hover:bg-neutral-50 active:scale-[0.95] transition-all cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="divide-y divide-neutral-200">
          {filtered.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-neutral-500">
              {ui.noSearchResults} “{query}”
            </div>
          ) : (
            filtered.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onClose();
                  onSelectEntry(item);
                }}
                className="w-full text-left px-6 py-4 hover:bg-neutral-50 transition-colors flex items-center justify-between gap-4 group cursor-pointer"
              >
                <div className="flex items-center gap-4 min-w-0 flex-1">
                  <div className="w-24 sm:w-28 aspect-[4/3] rounded-[14px] overflow-hidden isolate bg-neutral-100 shrink-0">
                    <div className="w-full h-full will-change-transform transition-transform duration-[2000ms] ease-[cubic-bezier(0.12,1,0.24,1)] group-hover:scale-[1.12]">
                      <EditorialArtwork image={item.image} alt={item.title} />
                    </div>
                  </div>
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 text-xs text-neutral-500">
                      <span className="text-[#7C3AED] font-medium">
                        {localizeCategoryLabel(item.category, categories, lang)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{item.author}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{item.date}</span>
                    </div>
                    <div className="text-sm sm:text-base font-semibold text-[#111111] group-hover:text-[#7C3AED] transition-colors line-clamp-1">
                      {item.title}
                    </div>
                    <p className="text-xs text-neutral-500 line-clamp-1">{item.excerpt}</p>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-neutral-400 group-hover:text-[#111111] shrink-0 transition-colors" />
              </button>
            ))
          )}
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

interface CollabModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CollabModal: React.FC<CollabModalProps> = ({ isOpen, onClose }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Translation / Editorial');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useBodyScrollLock(isOpen);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.includes('@') || !message.trim()) {
      setError('กรุณากรอกชื่อ อีเมลที่ถูกต้อง และรายละเอียดโปรเจกต์');
      return;
    }
    setError('');
    setSubmitted(true);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="collab-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45, ease: [0.12, 1, 0.24, 1] }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Collab with us"
          onClick={onClose}
        >
          <motion.div
            key="collab-modal-panel"
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.85, ease: [0.12, 1, 0.24, 1] }}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto overscroll-contain bg-white text-[#111111] border border-neutral-200 rounded-[22px] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-md border-b border-neutral-200 px-6 py-4 flex items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-medium text-neutral-500">
              Available for Work
            </div>
            <h3 className="text-lg font-bold text-[#111111]">Collab with us</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-neutral-200 text-neutral-600 hover:text-[#111111] hover:border-neutral-400 hover:bg-neutral-50 active:scale-[0.95] transition-all cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
        {submitted ? (
          <div className="py-6 space-y-4">
            <div className="inline-flex items-center gap-2 text-[#7C3AED] text-sm font-semibold">
              <Check className="w-4 h-4" />
              <span>ส่งข้อความติดต่อเรียบร้อยแล้ว</span>
            </div>
            <p className="text-sm text-neutral-700 leading-relaxed">
              ขอบคุณคุณ {name} ที่ติดต่อเข้ามา ทีมงานได้รับข้อมูลเรื่อง {topic} แล้วและจะตอบกลับทางอีเมล {email} โดยเร็วที่สุด
            </p>
            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                setName('');
                setEmail('');
                setMessage('');
                onClose();
              }}
              className="px-5 py-2.5 text-xs font-medium bg-[#111111] text-white rounded-full hover:bg-[#7C3AED] active:scale-[0.97] transition-all cursor-pointer"
            >
              ปิดหน้าต่าง
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1.5">ชื่อ / องค์กร</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="เช่น คุณนิชญา / สำนักพิมพ์"
                className="w-full px-4 py-2.5 text-sm bg-neutral-50 focus:bg-white border border-neutral-200 rounded-xl text-[#111111] placeholder:text-neutral-400 focus:outline-none focus:border-[#111111]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1.5">อีเมลติดต่อกลับ</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-4 py-2.5 text-sm bg-neutral-50 focus:bg-white border border-neutral-200 rounded-xl text-[#111111] placeholder:text-neutral-400 focus:outline-none focus:border-[#111111]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1.5">ประเภทงาน</label>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full px-4 py-2.5 text-sm bg-neutral-50 focus:bg-white border border-neutral-200 rounded-xl text-[#111111] focus:outline-none focus:border-[#111111]"
              >
                <option value="Translation / Editorial">Translation / Editorial</option>
                <option value="Book & Literature Project">Book &amp; Literature Project</option>
                <option value="UI & Graphic Direction">UI &amp; Graphic Direction</option>
                <option value="Community Collaboration">Community Collaboration</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1.5">รายละเอียด</label>
              <textarea
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="เล่าเกี่ยวกับโปรเจกต์หรือไอเดียที่อยากร่วมงานกัน..."
                className="w-full px-4 py-2.5 text-sm bg-neutral-50 focus:bg-white border border-neutral-200 rounded-xl text-[#111111] placeholder:text-neutral-400 focus:outline-none focus:border-[#111111]"
              />
            </div>

            {error && <p className="text-xs text-rose-600">{error}</p>}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-neutral-600 hover:text-[#111111] rounded-full transition-colors cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 text-xs font-semibold bg-[#111111] text-white rounded-full hover:bg-[#7C3AED] active:scale-[0.97] transition-all cursor-pointer"
              >
                ส่งข้อความ
              </button>
            </div>
          </form>
        )}
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

interface SupportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SupportModal: React.FC<SupportModalProps> = ({ isOpen, onClose }) => {
  const [copiedBank, setCopiedBank] = useState(false);

  useBodyScrollLock(isOpen);

  const handleCopy = () => {
    navigator.clipboard?.writeText('https://www.blog.prizefordice.com');
    setCopiedBank(true);
    setTimeout(() => setCopiedBank(false), 1800);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="support-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45, ease: [0.12, 1, 0.24, 1] }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Support the Journey"
          onClick={onClose}
        >
          <motion.div
            key="support-modal-panel"
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.85, ease: [0.12, 1, 0.24, 1] }}
            className="w-full max-w-md max-h-[90vh] overflow-y-auto overscroll-contain bg-white text-[#111111] border border-neutral-200 rounded-[22px] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-md border-b border-neutral-200 px-6 py-4 flex items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-medium text-neutral-500">
              Support the Journey
            </div>
            <h3 className="text-lg font-bold text-[#111111]">เลี้ยงขนมทีมงาน</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-neutral-200 text-neutral-600 hover:text-[#111111] hover:border-neutral-400 hover:bg-neutral-50 active:scale-[0.95] transition-all cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
        <p className="text-sm text-neutral-600 leading-relaxed">
          Every contribution helps us keep the stories alive.
        </p>

        <div className="p-4 rounded-[16px] bg-neutral-50 border border-neutral-200 space-y-3">
          <div className="text-xs uppercase tracking-wider text-neutral-500">
            PRIZE FOR DICE Community
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-sm font-semibold text-[#111111]">
              www.blog.prizefordice.com
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#111111] bg-white border border-neutral-200 rounded-full hover:border-[#111111] hover:bg-[#111111] hover:text-white active:scale-[0.97] transition-all cursor-pointer"
            >
              {copiedBank ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedBank ? 'คัดลอกแล้ว' : 'คัดลอกลิงก์'}</span>
            </button>
          </div>
        </div>

        <a
          href="https://www.blog.prizefordice.com"
          target="_blank"
          rel="noreferrer"
          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-xs font-semibold bg-[#111111] text-white rounded-full hover:bg-[#7C3AED] active:scale-[0.98] transition-all"
        >
          <span>ALWAYS FOR DICE ♡</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </a>
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export { BTS_SPEECHES };
