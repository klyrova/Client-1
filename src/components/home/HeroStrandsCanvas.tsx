import { useEffect, useRef } from 'react';

interface StrandPoint {
  x: number;
  y: number;
  baseX: number;
  baseY: number;
  vx: number;
  vy: number;
}

interface Strand {
  points: StrandPoint[];
  color: string;
  speed: number;
  amplitude: number;
  frequency: number;
  offset: number;
  packets: { progress: number; speed: number }[];
}

export function HeroStrandsCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = canvas.offsetWidth || window.innerWidth);
    let height = (canvas.height = canvas.offsetHeight || 480);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.offsetWidth || window.innerWidth;
      height = canvas.height = canvas.offsetHeight || 480;
    };
    window.addEventListener('resize', handleResize);

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Attractor position (pointer or wandering)
    let mouseX = width * 0.75;
    let mouseY = height * 0.5;
    let isHovered = false;
    let lastMouseMove = 0;
    const pulses: { x: number; y: number; radius: number; alpha: number }[] = [];

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseX = e.clientX - rect.left;
      mouseY = e.clientY - rect.top;
      isHovered = true;
      lastMouseMove = Date.now();
    };

    const handleMouseLeave = () => {
      isHovered = false;
    };

    const handleClick = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      pulses.push({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        radius: 10,
        alpha: 1,
      });
    };

    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('mouseleave', handleMouseLeave);
    canvas.addEventListener('click', handleClick);

    // Create 46 strands
    const strandCount = 46;
    const pointsPerStrand = 50;
    const colors = [
      'rgba(0, 229, 255, ', // ice cyan
      'rgba(41, 121, 255, ', // electric blue
      'rgba(124, 77, 255, ', // violet
      'rgba(233, 30, 99, ', // magenta
    ];

    const strands: Strand[] = [];
    for (let i = 0; i < strandCount; i++) {
      const points: StrandPoint[] = [];
      const targetYRatio = 0.08 + (i / strandCount) * 0.84;
      const color = colors[i % colors.length];

      for (let j = 0; j < pointsPerStrand; j++) {
        const progress = j / (pointsPerStrand - 1);
        const bx = progress * width;
        // bundle at left (progress = 0 -> height * 0.5), fan out to targetYRatio * height
        const fan = Math.pow(progress, 0.7);
        const by = height * 0.5 * (1 - fan) + height * targetYRatio * fan;

        points.push({
          x: bx,
          y: by,
          baseX: bx,
          baseY: by,
          vx: 0,
          vy: 0,
        });
      }

      strands.push({
        points,
        color,
        speed: 0.003 + Math.random() * 0.005,
        amplitude: 15 + Math.random() * 25,
        frequency: 0.01 + Math.random() * 0.02,
        offset: Math.random() * Math.PI * 2,
        packets: [
          { progress: Math.random(), speed: 0.004 + Math.random() * 0.006 },
          { progress: Math.random() * 0.5, speed: 0.003 + Math.random() * 0.005 },
        ],
      });
    }

    let wanderAngle = 0;

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // Wandering attractor when mouse is idle
      const now = Date.now();
      const timeSinceMove = now - lastMouseMove;
      let targetX = mouseX;
      let targetY = mouseY;

      if (!isHovered || timeSinceMove > 3500) {
        wanderAngle += 0.015;
        targetX = width * 0.65 + Math.cos(wanderAngle) * (width * 0.2);
        targetY = height * 0.5 + Math.sin(wanderAngle * 1.3) * (height * 0.25);
      }

      // Draw pulses
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i];
        p.radius += 3.5;
        p.alpha *= 0.95;
        if (p.alpha < 0.02) {
          pulses.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(0, 229, 255, ${p.alpha})`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Render strands with glow
      strands.forEach((strand, sIdx) => {
        const time = Date.now() * 0.001;

        // Update point physics
        strand.points.forEach((pt, pIdx) => {
          const progress = pIdx / (pointsPerStrand - 1);
          const fan = Math.pow(progress, 0.7);

          const wave =
            Math.sin(time * 2 + progress * 10 + strand.offset) * strand.amplitude * fan;
          const targetY = pt.baseY + wave;
          const targetX = pt.baseX;

          // Spring towards rest
          const dx = targetX - pt.x;
          const dy = targetY - pt.y;
          pt.vx += dx * 0.08;
          pt.vy += dy * 0.08;

          // Attractor pull (nodes near attractor bend toward it)
          if (!prefersReduced) {
            const adx = targetX - pt.x;
            const ady = targetY - pt.y;
            const distSq = (targetX - targetX) * 0 + Math.pow(pt.x - targetX, 2) + Math.pow(pt.y - targetY, 2);
            const radius = width * 0.25;
            if (distSq < radius * radius && distSq > 10) {
              const force = (1 - distSq / (radius * radius)) * 14 * fan;
              pt.vx += (targetX - pt.x) * force * 0.01;
              pt.vy += (targetY - pt.y) * force * 0.01;
            }
          }

          pt.vx *= 0.85;
          pt.vy *= 0.85;

          if (!prefersReduced) {
            pt.x += pt.vx;
            pt.y += pt.vy;
          } else {
            pt.x = targetX;
            pt.y = targetY;
          }
        });

        // Draw glowing core & wide bloom
        ctx.beginPath();
        if (strand.points.length > 0) {
          ctx.moveTo(strand.points[0].x, strand.points[0].y);
          for (let i = 1; i < strand.points.length; i++) {
            const xc = (strand.points[i].x + strand.points[i - 1].x) / 2;
            const yc = (strand.points[i].y + strand.points[i - 1].y) / 2;
            ctx.quadraticCurveTo(strand.points[i - 1].x, strand.points[i - 1].y, xc, yc);
          }
        }

        // Outer glow
        ctx.strokeStyle = strand.color + '0.2)';
        ctx.lineWidth = 3.5;
        ctx.stroke();

        // Inner core
        ctx.beginPath();
        if (strand.points.length > 0) {
          ctx.moveTo(strand.points[0].x, strand.points[0].y);
          for (let i = 1; i < strand.points.length; i++) {
            const xc = (strand.points[i].x + strand.points[i - 1].x) / 2;
            const yc = (strand.points[i].y + strand.points[i - 1].y) / 2;
            ctx.quadraticCurveTo(strand.points[i - 1].x, strand.points[i - 1].y, xc, yc);
          }
        }
        ctx.strokeStyle = strand.color + '0.75)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Draw data packets traveling along strand
        if (!prefersReduced) {
          strand.packets.forEach((packet) => {
            packet.progress += packet.speed;
            if (packet.progress > 1) packet.progress = 0;

            const idx = Math.floor(packet.progress * (strand.points.length - 1));
            const pt = strand.points[idx];
            if (pt) {
              ctx.beginPath();
              ctx.arc(pt.x, pt.y, 2, 0, Math.PI * 2);
              ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
              ctx.fill();
            }
          });
        }
      });

      ctx.restore();

      if (!prefersReduced) {
        animationFrameId = requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('mousemove', handleMouseMove);
      canvas.removeEventListener('mouseleave', handleMouseLeave);
      canvas.removeEventListener('click', handleClick);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 h-full w-full pointer-events-auto"
    />
  );
}
