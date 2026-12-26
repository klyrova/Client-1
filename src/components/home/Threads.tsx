import { useEffect, useRef } from 'react';
import './Threads.css';

interface ThreadsProps {
  color?: string;
  accentColor?: string;
  lineCount?: number;
  thickness?: number;
  softness?: number;
  speed?: number;
  amplitude?: number;
  angle?: number;
  enableMouseInteraction?: boolean;
  opacity?: number;
  className?: string;
}

export default function Threads({
  color = '#ffffff',
  accentColor,
  lineCount = 90,
  thickness = 0.6,
  softness = 1.3,
  speed = 0.6,
  amplitude = 1.7,
  angle = 25,
  enableMouseInteraction = true,
  opacity = 1,
  className = '',
}: ThreadsProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const context = canvas.getContext('2d');
    if (!context) return;

    let frame = 0;
    let running = true;
    let visible = true;
    let lastFrame = 0;
    let prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    let width = 1;
    let height = 1;
    let time = 0;
    let scheduleDraw = () => {};
    const mouse = { x: 0.5, y: 0.5, targetX: 0.5, targetY: 0.5 };

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!enableMouseInteraction || prefersReducedMotion) return;
      const rect = container.getBoundingClientRect();
      mouse.targetX = (event.clientX - rect.left) / Math.max(1, rect.width);
      mouse.targetY = (event.clientY - rect.top) / Math.max(1, rect.height);
    };

    const draw = (now = 0) => {
      frame = 0;
      if (!running || !visible || document.hidden) return;
      if (!prefersReducedMotion && now - lastFrame < 1000 / 30) {
        frame = requestAnimationFrame(draw);
        return;
      }
      lastFrame = now;
      context.clearRect(0, 0, width, height);

      if (!prefersReducedMotion) {
        mouse.x += (mouse.targetX - mouse.x) * 0.045;
        mouse.y += (mouse.targetY - mouse.y) * 0.045;
        time += 0.009 * speed;
      }

      context.save();
      context.translate(width * 0.5, height * 0.5);
      context.rotate((angle * Math.PI) / 180);
      context.translate(-width * 0.5, -height * 0.5);
      context.globalAlpha = opacity;
      context.globalCompositeOperation = 'screen';
      context.lineCap = 'round';

      const count = Math.max(1, Math.min(400, Math.round(lineCount)));
      const bundleHeight = Math.min(height * 0.62, 520);
      for (let i = 0; i < count; i += 1) {
        const progress = i / Math.max(1, count - 1);
        const offset = (progress - 0.5) * bundleHeight;
        const mouseInfluence = (mouse.x - 0.5) * 18 + (mouse.y - 0.5) * 12;
        const split = Math.pow(progress, 1.45) * width * 0.12;
        context.beginPath();
        for (let x = -width * 0.12; x <= width * 1.12; x += 12) {
          const u = (x + width * 0.12) / (width * 1.24);
          const peel = Math.max(0, u - 0.08) * Math.sign(progress - 0.5);
          const wave =
            Math.sin(u * Math.PI * 2.1 * 1.05 + time + progress * 2.8) *
            (12 + amplitude * 8) *
            (0.15 + u * 0.85);
          const y =
            height * 0.5 +
            offset * (1 - u * 0.18) +
            split * peel +
            wave +
            mouseInfluence * Math.sin(u * Math.PI) * (0.2 + progress);
          if (x === -width * 0.12) context.moveTo(x, y);
          else context.lineTo(x, y);
        }
        const alpha = 0.08 + (1 - Math.abs(progress - 0.5) * 1.15) * 0.16;
        context.strokeStyle = accentColor && i % 7 === 0 ? accentColor : color;
        context.globalAlpha = opacity * alpha;
        context.lineWidth = (i % 5 === 0 ? 1.05 : 0.65) * Math.max(0.25, thickness);
        context.stroke();
      }
      context.restore();

      if (!prefersReducedMotion) {
        frame = requestAnimationFrame(draw);
      }
    };

    scheduleDraw = () => {
      if (running && visible && !document.hidden && frame === 0) {
        frame = requestAnimationFrame(draw);
      }
    };

    const onResize = () => {
      resize();
      lastFrame = 0;
      scheduleDraw();
    };

    const onDocumentVisibilityChange = () => {
      if (document.hidden && frame !== 0) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else {
        scheduleDraw();
      }
    };

    const motionPreference = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    );
    const onMotionPreferenceChange = (event: MediaQueryListEvent) => {
      prefersReducedMotion = event.matches;
      if (frame !== 0) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      scheduleDraw();
    };

    resize();
    const observer = new ResizeObserver(onResize);
    observer.observe(container);
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        scheduleDraw();
      } else if (frame !== 0) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    });
    visibilityObserver.observe(container);
    container.addEventListener('pointermove', onPointerMove);
    document.addEventListener('visibilitychange', onDocumentVisibilityChange);
    motionPreference.addEventListener('change', onMotionPreferenceChange);
    scheduleDraw();

    return () => {
      running = false;
      if (frame !== 0) cancelAnimationFrame(frame);
      observer.disconnect();
      visibilityObserver.disconnect();
      container.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onDocumentVisibilityChange);
      motionPreference.removeEventListener('change', onMotionPreferenceChange);
    };
  }, [accentColor, angle, amplitude, color, enableMouseInteraction, lineCount, opacity, softness, speed, thickness]);

  return (
    <div ref={containerRef} className={`threads-container ${className}`}>
      <canvas ref={canvasRef} className="threads-canvas" aria-hidden="true" />
    </div>
  );
}
