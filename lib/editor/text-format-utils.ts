import type React from 'react';

export type UnderlineStyleMode = 'solid' | 'dashed' | 'double' | 'wavy';
export type TextAlignMode = 'left' | 'center' | 'right' | 'justify';
export type BorderPresetMode = 'none' | 'all' | 'bottom' | 'top' | 'left' | 'right' | 'outside';
export type BulletStyleMode = '• ' | '○ ' | '▪ ' | '– ';
export type NumberStyleMode = 'numeric' | 'alpha' | 'roman';
export type MultiLevelStyleMode = 'decimal' | 'outline' | 'paren';
export type CaseTransformMode = 'sentence' | 'lower' | 'upper' | 'title' | 'toggle';

export interface EditorFieldStyle {
  fontFamily: string;
  fontSizePt: number;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  underlineStyle: UnderlineStyleMode;
  strikethrough: boolean;
  textColor: string;
  highlightColor: string;
  textAlign: TextAlignMode;
  lineHeight: number;
  shadingColor: string;
  borderPreset: BorderPresetMode;
}

export const FONT_FAMILY_OPTIONS = [
  { label: 'Calibri (Gövde)', value: 'Calibri, "Segoe UI", Arial, sans-serif' },
  { label: 'Arial', value: 'Arial, Helvetica, sans-serif' },
  { label: 'Times New Roman', value: '"Times New Roman", Times, serif' },
  { label: 'Georgia', value: 'Georgia, serif' },
  { label: 'Verdana', value: 'Verdana, Geneva, sans-serif' },
  { label: 'Tahoma', value: 'Tahoma, Geneva, sans-serif' },
  { label: 'Courier New', value: '"Courier New", Courier, monospace' },
] as const;

export const FONT_SIZE_PT_OPTIONS = [8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 28, 36] as const;

export const LINE_HEIGHT_OPTIONS = [1.0, 1.15, 1.5, 2.0, 2.5] as const;

export const HIGHLIGHT_COLORS = [
  { label: 'Sarı', value: '#FEF08A' },
  { label: 'Açık Yeşil', value: '#BBF7D0' },
  { label: 'Turkuaz', value: '#BAE6FD' },
  { label: 'Pembe', value: '#FBCFE8' },
  { label: 'Turuncu', value: '#FED7AA' },
  { label: 'Gri', value: '#E2E8F0' },
  { label: 'Renk Yok', value: 'transparent' },
] as const;

export const TEXT_COLORS = [
  { label: 'Koyu Lacivert', value: '#0B1F3A' },
  { label: 'Siyah', value: '#000000' },
  { label: 'Kırmızı', value: '#DC2626' },
  { label: 'Mavi', value: '#1D4ED8' },
  { label: 'Yeşil', value: '#15803D' },
  { label: 'Mor', value: '#7E22CE' },
  { label: 'Turuncu', value: '#C2410C' },
  { label: 'Gri', value: '#475569' },
] as const;

export const SHADING_COLORS = [
  { label: 'Renk Yok', value: 'transparent' },
  { label: 'Açık Mavi', value: '#EFF6FF' },
  { label: 'Açık Gri', value: '#F1F5F9' },
  { label: 'Açık Sarı', value: '#FEFCE8' },
  { label: 'Açık Yeşil', value: '#F0FDF4' },
  { label: 'Açık Kırmızı', value: '#FEF2F2' },
  { label: 'Açık Mor', value: '#FAF5FF' },
] as const;

export const DEFAULT_EDITOR_FIELD_STYLE: EditorFieldStyle = {
  fontFamily: FONT_FAMILY_OPTIONS[0].value,
  fontSizePt: 11,
  bold: false,
  italic: false,
  underline: false,
  underlineStyle: 'solid',
  strikethrough: false,
  textColor: '#0B1F3A',
  highlightColor: 'transparent',
  textAlign: 'left',
  lineHeight: 1.5,
  shadingColor: 'transparent',
  borderPreset: 'none',
};

export function ptToEditorPx(pt: number): number {
  return Math.round(pt * 1.333 * 10) / 10;
}

export function buildEditorInlineStyle(style: EditorFieldStyle): React.CSSProperties {
  const decorations: string[] = [];
  if (style.underline) decorations.push('underline');
  if (style.strikethrough) decorations.push('line-through');

  const css: React.CSSProperties = {
    fontFamily: style.fontFamily,
    fontSize: `${ptToEditorPx(style.fontSizePt)}px`,
    fontWeight: style.bold ? 700 : 400,
    fontStyle: style.italic ? 'italic' : 'normal',
    textDecorationLine: decorations.length > 0 ? decorations.join(' ') : 'none',
    textDecorationStyle: style.underline ? style.underlineStyle : 'solid',
    color: style.textColor,
    textAlign: style.textAlign,
    lineHeight: style.lineHeight,
  };

  if (style.highlightColor && style.highlightColor !== 'transparent') {
    css.backgroundColor = style.highlightColor;
  } else if (style.shadingColor && style.shadingColor !== 'transparent') {
    css.backgroundColor = style.shadingColor;
  }

  return css;
}

export function buildBorderClassName(preset: BorderPresetMode): string {
  switch (preset) {
    case 'all':
      return 'border-2 border-[#0B1F3A]';
    case 'outside':
      return 'border border-[#0B1F3A] ring-1 ring-slate-300';
    case 'bottom':
      return 'border border-slate-200 border-b-2 border-b-[#0B1F3A]';
    case 'top':
      return 'border border-slate-200 border-t-2 border-t-[#0B1F3A]';
    case 'left':
      return 'border border-slate-200 border-l-4 border-l-[#0B1F3A]';
    case 'right':
      return 'border border-slate-200 border-r-4 border-r-[#0B1F3A]';
    default:
      return 'border border-slate-300';
  }
}

const SUPERSCRIPT_MAP: Record<string, string> = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
  '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
  '+': '⁺', '-': '⁻', '=': '⁼', '(': '⁽', ')': '⁾',
  a: 'ᵃ', b: 'ᵇ', c: 'ᶜ', d: 'ᵈ', e: 'ᵉ', f: 'ᶠ', g: 'ᵍ', h: 'ʰ', i: 'ⁱ',
  j: 'ʲ', k: 'ᵏ', l: 'ˡ', m: 'ᵐ', n: 'ⁿ', o: 'ᵒ', p: 'ᵖ', r: 'ʳ', s: 'ˢ',
  t: 'ᵗ', u: 'ᵘ', v: 'ᵛ', w: 'ʷ', x: 'ˣ', y: 'ʸ', z: 'ᶻ',
};

const SUBSCRIPT_MAP: Record<string, string> = {
  '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄',
  '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
  '+': '₊', '-': '₋', '=': '₌', '(': '₍', ')': '₎',
  a: 'ₐ', e: 'ₑ', h: 'ₕ', i: 'ᵢ', j: 'ⱼ', k: 'ₖ', l: 'ₗ', m: 'ₘ',
  n: 'ₙ', o: 'ₒ', p: 'ₚ', r: 'ᵣ', s: 'ₛ', t: 'ₜ', u: 'ᵤ', v: 'ᵥ', x: 'ₓ',
};

const SUPERSCRIPT_REVERSE: Record<string, string> = Object.fromEntries(
  Object.entries(SUPERSCRIPT_MAP).map(([k, v]) => [v, k])
);
const SUBSCRIPT_REVERSE: Record<string, string> = Object.fromEntries(
  Object.entries(SUBSCRIPT_MAP).map(([k, v]) => [v, k])
);

export function toggleScriptText(text: string, script: 'super' | 'sub'): string {
  const map = script === 'super' ? SUPERSCRIPT_MAP : SUBSCRIPT_MAP;
  const rev = script === 'super' ? SUPERSCRIPT_REVERSE : SUBSCRIPT_REVERSE;
  const chars = Array.from(text);
  const allAlready = chars.length > 0 && chars.every((ch) => ch === ' ' || ch in rev);
  if (allAlready) {
    return chars.map((ch) => rev[ch] ?? ch).join('');
  }
  return chars
    .map((ch) => {
      if (ch in map) return map[ch];
      const lower = ch.toLowerCase();
      if (lower in map) return map[lower];
      return ch;
    })
    .join('');
}

export function stripUnicodeFormatting(text: string): string {
  return Array.from(text)
    .map((ch) => SUPERSCRIPT_REVERSE[ch] ?? SUBSCRIPT_REVERSE[ch] ?? ch)
    .join('')
    .replace(/[\u0336\u0332]/g, '');
}

export function applyCaseTransform(text: string, mode: CaseTransformMode): string {
  switch (mode) {
    case 'upper':
      return text.toLocaleUpperCase('tr-TR');
    case 'lower':
      return text.toLocaleLowerCase('tr-TR');
    case 'sentence': {
      const lower = text.toLocaleLowerCase('tr-TR');
      return lower.replace(/(^|[.!?]\s+|\n\s*)([a-zçğıöşü])/g, (_m, p1: string, p2: string) => p1 + p2.toLocaleUpperCase('tr-TR'));
    }
    case 'title':
      return text
        .toLocaleLowerCase('tr-TR')
        .replace(/(^|[\s([{"'“\-])([a-zçğıöşü])/g, (_m, p1: string, p2: string) => p1 + p2.toLocaleUpperCase('tr-TR'));
    case 'toggle':
      return Array.from(text)
        .map((ch) => {
          const upper = ch.toLocaleUpperCase('tr-TR');
          const lower = ch.toLocaleLowerCase('tr-TR');
          return ch === upper ? lower : upper;
        })
        .join('');
  }
}

function toRoman(num: number): string {
  const pairs: Array<[number, string]> = [
    [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
  ];
  let n = Math.max(1, num);
  let out = '';
  for (const [val, sym] of pairs) {
    while (n >= val) {
      out += sym;
      n -= val;
    }
  }
  return out;
}

function stripListPrefix(line: string): string {
  return line.replace(/^(?:[•○▪–-]\s+|\d+(?:\.\d+)*[.)]\s+|[a-zA-ZçğıöşüÇĞİÖŞÜ][.)]\s+|[IVX]+[.)]\s+)/, '');
}

function transformSelectedLines(
  text: string,
  start: number,
  end: number,
  fn: (lines: string[]) => string[]
): { nextText: string; nextStart: number; nextEnd: number } {
  const lineStart = text.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
  const lineEndIdx = text.indexOf('\n', end);
  const lineEnd = lineEndIdx === -1 ? text.length : lineEndIdx;
  const block = text.slice(lineStart, lineEnd);
  const lines = block.split('\n');
  const nextLines = fn(lines);
  const nextBlock = nextLines.join('\n');
  const nextText = text.slice(0, lineStart) + nextBlock + text.slice(lineEnd);
  return {
    nextText,
    nextStart: lineStart,
    nextEnd: lineStart + nextBlock.length,
  };
}

export function applyBulletList(text: string, start: number, end: number, bullet: BulletStyleMode) {
  return transformSelectedLines(text, start, end, (lines) => {
    const allHave = lines.every((l) => !l.trim() || l.trimStart().startsWith(bullet));
    return lines.map((line) => {
      if (!line.trim()) return line;
      const indentMatch = line.match(/^(\s*)/);
      const indent = indentMatch?.[1] ?? '';
      const content = line.slice(indent.length);
      if (allHave) {
        return indent + content.replace(bullet, '');
      }
      return indent + bullet + stripListPrefix(content);
    });
  });
}

export function applyNumberedList(text: string, start: number, end: number, style: NumberStyleMode) {
  return transformSelectedLines(text, start, end, (lines) => {
    let counter = 1;
    return lines.map((line) => {
      if (!line.trim()) return line;
      const indentMatch = line.match(/^(\s*)/);
      const indent = indentMatch?.[1] ?? '';
      const content = stripListPrefix(line.slice(indent.length));
      const label =
        style === 'numeric'
          ? `${counter}. `
          : style === 'alpha'
          ? `${String.fromCharCode(96 + (((counter - 1) % 26) + 1))}) `
          : `${toRoman(counter)}. `;
      counter += 1;
      return indent + label + content;
    });
  });
}

export function applyMultiLevelList(text: string, start: number, end: number, style: MultiLevelStyleMode) {
  return transformSelectedLines(text, start, end, (lines) => {
    let l1 = 0;
    let l2 = 0;
    let l3 = 0;
    return lines.map((line) => {
      if (!line.trim()) return line;
      const indentMatch = line.match(/^(\s*)/);
      const indent = indentMatch?.[1] ?? '';
      const level = Math.min(2, Math.floor(indent.replace(/\t/g, '  ').length / 2));
      const content = stripListPrefix(line.slice(indent.length));

      let prefix = '';
      if (style === 'decimal') {
        if (level === 0) { l1 += 1; l2 = 0; l3 = 0; prefix = `${l1}. `; }
        else if (level === 1) { if (l1 === 0) l1 = 1; l2 += 1; l3 = 0; prefix = `${l1}.${l2}. `; }
        else { if (l1 === 0) l1 = 1; if (l2 === 0) l2 = 1; l3 += 1; prefix = `${l1}.${l2}.${l3}. `; }
      } else if (style === 'outline') {
        if (level === 0) { l1 += 1; l2 = 0; l3 = 0; prefix = `${toRoman(l1)}. `; }
        else if (level === 1) { l2 += 1; l3 = 0; prefix = `${String.fromCharCode(64 + (((l2 - 1) % 26) + 1))}. `; }
        else { l3 += 1; prefix = `${l3}. `; }
      } else {
        if (level === 0) { l1 += 1; l2 = 0; l3 = 0; prefix = `${l1}) `; }
        else if (level === 1) { l2 += 1; l3 = 0; prefix = `${String.fromCharCode(96 + (((l2 - 1) % 26) + 1))}) `; }
        else { l3 += 1; prefix = `${toRoman(l3).toLowerCase()}) `; }
      }
      return indent + prefix + content;
    });
  });
}

export function applyIndentChange(text: string, start: number, end: number, direction: 'in' | 'out') {
  return transformSelectedLines(text, start, end, (lines) =>
    lines.map((line) => {
      if (direction === 'in') return `  ${line}`;
      if (line.startsWith('\t')) return line.slice(1);
      if (line.startsWith('  ')) return line.slice(2);
      if (line.startsWith(' ')) return line.slice(1);
      return line;
    })
  );
}

export function applyLineSort(text: string, start: number, end: number, descending: boolean) {
  const hasSelection = start !== end;
  const s = hasSelection ? start : 0;
  const e = hasSelection ? end : text.length;
  return transformSelectedLines(text, s, e, (lines) => {
    const nonEmpty = lines.filter((l) => l.trim().length > 0);
    const sorted = [...nonEmpty].sort((a, b) =>
      descending
        ? b.localeCompare(a, 'tr', { numeric: true, sensitivity: 'base' })
        : a.localeCompare(b, 'tr', { numeric: true, sensitivity: 'base' })
    );
    return sorted.length === lines.length
      ? sorted
      : [...sorted, ...lines.filter((l) => l.trim().length === 0)];
  });
}

export function formatWithParagraphMarks(text: string): string {
  return text.replace(/\t/g, '→\t').replace(/ /g, '·').replace(/\n/g, '¶\n') + '¶';
}
