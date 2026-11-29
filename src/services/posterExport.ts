import type { Tutorial } from '../core/types';

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('海报图片加载失败'));
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/**
 * Renders an ultra-crisp 1080px-wide 2-column HD PNG step card poster via Canvas 2D.
 * Zero black ink waste, vivid vermilion highlights, giant legible instructions — ready for WeChat or printing.
 */
export async function exportTutorialPngPoster(tutorial: Tutorial): Promise<string> {
  const width = 1080;
  const pad = 48;
  const headerH = 190;
  const footerH = 96;
  const cols = 2;
  const gap = 32;
  const cardW = (width - pad * 2 - gap) / cols;
  const phoneW = 276;
  const phoneH = 597;
  const cardH = phoneH + 178;
  const rows = Math.max(1, Math.ceil(tutorial.steps.length / cols));
  const height = headerH + rows * cardH + Math.max(0, rows - 1) * gap + footerH + pad;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('无法初始化海报画布');

  // Crisp white ceramic paper background (printer friendly)
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Header accent strip
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, width, 10);

  // Header Badge
  drawRoundedRect(ctx, pad, 40, 276, 38, 19);
  ctx.fillStyle = '#F3F4F6';
  ctx.fill();
  ctx.fillStyle = '#111827';
  ctx.font = 'bold 20px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('手把手卡片 · 长辈防忘图解', pad + 18, 66);

  // Title
  ctx.fillStyle = '#111827';
  ctx.font = '900 44px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(tutorial.title, pad, 134);

  // Subtitle
  ctx.fillStyle = '#4B5563';
  ctx.font = '600 22px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(
    tutorial.subtitle || `共 ${tutorial.steps.length} 步 · 照着红框顺序点，练两遍就记住！`,
    pad,
    172,
  );

  // Draw Step Cards
  for (let i = 0; i < tutorial.steps.length; i++) {
    const step = tutorial.steps[i];
    const col = i % cols;
    const row = Math.floor(i / cols);
    const cx = pad + col * (cardW + gap);
    const cy = headerH + row * (cardH + gap);

    // Card container
    drawRoundedRect(ctx, cx, cy, cardW, cardH, 28);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#E5DDD0';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Step number badge
    ctx.beginPath();
    ctx.arc(cx + 38, cy + 38, 20, 0, Math.PI * 2);
    ctx.fillStyle = '#E5252A';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 22px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), cx + 38, cy + 46);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#78716C';
    ctx.font = 'bold 20px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(`第 ${i + 1} 步 / 共 ${tutorial.steps.length} 步`, cx + 70, cy + 46);

    // Phone screen frame (clean light bezel, zero black waste)
    const px = cx + (cardW - phoneW) / 2;
    const py = cy + 72;
    drawRoundedRect(ctx, px - 4, py - 4, phoneW + 8, phoneH + 8, 24);
    ctx.fillStyle = '#F3EFE9';
    ctx.fill();
    ctx.strokeStyle = '#D4CBC0';
    ctx.lineWidth = 2;
    ctx.stroke();

    if (step.imageDataUrl) {
      try {
        const img = await loadImg(step.imageDataUrl);
        const natW = img.naturalWidth || step.imageWidth || phoneW;
        const natH = img.naturalHeight || step.imageHeight || phoneH;
        const scale = Math.min(phoneW / natW, phoneH / natH);
        const drawW = natW * scale;
        const drawH = natH * scale;
        const drawX = px + (phoneW - drawW) / 2;
        const drawY = py + (phoneH - drawH) / 2;

        ctx.save();
        drawRoundedRect(ctx, px, py, phoneW, phoneH, 20);
        ctx.clip();
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(px, py, phoneW, phoneH);
        ctx.drawImage(img, drawX, drawY, drawW, drawH);

        // Draw crisp red highlight target (circle or rect) mapped to rendered image box
        const tx = drawX + step.target.x * drawW;
        const ty = drawY + step.target.y * drawH;
        const shortSide = Math.min(drawW, drawH);
        const r = Math.max(20, step.target.r * shortSide);

        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 9;
        if (step.target.shape === 'rect') {
          const rw = Math.max(r * 1.4, (step.target.w ?? step.target.r * 2.8) * drawW);
          const rh = Math.max(32, (step.target.h ?? step.target.r * 1.35) * drawH);
          drawRoundedRect(ctx, tx - rw / 2, ty - rh / 2, rw, rh, 14);
          ctx.stroke();
          ctx.strokeStyle = '#DC2626';
          ctx.lineWidth = 5;
          drawRoundedRect(ctx, tx - rw / 2, ty - rh / 2, rw, rh, 14);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(tx, ty, r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = '#DC2626';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(tx, ty, r, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      } catch {
        // Ignore broken image gracefully
      }
    }

    // Giant Step Instruction Text
    const textY = py + phoneH + 44;
    ctx.fillStyle = '#1E1B18';
    ctx.font = '900 26px "PingFang SC", "Microsoft YaHei", sans-serif';
    const label = `第 ${i + 1} 步：${step.text}`;
    // Simple 2-line wrap at ~16 chars
    if (label.length > 16) {
      ctx.fillText(label.slice(0, 16), cx + 28, textY);
      ctx.fillText(label.slice(16, 32), cx + 28, textY + 34);
    } else {
      ctx.fillText(label, cx + 28, textY + 14);
    }
  }

  // Footer
  ctx.fillStyle = '#78716C';
  ctx.font = 'bold 20px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(
    '☐ 练第 1 遍    ☐ 练第 2 遍    ☐ 我学会啦！',
    pad,
    height - 38,
  );
  ctx.textAlign = 'right';
  ctx.fillText('由「手把手卡片 TapGuide」生成', width - pad, height - 38);

  return canvas.toDataURL('image/png');
}
