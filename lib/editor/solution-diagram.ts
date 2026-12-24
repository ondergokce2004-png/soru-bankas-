export type SolutionDiagramSpec =
  | { type: 'number_line'; title: string; min: number; max: number; points: Array<{ value: number; label: string }> }
  | { type: 'bar_chart'; title: string; items: Array<{ label: string; value: number }> }
  | { type: 'fraction_bar'; title: string; numerator: number; denominator: number; note?: string }
  | { type: 'rectangle'; title: string; widthLabel: string; heightLabel: string; note?: string }
  | { type: 'triangle'; title: string; baseLabel: string; heightLabel: string; note?: string }
  | { type: 'flow_steps'; title: string; steps: string[] };

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawTitle(ctx: CanvasRenderingContext2D, title: string, width: number) {
  ctx.fillStyle = '#0B1F3A';
  ctx.font = 'bold 20px Inter, system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(title.slice(0, 72), width / 2, 22);
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(36, 56);
  ctx.lineTo(width - 36, 56);
  ctx.stroke();
}

function drawFooterNote(ctx: CanvasRenderingContext2D, note: string | undefined, width: number, height: number) {
  if (!note) return;
  ctx.fillStyle = '#475569';
  ctx.font = '500 15px Inter, system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText(note.slice(0, 90), width / 2, height - 18);
}

function renderNumberLine(ctx: CanvasRenderingContext2D, spec: Extract<SolutionDiagramSpec, { type: 'number_line' }>, w: number, h: number) {
  const min = Number.isFinite(spec.min) ? spec.min : 0;
  const rawMax = Number.isFinite(spec.max) ? spec.max : 10;
  const max = rawMax > min ? rawMax : min + 10;
  const padX = 76;
  const y = Math.round(h * 0.56);
  const span = w - padX * 2;
  ctx.strokeStyle = '#0B1F3A';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(padX - 18, y);
  ctx.lineTo(w - padX + 18, y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(w - padX + 10, y - 8);
  ctx.lineTo(w - padX + 22, y);
  ctx.lineTo(w - padX + 10, y + 8);
  ctx.stroke();
  const ticks = 8;
  for (let i = 0; i <= ticks; i += 1) {
    const val = min + ((max - min) * i) / ticks;
    const x = padX + (span * i) / ticks;
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y - 9);
    ctx.lineTo(x, y + 9);
    ctx.stroke();
    ctx.fillStyle = '#475569';
    ctx.font = '500 13px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(Number.isInteger(val) ? String(val) : val.toFixed(1), x, y + 14);
  }
  const colors = ['#1D4ED8', '#059669', '#D97706', '#DC2626'];
  spec.points.slice(0, 6).forEach((pt, idx) => {
    const clamped = Math.max(min, Math.min(max, Number(pt.value) || min));
    const x = padX + ((clamped - min) / (max - min)) * span;
    const color = colors[idx % colors.length];
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = 'bold 14px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(pt.label.slice(0, 18), x, y - 16 - (idx % 2) * 18);
  });
}

function renderBarChart(ctx: CanvasRenderingContext2D, spec: Extract<SolutionDiagramSpec, { type: 'bar_chart' }>, w: number, h: number) {
  const items = spec.items.slice(0, 7).filter((i) => Number.isFinite(Number(i.value)));
  if (items.length === 0) return;
  const maxVal = Math.max(1, ...items.map((i) => Math.max(0, Number(i.value))));
  const left = 70;
  const right = w - 48;
  const top = 88;
  const bottom = h - 72;
  const slotW = (right - left) / items.length;
  const barW = Math.min(72, slotW * 0.6);
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(left, top);
  ctx.lineTo(left, bottom);
  ctx.lineTo(right, bottom);
  ctx.stroke();
  const colors = ['#1D4ED8', '#0284C7', '#0F766E', '#4F46E5', '#D97706', '#059669'];
  items.forEach((item, idx) => {
    const val = Math.max(0, Number(item.value));
    const barH = (val / maxVal) * (bottom - top - 18);
    const x = left + slotW * idx + (slotW - barW) / 2;
    const y = bottom - barH;
    ctx.fillStyle = colors[idx % colors.length];
    roundRect(ctx, x, y, barW, Math.max(4, barH), 6);
    ctx.fill();
    ctx.fillStyle = '#0B1F3A';
    ctx.font = 'bold 14px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(String(val), x + barW / 2, y - 6);
    ctx.fillStyle = '#334155';
    ctx.font = '500 13px Inter, system-ui, sans-serif';
    ctx.textBaseline = 'top';
    ctx.fillText(item.label.slice(0, 14), x + barW / 2, bottom + 10);
  });
}

function renderFractionBar(ctx: CanvasRenderingContext2D, spec: Extract<SolutionDiagramSpec, { type: 'fraction_bar' }>, w: number, h: number) {
  const denom = Math.max(1, Math.min(20, Math.round(Number(spec.denominator) || 4)));
  const num = Math.max(0, Math.min(denom, Math.round(Number(spec.numerator) || 0)));
  const barX = 64;
  const barW = w - 128;
  const barH = 74;
  const barY = Math.round(h * 0.44);
  const segW = barW / denom;
  for (let i = 0; i < denom; i += 1) {
    ctx.fillStyle = i < num ? '#1D4ED8' : '#EFF6FF';
    ctx.fillRect(barX + i * segW, barY, segW, barH);
    ctx.strokeStyle = '#0B1F3A';
    ctx.lineWidth = 2;
    ctx.strokeRect(barX + i * segW, barY, segW, barH);
  }
  ctx.fillStyle = '#0B1F3A';
  ctx.font = 'bold 20px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(`${num} / ${denom}`, w / 2, barY + barH + 18);
  drawFooterNote(ctx, spec.note, w, h);
}

function renderRectangle(ctx: CanvasRenderingContext2D, spec: Extract<SolutionDiagramSpec, { type: 'rectangle' }>, w: number, h: number) {
  const rectW = 320;
  const rectH = 150;
  const x = (w - rectW) / 2;
  const y = 104;
  ctx.fillStyle = '#EFF4FF';
  ctx.strokeStyle = '#1D4ED8';
  ctx.lineWidth = 3;
  ctx.fillRect(x, y, rectW, rectH);
  ctx.strokeRect(x, y, rectW, rectH);
  ctx.strokeStyle = '#0B1F3A';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y + rectH - 18, 18, 18);
  ctx.fillStyle = '#0B1F3A';
  ctx.font = 'bold 16px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText(spec.widthLabel.slice(0, 28), w / 2, y - 10);
  ctx.save();
  ctx.translate(x - 16, y + rectH / 2);
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(spec.heightLabel.slice(0, 24), 0, 0);
  ctx.restore();
  drawFooterNote(ctx, spec.note, w, h);
}

function renderTriangle(ctx: CanvasRenderingContext2D, spec: Extract<SolutionDiagramSpec, { type: 'triangle' }>, w: number, h: number) {
  const baseY = 266;
  const leftX = 180;
  const rightX = w - 180;
  const apexX = w / 2;
  const apexY = 92;
  ctx.fillStyle = '#F0F9FF';
  ctx.strokeStyle = '#0284C7';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(leftX, baseY);
  ctx.lineTo(rightX, baseY);
  ctx.lineTo(apexX, apexY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([6, 5]);
  ctx.strokeStyle = '#DC2626';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(apexX, apexY);
  ctx.lineTo(apexX, baseY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#DC2626';
  ctx.font = 'bold 15px Inter, system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`h = ${spec.heightLabel.slice(0, 18)}`, apexX + 10, (apexY + baseY) / 2);
  ctx.fillStyle = '#0B1F3A';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(spec.baseLabel.slice(0, 28), w / 2, baseY + 12);
  drawFooterNote(ctx, spec.note, w, h);
}

function renderFlowSteps(ctx: CanvasRenderingContext2D, spec: Extract<SolutionDiagramSpec, { type: 'flow_steps' }>, w: number, h: number) {
  const steps = spec.steps.slice(0, 4).filter((s) => s.trim().length > 0);
  if (steps.length === 0) return;
  const gap = 28;
  const totalPad = 56;
  const boxW = (w - totalPad * 2 - gap * (steps.length - 1)) / steps.length;
  const boxH = 128;
  const y = Math.round((h - boxH) / 2) + 18;
  steps.forEach((stepText, idx) => {
    const x = totalPad + idx * (boxW + gap);
    ctx.fillStyle = '#EFF4FF';
    ctx.strokeStyle = '#1D4ED8';
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, boxW, boxH, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1D4ED8';
    ctx.font = 'bold 13px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(`ADIM ${idx + 1}`, x + boxW / 2, y + 14);
    ctx.fillStyle = '#0B1F3A';
    ctx.font = '500 13px Inter, system-ui, sans-serif';
    const words = stepText.slice(0, 72).split(/\s+/);
    const lines: string[] = [];
    let current = '';
    for (const word of words) {
      const next = current ? `${current} ${word}` : word;
      if (ctx.measureText(next).width > boxW - 22 && current) { lines.push(current); current = word; }
      else { current = next; }
    }
    if (current) lines.push(current);
    lines.slice(0, 4).forEach((line, li) => ctx.fillText(line, x + boxW / 2, y + 40 + li * 19));
    if (idx < steps.length - 1) {
      const ax = x + boxW + 5;
      const ay = y + boxH / 2;
      ctx.strokeStyle = '#0B1F3A';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax + gap - 10, ay);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ax + gap - 16, ay - 6);
      ctx.lineTo(ax + gap - 8, ay);
      ctx.lineTo(ax + gap - 16, ay + 6);
      ctx.stroke();
    }
  });
}

export async function renderSolutionDiagramToPng(spec: SolutionDiagramSpec): Promise<File | null> {
  if (typeof document === 'undefined') return null;
  const width = 760;
  const height = 360;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, width - 2, height - 2);
  drawTitle(ctx, spec.title || 'Çözüm Şeması', width);
  switch (spec.type) {
    case 'number_line': renderNumberLine(ctx, spec, width, height); break;
    case 'bar_chart': renderBarChart(ctx, spec, width, height); break;
    case 'fraction_bar': renderFractionBar(ctx, spec, width, height); break;
    case 'rectangle': renderRectangle(ctx, spec, width, height); break;
    case 'triangle': renderTriangle(ctx, spec, width, height); break;
    case 'flow_steps': renderFlowSteps(ctx, spec, width, height); break;
    default: return null;
  }
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob((b) => resolve(b), 'image/png', 0.92));
  return blob ? new File([blob], `cozum-semasi-${Date.now().toString(36)}.png`, { type: 'image/png' }) : null;
}
