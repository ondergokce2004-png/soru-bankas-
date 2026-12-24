'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Loader2, X } from 'lucide-react';

export type ShapeTemplateId =
  | 'triangle'
  | 'right_triangle'
  | 'rectangle'
  | 'square'
  | 'circle'
  | 'angle'
  | 'parallel'
  | 'number_line'
  | 'coordinate'
  | 'bar_chart'
  | 'fraction_circle'
  | 'force_motion';

interface ShapeDefinition {
  id: ShapeTemplateId;
  label: string;
  hint: string;
  field1Label: string;
  field1Default: string;
  field2Label?: string;
  field2Default?: string;
  field3Label?: string;
  field3Default?: string;
}

const SHAPE_DEFS: ShapeDefinition[] = [
  {
    id: 'triangle',
    label: 'Üçgen',
    hint: 'Kenar veya açı etiketi ekleyebilirsiniz',
    field1Label: 'Sol Kenar',
    field1Default: 'a = 6 cm',
    field2Label: 'Sağ Kenar',
    field2Default: 'b = 8 cm',
    field3Label: 'Taban',
    field3Default: 'c = 10 cm',
  },
  {
    id: 'right_triangle',
    label: 'Dik Üçgen',
    hint: '90° dik açı işaretli üçgen',
    field1Label: 'Dik Kenar (Dikey)',
    field1Default: '6 cm',
    field2Label: 'Dik Kenar (Yatay)',
    field2Default: '8 cm',
    field3Label: 'Hipotenüs',
    field3Default: '?',
  },
  {
    id: 'rectangle',
    label: 'Dikdörtgen',
    hint: 'Çevre veya alan soruları için',
    field1Label: 'Uzun Kenar',
    field1Default: '12 cm',
    field2Label: 'Kısa Kenar',
    field2Default: '5 cm',
  },
  {
    id: 'square',
    label: 'Kare',
    hint: 'Eşit kenar işaretli kare',
    field1Label: 'Bir Kenar',
    field1Default: '8 cm',
  },
  {
    id: 'circle',
    label: 'Çember',
    hint: 'Merkez ve yarıçap çizimli daire',
    field1Label: 'Yarıçap (r)',
    field1Default: 'r = 7 cm',
    field2Label: 'Merkez Etiketi',
    field2Default: 'O',
  },
  {
    id: 'angle',
    label: 'Açı',
    hint: 'Örnek açı derecesi: 15 - 165',
    field1Label: 'Açı Derecesi',
    field1Default: '60',
    field2Label: 'Köşe Adı',
    field2Default: 'O',
  },
  {
    id: 'parallel',
    label: 'Paralel Doğrular',
    hint: 'Kesenden oluşan açılar için',
    field1Label: 'Üst Açı',
    field1Default: 'x',
    field2Label: 'Alt Açı',
    field2Default: '120°',
  },
  {
    id: 'number_line',
    label: 'Sayı Doğrusu',
    hint: 'Tam sayılar ve rasyonel sayılar için',
    field1Label: 'Başlangıç',
    field1Default: '-4',
    field2Label: 'Bitiş',
    field2Default: '4',
  },
  {
    id: 'coordinate',
    label: 'Koordinat',
    hint: 'Nokta biçimi: x, y (örn. 2, 3)',
    field1Label: 'A Noktası (x,y)',
    field1Default: '2, 3',
    field2Label: 'B Noktası (x,y)',
    field2Default: '-3, 1',
  },
  {
    id: 'bar_chart',
    label: 'Sütun Grafiği',
    hint: 'Değerleri virgülle ayırın (örn. 20, 45, 35, 60)',
    field1Label: 'Değerler',
    field1Default: '20, 45, 35, 60',
    field2Label: 'Etiketler',
    field2Default: 'Pzt, Sal, Çar, Per',
  },
  {
    id: 'fraction_circle',
    label: 'Kesir Dairesi',
    hint: 'Taralı bölüm oranı (pay / payda)',
    field1Label: 'Pay (Taralı)',
    field1Default: '3',
    field2Label: 'Payda (Toplam)',
    field2Default: '8',
  },
  {
    id: 'force_motion',
    label: 'Kuvvet / Hız',
    hint: 'Hızlanma, ortalama hız ve net kuvvet okları',
    field1Label: 'Sol Kuvvet / Etiket',
    field1Default: 'F₁ = 15 N',
    field2Label: 'Sağ Kuvvet / Etiket',
    field2Default: 'F₂ = 25 N',
    field3Label: 'Cisim Etiketi',
    field3Default: 'm',
  },
];

interface ShapeCanvasBuilderProps {
  onInsertImage: (file: File) => void;
  onClose: () => void;
}

const CANVAS_W = 960;
const CANVAS_H = 480;
const INK = '#0B1F3A';
const ACCENT = '#1D4ED8';
const ACCENT_SOFT = 'rgba(29, 78, 216, 0.14)';
const MUTED = '#64748B';
const GRID = '#E2E8F0';

function drawArrow(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, width = 4) {
  const headLen = 14;
  const angle = Math.atan2(y2 - y1, x2 - x1);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
  ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function renderShape(
  ctx: CanvasRenderingContext2D,
  shape: ShapeTemplateId,
  title: string,
  f1: string,
  f2: string,
  f3: string
) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Subtle frame border for clean print/view look
  ctx.strokeStyle = GRID;
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, CANVAS_W - 24, CANVAS_H - 24);

  const hasTitle = title.trim().length > 0;
  if (hasTitle) {
    ctx.fillStyle = INK;
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(title.trim(), CANVAS_W / 2, 28);
  }

  const cy = hasTitle ? CANVAS_H / 2 + 24 : CANVAS_H / 2;
  const cx = CANVAS_W / 2;

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  switch (shape) {
    case 'triangle': {
      const top = { x: cx, y: cy - 135 };
      const left = { x: cx - 190, y: cy + 125 };
      const right = { x: cx + 190, y: cy + 125 };
      ctx.fillStyle = ACCENT_SOFT;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(top.x, top.y);
      ctx.lineTo(right.x, right.y);
      ctx.lineTo(left.x, left.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = INK;
      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(f1, (top.x + left.x) / 2 - 58, (top.y + left.y) / 2);
      ctx.fillText(f2, (top.x + right.x) / 2 + 58, (top.y + right.y) / 2);
      ctx.fillText(f3, cx, right.y + 30);

      ctx.fillStyle = ACCENT;
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('A', top.x, top.y - 22);
      ctx.fillText('B', left.x - 22, left.y + 6);
      ctx.fillText('C', right.x + 22, right.y + 6);
      break;
    }

    case 'right_triangle': {
      const left = { x: cx - 180, y: cy + 120 };
      const top = { x: cx - 180, y: cy - 120 };
      const right = { x: cx + 180, y: cy + 120 };
      ctx.fillStyle = ACCENT_SOFT;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(top.x, top.y);
      ctx.lineTo(left.x, left.y);
      ctx.lineTo(right.x, right.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Right angle symbol
      ctx.strokeStyle = ACCENT;
      ctx.lineWidth = 3;
      ctx.strokeRect(left.x, left.y - 28, 28, 28);
      ctx.fillStyle = ACCENT;
      ctx.beginPath();
      ctx.arc(left.x + 14, left.y - 14, 3.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = INK;
      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(f1, left.x - 56, cy);
      ctx.fillText(f2, cx, right.y + 32);
      ctx.fillText(f3, (top.x + right.x) / 2 + 34, (top.y + right.y) / 2 - 24);
      break;
    }

    case 'rectangle': {
      const w = 420;
      const h = 210;
      const x = cx - w / 2;
      const y = cy - h / 2;
      ctx.fillStyle = ACCENT_SOFT;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);

      ctx.fillStyle = INK;
      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(f1, cx, y + h + 32);
      ctx.fillText(f1, cx, y - 28);
      ctx.fillText(f2, x - 56, cy);
      ctx.fillText(f2, x + w + 56, cy);
      break;
    }

    case 'square': {
      const s = 230;
      const x = cx - s / 2;
      const y = cy - s / 2;
      ctx.fillStyle = ACCENT_SOFT;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.fillRect(x, y, s, s);
      ctx.strokeRect(x, y, s, s);

      // Equal side ticks
      ctx.strokeStyle = ACCENT;
      ctx.lineWidth = 3;
      const t = 10;
      [
        [cx, y - t, cx, y + t],
        [cx, y + s - t, cx, y + s + t],
        [x - t, cy, x + t, cy],
        [x + s - t, cy, x + s + t, cy],
      ].forEach(([x1, y1, x2, y2]) => {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      });

      ctx.fillStyle = INK;
      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(f1, cx, y + s + 34);
      ctx.fillText(f1, x - 56, cy);
      break;
    }

    case 'circle': {
      const r = 135;
      ctx.fillStyle = ACCENT_SOFT;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Radius line
      ctx.strokeStyle = ACCENT;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + r, cy);
      ctx.stroke();

      // Center dot
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(f2 || 'O', cx - 18, cy - 12);
      ctx.fillStyle = ACCENT;
      ctx.fillText(f1, cx + r / 2, cy - 18);
      break;
    }

    case 'angle': {
      const rawDeg = Number.parseFloat(f1);
      const deg = Number.isFinite(rawDeg) ? Math.min(165, Math.max(15, rawDeg)) : 60;
      const rad = (deg * Math.PI) / 180;
      const ox = cx - 90;
      const oy = cy + 95;
      const len = 270;

      // Arc fill
      ctx.fillStyle = ACCENT_SOFT;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.arc(ox, oy, 75, -rad, 0);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = ACCENT;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ox, oy, 75, -rad, 0);
      ctx.stroke();

      drawArrow(ctx, ox, oy, ox + len, oy, INK, 4);
      drawArrow(ctx, ox, oy, ox + len * Math.cos(rad), oy - len * Math.sin(rad), INK, 4);

      ctx.fillStyle = INK;
      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(f2 || 'O', ox - 24, oy + 12);

      ctx.fillStyle = ACCENT;
      const labelAngle = rad / 2;
      ctx.fillText(`${deg}°`, ox + 112 * Math.cos(labelAngle), oy - 112 * Math.sin(labelAngle));
      break;
    }

    case 'parallel': {
      const y1 = cy - 68;
      const y2 = cy + 68;
      drawArrow(ctx, 130, y1, CANVAS_W - 130, y1, INK, 4);
      drawArrow(ctx, 130, y2, CANVAS_W - 130, y2, INK, 4);
      // Transversal line
      drawArrow(ctx, cx - 120, y2 + 95, cx + 150, y1 - 95, ACCENT, 4);

      ctx.fillStyle = INK;
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('d₁', CANVAS_W - 112, y1 + 6);
      ctx.fillText('d₂', CANVAS_W - 112, y2 + 6);
      ctx.fillStyle = MUTED;
      ctx.textAlign = 'center';
      ctx.fillText('d₁ // d₂', 190, y1 - 24);

      // Angle labels
      ctx.fillStyle = ACCENT;
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText(f1, cx + 82, y1 - 22);
      ctx.fillText(f2, cx - 80, y2 + 30);
      break;
    }

    case 'number_line': {
      const start = Number.parseInt(f1, 10);
      const end = Number.parseInt(f2, 10);
      const minVal = Number.isFinite(start) ? start : -4;
      const maxVal = Number.isFinite(end) && end > minVal ? Math.min(minVal + 14, end) : minVal + 8;
      const count = maxVal - minVal;
      const xLeft = 110;
      const xRight = CANVAS_W - 110;
      const step = (xRight - xLeft) / count;

      drawArrow(ctx, xLeft - 38, cy, xRight + 38, cy, INK, 4);
      drawArrow(ctx, xRight - 10, cy, xLeft - 38, cy, INK, 4);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (let i = 0; i <= count; i++) {
        const val = minVal + i;
        const x = xLeft + i * step;
        ctx.strokeStyle = val === 0 ? ACCENT : INK;
        ctx.lineWidth = val === 0 ? 4 : 3;
        ctx.beginPath();
        ctx.moveTo(x, cy - 16);
        ctx.lineTo(x, cy + 16);
        ctx.stroke();

        ctx.fillStyle = val === 0 ? ACCENT : INK;
        ctx.font = val === 0 ? 'bold 24px monospace' : 'bold 20px monospace';
        ctx.fillText(String(val), x, cy + 28);
      }
      break;
    }

    case 'coordinate': {
      const gridSize = 36;
      const range = 4;
      const half = range * gridSize;

      // Grid lines
      ctx.strokeStyle = GRID;
      ctx.lineWidth = 1.5;
      for (let i = -range; i <= range; i++) {
        const gx = cx + i * gridSize;
        const gy = cy + i * gridSize;
        ctx.beginPath();
        ctx.moveTo(gx, cy - half);
        ctx.lineTo(gx, cy + half);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx - half, gy);
        ctx.lineTo(cx + half, gy);
        ctx.stroke();
      }

      // Axes
      drawArrow(ctx, cx - half - 28, cy, cx + half + 32, cy, INK, 3.5);
      drawArrow(ctx, cx, cy + half + 28, cx, cy - half - 32, INK, 3.5);
      ctx.fillStyle = INK;
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('x', cx + half + 40, cy + 6);
      ctx.textAlign = 'center';
      ctx.fillText('y', cx, cy - half - 46);

      const parsePoint = (raw: string): [number, number] | null => {
        const parts = raw.split(',').map((s) => Number.parseFloat(s.trim()));
        if (parts.length !== 2 || !Number.isFinite(parts[0]) || !Number.isFinite(parts[1])) return null;
        return [
          Math.max(-range, Math.min(range, parts[0])),
          Math.max(-range, Math.min(range, parts[1])),
        ];
      };

      const points: Array<{ label: string; coords: [number, number] | null; color: string }> = [
        { label: 'A', coords: parsePoint(f1), color: ACCENT },
        { label: 'B', coords: parsePoint(f2), color: '#0F766E' },
      ];
      points.forEach((p) => {
        if (!p.coords) return;
        const px = cx + p.coords[0] * gridSize;
        const py = cy - p.coords[1] * gridSize;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(px, py, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = 'bold 18px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`${p.label}(${p.coords[0]}, ${p.coords[1]})`, px + 12, py - 8);
      });
      break;
    }

    case 'bar_chart': {
      const vals = f1
        .split(',')
        .map((s) => Number.parseFloat(s.trim()))
        .filter((n) => Number.isFinite(n) && n >= 0)
        .slice(0, 8);
      const labels = f2.split(',').map((s) => s.trim());
      const values = vals.length > 0 ? vals : [20, 45, 35, 60];
      const maxVal = Math.max(...values, 10);

      const chartLeft = 140;
      const chartRight = CANVAS_W - 100;
      const chartBottom = cy + 125;
      const chartTop = cy - 120;
      const chartH = chartBottom - chartTop;
      const chartW = chartRight - chartLeft;

      // Grid lines
      ctx.strokeStyle = GRID;
      ctx.lineWidth = 1.5;
      for (let i = 0; i <= 4; i++) {
        const y = chartBottom - (chartH * i) / 4;
        ctx.beginPath();
        ctx.moveTo(chartLeft, y);
        ctx.lineTo(chartRight, y);
        ctx.stroke();

        ctx.fillStyle = MUTED;
        ctx.font = 'bold 16px monospace';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(Math.round((maxVal * i) / 4)), chartLeft - 14, y);
      }

      // Axes
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(chartLeft, chartTop - 16);
      ctx.lineTo(chartLeft, chartBottom);
      ctx.lineTo(chartRight + 16, chartBottom);
      ctx.stroke();

      const slotW = chartW / values.length;
      const barW = Math.min(82, slotW * 0.56);
      const colors = ['#1D4ED8', '#0F766E', '#B45309', '#4338CA', '#0369A1', '#047857'];

      values.forEach((v, idx) => {
        const h = (v / maxVal) * chartH;
        const bx = chartLeft + idx * slotW + (slotW - barW) / 2;
        const by = chartBottom - h;
        ctx.fillStyle = colors[idx % colors.length];
        ctx.fillRect(bx, by, barW, h);

        ctx.fillStyle = INK;
        ctx.font = 'bold 18px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(String(v), bx + barW / 2, by - 6);

        ctx.fillStyle = MUTED;
        ctx.font = 'bold 18px sans-serif';
        ctx.textBaseline = 'top';
        ctx.fillText(labels[idx] || `V${idx + 1}`, bx + barW / 2, chartBottom + 12);
      });
      break;
    }

    case 'fraction_circle': {
      const denRaw = Number.parseInt(f2, 10);
      const den = Number.isFinite(denRaw) ? Math.min(16, Math.max(2, denRaw)) : 8;
      const numRaw = Number.parseInt(f1, 10);
      const num = Number.isFinite(numRaw) ? Math.min(den, Math.max(0, numRaw)) : 3;
      const r = 135;

      for (let i = 0; i < den; i++) {
        const a0 = -Math.PI / 2 + (i * Math.PI * 2) / den;
        const a1 = -Math.PI / 2 + ((i + 1) * Math.PI * 2) / den;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r, a0, a1);
        ctx.closePath();
        ctx.fillStyle = i < num ? ACCENT : '#F8FAFD';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      ctx.fillStyle = INK;
      ctx.font = 'bold 26px monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${num}/${den}`, cx + r + 38, cy);
      break;
    }

    case 'force_motion': {
      const boxW = 130;
      const boxH = 90;
      const bx = cx - boxW / 2;
      const by = cy - boxH / 2 + 12;

      // Ground line
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(120, by + boxH);
      ctx.lineTo(CANVAS_W - 120, by + boxH);
      ctx.stroke();
      // Ground hatch marks
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 2;
      for (let hx = 135; hx < CANVAS_W - 120; hx += 28) {
        ctx.beginPath();
        ctx.moveTo(hx, by + boxH);
        ctx.lineTo(hx - 14, by + boxH + 18);
        ctx.stroke();
      }

      // Mass block
      ctx.fillStyle = ACCENT_SOFT;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.fillRect(bx, by, boxW, boxH);
      ctx.strokeRect(bx, by, boxW, boxH);

      ctx.fillStyle = INK;
      ctx.font = 'bold 26px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(f3 || 'm', cx, by + boxH / 2);

      // Left arrow
      if (f1.trim()) {
        drawArrow(ctx, bx, by + boxH / 2, bx - 165, by + boxH / 2, '#B91C1C', 5);
        ctx.fillStyle = '#B91C1C';
        ctx.font = 'bold 22px sans-serif';
        ctx.fillText(f1, bx - 90, by + boxH / 2 - 26);
      }
      // Right arrow
      if (f2.trim()) {
        drawArrow(ctx, bx + boxW, by + boxH / 2, bx + boxW + 165, by + boxH / 2, ACCENT, 5);
        ctx.fillStyle = ACCENT;
        ctx.font = 'bold 22px sans-serif';
        ctx.fillText(f2, bx + boxW + 90, by + boxH / 2 - 26);
      }
      break;
    }
  }
}

export default function ShapeCanvasBuilder({ onInsertImage, onClose }: ShapeCanvasBuilderProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [selectedId, setSelectedId] = useState<ShapeTemplateId>('right_triangle');
  const [title, setTitle] = useState('');
  const activeDef = SHAPE_DEFS.find((d) => d.id === selectedId) ?? SHAPE_DEFS[0];
  const [field1, setField1] = useState(activeDef.field1Default);
  const [field2, setField2] = useState(activeDef.field2Default ?? '');
  const [field3, setField3] = useState(activeDef.field3Default ?? '');
  const [exporting, setExporting] = useState(false);

  const handleSelectShape = (def: ShapeDefinition) => {
    setSelectedId(def.id);
    setField1(def.field1Default);
    setField2(def.field2Default ?? '');
    setField3(def.field3Default ?? '');
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderShape(ctx, selectedId, title, field1, field2, field3);
  }, [selectedId, title, field1, field2, field3]);

  const handleInsert = () => {
    const canvas = canvasRef.current;
    if (!canvas || exporting) return;
    setExporting(true);
    canvas.toBlob((blob) => {
      setExporting(false);
      if (!blob) return;
      const file = new File([blob], `sekil-${selectedId}-${Date.now()}.png`, {
        type: 'image/png',
      });
      onInsertImage(file);
      onClose();
    }, 'image/png');
  };

  return (
    <div className="rounded-xl border border-[#1D4ED8]/30 bg-[#F8FAFD] p-4 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h4 className="text-sm font-bold text-[#0B1F3A]">Hızlı Şekil ve Diyagram Oluşturucu</h4>
          <p className="text-xs text-slate-500 mt-0.5">
            Şablonu seçin, etiket veya değerleri düzenleyin ve tek tıkla sorunun görseli olarak ekleyin.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Şekil aracını kapat"
          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 hover:text-[#0B1F3A]"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Şablon listesi */}
      <div className="flex flex-wrap gap-1.5">
        {SHAPE_DEFS.map((def) => {
          const active = def.id === selectedId;
          return (
            <button
              key={def.id}
              type="button"
              onClick={() => handleSelectShape(def)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                active
                  ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-[#1D4ED8] hover:text-[#1D4ED8]'
              }`}
            >
              {def.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-2 overflow-hidden">
          <canvas
            ref={canvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            className="w-full h-auto block rounded"
          />
          <p className="text-[11px] text-slate-500 px-1 pt-1.5">{activeDef.hint}</p>
        </div>

        <div className="lg:col-span-5 space-y-3">
          <div>
            <label htmlFor="shape-title" className="block text-[11px] font-semibold text-slate-600 mb-1">
              Başlık (İsteğe Bağlı)
            </label>
            <input
              id="shape-title"
              type="text"
              maxLength={60}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Örn: Haftalık Kitap Okuma"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>

          <div>
            <label htmlFor="shape-f1" className="block text-[11px] font-semibold text-slate-600 mb-1">
              {activeDef.field1Label}
            </label>
            <input
              id="shape-f1"
              type="text"
              maxLength={48}
              value={field1}
              onChange={(e) => setField1(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>

          {activeDef.field2Label && (
            <div>
              <label htmlFor="shape-f2" className="block text-[11px] font-semibold text-slate-600 mb-1">
                {activeDef.field2Label}
              </label>
              <input
                id="shape-f2"
                type="text"
                maxLength={48}
                value={field2}
                onChange={(e) => setField2(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
          )}

          {activeDef.field3Label && (
            <div>
              <label htmlFor="shape-f3" className="block text-[11px] font-semibold text-slate-600 mb-1">
                {activeDef.field3Label}
              </label>
              <input
                id="shape-f3"
                type="text"
                maxLength={48}
                value={field3}
                onChange={(e) => setField3(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
          )}

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              disabled={exporting}
              onClick={handleInsert}
              className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-[#0B1F3A] disabled:opacity-60 transition-colors"
            >
              {exporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> : <Check className="w-3.5 h-3.5" aria-hidden="true" />}
              <span>Şekli Görsel Olarak Ekle</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
