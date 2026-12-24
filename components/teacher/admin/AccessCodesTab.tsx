'use client';

import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  KeyRound,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {
  createAccessCode,
  deleteAccessCode,
  listAccessCodes,
  toggleAccessCodeActive,
  type FirestoreAccessCode,
} from '@/lib/firebase/firestore-service';
import { generateRandomAccessCode } from '@/lib/data/next-gen';

interface AccessCodesTabProps {
  adminUid: string | null;
  isFirebaseAdmin: boolean;
}

export default function AccessCodesTab({ adminUid, isFirebaseAdmin }: AccessCodesTabProps) {
  const [codes, setCodes] = useState<FirestoreAccessCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyCode, setBusyCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(0);

  const [codeInput, setCodeInput] = useState('');
  const [note, setNote] = useState('');
  const [targetEmail, setTargetEmail] = useState('');
  const [maxUses, setMaxUses] = useState(1);
  const [validDays, setValidDays] = useState(30);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const tick = window.setTimeout(() => setNowMs(Date.now()), 0);
    return () => window.clearTimeout(tick);
  }, []);

  const refreshCodes = async () => {
    setError(null);
    try {
      const list = await listAccessCodes();
      setCodes(list);
    } catch {
      setError('Kullanım kodları yüklenemedi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isFirebaseAdmin) return;
    let active = true;
    listAccessCodes()
      .then((list) => {
        if (!active) return;
        setCodes(list);
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError('Kullanım kodları yüklenemedi.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isFirebaseAdmin]);

  if (!isFirebaseAdmin || !adminUid) {
    return (
      <div className="p-6 rounded-2xl bg-amber-50 border border-amber-200 text-sm text-amber-950 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-bold">Yetkili Google Yönetici Oturumu Gerekli</p>
          <p className="text-xs leading-relaxed">
            Öğrenci kullanım kodu oluşturma ve yönetme işlemleri için doğrulanmış yönetici Google hesabıyla oturum açmanız gerekir.
          </p>
        </div>
      </div>
    );
  }

  const handleCreate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    const chosenCode = codeInput.trim() || generateRandomAccessCode();
    setCreating(true);
    try {
      const created = await createAccessCode(adminUid, {
        code: chosenCode,
        note,
        targetEmail,
        maxUses,
        validDays,
      });
      setCodeInput('');
      setNote('');
      setTargetEmail('');
      setSuccess(`Kullanım kodu oluşturuldu: ${created.code}`);
      await refreshCodes();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kullanım kodu oluşturulamadı.');
    } finally {
      setCreating(false);
    }
  };

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setSuccess(`"${code}" panoya kopyalandı.`);
    } catch {
      setError('Kod panoya kopyalanamadı.');
    }
  };

  const handleToggle = async (item: FirestoreAccessCode) => {
    setBusyCode(item.code);
    setError(null);
    try {
      await toggleAccessCodeActive(item.code, !item.isActive);
      await refreshCodes();
    } catch {
      setError('Kod durumu güncellenemedi.');
    } finally {
      setBusyCode(null);
    }
  };

  const handleDelete = async (code: string) => {
    setBusyCode(code);
    setError(null);
    try {
      await deleteAccessCode(code);
      setSuccess(`"${code}" silindi.`);
      await refreshCodes();
    } catch {
      setError('Kod silinemedi.');
    } finally {
      setBusyCode(null);
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleCreate}
        className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 space-y-4"
      >
        <h2 className="font-display text-lg font-bold text-[#0B1F3A] flex items-center gap-2">
          <KeyRound className="w-5 h-5 text-[#1D4ED8]" aria-hidden="true" />
          <span>Yeni Öğrenci Kullanım Kodu Oluştur</span>
        </h2>

        {error && (
          <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div role="status" className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" aria-hidden="true" />
            <span>{success}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div className="sm:col-span-2 lg:col-span-1">
            <label className="block text-xs font-semibold text-slate-600 mb-1">Kod (Boşsa otomatik)</label>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                placeholder="LGS7-XXXX-XXXX"
                className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm uppercase"
              />
              <button
                type="button"
                onClick={() => setCodeInput(generateRandomAccessCode())}
                aria-label="Rastgele kod üret"
                className="min-w-[42px] min-h-[42px] rounded-lg border border-slate-300 flex items-center justify-center text-slate-600 hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Kullanım Sınırı (Kişi)</label>
            <input
              type="number"
              min={1}
              max={1000}
              value={maxUses}
              onChange={(e) => setMaxUses(Number(e.target.value) || 1)}
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Geçerlilik Süresi (Gün)</label>
            <input
              type="number"
              min={1}
              max={3650}
              value={validDays}
              onChange={(e) => setValidDays(Number(e.target.value) || 30)}
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Belirli Öğrenci E-postası (Opsiyonel)</label>
            <input
              type="email"
              value={targetEmail}
              onChange={(e) => setTargetEmail(e.target.value)}
              placeholder="ogrenci@ornek.com"
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-600 mb-1">Not / Sınıf Bilgisi (Opsiyonel)</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Örn. 7-A sınıfı 1. dönem kullanım kodu"
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={creating}
          className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8] disabled:opacity-50"
        >
          {creating ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <KeyRound className="w-4 h-4" aria-hidden="true" />}
          <span>Kullanım Kodu Oluştur</span>
        </button>
      </form>

      <section className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-[#0B1F3A]">
          Kayıtlı Kullanım Kodları ({codes.length})
        </h2>

        {loading ? (
          <div className="py-8 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin text-[#1D4ED8]" aria-hidden="true" />
            <span>Kodlar yükleniyor...</span>
          </div>
        ) : codes.length === 0 ? (
          <p className="text-sm text-slate-500">Henüz oluşturulmuş kullanım kodu bulunmuyor.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-semibold">Kod</th>
                  <th className="py-2 pr-3 font-semibold">Kullanım</th>
                  <th className="py-2 pr-3 font-semibold">Son Tarih</th>
                  <th className="py-2 pr-3 font-semibold">Hedef / Not</th>
                  <th className="py-2 pr-3 font-semibold">Durum</th>
                  <th className="py-2 text-right font-semibold">İşlemler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {codes.map((item) => {
                  const expiresMs = item.expiresAt?.toMillis?.() ?? 0;
                  const expired = nowMs > 0 && expiresMs > 0 && expiresMs <= nowMs;
                  const full = item.usedCount >= item.maxUses;
                  const expireText = item.expiresAt?.toDate
                    ? item.expiresAt.toDate().toLocaleDateString('tr-TR')
                    : '—';

                  return (
                    <tr key={item.code}>
                      <td className="py-3 pr-3 font-mono font-bold text-[#0B1F3A] whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <span>{item.code}</span>
                          <button
                            type="button"
                            onClick={() => void handleCopy(item.code)}
                            aria-label={`${item.code} kodunu kopyala`}
                            className="text-slate-400 hover:text-[#1D4ED8]"
                          >
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                      <td className="py-3 pr-3 font-mono tabular-nums text-slate-700">
                        {item.usedCount} / {item.maxUses}
                      </td>
                      <td className="py-3 pr-3 text-slate-600 whitespace-nowrap">{expireText}</td>
                      <td className="py-3 pr-3 text-slate-600">
                        {[item.targetEmail, item.note].filter(Boolean).join(' · ') || 'Genel'}
                      </td>
                      <td className="py-3 pr-3">
                        <span
                          className={`px-2 py-0.5 rounded font-semibold ${
                            !item.isActive
                              ? 'bg-slate-200 text-slate-700'
                              : expired
                              ? 'bg-red-50 text-red-700'
                              : full
                              ? 'bg-amber-50 text-amber-800'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {!item.isActive ? 'Pasif' : expired ? 'Süresi Doldu' : full ? 'Limit Doldu' : 'Aktif'}
                        </span>
                      </td>
                      <td className="py-3 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          disabled={busyCode === item.code}
                          onClick={() => void handleToggle(item)}
                          className="font-semibold text-[#1D4ED8] hover:underline disabled:opacity-50"
                        >
                          {item.isActive ? 'Pasife Al' : 'Aktifleştir'}
                        </button>
                        <button
                          type="button"
                          disabled={busyCode === item.code}
                          onClick={() => void handleDelete(item.code)}
                          className="inline-flex items-center gap-1 text-red-700 hover:underline disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Sil</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
