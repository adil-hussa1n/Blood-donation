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

  // 1. Soft Light Gradient Background (makes white cards pop)
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#f8fafc');
  bgGrad.addColorStop(0.5, '#fff1f2');
  bgGrad.addColorStop(1, '#f1f5f9');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Top Navigation Bar
  const navH = 140;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, navH);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, navH - 2, width, 2);

  const padX = 110;
  const logoImg = await loadImage('/logo.png');
  if (logoImg) {
    ctx.drawImage(logoImg, padX, 32, 76, 76);
  }

  ctx.fillStyle = '#0f172a';
  ctx.font = '900 32px system-ui, -apple-system, sans-serif';
  ctx.fillText('Darun Donors', logoImg ? padX + 92 : padX, 68);

  ctx.fillStyle = '#e11d48';
  ctx.font = '700 21px system-ui, -apple-system, sans-serif';
  ctx.fillText('Save Lives', logoImg ? padX + 92 : padX, 100);

  // Right badge in navbar
  ctx.save();
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(width - padX - 196, 42, 196, 56, 28);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#334155';
  ctx.font = '700 22px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('📍 Sylhet, BD', width - padX - 98, 78);
  ctx.restore();

  // 3. Main Red Hero Card
  const heroX = padX;
  const heroY = navH + 46;
  const heroW = width - padX * 2;
  const heroH = 720;

  ctx.save();
  ctx.shadowColor = 'rgba(225, 29, 72, 0.22)';
  ctx.shadowBlur = 36;
  ctx.shadowOffsetY = 16;
  const heroGrad = ctx.createLinearGradient(heroX, heroY, heroX + heroW, heroY + heroH);
  heroGrad.addColorStop(0, '#ef4444');
  heroGrad.addColorStop(0.5, '#dc2626');
  heroGrad.addColorStop(1, '#be123c');
  ctx.fillStyle = heroGrad;
  ctx.beginPath();
  ctx.roundRect(heroX, heroY, heroW, heroH, 40);
  ctx.fill();
  ctx.restore();

  // Decorative subtle glow inside Hero Card
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(heroX, heroY, heroW, heroH, 40);
  ctx.clip();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.beginPath();
  ctx.arc(heroX + heroW - 40, heroY + 40, 180, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Dark green pill: Empowering Sylhet Community
  const pillX = heroX + 42;
  const pillY = heroY + 44;
  ctx.save();
  ctx.fillStyle = '#064e3b';
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, 470, 58, 29);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ecfdf5';
  ctx.font = '800 23px system-ui, -apple-system, sans-serif';
  ctx.fillText('🌿  Empowering Sylhet Community', pillX + 24, pillY + 37);
  ctx.restore();

  // Hero Headline
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 48px system-ui, -apple-system, sans-serif';
  ctx.fillText('Every Blood Donor is a', heroX + 42, pillY + 132);
  ctx.fillStyle = '#fecdd3';
  ctx.fillText('Lifesaver', heroX + 42, pillY + 190);

  // Hero Description
  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.font = '500 28px system-ui, -apple-system, sans-serif';
  wrapText(
    ctx,
    options.description ||
      'A local network connecting blood donors in Sylhet. Search by blood group, check real-time donor availability, and respond to local emergencies.',
    heroX + 42,
    pillY + 252,
    heroW - 84,
    40,
    3
  );

  // Hero CTA Buttons
  const btnX = heroX + 42;
  const btnW = heroW - 84;
  const btnH = 82;
  const btn1Y = heroY + 458;
  const btn2Y = btn1Y + btnH + 22;

  // White Button
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(btnX, btn1Y, btnW, btnH, 41);
  ctx.fill();
  ctx.fillStyle = '#dc2626';
  ctx.font = '800 28px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('⊕  Sign in / Sign up as a Donor', btnX + btnW / 2, btn1Y + 51);
  ctx.restore();

  // Translucent Button
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(btnX, btn2Y, btnW, btnH, 41);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 28px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🔥  Post Emergency Request', btnX + btnW / 2, btn2Y + 51);
  ctx.restore();

  // 4. 2x2 Stats Grid
  const gridY = heroY + heroH + 36;
  const gap = 24;
  const cardW = (heroW - gap) / 2;
  const cardH = 200;

  const stats = [
    { label: 'REGISTERED DONORS', value: 'Verified', sub: 'Local community donors', icon: '❤️', iconBg: '#fff1f2', iconBorder: '#fecdd3' },
    { label: 'READY TO DONATE', value: 'Real-Time', sub: 'Eligible & available now', icon: '✅', iconBg: '#ecfdf5', iconBorder: '#a7f3d0' },
    { label: 'HERO DONORS', value: '6+ Lives', sub: 'Dedicated lifesavers', icon: '🏆', iconBg: '#fffbeb', iconBorder: '#fde68a' },
    { label: 'ACTIVE REQUESTS', value: '24/7 Live', sub: 'Urgent blood alerts', icon: '🔥', iconBg: '#fff1f2', iconBorder: '#fecdd3' },
  ];

  stats.forEach((item, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const cx = heroX + col * (cardW + gap);
    const cy = gridY + row * (cardH + gap);

    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(cx, cy, cardW, cardH, 32);
    ctx.fill();
    ctx.stroke();

    // Label
    ctx.fillStyle = '#64748b';
    ctx.font = '800 20px system-ui, -apple-system, sans-serif';
    ctx.fillText(item.label, cx + 28, cy + 48);

    // Value
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 42px system-ui, -apple-system, sans-serif';
    ctx.fillText(item.value, cx + 28, cy + 114);

    // Sub
    ctx.fillStyle = '#64748b';
    ctx.font = '500 22px system-ui, -apple-system, sans-serif';
    ctx.fillText(item.sub, cx + 28, cy + 166);

    // Icon badge
    ctx.fillStyle = item.iconBg;
    ctx.strokeStyle = item.iconBorder;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx + cardW - 86, cy + 28, 58, 58, 18);
    ctx.fill();
    ctx.stroke();
    ctx.font = '28px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(item.icon, cx + cardW - 57, cy + 67);
    ctx.restore();
  });

  // 5. Required Blood Group Card
  const bgCardY = gridY + cardH * 2 + gap + 34;
  const bgCardH = 260;

  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(heroX, bgCardY, heroW, bgCardH, 32);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#475569';
  ctx.font = '800 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('REQUIRED BLOOD GROUP', heroX + 32, bgCardY + 48);

  ctx.fillStyle = '#64748b';
  ctx.font = '600 22px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('All Blood Groups', heroX + heroW - 32, bgCardY + 48);
  ctx.restore();

  const groups = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];
  const pillGap = 18;
  const gPillW = (heroW - 64 - pillGap * 3) / 4;
  const gPillH = 68;
  groups.forEach((g, idx) => {
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const gx = heroX + 32 + col * (gPillW + pillGap);
    const gy = bgCardY + 76 + row * (gPillH + 16);

    ctx.save();
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(gx, gy, gPillW, gPillH, 20);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = '800 26px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(g, gx + gPillW / 2, gy + 43);
    ctx.restore();
  });

  // 6. Bottom URL Pill
  const footerY = bgCardY + bgCardH + 34;
  ctx.save();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.roundRect(heroX, footerY, heroW, 92, 46);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 28px ui-monospace, SFMono-Regular, monospace';
  ctx.textAlign = 'center';
  const shortUrl = options.url.replace(/^https?:\/\//, '').slice(0, 42);
  ctx.fillText(`🔗 ${shortUrl}`, heroX + heroW / 2, footerY + 56);
  ctx.restore();

  const dataUrl = canvas.toDataURL('image/png');
  const blob: Blob = await new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Failed to export story PNG'))), 'image/png');
  });
  const file = new File([blob], 'darun-donors-story.png', { type: 'image/png' });

  return { blob, dataUrl, file };
}
