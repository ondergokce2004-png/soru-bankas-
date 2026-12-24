'use client';

import { useState } from 'react';

export interface BarDatum {
  key: string;
  label: string;
  value: number;
  maxValue?: number;
  color: string;
  meta: string;
}

export interface TrendPoint {
  key: string;
  label: string;
  title: string;
  value: number;
  meta: string;
}

interface AccuracyDonutChartProps {
  correct: number;
  wrong: number;
  blank: number;
  successPercent: number;
  emptyLabel?: string;
}

export function AccuracyDonutChart({
  correct,
  wrong,
  blank,
  successPercent,
  emptyLabel = 'Henüz veri yok',
}: AccuracyDonutChartProps) {
  const total = correct + wrong + blank;
  const radius = 58;
  const strokeWidth = 16;
  const circumference = 2 * Math.PI * radius;

  const correctLen = total > 0 ? (correct / total) * circumference : 0;
  const wrongLen = total > 0 ? (wrong / total) * circumference : 0;
  const blankLen = total > 0 ? (blank / total) * circumference : 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative w-40 h-40 shrink-0 flex items-center justify-center">
        <svg viewBox="0 0 150 150" className="w-full h-full -rotate-90" role="img" aria-label={`Başarı oranı yüzde ${successPercent}`}>
          <circle
            cx="75"
            cy="75"
            r={radius}
            fill="none"
            stroke="#E2E8F0"
            strokeWidth={strokeWidth}
          />
          {total > 0 && (
            <>
              <circle
                cx="75"
                cy="75"
                r={radius}
                fill="none"
                stroke="#059669"
                strokeWidth={strokeWidth}
                strokeDasharray={`${correctLen} ${circumference}`}
                strokeDashoffset={0}
              />
              <circle
                cx="75"
                cy="75"
                r={radius}
                fill="none"
                stroke="#DC2626"
                strokeWidth={strokeWidth}
                strokeDasharray={`${wrongLen} ${circumference}`}
                strokeDashoffset={-correctLen}
              />
              {blank > 0 && (
                <circle
                  cx="75"
                  cy="75"
                  r={radius}
                  fill="none"
                  stroke="#94A3B8"
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${blankLen} ${circumference}`}
                  strokeDashoffset={-(correctLen + wrongLen)}
                />
              )}
            </>
          )}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-display text-3xl font-bold text-[#0B1F3A] tabular-nums">
            {total > 0 ? `%${successPercent}` : '—'}
          </span>
          <span className="text-[11px] font-medium text-slate-500">
            {total > 0 ? 'Başarı' : emptyLabel}
          </span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-2.5 text-sm">
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-slate-700">
            <span className="w-3 h-3 rounded-sm bg-emerald-600 shrink-0" aria-hidden="true" />
            <span>Doğru</span>
          </span>
          <span className="font-mono font-bold text-[#0B1F3A] tabular-nums">{correct}</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-slate-700">
            <span className="w-3 h-3 rounded-sm bg-red-600 shrink-0" aria-hidden="true" />
            <span>Yanlış</span>
          </span>
          <span className="font-mono font-bold text-[#0B1F3A] tabular-nums">{wrong}</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-slate-700">
            <span className="w-3 h-3 rounded-sm bg-slate-400 shrink-0" aria-hidden="true" />
            <span>Testlerde Boş</span>
          </span>
          <span className="font-mono font-bold text-[#0B1F3A] tabular-nums">{blank}</span>
        </div>
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3 text-xs text-slate-500">
          <span>Toplam Kayıt</span>
          <span className="font-mono font-semibold text-[#0B1F3A] tabular-nums">{total}</span>
        </div>
      </div>
    </div>
  );
}

interface VerticalBarChartProps {
  data: BarDatum[];
  unitSuffix?: string;
  emptyText?: string;
}

export function VerticalBarChart({
  data,
  unitSuffix = '%',
  emptyText = 'Henüz grafik oluşturacak veri yok.',
}: VerticalBarChartProps) {
  const [activeKey, setActiveKey] = useState<string | null>(null);

  if (data.length === 0) {
    return <p className="py-8 text-sm text-slate-500 text-center">{emptyText}</p>;
  }

  const maxVal = Math.max(
    1,
    ...data.map((item) => (typeof item.maxValue === 'number' ? item.maxValue : 100))
  );
  const activeItem = data.find((d) => d.key === activeKey) ?? null;

  return (
    <div className="space-y-3">
      <div className="relative pt-4 pb-1">
        <div className="h-52 flex items-end justify-between gap-2 sm:gap-4 border-b border-slate-200 px-1">
          {data.map((item) => {
            const pct = Math.max(0, Math.min(100, (item.value / maxVal) * 100));
            const isSelected = activeKey === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onMouseEnter={() => setActiveKey(item.key)}
                onFocus={() => setActiveKey(item.key)}
                onClick={() => setActiveKey(item.key)}
                className="flex-1 h-full flex flex-col items-center justify-end gap-1.5 min-w-0 group focus:outline-none"
                aria-label={`${item.label}: ${unitSuffix === '%' ? `%${item.value}` : `${item.value} ${unitSuffix}`} — ${item.meta}`}
              >
                <span className="font-mono text-[11px] font-bold text-[#0B1F3A] tabular-nums">
                  {unitSuffix === '%' ? `%${item.value}` : item.value}
                </span>
                <div className="w-full max-w-[52px] h-full bg-slate-100 rounded-t-lg overflow-hidden flex items-end">
                  <div
                    className={`w-full rounded-t-lg transition-all duration-300 ${
                      isSelected ? 'opacity-100 ring-2 ring-[#0B1F3A]/20' : 'opacity-90 group-hover:opacity-100'
                    }`}
                    style={{
                      height: `${item.value > 0 ? Math.max(pct, 4) : 0}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>
              </button>
            );
          })}
        </div>
        <div className="mt-2 flex items-start justify-between gap-2 sm:gap-4 px-1">
          {data.map((item) => (
            <div key={item.key} className="flex-1 min-w-0 text-center">
              <p className="text-[11px] font-semibold text-slate-700 truncate" title={item.label}>
                {item.label}
              </p>
              <p className="text-[10px] text-slate-500 truncate" title={item.meta}>
                {item.meta}
              </p>
            </div>
          ))}
        </div>
      </div>

      {activeItem && (
        <div className="px-3.5 py-2 rounded-lg bg-[#F8FAFD] border border-slate-200 text-xs text-[#0B1F3A] flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold">{activeItem.label}</span>
          <span className="font-mono text-slate-600 tabular-nums">
            {unitSuffix === '%' ? `%${activeItem.value}` : `${activeItem.value} ${unitSuffix}`} · {activeItem.meta}
          </span>
        </div>
      )}
    </div>
  );
}

interface TrendLineChartProps {
  points: TrendPoint[];
  emptyText?: string;
}

export function TrendLineChart({
  points,
  emptyText = 'Zaman içindeki gelişim grafiği için en az 1 kayıt gereklidir.',
}: TrendLineChartProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  if (points.length === 0) {
    return <p className="py-10 text-sm text-slate-500 text-center">{emptyText}</p>;
  }

  const width = 640;
  const height = 220;
  const padLeft = 40;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 38;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const coords = points.map((point, index) => {
    const x =
      points.length === 1
        ? padLeft + innerW / 2
        : padLeft + (index / (points.length - 1)) * innerW;
    const clampedVal = Math.max(0, Math.min(100, point.value));
    const y = padTop + (1 - clampedVal / 100) * innerH;
    return { x, y, point, index };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    coords.length >= 2
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`
      : '';

  const activePoint =
    selectedIndex !== null && coords[selectedIndex]
      ? coords[selectedIndex].point
      : coords[coords.length - 1].point;

  const labelStep = Math.max(1, Math.ceil(coords.length / 7));

  return (
    <div className="space-y-3">
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[340px] h-auto"
          role="img"
          aria-label="Zaman içindeki başarı gelişimi çizgi grafiği"
        >
          {[0, 25, 50, 75, 100].map((tick) => {
            const y = padTop + (1 - tick / 100) * innerH;
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeDasharray={tick === 0 ? undefined : '4 4'}
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="10"
                  fill="#64748B"
                  className="font-mono"
                >
                  %{tick}
                </text>
              </g>
            );
          })}

          {areaPath && (
            <path d={areaPath} fill="#1D4ED8" fillOpacity="0.1" />
          )}
          {coords.length >= 2 && (
            <path
              d={linePath}
              fill="none"
              stroke="#1D4ED8"
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )}

          {coords.map((c) => {
            const isSelected = activePoint.key === c.point.key;
            const showLabel = c.index % labelStep === 0 || c.index === coords.length - 1;
            return (
              <g key={c.point.key}>
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={isSelected ? 6.5 : 4.5}
                  fill={isSelected ? '#0B1F3A' : '#1D4ED8'}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  className="cursor-pointer transition-all"
                  onMouseEnter={() => setSelectedIndex(c.index)}
                  onClick={() => setSelectedIndex(c.index)}
                />
                {showLabel && (
                  <text
                    x={c.x}
                    y={height - 12}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#475569"
                  >
                    {c.point.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      <div className="px-4 py-2.5 rounded-xl bg-[#F8FAFD] border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="min-w-0">
          <span className="font-semibold text-[#0B1F3A]">{activePoint.title}</span>
          <span className="ml-2 text-slate-500">{activePoint.label}</span>
        </div>
        <div className="flex items-center gap-3 font-mono tabular-nums shrink-0">
          <span className="font-bold text-[#1D4ED8]">%{activePoint.value}</span>
          <span className="text-slate-600">{activePoint.meta}</span>
        </div>
      </div>
    </div>
  );
}
