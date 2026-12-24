import { deleteObject, ref, uploadBytesResumable } from 'firebase/storage';
import { storage } from './client';
import { LIMITS } from './schema-constants';
import {
  deleteQuestionImageFromFirestore,
  isFirestoreImagePath,
  uploadQuestionImageToFirestore,
} from './question-image-store';

export const ALLOWED_IMAGE_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;
export const ALLOWED_IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp'] as const;

export interface UploadedQuestionImage {
  imageUrl: string;
  imagePath: string;
}

export function validateQuestionImageFile(file: File): string | null {
  const lowerName = file.name.toLowerCase();
  const hasValidExt = ALLOWED_IMAGE_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  const hasValidMime = ALLOWED_IMAGE_MIME_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number]);

  if (!hasValidMime && !hasValidExt) {
    return 'Yalnızca PNG, JPG, JPEG veya WebP formatındaki görseller yüklenebilir.';
  }
  if (file.type && !hasValidMime) {
    return 'Yalnızca PNG, JPG, JPEG veya WebP formatındaki görseller yüklenebilir.';
  }
  if (file.size <= 0) {
    return 'Seçilen görsel dosyası boş görünüyor.';
  }
  if (file.size > LIMITS.IMAGE_MAX_BYTES) {
    const maxMb = Math.round(LIMITS.IMAGE_MAX_BYTES / (1024 * 1024));
    return `Görsel boyutu en fazla ${maxMb} MB olabilir.`;
  }
  return null;
}

function makeRandomToken(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().replace(/-/g, '').slice(0, 12);
  }
  return Math.random().toString(36).slice(2, 14);
}

export function mapStorageErrorMessage(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error && typeof (error as { code?: unknown }).code === 'string'
      ? (error as { code: string }).code
      : '';
  const serverResponse =
    typeof error === 'object' &&
    error !== null &&
    'serverResponse' in error &&
    typeof (error as { serverResponse?: unknown }).serverResponse === 'string'
      ? (error as { serverResponse: string }).serverResponse
      : '';
  const rawMessage = error instanceof Error ? error.message : '';

  if (
    code === 'storage/bucket-not-found' ||
    serverResponse.includes('"code": 404') ||
    serverResponse.includes('Not Found') ||
    rawMessage.includes('404') ||
    (code === 'storage/unknown' && !serverResponse)
  ) {
    return 'Firebase Storage etkin değil; soru görselleri otomatik sıkıştırılarak doğrudan Firestore veritabanına kaydediliyor.';
  }

  switch (code) {
    case 'storage/unauthorized':
      return 'Görsel kaydetme izniniz yok. Öğretmen hesabınızla oturum açtığınızdan emin olun.';
    case 'storage/quota-exceeded':
      return 'Depolama kotası doldu.';
    case 'storage/canceled':
      return 'Görsel kaydetme işlemi iptal edildi.';
    case 'storage/retry-limit-exceeded':
      return 'Bağlantı zaman aşımına uğradı. Lütfen bağlantınızı kontrol edip tekrar deneyin.';
    case 'storage/invalid-argument':
      return 'Geçersiz görsel dosyası veya metadata bilgisi.';
    default:
      return rawMessage || `Görsel kaydedilirken bir hata oluştu${code ? ` (${code})` : ''}. Lütfen tekrar deneyin.`;
  }
}

export async function uploadQuestionImage(
  ownerId: string,
  file: File,
  onProgress?: (percent: number) => void,
  visibility: 'public' | 'private' = 'public'
): Promise<UploadedQuestionImage> {
  const validationError = validateQuestionImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  // Firebase Storage açmaya gerek kalmadan sıkıştırılmış görseli doğrudan Firestore questionImages koleksiyonuna kaydet
  return uploadQuestionImageToFirestore(ownerId, file, onProgress, visibility);
}

export type StorageDeleteResult = 'deleted' | 'missing' | 'skipped' | 'failed';

export async function deleteQuestionImage(imagePath?: string | null): Promise<StorageDeleteResult> {
  if (!imagePath) return 'skipped';

  if (isFirestoreImagePath(imagePath)) {
    return deleteQuestionImageFromFirestore(imagePath);
  }

  if (!imagePath.startsWith('questions/')) return 'skipped';
  try {
    await deleteObject(ref(storage, imagePath));
    return 'deleted';
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error && typeof (error as { code?: unknown }).code === 'string'
        ? (error as { code: string }).code
        : '';
    if (code === 'storage/object-not-found') {
      return 'missing';
    }
    console.warn('Soru görseli Storage üzerinden silinemedi:', code || error);
    return 'failed';
  }
}

export const ALLOWED_IMPORT_EXTENSIONS = ['.pdf', '.docx'] as const;
export const ALLOWED_IMPORT_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
] as const;

export interface UploadedImportSourceFile {
  storagePath: string;
  fileName: string;
}

export function validateImportSourceFile(file: File): string | null {
  const lowerName = file.name.toLowerCase();
  const hasValidExt = ALLOWED_IMPORT_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  if (!hasValidExt) {
    return 'Yalnızca Word (.docx) ve PDF (.pdf) dosyaları yüklenebilir.';
  }
  if (file.size <= 0) {
    return 'Seçilen dosya boş görünüyor.';
  }
  if (file.size > LIMITS.IMPORT_FILE_MAX_BYTES) {
    const maxMb = Math.round(LIMITS.IMPORT_FILE_MAX_BYTES / (1024 * 1024));
    return `Dosya boyutu en fazla ${maxMb} MB olabilir.`;
  }
  return null;
}

export async function uploadImportSourceFile(
  ownerId: string,
  file: File,
  onProgress?: (percent: number) => void
): Promise<UploadedImportSourceFile> {
  const validationError = validateImportSourceFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const lowerName = file.name.toLowerCase();
  const ext: 'pdf' | 'docx' = lowerName.endsWith('.pdf') ? 'pdf' : 'docx';
  const safeOwnerId = ownerId.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!safeOwnerId) {
    throw new Error('Geçersiz öğretmen kimliği nedeniyle dosya arşivlenemedi.');
  }

  const storagePath = `imports/${safeOwnerId}/${Date.now()}-${makeRandomToken()}.${ext}`;
  const storageRef = ref(storage, storagePath);
  const contentType =
    ext === 'pdf'
      ? 'application/pdf'
      : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

  return new Promise<UploadedImportSourceFile>((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file, {
      contentType,
      customMetadata: {
        ownerId: safeOwnerId,
        originalName: file.name.slice(0, LIMITS.IMPORT_FILE_NAME_MAX),
      },
    });

    task.on(
      'state_changed',
      (snapshot) => {
        if (onProgress && snapshot.totalBytes > 0) {
          onProgress(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100));
        }
      },
      (error) => {
        reject(new Error(mapStorageErrorMessage(error)));
      },
      () => {
        resolve({ storagePath, fileName: file.name.slice(0, LIMITS.IMPORT_FILE_NAME_MAX) });
      }
    );
  });
}

export async function deleteImportSourceFile(storagePath?: string | null): Promise<StorageDeleteResult> {
  if (!storagePath || !storagePath.startsWith('imports/')) return 'skipped';
  try {
    await deleteObject(ref(storage, storagePath));
    return 'deleted';
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error && typeof (error as { code?: unknown }).code === 'string'
        ? (error as { code: string }).code
        : '';
    if (code === 'storage/object-not-found') return 'missing';
    return 'failed';
  }
}
