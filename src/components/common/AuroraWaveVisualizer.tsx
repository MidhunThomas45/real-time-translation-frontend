import { useEffect, useRef } from 'react';
import { cn } from '@/lib/cn';

interface AuroraWaveVisualizerProps {
  active: boolean;
  speaking?: boolean;
  audioLevel?: number;
  spectrum?: number[];
  className?: string;
  height?: number;
}

/**
 * Smooth 60fps HTML5 Canvas Aurora ribbon wave visualizer.
 * Reacts organically to live microphone spectrum/RMS energy when recording,
 * pulses warmly during neural TTS playback, and glides gently when idle.
 */
export function AuroraWaveVisualizer({
  active,
  speaking = false,
  audioLevel = 0,
  spectrum = [],
  className,
  height = 76,
}: AuroraWaveVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({ active, speaking, audioLevel, spectrum });
  stateRef.current = { active, speaking, audioLevel, spectrum };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let phase = 0;
    let smoothEnergy = 0.08;

    const render = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      if (canvas.width !== Math.floor(rect.width * dpr) || canvas.height !== Math.floor(rect.height * dpr)) {
        canvas.width = Math.max(1, Math.floor(rect.width * dpr));
        canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      }

      const w = canvas.width;
      const h = canvas.height;
      const midY = h / 2;
      ctx.clearRect(0, 0, w, h);

      const { active: isRec, speaking: isSpk, audioLevel: lvl, spectrum: spec } = stateRef.current;

      const targetEnergy = isRec
        ? Math.max(0.18, Math.min(1, lvl * 1.35))
        : isSpk
          ? 0.48 + Math.sin(phase * 2.6) * 0.16
          : 0.07;

      smoothEnergy += (targetEnergy - smoothEnergy) * 0.14;
      phase += isRec ? 0.065 + smoothEnergy * 0.05 : isSpk ? 0.055 : 0.018;

      const layers = isSpk
        ? [
            { colorA: 'rgba(16, 185, 129, 0.55)', colorB: 'rgba(6, 182, 212, 0.55)', freq: 1.6, speed: 1.1, ampScale: 0.85 },
            { colorA: 'rgba(99, 102, 241, 0.48)', colorB: 'rgba(168, 85, 247, 0.45)', freq: 2.3, speed: -0.85, ampScale: 0.65 },
            { colorA: 'rgba(56, 189, 248, 0.35)', colorB: 'rgba(52, 211, 153, 0.35)', freq: 3.1, speed: 1.4, ampScale: 0.45 },
          ]
        : [
            { colorA: 'rgba(79, 70, 229, 0.62)', colorB: 'rgba(6, 182, 212, 0.62)', freq: 1.5, speed: 1.0, ampScale: 0.9 },
            { colorA: 'rgba(236, 72, 153, 0.46)', colorB: 'rgba(139, 92, 246, 0.50)', freq: 2.2, speed: -0.8, ampScale: 0.7 },
            { colorA: 'rgba(16, 185, 129, 0.40)', colorB: 'rgba(59, 130, 246, 0.40)', freq: 2.9, speed: 1.35, ampScale: 0.5 },
          ];

      for (const layer of layers) {
        const grad = ctx.createLinearGradient(0, 0, w, 0);
        grad.addColorStop(0, 'rgba(99, 102, 241, 0)');
        grad.addColorStop(0.2, layer.colorA);
        grad.addColorStop(0.8, layer.colorB);
        grad.addColorStop(1, 'rgba(6, 182, 212, 0)');

        ctx.beginPath();
        const steps = 72;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const x = t * w;
          // Bell-curve envelope so edges taper cleanly to zero
          const envelope = Math.sin(t * Math.PI);
          const specIdx = spec.length > 0 ? Math.min(spec.length - 1, Math.floor(t * spec.length)) : 0;
          const specBoost = isRec && spec.length > 0 ? (spec[specIdx] || 0) * 0.55 : 0;

          const wave =
            Math.sin(t * Math.PI * 2 * layer.freq + phase * layer.speed) * 0.65 +
            Math.cos(t * Math.PI * 3.4 * layer.freq - phase * layer.speed * 0.7) * 0.35;

          const maxAmp = h * 0.42 * layer.ampScale;
          const y = midY + wave * maxAmp * (smoothEnergy + specBoost) * envelope;

          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }

        ctx.strokeStyle = grad;
        ctx.lineWidth = (isRec || isSpk ? 2.6 : 1.6) * dpr;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className={cn('relative w-full overflow-hidden select-none', className)} style={{ height }}>
      <canvas ref={canvasRef} className="h-full w-full block" />
    </div>
  );
}
