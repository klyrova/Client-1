import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type ReactNode,
} from 'react';

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/* -------------------------------------------------------------------------- */
/* Reveal: Fade + rise 12px on scroll into view, once only, 50ms stagger max 6 */
/* Never leaves content hidden if IntersectionObserver is missing or fails.   */
/* -------------------------------------------------------------------------- */

interface RevealProps {
  children: ReactNode;
  className?: string;
  as?: ElementType;
  /** Zero-based stagger index; capped at 5 (max 250ms delay across 6 items). */
  delayIndex?: number;
  /** Set true for above-the-fold elements so they animate on mount cleanly. */
  immediate?: boolean;
}

export function Reveal({
  children,
  className = '',
  as: Tag = 'div',
  delayIndex = 0,
  immediate = false,
}: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState<boolean>(() => prefersReducedMotion());

  const clampedIndex = Math.max(0, Math.min(delayIndex, 5));
  const delayMs = clampedIndex * 50;

  useEffect(() => {
    if (visible) return;
    if (prefersReducedMotion()) {
      setVisible(true);
      return;
    }

    let rafId: number | null = null;
    if (immediate) {
      rafId = window.requestAnimationFrame(() => setVisible(true));
      const fallback = window.setTimeout(() => setVisible(true), 300);
      return () => {
        if (rafId !== null) window.cancelAnimationFrame(rafId);
        window.clearTimeout(fallback);
      };
    }

    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    // Reveal immediately if already inside or above the viewport on mount
    const rect = node.getBoundingClientRect();
    if (rect.top <= window.innerHeight * 1.02) {
      rafId = window.requestAnimationFrame(() => setVisible(true));
      return () => {
        if (rafId !== null) window.cancelAnimationFrame(rafId);
      };
    }

    let triggered = false;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            triggered = true;
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.06, rootMargin: '0px 0px -20px 0px' },
    );

    observer.observe(node);

    // Safety net: guarantee content never remains hidden if an observer misfires
    const safetyTimer = window.setTimeout(() => {
      if (!triggered) setVisible(true);
    }, 1800);

    return () => {
      observer.disconnect();
      window.clearTimeout(safetyTimer);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [immediate, visible]);

  const style: CSSProperties = {
    ['--ap-reveal-delay' as string]: `${delayMs}ms`,
  };

  return (
    <Tag
      ref={ref}
      style={style}
      className={`ap-reveal ${visible ? 'is-visible' : ''} ${className}`.trim()}
    >
      {children}
    </Tag>
  );
}

export function SlideLeft({
  children,
  className = '',
  as: Tag = 'div',
  delayIndex = 0,
  immediate = false,
}: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState<boolean>(() => prefersReducedMotion());

  const clampedIndex = Math.max(0, Math.min(delayIndex, 5));
  const delayMs = clampedIndex * 80;

  useEffect(() => {
    if (visible) return;
    if (prefersReducedMotion()) {
      setVisible(true);
      return;
    }

    let rafId: number | null = null;
    if (immediate) {
      rafId = window.requestAnimationFrame(() => setVisible(true));
      const fallback = window.setTimeout(() => setVisible(true), 300);
      return () => {
        if (rafId !== null) window.cancelAnimationFrame(rafId);
        window.clearTimeout(fallback);
      };
    }

    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const rect = node.getBoundingClientRect();
    if (rect.top <= window.innerHeight * 1.02) {
      rafId = window.requestAnimationFrame(() => setVisible(true));
      return () => {
        if (rafId !== null) window.cancelAnimationFrame(rafId);
      };
    }

    let triggered = false;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            triggered = true;
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.06, rootMargin: '0px 0px -20px 0px' },
    );

    observer.observe(node);

    const safetyTimer = window.setTimeout(() => {
      if (!triggered) setVisible(true);
    }, 1800);

    return () => {
      observer.disconnect();
      window.clearTimeout(safetyTimer);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [immediate, visible]);

  const style: CSSProperties = {
    ['--ap-reveal-delay' as string]: `${delayMs}ms`,
  };

  return (
    <Tag
      ref={ref}
      style={style}
      className={`ap-slide-left ${visible ? 'is-visible' : ''} ${className}`.trim()}
    >
      {children}
    </Tag>
  );
}

export function SlideRight({
  children,
  className = '',
  as: Tag = 'div',
  delayIndex = 0,
  immediate = false,
}: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState<boolean>(() => prefersReducedMotion());

  const clampedIndex = Math.max(0, Math.min(delayIndex, 5));
  const delayMs = clampedIndex * 80;

  useEffect(() => {
    if (visible) return;
    if (prefersReducedMotion()) {
      setVisible(true);
      return;
    }

    let rafId: number | null = null;
    if (immediate) {
      rafId = window.requestAnimationFrame(() => setVisible(true));
      const fallback = window.setTimeout(() => setVisible(true), 300);
      return () => {
        if (rafId !== null) window.cancelAnimationFrame(rafId);
        window.clearTimeout(fallback);
      };
    }

    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const rect = node.getBoundingClientRect();
    if (rect.top <= window.innerHeight * 1.02) {
      rafId = window.requestAnimationFrame(() => setVisible(true));
      return () => {
        if (rafId !== null) window.cancelAnimationFrame(rafId);
      };
    }

    let triggered = false;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            triggered = true;
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.06, rootMargin: '0px 0px -20px 0px' },
    );

    observer.observe(node);

    const safetyTimer = window.setTimeout(() => {
      if (!triggered) setVisible(true);
    }, 1800);

    return () => {
      observer.disconnect();
      window.clearTimeout(safetyTimer);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [immediate, visible]);

  const style: CSSProperties = {
    ['--ap-reveal-delay' as string]: `${delayMs}ms`,
  };

  return (
    <Tag
      ref={ref}
      style={style}
      className={`ap-slide-right ${visible ? 'is-visible' : ''} ${className}`.trim()}
    >
      {children}
    </Tag>
  );
}

export function FadeUp({
  children,
  className = '',
  as: Tag = 'div',
  delayIndex = 0,
  immediate = false,
}: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState<boolean>(() => prefersReducedMotion());

  const clampedIndex = Math.max(0, Math.min(delayIndex, 5));
  const delayMs = clampedIndex * 80;

  useEffect(() => {
    if (visible) return;
    if (prefersReducedMotion()) {
      setVisible(true);
      return;
    }

    let rafId: number | null = null;
    if (immediate) {
      rafId = window.requestAnimationFrame(() => setVisible(true));
      const fallback = window.setTimeout(() => setVisible(true), 300);
      return () => {
        if (rafId !== null) window.cancelAnimationFrame(rafId);
        window.clearTimeout(fallback);
      };
    }

    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const rect = node.getBoundingClientRect();
    if (rect.top <= window.innerHeight * 1.02) {
      rafId = window.requestAnimationFrame(() => setVisible(true));
      return () => {
        if (rafId !== null) window.cancelAnimationFrame(rafId);
      };
    }

    let triggered = false;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            triggered = true;
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.06, rootMargin: '0px 0px -20px 0px' },
    );

    observer.observe(node);

    const safetyTimer = window.setTimeout(() => {
      if (!triggered) setVisible(true);
    }, 1800);

    return () => {
      observer.disconnect();
      window.clearTimeout(safetyTimer);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [immediate, visible]);

  const style: CSSProperties = {
    ['--ap-reveal-delay' as string]: `${delayMs}ms`,
  };

  return (
    <Tag
      ref={ref}
      style={style}
      className={`ap-fade-up ${visible ? 'is-visible' : ''} ${className}`.trim()}
    >
      {children}
    </Tag>
  );
}

/* -------------------------------------------------------------------------- */
/* PageTransition: Keyed wrapper that remounts content when the route changes. */
/* -------------------------------------------------------------------------- */

interface PageTransitionProps {
  transitionKey: string;
  children: ReactNode;
  className?: string;
}

export function PageTransition({
  transitionKey,
  children,
  className = '',
}: PageTransitionProps) {
  return (
    <div key={transitionKey} className={className}>
      {children}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Presence: Keeps element mounted during 150ms exit animation                 */
/* -------------------------------------------------------------------------- */

interface PresenceProps {
  show: boolean;
  exitMs?: number;
  children: (state: 'entering' | 'exiting') => ReactNode;
}

export function Presence({ show, exitMs = 150, children }: PresenceProps) {
  const [rendered, setRendered] = useState(show);

  useEffect(() => {
    if (show) {
      setRendered(true);
      return;
    }
    if (!rendered) return;
    if (prefersReducedMotion()) {
      setRendered(false);
      return;
    }
    const timer = window.setTimeout(() => setRendered(false), exitMs);
    return () => window.clearTimeout(timer);
  }, [show, rendered, exitMs]);

  if (!rendered) return null;
  return <>{children(show ? 'entering' : 'exiting')}</>;
}

/* -------------------------------------------------------------------------- */
/* SlidingTabs: Reusable tablist with GPU-sliding active background indicator  */
/* Works identically for flex rows (desktop) and CSS grids (e.g. 2x2 mobile).  */
/* -------------------------------------------------------------------------- */

export interface SlidingTabOption {
  id: string;
  label: string;
}

interface SlidingTabsProps {
  items: SlidingTabOption[];
  activeId: string;
  onChange: (id: string) => void;
  ariaLabel: string;
  containerClassName?: string;
  tabClassName?: string;
  activeTabClassName?: string;
  inactiveTabClassName?: string;
  indicatorClassName?: string;
}

export function SlidingTabs({
  items,
  activeId,
  onChange,
  ariaLabel,
  containerClassName = '',
  tabClassName = '',
  activeTabClassName = 'text-white',
  inactiveTabClassName = 'text-ink-muted hover:text-ink',
  indicatorClassName = 'rounded-lg bg-navy',
}: SlidingTabsProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const buttonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [indicator, setIndicator] = useState<{
    x: number;
    y: number;
    width: number;
    height: number;
    ready: boolean;
  }>({ x: 0, y: 0, width: 0, height: 0, ready: false });

  const measure = useCallback(() => {
    const container = containerRef.current;
    const activeBtn = buttonRefs.current[activeId];
    if (!container || !activeBtn) return;

    const cRect = container.getBoundingClientRect();
    const bRect = activeBtn.getBoundingClientRect();
    setIndicator({
      x: bRect.left - cRect.left,
      y: bRect.top - cRect.top,
      width: bRect.width,
      height: bRect.height,
      ready: bRect.width > 0 && bRect.height > 0,
    });
  }, [activeId]);

  useLayoutEffect(() => {
    measure();
  }, [measure, items.length]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const ro = new ResizeObserver(() => measure());
    ro.observe(container);
    return () => ro.disconnect();
  }, [measure]);

  return (
    <div
      ref={containerRef}
      role="tablist"
      aria-label={ariaLabel}
      className={`relative ${containerClassName}`.trim()}
    >
      <span
        aria-hidden="true"
        className={`ap-tab-indicator pointer-events-none absolute left-0 top-0 ${indicatorClassName}`}
        style={{
          width: indicator.width,
          height: indicator.height,
          transform: `translate3d(${indicator.x}px, ${indicator.y}px, 0)`,
          opacity: indicator.ready ? 1 : 0,
        }}
      />

      {items.map((item) => {
        const isActive = item.id === activeId;
        return (
          <button
            key={item.id}
            ref={(el) => {
              buttonRefs.current[item.id] = el;
            }}
            role="tab"
            type="button"
            aria-selected={isActive}
            onClick={() => onChange(item.id)}
            className={`ap-btn relative z-10 ${tabClassName} ${
              isActive ? activeTabClassName : inactiveTabClassName
            }`.trim()}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

export function TypewriterText({
  text,
  speed = 35,
  delay = 200,
  className = '',
}: {
  text: string;
  speed?: number;
  delay?: number;
  className?: string;
}) {
  const [displayed, setDisplayed] = useState(() => prefersReducedMotion() ? text : '');
  const [isDeleting, setIsDeleting] = useState(false);
  const [loopNum, setLoopNum] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion()) return;

    let timeout: NodeJS.Timeout;
    const currentText = text;

    const handleTyping = () => {
      if (!isDeleting) {
        setDisplayed(currentText.substring(0, displayed.length + 1));
        if (displayed === currentText) {
          timeout = setTimeout(() => setIsDeleting(true), 2400);
          return;
        }
      } else {
        setDisplayed(currentText.substring(0, displayed.length - 1));
        if (displayed === '') {
          setIsDeleting(false);
          setLoopNum((n) => n + 1);
          timeout = setTimeout(() => {}, 600);
          return;
        }
      }
    };

    const typingSpeed = isDeleting ? speed / 1.8 : speed;
    timeout = setTimeout(handleTyping, typingSpeed);

    return () => clearTimeout(timeout);
  }, [displayed, isDeleting, text, speed, loopNum]);

  return (
    <span className={className}>
      {displayed}
      <span className="inline-block h-[0.9em] w-[2px] translate-y-[2px] bg-[#C05833] animate-pulse ml-0.5" aria-hidden="true" />
    </span>
  );
}

