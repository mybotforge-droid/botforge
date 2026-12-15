import QRCode from "qrcode";
import { BRAND } from "@/lib/branding";
import { SIGNUP_BONUS_PHP } from "@/lib/plans";

const SIZE = 1080;

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawLines(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  x: number,
  y: number,
  lineHeight: number,
) {
  for (const line of lines) {
    ctx.fillText(line, x, y);
    y += lineHeight;
  }
}

/** Branded PNG with headline, bonus, and QR — for social sharing. */
export async function renderInviteShareCardPng(
  inviteUrl: string,
  referralCode?: string,
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");

  const gradient = ctx.createLinearGradient(0, 0, SIZE, SIZE);
  gradient.addColorStop(0, "#3b82f6");
  gradient.addColorStop(0.45, "#6366f1");
  gradient.addColorStop(0.75, "#8b5cf6");
  gradient.addColorStop(1, "#d946ef");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, SIZE, SIZE);

  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.beginPath();
  ctx.arc(SIZE * 0.85, SIZE * 0.12, 180, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(SIZE * 0.1, SIZE * 0.88, 140, 0, Math.PI * 2);
  ctx.fill();

  const cardX = 72;
  const cardY = 72;
  const cardW = SIZE - 144;
  const cardH = SIZE - 144;
  const radius = 48;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(cardX + radius, cardY);
  ctx.lineTo(cardX + cardW - radius, cardY);
  ctx.quadraticCurveTo(cardX + cardW, cardY, cardX + cardW, cardY + radius);
  ctx.lineTo(cardX + cardW, cardY + cardH - radius);
  ctx.quadraticCurveTo(cardX + cardW, cardY + cardH, cardX + cardW - radius, cardY + cardH);
  ctx.lineTo(cardX + radius, cardY + cardH);
  ctx.quadraticCurveTo(cardX, cardY + cardH, cardX, cardY + cardH - radius);
  ctx.lineTo(cardX, cardY + radius);
  ctx.quadraticCurveTo(cardX, cardY, cardX + radius, cardY);
  ctx.closePath();
  ctx.fill();

  const pad = cardX + 56;
  const textW = cardW - 112;
  let y = cardY + 88;

  ctx.fillStyle = "#4f46e5";
  ctx.font = "bold 34px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(BRAND.name, pad, y);

  y += 52;
  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 52px system-ui, -apple-system, Segoe UI, sans-serif";
  const headline = `I'm earning with ${BRAND.name}`;
  drawLines(ctx, wrapText(ctx, headline, textW), pad, y, 58);
  y += headline.length > 24 ? 120 : 64;

  ctx.fillStyle = "#475569";
  ctx.font = "500 32px system-ui, -apple-system, Segoe UI, sans-serif";
  const sub = `Join my team · ₱${SIGNUP_BONUS_PHP} sign-up bonus`;
  drawLines(ctx, wrapText(ctx, sub, textW), pad, y, 42);
  y += 56;

  const qrSize = 420;
  const qrX = (SIZE - qrSize) / 2;
  const qrY = y + 8;
  const qrData = await QRCode.toDataURL(inviteUrl, {
    width: qrSize,
    margin: 2,
    errorCorrectionLevel: "M",
    color: { dark: "#0f172a", light: "#ffffff" },
  });
  const qrImg = new Image();
  await new Promise<void>((resolve, reject) => {
    qrImg.onload = () => resolve();
    qrImg.onerror = () => reject(new Error("QR render failed"));
    qrImg.src = qrData;
  });
  ctx.shadowColor = "rgba(15, 23, 42, 0.12)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(qrX - 16, qrY - 16, qrSize + 32, qrSize + 32);
  ctx.shadowColor = "transparent";
  ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

  y = qrY + qrSize + 56;
  ctx.textAlign = "center";
  ctx.fillStyle = "#64748b";
  ctx.font = "600 28px ui-monospace, monospace";
  if (referralCode?.trim()) {
    ctx.fillText(referralCode.trim().toUpperCase(), SIZE / 2, y);
    y += 40;
  }
  ctx.font = "500 24px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText("Scan to sign up", SIZE / 2, y);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("PNG export failed"))),
      "image/png",
      0.92,
    );
  });
}

export function downloadInviteShareBlob(blob: Blob, filename = "botforge-invite.png") {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}