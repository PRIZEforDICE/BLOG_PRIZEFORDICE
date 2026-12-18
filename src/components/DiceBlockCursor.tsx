import React, { useEffect, useRef, useState } from 'react';

interface DiceBlockCursorProps {
  routeKey: string;
}

const INTERACTIVE_SELECTOR = '[data-blog-card-id], button, a, [role="button"], input, textarea, select';

function isHoveringInteractive(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(target.closest(INTERACTIVE_SELECTOR));
}

export const DiceBlockCursor: React.FC<DiceBlockCursorProps> = ({ routeKey }) => {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [interactive, setInteractive] = useState(false);

  const cursorRef = useRef<HTMLDivElement | null>(null);
  const visibleRef = useRef(false);
  const interactiveRef = useRef(false);
  const pointerRef = useRef({ x: -100, y: -100 });
  const currentRef = useRef({ x: -100, y: -100, tilt: -8 });
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef(0);

  const setCursorActive = (next: boolean) => {
    if (visibleRef.current === next) return;
    visibleRef.current = next;
    setVisible(next);
    if (next) {
      document.documentElement.setAttribute('data-dice-cursor', 'active');
    } else {
      document.documentElement.removeAttribute('data-dice-cursor');
      setPressed(false);
    }
  };

  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const update = () => setEnabled(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => {
      mq.removeEventListener('change', update);
      document.documentElement.removeAttribute('data-dice-cursor');
    };
  }, []);

  // Re-evaluate interactive state smoothly on route changes without dropping cursor visibility
  useEffect(() => {
    setPressed(false);
  }, [routeKey]);

  useEffect(() => {
    if (!enabled) {
      setCursorActive(false);
      return;
    }

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const applyTransform = (x: number, y: number, tilt: number) => {
      const el = cursorRef.current;
      if (!el) return;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${tilt.toFixed(1)}deg)`;
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTimeRef.current) / 1000));
      lastTimeRef.current = now;

      if (!visibleRef.current) {
        rafRef.current = null;
        return;
      }

      const target = pointerRef.current;
      const curr = currentRef.current;

      if (prefersReduced) {
        curr.x = target.x;
        curr.y = target.y;
        curr.tilt = -8;
      } else {
        const dx = target.x - curr.x;
        const dy = target.y - curr.y;
        const blend = 1 - Math.exp(-dt * 28);
        curr.x += dx * blend;
        curr.y += dy * blend;

        const targetTilt = Math.max(-22, Math.min(8, -8 + dx * 0.22));
        const tiltBlend = 1 - Math.exp(-dt * 12);
        curr.tilt += (targetTilt - curr.tilt) * tiltBlend;
      }

      applyTransform(curr.x, curr.y, curr.tilt);
      rafRef.current = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (rafRef.current !== null) return;
      lastTimeRef.current = performance.now();
      rafRef.current = window.requestAnimationFrame(tick);
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse') {
        setCursorActive(false);
        return;
      }

      pointerRef.current.x = e.clientX;
      pointerRef.current.y = e.clientY;

      if (!visibleRef.current) {
        currentRef.current.x = e.clientX;
        currentRef.current.y = e.clientY;
        currentRef.current.tilt = -8;
        applyTransform(e.clientX, e.clientY, -8);
      }

      const overInteractive = isHoveringInteractive(e.target);
      if (interactiveRef.current !== overInteractive) {
        interactiveRef.current = overInteractive;
        setInteractive(overInteractive);
      }

      setCursorActive(true);
      startLoop();
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      if (visibleRef.current) setPressed(true);
    };

    const handlePointerUp = () => {
      setPressed(false);
    };

    const handleLeave = () => setCursorActive(false);

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointerup', handlePointerUp, { passive: true });
    window.addEventListener('blur', handleLeave);
    document.addEventListener('mouseleave', handleLeave);

    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('blur', handleLeave);
      document.removeEventListener('mouseleave', handleLeave);
      document.documentElement.removeAttribute('data-dice-cursor');
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-[9999] -ml-[21px] -mt-[21px] w-[42px] h-[42px] will-change-transform select-none"
    >
      <div
        className={`w-full h-full rounded-[10px] bg-white/[0.16] backdrop-blur-[3px] ring-1 ring-black/40 shadow-[0_3px_12px_rgba(0,0,0,0.22),inset_0_0_0_1.25px_rgba(255,255,255,0.78)] flex items-center justify-center transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.12,1,0.24,1)] ${
          visible
            ? pressed
              ? 'opacity-100 scale-[0.82]'
              : interactive
                ? 'opacity-100 scale-[1.06]'
                : 'opacity-100 scale-100'
            : 'opacity-0 scale-[0.55]'
        }`}
      >
        <svg viewBox="0 0 36 36" className="w-[34px] h-[34px]" fill="none">
          <g fill="rgba(255,255,255,0.88)" stroke="rgba(17,17,17,0.52)" strokeWidth="0.95">
            <circle cx="10.5" cy="10.5" r="2.75" />
            <circle cx="25.5" cy="10.5" r="2.75" />
            <circle cx="18" cy="18" r="2.75" />
            <circle cx="10.5" cy="25.5" r="2.75" />
            <circle cx="25.5" cy="25.5" r="2.75" />
          </g>
        </svg>
      </div>
    </div>
  );
};
