import { useEffect, useRef } from 'react';
import type { AnalysisResult } from '@/lib/api';

interface Props {
  imageUrl?: string;
  landmarks?: AnalysisResult['landmarks'];
  width?: number;
  height?: number;
}

export function FaceOverlay({ imageUrl, landmarks, width = 320, height = 240 }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, width, height);

    if (imageUrl) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, width, height);
        drawLandmarks(ctx, landmarks);
      };
      img.src = imageUrl;
    } else {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, width, height);
      drawLandmarks(ctx, landmarks);
    }
  }, [imageUrl, landmarks, width, height]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className="rounded-lg border border-slate-200 dark:border-slate-700"
    />
  );
}

function drawLandmarks(
  ctx: CanvasRenderingContext2D,
  landmarks?: AnalysisResult['landmarks']
) {
  if (!landmarks?.length) return;
  ctx.fillStyle = 'rgba(59, 130, 246, 0.7)';
  landmarks.forEach((lm) => {
    ctx.beginPath();
    ctx.arc(lm.x * (320 / 640), lm.y * (240 / 480), 2, 0, Math.PI * 2);
    ctx.fill();
  });
}
