import {
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from './client';
import { LIMITS } from './schema-constants';

export const FIRESTORE_IMAGE_URL_PREFIX = 'fs-img://';
export const FIRESTORE_IMAGE_PATH_PREFIX = 'questionImages/';
export const FIRESTORE_REPORT_IMAGE_URL_PREFIX = 'fs-rimg://';
export const FIRESTORE_REPORT_IMAGE_PATH_PREFIX = 'questionReportImages/';

const MAX_BINARY_BYTES = 350 * 1024; // ~350 KB binary -> ~470 KB base64 (< 1 MB Firestore doc limit)
const MAX_DATA_URL_LENGTH = 500_000;
const IDB_NAME = 'lgs_question_image_cache_v1';
const IDB_STORE = 'images';
const MAX_MEMORY_CACHE_ITEMS = 120;

export type SupportedFirestoreImageMime = 'image/webp' | 'image/jpeg' | 'image/png';

export interface CompressedFirestoreImage {
  dataUrl: string;
  mimeType: SupportedFirestoreImageMime;
  width: number;
  height: number;
  sizeBytes: number;
}

const memoryCache = new Map<string, string>();
const inflightReads = new Map<string, Promise<string | null>>();

export function isFirestoreImageUrl(url?: string | null): boolean {
  return typeof url === 'string' && url.startsWith(FIRESTORE_IMAGE_URL_PREFIX);
}

export function isFirestoreReportImageUrl(url?: string | null): boolean {
  return typeof url === 'string' && url.startsWith(FIRESTORE_REPORT_IMAGE_URL_PREFIX);
}

export function isAnyFirestoreImageUrl(url?: string | null): boolean {
  return isFirestoreImageUrl(url) || isFirestoreReportImageUrl(url);
}

export function isFirestoreImagePath(path?: string | null): boolean {
  return typeof path === 'string' && path.startsWith(FIRESTORE_IMAGE_PATH_PREFIX);
}

export function isFirestoreReportImagePath(path?: string | null): boolean {
  return typeof path === 'string' && path.startsWith(FIRESTORE_REPORT_IMAGE_PATH_PREFIX);
}

export function buildFirestoreImageUrl(imageId: string): string {
  return `${FIRESTORE_IMAGE_URL_PREFIX}${imageId}`;
}

export function buildFirestoreImagePath(imageId: string): string {
  return `${FIRESTORE_IMAGE_PATH_PREFIX}${imageId}`;
}

export function extractFirestoreImageId(value?: string | null): string | null {
  if (!value) return null;
  let id = '';
  if (value.startsWith(FIRESTORE_IMAGE_URL_PREFIX)) {
    id = value.slice(FIRESTORE_IMAGE_URL_PREFIX.length);
  } else if (value.startsWith(FIRESTORE_IMAGE_PATH_PREFIX)) {
    id = value.slice(FIRESTORE_IMAGE_PATH_PREFIX.length);
  } else if (value.startsWith(FIRESTORE_REPORT_IMAGE_URL_PREFIX)) {
    id = value.slice(FIRESTORE_REPORT_IMAGE_URL_PREFIX.length);
  } else if (value.startsWith(FIRESTORE_REPORT_IMAGE_PATH_PREFIX)) {
    id = value.slice(FIRESTORE_REPORT_IMAGE_PATH_PREFIX.length);
  } else {
    return null;
  }
  return /^[a-zA-Z0-9_-]{4,128}$/.test(id) ? id : null;
}

function getFirestoreImageCollection(value?: string | null): 'questionImages' | 'questionReportImages' {
  return isFirestoreReportImageUrl(value) || isFirestoreReportImagePath(value)
    ? 'questionReportImages'
    : 'questionImages';
}

function makeImageId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `img_${crypto.randomUUID().replace(/-/g, '')}`;
  }
  return `img_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

function setMemoryCache(imageId: string, dataUrl: string): void {
  if (memoryCache.has(imageId)) {
    memoryCache.delete(imageId);
  }
  memoryCache.set(imageId, dataUrl);
  if (memoryCache.size > MAX_MEMORY_CACHE_ITEMS) {
    const oldestKey = memoryCache.keys().next().value;
    if (oldestKey) memoryCache.delete(oldestKey);
  }
}

function openCacheDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const database = req.result;
        if (!database.objectStoreNames.contains(IDB_STORE)) {
          database.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readFromIdb(imageId: string): Promise<string | null> {
  const database = await openCacheDb();
  if (!database) return null;
  return new Promise((resolve) => {
    try {
      const tx = database.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(imageId);
      req.onsuccess = () => {
        resolve(typeof req.result === 'string' ? req.result : null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function writeToIdb(imageId: string, dataUrl: string): Promise<void> {
  const database = await openCacheDb();
  if (!database) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = database.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.put(dataUrl, imageId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function removeFromIdb(imageId: string): Promise<void> {
  const database = await openCacheDb();
  if (!database) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = database.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(imageId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx < 0) return dataUrl.length;
  const base64Len = dataUrl.length - commaIdx - 1;
  return Math.ceil((base64Len * 3) / 4);
}

function loadHtmlImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Görsel dosyası okunamadı. Lütfen geçerli bir PNG, JPG veya WebP dosyası seçin.'));
    };
    img.src = objectUrl;
  });
}

function canvasToDataUrl(
  canvas: HTMLCanvasElement,
  mimeType: 'image/webp' | 'image/jpeg',
  quality: number
): string | null {
  try {
    const url = canvas.toDataURL(mimeType, quality);
    if (!url.startsWith(`data:${mimeType};base64,`)) {
      return null;
    }
    return url;
  } catch {
    return null;
  }
}

export async function compressImageForFirestore(file: File): Promise<CompressedFirestoreImage> {
  if (file.size <= 0) {
    throw new Error('Seçilen görsel dosyası boş görünüyor.');
  }
  if (file.size > LIMITS.IMAGE_MAX_BYTES) {
    const maxMb = Math.round(LIMITS.IMAGE_MAX_BYTES / (1024 * 1024));
    throw new Error(`Görsel boyutu en fazla ${maxMb} MB olabilir.`);
  }

  const img = await loadHtmlImage(file);
  const srcWidth = Math.max(1, img.naturalWidth || img.width);
  const srcHeight = Math.max(1, img.naturalHeight || img.height);

  const dimensionSteps = [1280, 1080, 920, 760, 620, 480];
  const qualitySteps = [0.82, 0.72, 0.62, 0.5, 0.4];
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Tarayıcı görsel işleme desteği bulunamadı.');
  }

  let bestCandidate: CompressedFirestoreImage | null = null;

  for (const maxDim of dimensionSteps) {
    const scale = Math.min(1, maxDim / Math.max(srcWidth, srcHeight));
    const targetW = Math.max(1, Math.round(srcWidth * scale));
    const targetH = Math.max(1, Math.round(srcHeight * scale));

    canvas.width = targetW;
    canvas.height = targetH;
    // Şeffaf PNG/PDF kırpımlarını okunabilir beyaz zemin üzerine çiz
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    for (const quality of qualitySteps) {
      for (const mime of ['image/webp', 'image/jpeg'] as const) {
        const dataUrl = canvasToDataUrl(canvas, mime, quality);
        if (!dataUrl) continue;
        const sizeBytes = estimateDataUrlBytes(dataUrl);
        if (!bestCandidate || sizeBytes < bestCandidate.sizeBytes) {
          bestCandidate = {
            dataUrl,
            mimeType: mime,
            width: targetW,
            height: targetH,
            sizeBytes,
          };
        }
        if (sizeBytes <= MAX_BINARY_BYTES && dataUrl.length <= MAX_DATA_URL_LENGTH) {
          return {
            dataUrl,
            mimeType: mime,
            width: targetW,
            height: targetH,
            sizeBytes,
          };
        }
      }
    }
  }

  if (bestCandidate && bestCandidate.dataUrl.length <= MAX_DATA_URL_LENGTH && bestCandidate.sizeBytes <= 380 * 1024) {
    return bestCandidate;
  }

  throw new Error('Görsel otomatik sıkıştırılmasına rağmen veritabanı sınırı olan 350 KB altına indirilemedi. Lütfen daha küçük veya daha sade bir ekran görüntüsü yükleyin.');
}

export async function uploadQuestionImageToFirestore(
  ownerId: string,
  file: File,
  onProgress?: (percent: number) => void,
  visibility: 'public' | 'private' = 'public'
): Promise<{ imageUrl: string; imagePath: string }> {
  const safeOwnerId = ownerId.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!safeOwnerId) {
    throw new Error('Geçersiz öğretmen kimliği nedeniyle görsel kaydedilemedi.');
  }

  onProgress?.(20);
  const compressed = await compressImageForFirestore(file);
  onProgress?.(60);

  const imageId = makeImageId();
  await setDoc(doc(db, 'questionImages', imageId), {
    ownerId: safeOwnerId,
    visibility,
    mimeType: compressed.mimeType,
    dataUrl: compressed.dataUrl,
    width: compressed.width,
    height: compressed.height,
    sizeBytes: compressed.sizeBytes,
    createdAt: serverTimestamp(),
  });

  setMemoryCache(imageId, compressed.dataUrl);
  void writeToIdb(imageId, compressed.dataUrl);
  onProgress?.(100);

  return {
    imageUrl: buildFirestoreImageUrl(imageId),
    imagePath: buildFirestoreImagePath(imageId),
  };
}

export async function uploadReportImageToFirestore(
  ownerId: string,
  file: File
): Promise<{ imageUrl: string; imagePath: string }> {
  const safeOwnerId = ownerId.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!safeOwnerId) {
    throw new Error('Geçersiz kullanıcı kimliği nedeniyle görsel kaydedilemedi.');
  }

  const compressed = await compressImageForFirestore(file);
  const imageId = `r${makeImageId()}`;
  await setDoc(doc(db, 'questionReportImages', imageId), {
    ownerId: safeOwnerId,
    mimeType: compressed.mimeType,
    dataUrl: compressed.dataUrl,
    width: compressed.width,
    height: compressed.height,
    sizeBytes: compressed.sizeBytes,
    createdAt: serverTimestamp(),
  });

  setMemoryCache(imageId, compressed.dataUrl);
  void writeToIdb(imageId, compressed.dataUrl);

  return {
    imageUrl: `${FIRESTORE_REPORT_IMAGE_URL_PREFIX}${imageId}`,
    imagePath: `${FIRESTORE_REPORT_IMAGE_PATH_PREFIX}${imageId}`,
  };
}

export async function getQuestionImageDataUrl(imageUrlOrPath: string): Promise<string | null> {
  const imageId = extractFirestoreImageId(imageUrlOrPath);
  if (!imageId) return null;
  const colName = getFirestoreImageCollection(imageUrlOrPath);

  const memHit = memoryCache.get(imageId);
  if (memHit) return memHit;

  const existingPromise = inflightReads.get(imageId);
  if (existingPromise) return existingPromise;

  const readPromise = (async () => {
    try {
      const idbHit = await readFromIdb(imageId);
      if (idbHit && idbHit.startsWith('data:image/')) {
        setMemoryCache(imageId, idbHit);
        return idbHit;
      }

      const snap = await getDoc(doc(db, colName, imageId));
      if (!snap.exists()) return null;
      const dataUrl = snap.data()?.dataUrl;
      if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
        return null;
      }
      setMemoryCache(imageId, dataUrl);
      void writeToIdb(imageId, dataUrl);
      return dataUrl;
    } catch {
      return null;
    } finally {
      inflightReads.delete(imageId);
    }
  })();

  inflightReads.set(imageId, readPromise);
  return readPromise;
}

export async function updateQuestionImageVisibility(
  imageUrlOrPath: string | null | undefined,
  visibility: 'public' | 'private'
): Promise<void> {
  const imageId = extractFirestoreImageId(imageUrlOrPath);
  if (!imageId) return;
  try {
    await updateDoc(doc(db, 'questionImages', imageId), { visibility });
  } catch {
    // Sessizce geç: görsel başka bir öğretmene ait veya silinmiş olabilir.
  }
}

export async function deleteQuestionImageFromFirestore(
  imagePath?: string | null
): Promise<'deleted' | 'missing' | 'skipped' | 'failed'> {
  const imageId = extractFirestoreImageId(imagePath);
  if (!imageId) return 'skipped';
  const colName = getFirestoreImageCollection(imagePath);
  try {
    await deleteDoc(doc(db, colName, imageId));
    memoryCache.delete(imageId);
    void removeFromIdb(imageId);
    return 'deleted';
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error && typeof (error as { code?: unknown }).code === 'string'
        ? (error as { code: string }).code
        : '';
    if (code === 'not-found') return 'missing';
    console.warn('Soru görseli Firestore üzerinden silinemedi:', code || error);
    return 'failed';
  }
}
