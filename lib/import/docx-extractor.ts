import { inflateRawSync } from 'node:zlib';

const MAX_ZIP_ENTRIES = 220;
const MAX_TOTAL_UNCOMPRESSED_BYTES = 50 * 1024 * 1024;
const MAX_EMBEDDED_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_EMBEDDED_IMAGES = 25;

export interface ExtractedDocxImage {
  marker: string; // [[GORSEL_1]]
  fileName: string;
  mimeType: 'image/png' | 'image/jpeg';
  base64: string;
  byteLength: number;
}

export interface ExtractedDocxResult {
  text: string;
  images: ExtractedDocxImage[];
  tableCount: number;
  hasMath: boolean;
}

interface ZipEntry {
  name: string;
  compressionMethod: number;
  compressedSize: number;
  uncompressedSize: number;
  localHeaderOffset: number;
}

function readZipEntries(buffer: Buffer): Map<string, Buffer> {
  const searchStart = Math.max(0, buffer.length - 65557);
  let eocdOffset = -1;
  for (let i = buffer.length - 22; i >= searchStart; i--) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) {
    throw new Error('Geçerli bir Word (.docx) arşivi bulunamadı.');
  }

  const totalEntries = buffer.readUInt16LE(eocdOffset + 10);
  const centralDirOffset = buffer.readUInt32LE(eocdOffset + 16);
  if (totalEntries > MAX_ZIP_ENTRIES) {
    throw new Error('Word dosyası çok fazla iç bileşen içeriyor. Lütfen dosyayı bölerek tekrar yükleyin.');
  }

  const entries: ZipEntry[] = [];
  let cursor = centralDirOffset;
  for (let i = 0; i < totalEntries; i++) {
    if (cursor + 46 > buffer.length || buffer.readUInt32LE(cursor) !== 0x02014b50) {
      throw new Error('Word (.docx) dosya yapısı okunamadı veya bozulmuş.');
    }
    const compressionMethod = buffer.readUInt16LE(cursor + 10);
    const compressedSize = buffer.readUInt32LE(cursor + 20);
    const uncompressedSize = buffer.readUInt32LE(cursor + 24);
    const fileNameLen = buffer.readUInt16LE(cursor + 28);
    const extraLen = buffer.readUInt16LE(cursor + 30);
    const commentLen = buffer.readUInt16LE(cursor + 32);
    const localHeaderOffset = buffer.readUInt32LE(cursor + 42);
    const name = buffer.subarray(cursor + 46, cursor + 46 + fileNameLen).toString('utf8');

    if (!name.includes('..') && !name.startsWith('/') && !name.startsWith('\\')) {
      entries.push({ name, compressionMethod, compressedSize, uncompressedSize, localHeaderOffset });
    }
    cursor += 46 + fileNameLen + extraLen + commentLen;
  }

  const files = new Map<string, Buffer>();
  let totalUncompressed = 0;

  for (const entry of entries) {
    const isNeeded =
      entry.name === 'word/document.xml' ||
      entry.name === 'word/_rels/document.xml.rels' ||
      entry.name.startsWith('word/media/');
    if (!isNeeded) continue;

    if (entry.localHeaderOffset + 30 > buffer.length) continue;
    if (buffer.readUInt32LE(entry.localHeaderOffset) !== 0x04034b50) continue;

    const localNameLen = buffer.readUInt16LE(entry.localHeaderOffset + 26);
    const localExtraLen = buffer.readUInt16LE(entry.localHeaderOffset + 28);
    const dataStart = entry.localHeaderOffset + 30 + localNameLen + localExtraLen;
    const dataEnd = dataStart + entry.compressedSize;
    if (dataEnd > buffer.length) continue;

    const compressed = buffer.subarray(dataStart, dataEnd);
    let data: Buffer;
    if (entry.compressionMethod === 0) {
      data = Buffer.from(compressed);
    } else if (entry.compressionMethod === 8) {
      if (entry.uncompressedSize > MAX_TOTAL_UNCOMPRESSED_BYTES) {
        throw new Error('Word dosyası iç boyutu güvenlik sınırını aşıyor.');
      }
      data = inflateRawSync(compressed, { maxOutputLength: MAX_TOTAL_UNCOMPRESSED_BYTES });
    } else {
      continue;
    }

    totalUncompressed += data.length;
    if (totalUncompressed > MAX_TOTAL_UNCOMPRESSED_BYTES) {
      throw new Error('Word dosyası açıldığında izin verilen boyut sınırını (50 MB) aşıyor.');
    }

    files.set(entry.name, data);
  }

  return files;
}

function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, num) => {
      const code = Number.parseInt(num, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&amp;/g, '&');
}

function extractTagTexts(xml: string): string {
  const parts: string[] = [];
  const tokenRegex = /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<m:t(?:\s[^>]*)?>([\s\S]*?)<\/m:t>|<w:tab\s*\/>|<w:br(?:\s[^>]*)?\/>/g;
  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(xml)) !== null) {
    if (match[1] !== undefined) parts.push(decodeXmlEntities(match[1]));
    else if (match[2] !== undefined) parts.push(decodeXmlEntities(match[2]));
    else if (match[0].startsWith('<w:tab')) parts.push('\t');
    else parts.push('\n');
  }
  return parts.join('');
}

function convertOmmlMath(mathXml: string): string {
  let xml = mathXml;
  xml = xml.replace(/<m:f\b[^>]*>[\s\S]*?<m:num>([\s\S]*?)<\/m:num>[\s\S]*?<m:den>([\s\S]*?)<\/m:den>[\s\S]*?<\/m:f>/g, (_, num, den) => {
    const n = extractTagTexts(num).trim();
    const d = extractTagTexts(den).trim();
    return `<m:t>(${n}/${d})</m:t>`;
  });
  xml = xml.replace(/<m:rad\b[^>]*>[\s\S]*?(?:<m:deg>([\s\S]*?)<\/m:deg>)?[\s\S]*?<m:e>([\s\S]*?)<\/m:e>[\s\S]*?<\/m:rad>/g, (_, deg, expr) => {
    const d = deg ? extractTagTexts(deg).trim() : '';
    const e = extractTagTexts(expr).trim();
    return d && d !== '2' ? `<m:t>${d}√(${e})</m:t>` : `<m:t>√(${e})</m:t>`;
  });
  const superMap: Record<string, string> = {
    '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
    '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
    '-': '⁻', '+': '⁺', 'n': 'ⁿ',
  };
  xml = xml.replace(/<m:sSup\b[^>]*>[\s\S]*?<m:e>([\s\S]*?)<\/m:e>[\s\S]*?<m:sup>([\s\S]*?)<\/m:sup>[\s\S]*?<\/m:sSup>/g, (_, base, sup) => {
    const b = extractTagTexts(base).trim();
    const s = extractTagTexts(sup).trim();
    const unicodeSup = s.split('').every((ch) => superMap[ch])
      ? s.split('').map((ch) => superMap[ch]).join('')
      : `^(${s})`;
    return `<m:t>${b}${unicodeSup}</m:t>`;
  });
  const subMap: Record<string, string> = {
    '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄',
    '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
  };
  xml = xml.replace(/<m:sSub\b[^>]*>[\s\S]*?<m:e>([\s\S]*?)<\/m:e>[\s\S]*?<m:sub>([\s\S]*?)<\/m:sub>[\s\S]*?<\/m:sSub>/g, (_, base, sub) => {
    const b = extractTagTexts(base).trim();
    const s = extractTagTexts(sub).trim();
    const unicodeSub = s.split('').every((ch) => subMap[ch])
      ? s.split('').map((ch) => subMap[ch]).join('')
      : `_${s}`;
    return `<m:t>${b}${unicodeSub}</m:t>`;
  });
  return extractTagTexts(xml).trim();
}

function parseRelationships(relsXml: string): Map<string, string> {
  const map = new Map<string, string>();
  const relRegex = /<Relationship\b[^>]*\/>/g;
  let m: RegExpExecArray | null;
  while ((m = relRegex.exec(relsXml)) !== null) {
    const tag = m[0];
    const idMatch = tag.match(/\bId="([^"]+)"/);
    const targetMatch = tag.match(/\bTarget="([^"]+)"/);
    if (idMatch && targetMatch) {
      map.set(idMatch[1], targetMatch[1]);
    }
  }
  return map;
}

function inferImageMime(path: string): 'image/png' | 'image/jpeg' | null {
  const lower = path.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  return null;
}

function extractParagraphText(
  paragraphXml: string,
  rels: Map<string, string>,
  files: Map<string, Buffer>,
  images: ExtractedDocxImage[],
  relToMarker: Map<string, string>,
  hasMathRef: { value: boolean }
): string {
  let xml = paragraphXml.replace(/<m:oMath\b[^>]*>([\s\S]*?)<\/m:oMath>/g, (_, inner) => {
    hasMathRef.value = true;
    const expr = convertOmmlMath(inner);
    return `<w:t xml:space="preserve"> ${expr} </w:t>`;
  });

  xml = xml.replace(/<a:blip\b[^>]*r:embed="([^"]+)"[^>]*\/?>/g, (_, relId: string) => {
    const existing = relToMarker.get(relId);
    if (existing) {
      return `<w:t> ${existing} </w:t>`;
    }
    const target = rels.get(relId);
    if (!target || images.length >= MAX_EMBEDDED_IMAGES) return '';

    const normalizedPath = target.startsWith('word/') ? target : `word/${target.replace(/^\/+/, '')}`;
    const imgBuf = files.get(normalizedPath);
    const mimeType = inferImageMime(normalizedPath);
    if (!imgBuf || !mimeType || imgBuf.length === 0 || imgBuf.length > MAX_EMBEDDED_IMAGE_BYTES) {
      return '';
    }

    const index = images.length + 1;
    const marker = `[[GORSEL_${index}]]`;
    const fileName = `docx-gorsel-${index}.${mimeType === 'image/png' ? 'png' : 'jpg'}`;
    images.push({
      marker,
      fileName,
      mimeType,
      base64: imgBuf.toString('base64'),
      byteLength: imgBuf.length,
    });
    relToMarker.set(relId, marker);
    return `<w:t> ${marker} </w:t>`;
  });

  return extractTagTexts(xml).replace(/[ \t]+/g, ' ').trim();
}

export function extractDocxContent(buffer: Buffer): ExtractedDocxResult {
  const files = readZipEntries(buffer);
  const docBuf = files.get('word/document.xml');
  if (!docBuf) {
    throw new Error('Word dosyasında belge içeriği (word/document.xml) bulunamadı.');
  }

  const docXml = docBuf.toString('utf8');
  const relsBuf = files.get('word/_rels/document.xml.rels');
  const rels = relsBuf ? parseRelationships(relsBuf.toString('utf8')) : new Map<string, string>();

  const images: ExtractedDocxImage[] = [];
  const relToMarker = new Map<string, string>();
  const hasMathRef = { value: false };
  let tableCount = 0;

  const lines: string[] = [];

  const bodyMatch = docXml.match(/<w:body\b[^>]*>([\s\S]*?)<\/w:body>/);
  const bodyXml = bodyMatch ? bodyMatch[1] : docXml;

  let idx = 0;
  while (idx < bodyXml.length) {
    const nextTbl = bodyXml.indexOf('<w:tbl', idx);
    const nextP = bodyXml.indexOf('<w:p', idx);

    if (nextTbl === -1 && nextP === -1) break;

    const isTblFirst = nextTbl !== -1 && (nextP === -1 || nextTbl < nextP);

    if (isTblFirst) {
      const tblEnd = bodyXml.indexOf('</w:tbl>', nextTbl);
      if (tblEnd === -1) break;
      const tblXml = bodyXml.slice(nextTbl, tblEnd + 8);
      tableCount += 1;

      const rowRegex = /<w:tr\b[^>]*>([\s\S]*?)<\/w:tr>/g;
      let rowMatch: RegExpExecArray | null;
      const rowLines: string[] = [];
      while ((rowMatch = rowRegex.exec(tblXml)) !== null) {
        const cellRegex = /<w:tc\b[^>]*>([\s\S]*?)<\/w:tc>/g;
        let cellMatch: RegExpExecArray | null;
        const cells: string[] = [];
        while ((cellMatch = cellRegex.exec(rowMatch[1])) !== null) {
          const cellText = extractParagraphText(cellMatch[1], rels, files, images, relToMarker, hasMathRef)
            .replace(/\n+/g, ' ')
            .trim();
          cells.push(cellText);
        }
        if (cells.some((c) => c.length > 0)) {
          rowLines.push(`| ${cells.join(' | ')} |`);
        }
      }
      if (rowLines.length > 0) {
        lines.push(...rowLines, '');
      }
      idx = tblEnd + 8;
    } else {
      const pTagChar = bodyXml[nextP + 4];
      if (pTagChar !== ' ' && pTagChar !== '>' && pTagChar !== '/') {
        idx = nextP + 4;
        continue;
      }
      const pCloseSelf = bodyXml.indexOf('/>', nextP);
      const pTagOpenEnd = bodyXml.indexOf('>', nextP);
      if (pCloseSelf !== -1 && pCloseSelf < pTagOpenEnd + 1 && bodyXml[pCloseSelf - 1] !== '"') {
        idx = pCloseSelf + 2;
        continue;
      }
      const pEnd = bodyXml.indexOf('</w:p>', nextP);
      if (pEnd === -1) break;
      const pXml = bodyXml.slice(nextP, pEnd + 6);
      const text = extractParagraphText(pXml, rels, files, images, relToMarker, hasMathRef);
      if (text) {
        lines.push(text);
      }
      idx = pEnd + 6;
    }
  }

  return {
    text: lines.join('\n').trim(),
    images,
    tableCount,
    hasMath: hasMathRef.value,
  };
}
