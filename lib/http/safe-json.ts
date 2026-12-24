/**
 * API yanıtlarını güvenli biçimde JSON olarak okur.
 * Proxy veya sunucu HTML hata sayfası ("<!doctype html>...") döndürdüğünde
 * kullanıcıya anlaşılmaz JSON parse hatası yerine anlaşılır Türkçe mesaj üretir.
 */
export async function readJsonSafely<T = Record<string, unknown>>(res: Response): Promise<T> {
  const raw = await res.text();
  const trimmed = raw.trim();

  if (!trimmed) {
    if (res.ok) return {} as T;
    throw new Error(mapNonJsonStatusMessage(res.status));
  }

  const contentType = (res.headers.get('content-type') ?? '').toLowerCase();
  const looksLikeHtml = trimmed.startsWith('<!') || trimmed.toLowerCase().startsWith('<html');
  const looksLikeJson =
    !looksLikeHtml &&
    (contentType.includes('application/json') || trimmed.startsWith('{') || trimmed.startsWith('['));

  if (!looksLikeJson) {
    throw new Error(mapNonJsonStatusMessage(res.status));
  }

  try {
    return JSON.parse(trimmed) as T;
  } catch {
    throw new Error(mapNonJsonStatusMessage(res.status));
  }
}

function mapNonJsonStatusMessage(status: number): string {
  switch (status) {
    case 401:
    case 403:
      return `Oturum veya öğretmen yetkisi doğrulanamadı (HTTP ${status}). Lütfen çıkış yapıp Google öğretmen hesabınızla tekrar giriş yapın.`;
    case 404:
      return 'İstenen sunucu hizmeti bulunamadı (HTTP 404). Lütfen sayfayı yenileyip tekrar deneyin.';
    case 413:
      return 'Dosya boyutu sunucu yükleme sınırını aştı (HTTP 413). Daha küçük bir dosya, daha az sayfalı PDF veya ekran görüntüsü deneyin.';
    case 429:
      return 'İstek sınırı geçici olarak aşıldı (HTTP 429). Lütfen birkaç saniye sonra tekrar deneyin.';
    case 502:
    case 503:
    case 504:
      return `Sunucu işlemi zamanında tamamlayamadı (HTTP ${status}). Büyük PDF dosyaları için daha az sayfalı bir dosya veya ekran görüntüsü yapıştırmayı deneyin.`;
    default:
      return `Sunucudan beklenen veri biçimi alınamadı (HTTP ${status || 'hata'}). Lütfen sayfayı yenileyip tekrar deneyin.`;
  }
}
