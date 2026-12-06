import React from 'react';
import { ScanEye } from 'lucide-react';
import { SpotlightCard } from './SpotlightCard';

type VisionMode = 'portrait' | 'edges' | 'gradcam';

interface VisionPortraitProps {
  src: string;
  name: string;
  onSoundSwitch?: () => void;
}

export const VisionPortrait: React.FC<VisionPortraitProps> = ({
  src,
  name,
  onSoundSwitch,
}) => {
  const [mode, setMode] = React.useState<VisionMode>('portrait');
  const [imgFailed, setImgFailed] = React.useState(false);
  const [loadedImg, setLoadedImg] = React.useState<HTMLImageElement | null>(null);
  const [lensPos, setLensPos] = React.useState<{ x: number; y: number; active: boolean }>({
    x: 0.5,
    y: 0.42,
    active: false,
  });

  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const sobelBufferRef = React.useRef<ImageData | null>(null);

  // Pre-compute Sobel edge map once when image loads so mode switching & animation stay 60fps
  React.useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      setLoadedImg(img);
      try {
        const size = 360;
        const off = document.createElement('canvas');
        off.width = size;
        off.height = size;
        const octx = off.getContext('2d');
        if (!octx) return;

        // Draw cover-cropped square matching object-cover
        const minDim = Math.min(img.width, img.height);
        const sx = (img.width - minDim) / 2;
        const sy = (img.height - minDim) / 2;
        octx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);

        const srcData = octx.getImageData(0, 0, size, size);
        const d = srcData.data;
        const gray = new Float32Array(size * size);

        for (let i = 0; i < size * size; i++) {
          const idx = i * 4;
          gray[i] = 0.299 * d[idx] + 0.587 * d[idx + 1] + 0.114 * d[idx + 2];
        }

        const out = octx.createImageData(size, size);
        const od = out.data;

        for (let y = 1; y < size - 1; y++) {
          for (let x = 1; x < size - 1; x++) {
            const p = (y * size + x);
            const gx =
              -gray[p - size - 1] + gray[p - size + 1] +
              -2 * gray[p - 1] + 2 * gray[p + 1] +
              -gray[p + size - 1] + gray[p + size + 1];
            const gy =
              -gray[p - size - 1] - 2 * gray[p - size] - gray[p - size + 1] +
              gray[p + size - 1] + 2 * gray[p + size] + gray[p + size + 1];

            const mag = Math.min(255, Math.sqrt(gx * gx + gy * gy) * 1.15);
            const idx = p * 4;

            if (mag > 42) {
              // Highlight strong edges in crisp crimson & platinum
              const intensity = Math.min(1, (mag - 42) / 140);
              od[idx] = Math.round(140 + intensity * 105); // R
              od[idx + 1] = Math.round(45 + intensity * 45); // G
              od[idx + 2] = Math.round(52 + intensity * 58); // B
              od[idx + 3] = 255;
            } else {
              od[idx] = 6;
              od[idx + 1] = 10;
              od[idx + 2] = 18;
              od[idx + 3] = 255;
            }
          }
        }
        sobelBufferRef.current = out;
      } catch {
        sobelBufferRef.current = null;
      }
    };
    img.onerror = () => setImgFailed(true);
    img.src = src;
  }, [src]);

  // Animate Canvas2D CV modes (Edge Scan & Interactive Grad-CAM)
  React.useEffect(() => {
    if (mode === 'portrait' || !loadedImg) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 360;
    let rafId = 0;
    let t = 0;

    const renderFrame = () => {
      t += 0.028;
      ctx.clearRect(0, 0, size, size);

      if (mode === 'edges') {
        if (sobelBufferRef.current) {
          ctx.putImageData(sobelBufferRef.current, 0, 0);
        }
        // Moving laser scanline revealing natural pixels cleanly inside band
        const scanY = ((Math.sin(t * 0.9) + 1) * 0.5) * size;
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, Math.max(0, scanY - 22), size, 44);
        ctx.clip();
        const minDim = Math.min(loadedImg.width, loadedImg.height);
        ctx.drawImage(
          loadedImg,
          (loadedImg.width - minDim) / 2,
          (loadedImg.height - minDim) / 2,
          minDim,
          minDim,
          0,
          0,
          size,
          size,
        );
        ctx.restore();

        // Crisp crimson laser line
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.92)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, scanY);
        ctx.lineTo(size, scanY);
        ctx.stroke();
      } else if (mode === 'gradcam') {
        const minDim = Math.min(loadedImg.width, loadedImg.height);
        ctx.drawImage(
          loadedImg,
          (loadedImg.width - minDim) / 2,
          (loadedImg.height - minDim) / 2,
          minDim,
          minDim,
          0,
          0,
          size,
          size,
        );

        // Darken slightly for contrast, then project interactive Grad-CAM thermal kernel
        ctx.fillStyle = 'rgba(4, 6, 10, 0.25)';
        ctx.fillRect(0, 0, size, size);

        const hx = (lensPos.active ? lensPos.x : 0.5 + Math.sin(t * 0.6) * 0.08) * size;
        const hy = (lensPos.active ? lensPos.y : 0.42 + Math.cos(t * 0.5) * 0.06) * size;

        const heat = ctx.createRadialGradient(hx, hy, 8, hx, hy, 155);
        heat.addColorStop(0, 'rgba(239, 68, 68, 0.72)');
        heat.addColorStop(0.42, 'rgba(245, 158, 11, 0.44)');
        heat.addColorStop(0.75, 'rgba(59, 130, 246, 0.2)');
        heat.addColorStop(1, 'rgba(4, 6, 10, 0)');
        ctx.fillStyle = heat;
        ctx.fillRect(0, 0, size, size);

        // Tracking reticle box around attention center
        ctx.strokeStyle = 'rgba(241, 245, 249, 0.75)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(hx - 48, hy - 48, 96, 96);
        ctx.setLineDash([]);
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [mode, loadedImg, lensPos]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setLensPos({
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
      active: true,
    });
  };

  const handleModeChange = (next: VisionMode) => {
    if (next !== mode) {
      onSoundSwitch?.();
      setMode(next);
    }
  };

  return (
    <SpotlightCard className="w-full max-w-[360px] p-3">
      {/* Subtle crimson registration corners */}
      <span
        aria-hidden="true"
        className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-[#EF4444]"
      />
      <span
        aria-hidden="true"
        className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-[#EF4444]"
      />

      <div
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setLensPos((p) => ({ ...p, active: false }))}
        className="relative aspect-square w-full overflow-hidden bg-[#0D131F] border border-white/10"
      >
        {imgFailed ? (
          <div className="w-full h-full flex items-center justify-center p-6 text-center">
            <span className="font-display text-2xl font-semibold text-[#EF4444]">
              {name}
            </span>
          </div>
        ) : mode === 'portrait' ? (
          <>
            <img
              src={src}
              alt={name}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover object-center transition-transform duration-500"
            />
            {lensPos.active && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute w-24 h-24 -translate-x-1/2 -translate-y-1/2 border border-[#EF4444]/80 transition-opacity duration-150"
                style={{
                  left: `${lensPos.x * 100}%`,
                  top: `${lensPos.y * 100}%`,
                }}
              >
                <span className="absolute -top-4 left-0 font-mono-tabular text-[10px] text-[#EF4444]">
                  {Math.round(lensPos.x * 360)},{Math.round(lensPos.y * 360)}
                </span>
              </div>
            )}
          </>
        ) : (
          <canvas
            ref={canvasRef}
            width={360}
            height={360}
            className="w-full h-full block object-cover"
          />
        )}
      </div>

      {/* Identity + Live CV Mode Switcher */}
      <div className="mt-3 px-0.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs">
          <ScanEye className="w-3.5 h-3.5 text-[#EF4444]" />
          <span className="font-display font-semibold text-[#EF4444]">{name}</span>
        </div>

        <div
          role="group"
          aria-label="Portrait computer vision view mode"
          className="flex items-center gap-0.5 p-0.5 border border-white/15 bg-[#04060A]"
        >
          {(
            [
              ['portrait', 'Photo'],
              ['edges', 'Sobel'],
              ['gradcam', 'Grad-CAM'],
            ] as Array<[VisionMode, string]>
          ).map(([key, label]) => {
            const active = mode === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleModeChange(key)}
                className={`px-2 py-1 text-[11px] font-mono-tabular transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#EF4444] text-white font-medium'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>
    </SpotlightCard>
  );
};
