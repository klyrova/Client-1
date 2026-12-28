import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import './IntroCurtain.css';

const TITLE = 'Your next chapter';
const LEAVE_AFTER_MS = 6100;
const EXIT_DURATION_MS = 800;

interface IntroCurtainProps {
  onComplete: () => void;
}

export function IntroCurtain({ onComplete }: IntroCurtainProps) {
  const curtainRef = useRef<HTMLDivElement | null>(null);
  const pointerFrameRef = useRef<number | null>(null);
  const pointerPositionRef = useRef({ x: 0, y: 0 });
  const [isLeaving, setIsLeaving] = useState(false);

  const handleSkip = () => {
    setIsLeaving(true);
    window.setTimeout(onComplete, EXIT_DURATION_MS);
  };

  useEffect(() => {
    let completeTimer = 0;
    const leaveTimer = window.setTimeout(() => {
      setIsLeaving(true);
      completeTimer = window.setTimeout(onComplete, EXIT_DURATION_MS);
    }, LEAVE_AFTER_MS);

    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(completeTimer);
      if (pointerFrameRef.current !== null) {
        window.cancelAnimationFrame(pointerFrameRef.current);
      }
    };
  }, [onComplete]);

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (
      event.pointerType !== 'mouse' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !window.matchMedia('(hover: hover) and (pointer: fine)').matches
    ) {
      return;
    }

    pointerPositionRef.current = { x: event.clientX, y: event.clientY };
    if (pointerFrameRef.current !== null) return;

    pointerFrameRef.current = window.requestAnimationFrame(() => {
      pointerFrameRef.current = null;
      const curtain = curtainRef.current;
      if (!curtain) return;
      curtain.style.setProperty('--pointer-x', `${pointerPositionRef.current.x}px`);
      curtain.style.setProperty('--pointer-y', `${pointerPositionRef.current.y}px`);
      curtain.dataset.pointerActive = 'true';
    });
  };

  return (
    <div
      ref={curtainRef}
      className={`ap-intro-curtain${isLeaving ? ' is-leaving' : ''}`}
      role="status"
      aria-label="Loading"
      onPointerMove={handlePointerMove}
      onPointerLeave={(event) => {
        event.currentTarget.dataset.pointerActive = 'false';
      }}
    >
      <div className="ap-intro-spotlight" aria-hidden="true" />
      <main className="ap-intro-content">
        <h1 className="ap-intro-title" aria-label={TITLE}>
          <span className="ap-intro-title-mask" aria-hidden="true">
            <span className="ap-intro-title-rise">
              {Array.from(TITLE).map((letter, index) => (
                <span className="ap-intro-letter" key={`${letter}-${index}`}>
                  {letter === ' ' ? '\u00a0' : letter}
                </span>
              ))}
            </span>
          </span>
        </h1>
        <div className="ap-intro-divider" aria-hidden="true" />
        <p className="ap-intro-support">
          Take a breath. Your next chapter begins with a clear choice.
        </p>
        <button
          type="button"
          onClick={handleSkip}
          className="ap-intro-skip inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-5 py-2 text-sm font-medium text-white hover:bg-white/20 transition-all backdrop-blur-sm"
        >
          Skip <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </main>
    </div>
  );
}
