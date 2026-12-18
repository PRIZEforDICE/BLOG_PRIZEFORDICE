import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

interface LineRect {
  left: number;
  top: number;
  width: number;
  duration: number;
  enterDelay: number;
  leaveDelay: number;
}

interface SequentialUnderlineTextProps {
  text: string;
  className?: string;
  thickness?: 'thin' | 'normal' | 'thick';
}

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

function areLinesEqual(a: LineRect[], b: LineRect[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (
      a[i].left !== b[i].left ||
      a[i].top !== b[i].top ||
      a[i].width !== b[i].width ||
      a[i].duration !== b[i].duration ||
      a[i].enterDelay !== b[i].enterDelay ||
      a[i].leaveDelay !== b[i].leaveDelay
    ) {
      return false;
    }
  }
  return true;
}

export const SequentialUnderlineText: React.FC<SequentialUnderlineTextProps> = ({
  text,
  className = '',
  thickness = 'normal',
}) => {
  const rootRef = useRef<HTMLSpanElement | null>(null);
  const textRef = useRef<HTMLSpanElement | null>(null);
  const [lines, setLines] = useState<LineRect[]>([]);
  const [leaveDur, setLeaveDur] = useState(680);

  const measure = useCallback(() => {
    const root = rootRef.current;
    const textEl = textRef.current;
    if (!root || !textEl) return;

    const textNode = textEl.firstChild;
    if (!textNode || textNode.nodeType !== Node.TEXT_NODE) {
      setLines((prev) => (prev.length === 0 ? prev : []));
      return;
    }

    const rootRect = root.getBoundingClientRect();
    if (rootRect.width <= 0 || rootRect.height <= 0) return;

    // Compensate for active ancestor CSS transform scale (e.g., Motion entrance scale)
    const offsetW = root.offsetWidth;
    const offsetH = root.offsetHeight;
    const scaleX = offsetW > 0 ? rootRect.width / offsetW : 1;
    const scaleY = offsetH > 0 ? rootRect.height / offsetH : 1;

    const range = document.createRange();
    range.selectNodeContents(textNode);
    const rawRects = Array.from(range.getClientRects()).filter(
      (r) => r.width > 1.5 && r.height > 1.5
    );

    const groups: Array<{ left: number; right: number; top: number; bottom: number }> = [];
    for (const r of rawRects) {
      const left = (r.left - rootRect.left) / scaleX;
      const right = (r.right - rootRect.left) / scaleX;
      const top = (r.top - rootRect.top) / scaleY;
      const bottom = (r.bottom - rootRect.top) / scaleY;
      const midY = (top + bottom) / 2;

      const existing = groups.find((g) => {
        const gMidY = (g.top + g.bottom) / 2;
        const gHeight = g.bottom - g.top;
        return Math.abs(midY - gMidY) < Math.max(6, gHeight * 0.45);
      });

      if (existing) {
        existing.left = Math.min(existing.left, left);
        existing.right = Math.max(existing.right, right);
        existing.top = Math.min(existing.top, top);
        existing.bottom = Math.max(existing.bottom, bottom);
      } else {
        groups.push({ left, right, top, bottom });
      }
    }

    groups.sort((a, b) => a.top - b.top);

    let runningEnter = 0;
    const count = groups.length;
    // Keep 1-line titles calm, gently accelerate multi-line titles so long headlines finish smoothly
    const pace =
      count <= 1 ? 1 : count === 2 ? 0.86 : Math.max(0.52, 0.86 - (count - 2) * 0.12);
    const overlap = count <= 1 ? 0.62 : Math.max(0.36, 0.62 - (count - 1) * 0.065);
    const leaveStep = Math.round(Math.max(60, 140 * pace));
    const leaveDuration = Math.round(Math.max(360, 680 * pace));

    const nextLines: LineRect[] = groups.map((g, idx) => {
      const width = Math.max(0, Math.round((g.right - g.left) * 10) / 10);
      const lineHeight = g.bottom - g.top;
      const inset = Math.max(0.5, Math.min(2.5, lineHeight * 0.05));
      const top = Math.round((g.bottom - inset) * 10) / 10;
      const left = Math.round(g.left * 10) / 10;
      const baseDuration = Math.max(540, Math.min(980, width * 2.0));
      const duration = Math.round(Math.max(290, baseDuration * pace));
      const enterDelay = Math.round(runningEnter);
      const leaveDelay = (count - 1 - idx) * leaveStep;
      runningEnter += duration * overlap;
      return { left, top, width, duration, enterDelay, leaveDelay };
    });

    setLeaveDur(leaveDuration);
    setLines((prev) => (areLinesEqual(prev, nextLines) ? prev : nextLines));
  }, []);

  useIsomorphicLayoutEffect(() => {
    let active = true;
    const safeMeasure = () => {
      if (active) measure();
    };

    safeMeasure();
    const rafId = window.requestAnimationFrame(safeMeasure);

    const root = rootRef.current;
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' && root
        ? new ResizeObserver(safeMeasure)
        : null;
    if (resizeObserver && root) {
      resizeObserver.observe(root);
    }

    window.addEventListener('resize', safeMeasure, { passive: true });
    document.fonts?.ready.then(safeMeasure).catch(() => {});

    return () => {
      active = false;
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', safeMeasure);
    };
  }, [measure, text]);

  const heightClass =
    thickness === 'thick'
      ? 'h-[2.75px]'
      : thickness === 'thin'
        ? 'h-[1.25px]'
        : 'h-[1.85px]';

  return (
    <span ref={rootRef} onMouseEnter={measure} className={`cc-seq-root ${className}`}>
      <span ref={textRef}>{text}</span>
      {lines.map((line, idx) => (
        <span
          key={idx}
          aria-hidden="true"
          className={`cc-seq-line ${heightClass}`}
          style={
            {
              '--seq-l': `${line.left}px`,
              '--seq-t': `${line.top}px`,
              '--seq-w': `${line.width}px`,
              '--seq-dur': `${line.duration}ms`,
              '--seq-leave-dur': `${leaveDur}ms`,
              '--seq-enter': `${line.enterDelay}ms`,
              '--seq-leave': `${line.leaveDelay}ms`,
            } as React.CSSProperties
          }
        />
      ))}
    </span>
  );
};
