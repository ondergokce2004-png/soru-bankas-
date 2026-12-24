'use client';

import { useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowDownAZ,
  ChevronDown,
  ClipboardPaste,
  Copy,
  Eraser,
  Grid2X2,
  Highlighter,
  IndentDecrease,
  IndentIncrease,
  List,
  ListOrdered,
  ListTree,
  MoveVertical,
  PaintBucket,
  Paintbrush,
  Pilcrow,
  Scissors,
} from 'lucide-react';
import {
  FONT_FAMILY_OPTIONS,
  FONT_SIZE_PT_OPTIONS,
  HIGHLIGHT_COLORS,
  LINE_HEIGHT_OPTIONS,
  SHADING_COLORS,
  TEXT_COLORS,
  type BorderPresetMode,
  type BulletStyleMode,
  type CaseTransformMode,
  type EditorFieldStyle,
  type MultiLevelStyleMode,
  type NumberStyleMode,
  type TextAlignMode,
  type UnderlineStyleMode,
} from '@/lib/editor/text-format-utils';

interface QuestionEditorToolbarProps {
  activeField: 'prompt' | 'explanation';
  fieldStyle: EditorFieldStyle;
  formatPainterActive: boolean;
  showMarks: boolean;
  sortDescending: boolean;
  onUpdateStyle: (patch: Partial<EditorFieldStyle>) => void;
  onClearFormatting: () => void;
  onPaste: () => void;
  onPasteOcrFile: () => void;
  onCut: () => void;
  onCopy: () => void;
  onToggleFormatPainter: () => void;
  onToggleScript: (script: 'super' | 'sub') => void;
  onCaseTransform: (mode: CaseTransformMode) => void;
  onApplyBullet: (bullet: BulletStyleMode) => void;
  onApplyNumbering: (mode: NumberStyleMode) => void;
  onApplyMultiLevel: (mode: MultiLevelStyleMode) => void;
  onIndent: (dir: 'in' | 'out') => void;
  onSortLines: () => void;
  onToggleShowMarks: () => void;
}

type OpenMenuId =
  | null
  | 'paste'
  | 'underline'
  | 'case'
  | 'highlight'
  | 'textColor'
  | 'bullets'
  | 'numbering'
  | 'multilevel'
  | 'lineHeight'
  | 'shading'
  | 'borders';

const BORDER_OPTIONS: Array<{ label: string; value: BorderPresetMode }> = [
  { label: 'Kenarlık Yok', value: 'none' },
  { label: 'Tüm Kenarlıklar', value: 'all' },
  { label: 'Dış Kenarlık', value: 'outside' },
  { label: 'Alt Kenarlık', value: 'bottom' },
  { label: 'Üst Kenarlık', value: 'top' },
  { label: 'Sol Kenarlık', value: 'left' },
  { label: 'Sağ Kenarlık', value: 'right' },
];

const UNDERLINE_OPTIONS: Array<{ label: string; value: UnderlineStyleMode }> = [
  { label: 'Düz Çizgi', value: 'solid' },
  { label: 'Kesikli Çizgi', value: 'dashed' },
  { label: 'Çift Çizgi', value: 'double' },
  { label: 'Dalgalı Çizgi', value: 'wavy' },
];

const CASE_OPTIONS: Array<{ label: string; value: CaseTransformMode }> = [
  { label: 'Tümce düzeni.', value: 'sentence' },
  { label: 'küçük harf', value: 'lower' },
  { label: 'BÜYÜK HARF', value: 'upper' },
  { label: 'Her Sözcüğü Büyük Yaz', value: 'title' },
  { label: 'tERS bÜYÜK/kÜÇÜK', value: 'toggle' },
];

const BULLET_OPTIONS: Array<{ label: string; value: BulletStyleMode }> = [
  { label: '• Dolu Nokta', value: '• ' },
  { label: '○ Boş Daire', value: '○ ' },
  { label: '▪ Kare Madde', value: '▪ ' },
  { label: '– Kısa Çizgi', value: '– ' },
];

const NUMBER_OPTIONS: Array<{ label: string; value: NumberStyleMode }> = [
  { label: '1. 2. 3.', value: 'numeric' },
  { label: 'a) b) c)', value: 'alpha' },
  { label: 'I. II. III.', value: 'roman' },
];

const MULTILEVEL_OPTIONS: Array<{ label: string; value: MultiLevelStyleMode }> = [
  { label: '1. / 1.1. / 1.1.1.', value: 'decimal' },
  { label: 'I. / A. / 1.', value: 'outline' },
  { label: '1) / a) / i)', value: 'paren' },
];

function keepFocus(e: React.MouseEvent) {
  e.preventDefault();
}

export default function QuestionEditorToolbar({
  activeField,
  fieldStyle,
  formatPainterActive,
  showMarks,
  sortDescending,
  onUpdateStyle,
  onClearFormatting,
  onPaste,
  onPasteOcrFile,
  onCut,
  onCopy,
  onToggleFormatPainter,
  onToggleScript,
  onCaseTransform,
  onApplyBullet,
  onApplyNumbering,
  onApplyMultiLevel,
  onIndent,
  onSortLines,
  onToggleShowMarks,
}: QuestionEditorToolbarProps) {
  const [openMenu, setOpenMenu] = useState<OpenMenuId>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openMenu) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenu]);

  const toggleMenu = (id: OpenMenuId) => {
    setOpenMenu((prev) => (prev === id ? null : id));
  };

  const stepFontSize = (delta: 1 | -1) => {
    const idx = FONT_SIZE_PT_OPTIONS.indexOf(
      fieldStyle.fontSizePt as (typeof FONT_SIZE_PT_OPTIONS)[number]
    );
    if (idx === -1) {
      onUpdateStyle({ fontSizePt: delta > 0 ? 12 : 10 });
      return;
    }
    const nextIdx = Math.max(0, Math.min(FONT_SIZE_PT_OPTIONS.length - 1, idx + delta));
    onUpdateStyle({ fontSizePt: FONT_SIZE_PT_OPTIONS[nextIdx] });
  };

  const btnBase =
    'inline-flex items-center justify-center h-[28px] min-w-[28px] px-1.5 rounded border text-[#1E293B] transition-colors';
  const btnIdle = 'border-transparent hover:border-[#C5D6EE] hover:bg-[#E7F0FD]';
  const btnActive = 'border-[#E6A94B] bg-[#FFE7A8] text-[#0B1F3A] shadow-[inset_0_1px_0_rgba(255,255,255,0.75)]';

  const alignButtons: Array<{ mode: TextAlignMode; label: string; Icon: typeof AlignLeft }> = [
    { mode: 'left', label: 'Sola Hizala', Icon: AlignLeft },
    { mode: 'center', label: 'Ortala', Icon: AlignCenter },
    { mode: 'right', label: 'Sağa Hizala', Icon: AlignRight },
    { mode: 'justify', label: 'İki Yana Yasla', Icon: AlignJustify },
  ];

  const activeHighlightBar =
    fieldStyle.highlightColor && fieldStyle.highlightColor !== 'transparent'
      ? fieldStyle.highlightColor
      : '#FACC15';
  const activeTextColorBar = fieldStyle.textColor || '#DC2626';

  return (
    <div
      ref={rootRef}
      role="toolbar"
      aria-label="Soru editörü biçimlendirme şeridi"
      className="rounded-xl border border-[#C6D5E8] bg-gradient-to-b from-[#F4F8FD] via-[#ECF2FA] to-[#E2ECF8] shadow-sm select-none"
    >
      <div className="overflow-x-auto">
        <div className="inline-flex min-w-full items-stretch divide-x divide-[#C4D3E6] px-2 pt-2 pb-1">
          {/* 1. PANO (CLIPBOARD) */}
          <div className="flex flex-col justify-between pr-2.5 shrink-0">
            <div className="flex items-start gap-1.5 flex-1">
              {/* Büyük Yapıştır */}
              <div className="relative flex flex-col items-center">
                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={onPaste}
                  title="Panodan metin, görsel veya PDF yapıştır (Ctrl+V)"
                  className="flex flex-col items-center justify-center w-[54px] h-[44px] rounded border border-transparent hover:border-[#C5D6EE] hover:bg-[#E7F0FD] text-[#1E293B] transition-colors"
                >
                  <ClipboardPaste className="w-6 h-6 text-[#C28A2B]" aria-hidden="true" />
                  <span className="text-[11px] font-medium leading-tight mt-0.5">Yapıştır</span>
                </button>
                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={() => toggleMenu('paste')}
                  aria-label="Yapıştır seçenekleri"
                  aria-expanded={openMenu === 'paste'}
                  className="flex items-center justify-center w-[54px] h-[14px] rounded-b border border-transparent hover:border-[#C5D6EE] hover:bg-[#E7F0FD] text-slate-600"
                >
                  <ChevronDown className="w-3 h-3" aria-hidden="true" />
                </button>
                {openMenu === 'paste' && (
                  <div className="absolute left-0 top-full mt-1 z-30 w-52 rounded-lg border border-slate-200 bg-white shadow-lg py-1 text-xs text-slate-800">
                    <button
                      type="button"
                      onMouseDown={keepFocus}
                      onClick={() => {
                        setOpenMenu(null);
                        onPaste();
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-[#EFF4FF]"
                    >
                      Panodan Yapıştır (Metin / Görsel)
                    </button>
                    <button
                      type="button"
                      onMouseDown={keepFocus}
                      onClick={() => {
                        setOpenMenu(null);
                        onPasteOcrFile();
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-[#EFF4FF]"
                    >
                      Görsel / PDF Dosyasından Metin Oku
                    </button>
                  </div>
                )}
              </div>

              {/* Kes / Kopyala / Biçim Boyacısı */}
              <div className="flex flex-col gap-0.5">
                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={onCut}
                  title="Seçili metni kes (Ctrl+X)"
                  className="inline-flex items-center gap-1.5 h-[20px] px-2 rounded border border-transparent hover:border-[#C5D6EE] hover:bg-[#E7F0FD] text-[11px] font-medium text-[#1E293B]"
                >
                  <Scissors className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
                  <span>Kes</span>
                </button>
                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={onCopy}
                  title="Seçili metni kopyala (Ctrl+C)"
                  className="inline-flex items-center gap-1.5 h-[20px] px-2 rounded border border-transparent hover:border-[#C5D6EE] hover:bg-[#E7F0FD] text-[11px] font-medium text-[#1E293B]"
                >
                  <Copy className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
                  <span>Kopyala</span>
                </button>
                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={onToggleFormatPainter}
                  title="Aktif alanın biçimini diğer alana kopyalamak için tıklayın"
                  aria-pressed={formatPainterActive}
                  className={`inline-flex items-center gap-1.5 h-[20px] px-2 rounded border text-[11px] font-medium transition-colors ${
                    formatPainterActive ? btnActive : 'border-transparent hover:border-[#C5D6EE] hover:bg-[#E7F0FD] text-[#1E293B]'
                  }`}
                >
                  <Paintbrush className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                  <span>Biçim Boyacısı</span>
                </button>
              </div>
            </div>
            <div className="text-[10px] text-slate-500 text-center pt-1 font-medium">Pano</div>
          </div>

          {/* 2. YAZI TİPİ (FONT) */}
          <div className="flex flex-col justify-between px-2.5 shrink-0">
            <div className="space-y-1">
              {/* Üst satır */}
              <div className="flex items-center gap-1">
                <select
                  aria-label="Yazı tipi"
                  value={fieldStyle.fontFamily}
                  onChange={(e) => onUpdateStyle({ fontFamily: e.target.value })}
                  className="h-[26px] w-[142px] px-2 rounded border border-[#B8CAE2] bg-white text-xs text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
                >
                  {FONT_FAMILY_OPTIONS.map((opt) => (
                    <option key={opt.label} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Yazı boyutu"
                  value={fieldStyle.fontSizePt}
                  onChange={(e) => onUpdateStyle({ fontSizePt: Number(e.target.value) })}
                  className="h-[26px] w-[52px] px-1.5 rounded border border-[#B8CAE2] bg-white text-xs text-[#0B1F3A] tabular-nums focus:outline-none focus:border-[#1D4ED8]"
                >
                  {FONT_SIZE_PT_OPTIONS.map((sz) => (
                    <option key={sz} value={sz}>
                      {sz}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={() => stepFontSize(1)}
                  title="Yazı tipini büyüt"
                  className={`${btnBase} ${btnIdle} font-serif text-sm font-semibold`}
                >
                  <span>A</span>
                  <span className="text-[9px] -mt-2 ml-0.5 text-[#1D4ED8]">▲</span>
                </button>

                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={() => stepFontSize(-1)}
                  title="Yazı tipini küçült"
                  className={`${btnBase} ${btnIdle} font-serif text-xs font-semibold`}
                >
                  <span>A</span>
                  <span className="text-[8px] -mt-1.5 ml-0.5 text-[#1D4ED8]">▼</span>
                </button>

                <span className="w-px h-5 bg-[#C4D3E6] mx-0.5" aria-hidden="true" />

                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={onClearFormatting}
                  title="Biçimlendirmeyi temizle"
                  className={`${btnBase} ${btnIdle} gap-0.5`}
                >
                  <span className="font-serif text-[11px] font-bold">Aa</span>
                  <Eraser className="w-3.5 h-3.5 text-pink-600" aria-hidden="true" />
                </button>
              </div>

              {/* Alt satır */}
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={() => onUpdateStyle({ bold: !fieldStyle.bold })}
                  aria-pressed={fieldStyle.bold}
                  title="Kalın (B)"
                  className={`${btnBase} font-serif font-bold text-sm ${fieldStyle.bold ? btnActive : btnIdle}`}
                >
                  B
                </button>

                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={() => onUpdateStyle({ italic: !fieldStyle.italic })}
                  aria-pressed={fieldStyle.italic}
                  title="İtalik (I)"
                  className={`${btnBase} font-serif italic text-sm ${fieldStyle.italic ? btnActive : btnIdle}`}
                >
                  I
                </button>

                {/* Altı çizili + stil menüsü */}
                <div className="relative inline-flex items-center">
                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() => onUpdateStyle({ underline: !fieldStyle.underline })}
                    aria-pressed={fieldStyle.underline}
                    title="Altı Çizili (U)"
                    className={`${btnBase} rounded-r-none font-serif text-sm underline ${
                      fieldStyle.underline ? btnActive : btnIdle
                    }`}
                  >
                    U
                  </button>
                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() => toggleMenu('underline')}
                    aria-label="Alt çizgi stili"
                    aria-expanded={openMenu === 'underline'}
                    className="inline-flex items-center justify-center h-[28px] w-[14px] rounded-r border border-transparent hover:border-[#C5D6EE] hover:bg-[#E7F0FD] text-slate-600"
                  >
                    <ChevronDown className="w-2.5 h-2.5" aria-hidden="true" />
                  </button>
                  {openMenu === 'underline' && (
                    <div className="absolute left-0 top-full mt-1 z-30 w-36 rounded-lg border border-slate-200 bg-white shadow-lg py-1 text-xs">
                      {UNDERLINE_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onMouseDown={keepFocus}
                          onClick={() => {
                            onUpdateStyle({ underline: true, underlineStyle: opt.value });
                            setOpenMenu(null);
                          }}
                          className={`w-full text-left px-3 py-1.5 hover:bg-[#EFF4FF] ${
                            fieldStyle.underline && fieldStyle.underlineStyle === opt.value
                              ? 'bg-[#EFF4FF] font-semibold text-[#1D4ED8]'
                              : 'text-slate-700'
                          }`}
                        >
                          <span style={{ textDecoration: 'underline', textDecorationStyle: opt.value }}>
                            {opt.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={() => onUpdateStyle({ strikethrough: !fieldStyle.strikethrough })}
                  aria-pressed={fieldStyle.strikethrough}
                  title="Üstü Çizili"
                  className={`${btnBase} text-xs line-through font-medium ${
                    fieldStyle.strikethrough ? btnActive : btnIdle
                  }`}
                >
                  abc
                </button>

                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={() => onToggleScript('sub')}
                  title="Seçili metni alt simge yap (x₂)"
                  className={`${btnBase} ${btnIdle} font-serif text-xs font-semibold`}
                >
                  <span>x</span>
                  <sub className="text-[9px]">2</sub>
                </button>

                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={() => onToggleScript('super')}
                  title="Seçili metni üst simge yap (x²)"
                  className={`${btnBase} ${btnIdle} font-serif text-xs font-semibold`}
                >
                  <span>x</span>
                  <sup className="text-[9px]">2</sup>
                </button>

                {/* Büyük/Küçük Harf */}
                <div className="relative">
                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() => toggleMenu('case')}
                    aria-label="Büyük/küçük harf değiştir"
                    aria-expanded={openMenu === 'case'}
                    title="Büyük/Küçük Harf Değiştir"
                    className={`${btnBase} ${btnIdle} gap-0.5 font-serif text-xs font-semibold`}
                  >
                    <span>Aa</span>
                    <ChevronDown className="w-2.5 h-2.5 text-slate-600" aria-hidden="true" />
                  </button>
                  {openMenu === 'case' && (
                    <div className="absolute left-0 top-full mt-1 z-30 w-44 rounded-lg border border-slate-200 bg-white shadow-lg py-1 text-xs">
                      {CASE_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onMouseDown={keepFocus}
                          onClick={() => {
                            onCaseTransform(opt.value);
                            setOpenMenu(null);
                          }}
                          className="w-full text-left px-3 py-1.5 text-slate-700 hover:bg-[#EFF4FF]"
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <span className="w-px h-5 bg-[#C4D3E6] mx-0.5" aria-hidden="true" />

                {/* Metin Vurgulama Rengi */}
                <div className="relative inline-flex items-center">
                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() =>
                      onUpdateStyle({
                        highlightColor:
                          fieldStyle.highlightColor === 'transparent' ? '#FEF08A' : 'transparent',
                      })
                    }
                    title="Metin Vurgulama Rengi"
                    className={`${btnBase} rounded-r-none flex-col py-0.5 ${
                      fieldStyle.highlightColor !== 'transparent' ? btnActive : btnIdle
                    }`}
                  >
                    <Highlighter className="w-3.5 h-3.5 text-slate-700" aria-hidden="true" />
                    <span
                      className="w-4 h-[3px] rounded-xs mt-px border border-slate-400/40"
                      style={{ backgroundColor: activeHighlightBar }}
                    />
                  </button>
                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() => toggleMenu('highlight')}
                    aria-label="Vurgulama rengi seç"
                    aria-expanded={openMenu === 'highlight'}
                    className="inline-flex items-center justify-center h-[28px] w-[14px] rounded-r border border-transparent hover:border-[#C5D6EE] hover:bg-[#E7F0FD] text-slate-600"
                  >
                    <ChevronDown className="w-2.5 h-2.5" aria-hidden="true" />
                  </button>
                  {openMenu === 'highlight' && (
                    <div className="absolute right-0 top-full mt-1 z-30 w-40 rounded-lg border border-slate-200 bg-white shadow-lg p-2 space-y-1.5">
                      <p className="text-[10px] font-semibold text-slate-500 px-1">Vurgulama Rengi</p>
                      <div className="grid grid-cols-4 gap-1">
                        {HIGHLIGHT_COLORS.map((c) => (
                          <button
                            key={c.label}
                            type="button"
                            title={c.label}
                            onMouseDown={keepFocus}
                            onClick={() => {
                              onUpdateStyle({ highlightColor: c.value });
                              setOpenMenu(null);
                            }}
                            className={`h-6 rounded border ${
                              fieldStyle.highlightColor === c.value
                                ? 'border-[#1D4ED8] ring-1 ring-[#1D4ED8]'
                                : 'border-slate-300'
                            }`}
                            style={{
                              backgroundColor: c.value === 'transparent' ? '#FFFFFF' : c.value,
                            }}
                          >
                            {c.value === 'transparent' && (
                              <span className="text-[9px] text-slate-400">Yok</span>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Yazı Tipi Rengi */}
                <div className="relative inline-flex items-center">
                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() => toggleMenu('textColor')}
                    title="Yazı Tipi Rengi"
                    className={`${btnBase} ${btnIdle} rounded-r-none flex-col py-0.5`}
                  >
                    <span className="font-serif text-xs font-bold leading-none">A</span>
                    <span
                      className="w-4 h-[3px] rounded-xs mt-0.5"
                      style={{ backgroundColor: activeTextColorBar }}
                    />
                  </button>
                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() => toggleMenu('textColor')}
                    aria-label="Yazı tipi rengi seç"
                    aria-expanded={openMenu === 'textColor'}
                    className="inline-flex items-center justify-center h-[28px] w-[14px] rounded-r border border-transparent hover:border-[#C5D6EE] hover:bg-[#E7F0FD] text-slate-600"
                  >
                    <ChevronDown className="w-2.5 h-2.5" aria-hidden="true" />
                  </button>
                  {openMenu === 'textColor' && (
                    <div className="absolute right-0 top-full mt-1 z-30 w-40 rounded-lg border border-slate-200 bg-white shadow-lg p-2 space-y-1.5">
                      <p className="text-[10px] font-semibold text-slate-500 px-1">Yazı Rengi</p>
                      <div className="grid grid-cols-4 gap-1">
                        {TEXT_COLORS.map((c) => (
                          <button
                            key={c.label}
                            type="button"
                            title={c.label}
                            onMouseDown={keepFocus}
                            onClick={() => {
                              onUpdateStyle({ textColor: c.value });
                              setOpenMenu(null);
                            }}
                            className={`h-6 rounded border ${
                              fieldStyle.textColor === c.value
                                ? 'border-[#1D4ED8] ring-1 ring-[#1D4ED8]'
                                : 'border-slate-300'
                            }`}
                            style={{ backgroundColor: c.value }}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="text-[10px] text-slate-500 text-center pt-1 font-medium">Yazı Tipi</div>
          </div>

          {/* 3. PARAGRAF (PARAGRAPH) */}
          <div className="flex flex-col justify-between pl-2.5 shrink-0">
            <div className="space-y-1">
              {/* Üst satır */}
              <div className="flex items-center gap-0.5">
                {/* Madde İşaretleri */}
                <div className="relative inline-flex items-center">
                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() => onApplyBullet('• ')}
                    title="Madde İşaretleri"
                    className={`${btnBase} ${btnIdle} rounded-r-none`}
                  >
                    <List className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() => toggleMenu('bullets')}
                    aria-label="Madde işareti stili"
                    aria-expanded={openMenu === 'bullets'}
                    className="inline-flex items-center justify-center h-[28px] w-[14px] rounded-r border border-transparent hover:border-[#C5D6EE] hover:bg-[#E7F0FD] text-slate-600"
                  >
                    <ChevronDown className="w-2.5 h-2.5" aria-hidden="true" />
                  </button>
                  {openMenu === 'bullets' && (
                    <div className="absolute left-0 top-full mt-1 z-30 w-36 rounded-lg border border-slate-200 bg-white shadow-lg py-1 text-xs">
                      {BULLET_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onMouseDown={keepFocus}
                          onClick={() => {
                            onApplyBullet(opt.value);
                            setOpenMenu(null);
                          }}
                          className="w-full text-left px-3 py-1.5 text-slate-700 hover:bg-[#EFF4FF]"
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Numaralandırma */}
                <div className="relative inline-flex items-center">
                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() => onApplyNumbering('numeric')}
                    title="Numaralandırma"
                    className={`${btnBase} ${btnIdle} rounded-r-none`}
                  >
                    <ListOrdered className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() => toggleMenu('numbering')}
                    aria-label="Numaralandırma stili"
                    aria-expanded={openMenu === 'numbering'}
                    className="inline-flex items-center justify-center h-[28px] w-[14px] rounded-r border border-transparent hover:border-[#C5D6EE] hover:bg-[#E7F0FD] text-slate-600"
                  >
                    <ChevronDown className="w-2.5 h-2.5" aria-hidden="true" />
                  </button>
                  {openMenu === 'numbering' && (
                    <div className="absolute left-0 top-full mt-1 z-30 w-32 rounded-lg border border-slate-200 bg-white shadow-lg py-1 text-xs">
                      {NUMBER_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onMouseDown={keepFocus}
                          onClick={() => {
                            onApplyNumbering(opt.value);
                            setOpenMenu(null);
                          }}
                          className="w-full text-left px-3 py-1.5 text-slate-700 hover:bg-[#EFF4FF]"
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Çok Düzeyli Liste */}
                <div className="relative inline-flex items-center">
                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() => onApplyMultiLevel('decimal')}
                    title="Çok Düzeyli Liste"
                    className={`${btnBase} ${btnIdle} rounded-r-none`}
                  >
                    <ListTree className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() => toggleMenu('multilevel')}
                    aria-label="Çok düzeyli liste stili"
                    aria-expanded={openMenu === 'multilevel'}
                    className="inline-flex items-center justify-center h-[28px] w-[14px] rounded-r border border-transparent hover:border-[#C5D6EE] hover:bg-[#E7F0FD] text-slate-600"
                  >
                    <ChevronDown className="w-2.5 h-2.5" aria-hidden="true" />
                  </button>
                  {openMenu === 'multilevel' && (
                    <div className="absolute left-0 top-full mt-1 z-30 w-40 rounded-lg border border-slate-200 bg-white shadow-lg py-1 text-xs">
                      {MULTILEVEL_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onMouseDown={keepFocus}
                          onClick={() => {
                            onApplyMultiLevel(opt.value);
                            setOpenMenu(null);
                          }}
                          className="w-full text-left px-3 py-1.5 text-slate-700 hover:bg-[#EFF4FF]"
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <span className="w-px h-5 bg-[#C4D3E6] mx-0.5" aria-hidden="true" />

                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={() => onIndent('out')}
                  title="Girintiyi Azalt"
                  className={`${btnBase} ${btnIdle}`}
                >
                  <IndentDecrease className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={() => onIndent('in')}
                  title="Girintiyi Artır"
                  className={`${btnBase} ${btnIdle}`}
                >
                  <IndentIncrease className="w-3.5 h-3.5" aria-hidden="true" />
                </button>

                <span className="w-px h-5 bg-[#C4D3E6] mx-0.5" aria-hidden="true" />

                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={onSortLines}
                  title={sortDescending ? 'Satırları A–Z sırala' : 'Satırları Z–A sırala'}
                  className={`${btnBase} ${btnIdle}`}
                >
                  <ArrowDownAZ className="w-3.5 h-3.5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onMouseDown={keepFocus}
                  onClick={onToggleShowMarks}
                  aria-pressed={showMarks}
                  title="Paragraf ve boşluk işaretlerini göster / gizle (¶)"
                  className={`${btnBase} ${showMarks ? btnActive : btnIdle}`}
                >
                  <Pilcrow className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              {/* Alt satır */}
              <div className="flex items-center gap-0.5">
                {alignButtons.map(({ mode, label, Icon }) => {
                  const active = fieldStyle.textAlign === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onMouseDown={keepFocus}
                      onClick={() => onUpdateStyle({ textAlign: mode })}
                      aria-pressed={active}
                      title={label}
                      className={`${btnBase} ${active ? btnActive : btnIdle}`}
                    >
                      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  );
                })}

                <span className="w-px h-5 bg-[#C4D3E6] mx-0.5" aria-hidden="true" />

                {/* Satır Aralığı */}
                <div className="relative">
                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() => toggleMenu('lineHeight')}
                    aria-label="Satır ve paragraf aralığı"
                    aria-expanded={openMenu === 'lineHeight'}
                    title="Satır ve Paragraf Aralığı"
                    className={`${btnBase} ${btnIdle} gap-0.5`}
                  >
                    <MoveVertical className="w-3.5 h-3.5" aria-hidden="true" />
                    <ChevronDown className="w-2.5 h-2.5 text-slate-600" aria-hidden="true" />
                  </button>
                  {openMenu === 'lineHeight' && (
                    <div className="absolute right-0 top-full mt-1 z-30 w-28 rounded-lg border border-slate-200 bg-white shadow-lg py-1 text-xs">
                      {LINE_HEIGHT_OPTIONS.map((lh) => (
                        <button
                          key={lh}
                          type="button"
                          onMouseDown={keepFocus}
                          onClick={() => {
                            onUpdateStyle({ lineHeight: lh });
                            setOpenMenu(null);
                          }}
                          className={`w-full text-left px-3 py-1.5 tabular-nums hover:bg-[#EFF4FF] ${
                            fieldStyle.lineHeight === lh
                              ? 'bg-[#EFF4FF] font-semibold text-[#1D4ED8]'
                              : 'text-slate-700'
                          }`}
                        >
                          {lh.toFixed(lh === 1.15 ? 2 : 1)}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Gölgelendirme */}
                <div className="relative inline-flex items-center">
                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() => toggleMenu('shading')}
                    aria-label="Gölgelendirme rengi"
                    aria-expanded={openMenu === 'shading'}
                    title="Gölgelendirme"
                    className={`${btnBase} gap-0.5 ${
                      fieldStyle.shadingColor !== 'transparent' ? btnActive : btnIdle
                    }`}
                  >
                    <PaintBucket className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
                    <ChevronDown className="w-2.5 h-2.5 text-slate-600" aria-hidden="true" />
                  </button>
                  {openMenu === 'shading' && (
                    <div className="absolute right-0 top-full mt-1 z-30 w-40 rounded-lg border border-slate-200 bg-white shadow-lg p-2 space-y-1.5">
                      <p className="text-[10px] font-semibold text-slate-500 px-1">Gölgelendirme</p>
                      <div className="grid grid-cols-4 gap-1">
                        {SHADING_COLORS.map((c) => (
                          <button
                            key={c.label}
                            type="button"
                            title={c.label}
                            onMouseDown={keepFocus}
                            onClick={() => {
                              onUpdateStyle({ shadingColor: c.value });
                              setOpenMenu(null);
                            }}
                            className={`h-6 rounded border ${
                              fieldStyle.shadingColor === c.value
                                ? 'border-[#1D4ED8] ring-1 ring-[#1D4ED8]'
                                : 'border-slate-300'
                            }`}
                            style={{
                              backgroundColor: c.value === 'transparent' ? '#FFFFFF' : c.value,
                            }}
                          >
                            {c.value === 'transparent' && (
                              <span className="text-[9px] text-slate-400">Yok</span>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Kenarlıklar */}
                <div className="relative">
                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() => toggleMenu('borders')}
                    aria-label="Kenarlıklar"
                    aria-expanded={openMenu === 'borders'}
                    title="Kenarlıklar"
                    className={`${btnBase} gap-0.5 ${
                      fieldStyle.borderPreset !== 'none' ? btnActive : btnIdle
                    }`}
                  >
                    <Grid2X2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <ChevronDown className="w-2.5 h-2.5 text-slate-600" aria-hidden="true" />
                  </button>
                  {openMenu === 'borders' && (
                    <div className="absolute right-0 top-full mt-1 z-30 w-40 rounded-lg border border-slate-200 bg-white shadow-lg py-1 text-xs">
                      {BORDER_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onMouseDown={keepFocus}
                          onClick={() => {
                            onUpdateStyle({ borderPreset: opt.value });
                            setOpenMenu(null);
                          }}
                          className={`w-full text-left px-3 py-1.5 hover:bg-[#EFF4FF] ${
                            fieldStyle.borderPreset === opt.value
                              ? 'bg-[#EFF4FF] font-semibold text-[#1D4ED8]'
                              : 'text-slate-700'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="text-[10px] text-slate-500 text-center pt-1 font-medium">Paragraf</div>
          </div>
        </div>
      </div>

      {/* Alt ince hedef çubuğu */}
      <div className="flex items-center justify-between gap-2 px-3 py-1 border-t border-[#C6D5E8] bg-[#E8F0FA] rounded-b-xl text-[11px] text-slate-600">
        <span>
          Aktif alan:{' '}
          <strong className="text-[#0B1F3A]">
            {activeField === 'prompt' ? 'Soru Metni' : 'Ayrıntılı Çözüm'}
          </strong>
        </span>
        {formatPainterActive && (
          <span className="font-semibold text-amber-800">
            Biçim Boyacısı açık — uygulamak istediğiniz alana tıklayın
          </span>
        )}
      </div>
    </div>
  );
}
