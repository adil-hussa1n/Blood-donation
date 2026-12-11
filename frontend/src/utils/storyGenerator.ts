export interface StoryOptions {
  title: string;
  description: string;
  url: string;
  featuredImage?: string;
}

export interface GeneratedStory {
  blob: Blob;
  dataUrl: string;
  file: File;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 4
): number {
  const words = text.split(/\s+/);
  let line = '';
  let currentY = y;
  let lineCount = 0;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && line) {
      lineCount++;
      if (lineCount >= maxLines) {
        ctx.fillText(`${line}...`, x, currentY);
        return currentY + lineHeight;
      }
      ctx.fillText(line, x, currentY);
      line = words[i];
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currentY);
    currentY += lineHeight;
  }
  return currentY;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function generateStoryImage(options: StoryOptions): Promise<GeneratedStory> {
  const width = 1080;
  const height = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  // 1. Rich Branded Gradient Background
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#09090b');
  bgGrad.addColorStop(0.45, '#450a0a');
  bgGrad.addColorStop(1, '#7f1d1d');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Decorative Ambient Glows
  const glow1 = ctx.createRadialGradient(width * 0.85, height * 0.15, 20, width * 0.85, height * 0.15, 480);
  glow1.addColorStop(0, 'rgba(239, 68, 68, 0.28)');
  glow1.addColorStop(1, 'rgba(239, 68, 68, 0)');
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, width, height);

  const glow2 = ctx.createRadialGradient(width * 0.15, height * 0.8, 20, width * 0.15, height * 0.8, 520);
  glow2.addColorStop(0, 'rgba(225, 29, 72, 0.22)');
  glow2.addColorStop(1, 'rgba(225, 29, 72, 0)');
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, width, height);

  // 2. Top Brand Header
  const logoImg = await loadImage('/logo.png');
  const padX = 90;

  if (logoImg) {
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(padX, 130, 110, 110, 28);
    ctx.fill();
    ctx.drawImage(logoImg, padX + 15, 145, 80, 80);
    ctx.restore();
  }

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 44px system-ui, -apple-system, sans-serif';
  ctx.fillText('DARUN DONORS', logoImg ? padX + 135 : padX, 180);

  ctx.fillStyle = '#fda4af';
  ctx.font = '600 26px system-ui, -apple-system, sans-serif';
  ctx.fillText('Sylhet Emergency Blood Network', logoImg ? padX + 135 : padX, 222);

  // 3. Center Content Card
  const cardY = 310;
  const cardH = 1170;
  ctx.save();
  ctx.fillStyle = 'rgba(24, 24, 27, 0.82)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(padX, cardY, width - padX * 2, cardH, 48);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Top Hero Banner inside Card
  const bannerX = padX + 40;
  const bannerY = cardY + 40;
  const bannerW = width - padX * 2 - 80;
  const bannerH = 320;
  ctx.save();
  const bannerGrad = ctx.createLinearGradient(bannerX, bannerY, bannerX + bannerW, bannerY + bannerH);
  bannerGrad.addColorStop(0, '#dc2626');
  bannerGrad.addColorStop(0.55, '#e11d48');
  bannerGrad.addColorStop(1, '#9f1239');
  ctx.fillStyle = bannerGrad;
  ctx.beginPath();
  ctx.roundRect(bannerX, bannerY, bannerW, bannerH, 36);
  ctx.fill();

  // Banner decorative circle
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.beginPath();
  ctx.arc(bannerX + bannerW - 70, bannerY + 70, 110, 0, Math.PI * 2);
  ctx.fill();

  // Banner Text
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.font = '800 24px system-ui, -apple-system, sans-serif';
  ctx.fillText('🩸 EMPOWERING SYLHET COMMUNITY', bannerX + 44, bannerY + 90);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 48px system-ui, -apple-system, sans-serif';
  ctx.fillText('Every Blood Donor', bannerX + 44, bannerY + 175);
  ctx.fillText('is a Lifesaver', bannerX + 44, bannerY + 235);
  ctx.restore();

  let textStartY = bannerY + bannerH + 85;
  const bannerSrc = options.featuredImage || '/banner.png';
  const featImg = await loadImage(bannerSrc);
  if (featImg) {
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(bannerX, bannerY, bannerW, bannerH, 36);
    ctx.fill();
    ctx.clip();
    // Contain-fit with padding so banner edges are never cut off
    const innerPad = 32;
    const scale = Math.min((bannerW - innerPad * 2) / featImg.width, (bannerH - innerPad * 2) / featImg.height);
    const drawW = featImg.width * scale;
    const drawH = featImg.height * scale;
    const drawX = bannerX + (bannerW - drawW) / 2;
    const drawY = bannerY + (bannerH - drawH) / 2;
    ctx.drawImage(featImg, drawX, drawY, drawW, drawH);
    ctx.restore();
  }

  // Page Title
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 52px system-ui, -apple-system, sans-serif';
  const afterTitleY = wrapText(
    ctx,
    options.title || 'Darun Donors — Blood Donation Platform',
    padX + 55,
    textStartY,
    width - padX * 2 - 110,
    68,
    4
  );

  // Page Description
  ctx.fillStyle = '#d4d4d8';
  ctx.font = '500 32px system-ui, -apple-system, sans-serif';
  const afterDescY = wrapText(
    ctx,
    options.description || 'Connect with verified voluntary blood donors across Sylhet.',
    padX + 55,
    afterTitleY + 28,
    width - padX * 2 - 110,
    46,
    4
  );

  // 3 Highlight Pills at bottom of card
  const pills = ['24/7 Emergency', 'Verified Donors', 'Sylhet Network'];
  const pillY = Math.max(afterDescY + 45, cardY + cardH - 120);
  let pillX = padX + 55;
  ctx.font = '700 22px system-ui, -apple-system, sans-serif';
  for (const label of pills) {
    const pw = ctx.measureText(label).width + 44;
    ctx.save();
    ctx.fillStyle = 'rgba(239, 68, 68, 0.16)';
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pw, 52, 26);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fecaca';
    ctx.fillText(label, pillX + 22, pillY + 34);
    ctx.restore();
    pillX += pw + 18;
  }

  // 4. Bottom URL & Call-to-Action Pill
  const footerY = 1560;
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(padX, footerY, width - padX * 2, 130, 36);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#dc2626';
  ctx.font = '800 28px system-ui, -apple-system, sans-serif';
  ctx.fillText('VISIT & SHARE LINK', padX + 48, footerY + 52);

  ctx.fillStyle = '#18181b';
  ctx.font = '700 30px ui-monospace, SFMono-Regular, monospace';
  const shortUrl = options.url.replace(/^https?:\/\//, '').slice(0, 42);
  ctx.fillText(shortUrl, padX + 48, footerY + 98);

  const dataUrl = canvas.toDataURL('image/png');
  const blob: Blob = await new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Failed to export story PNG'))), 'image/png');
  });
  const file = new File([blob], 'darun-donors-story.png', { type: 'image/png' });

  return { blob, dataUrl, file };
}
