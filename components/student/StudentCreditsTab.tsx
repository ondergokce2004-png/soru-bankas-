'use client';

import { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Coins,
  Info,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import type {
  FirestoreCreditLedgerEntry,
  FirestoreCreditSettings,
  FirestoreCreditWallet,
} from '@/lib/firebase/firestore-service';

interface StudentCreditsTabProps {
  settings: FirestoreCreditSettings;
  wallet: FirestoreCreditWallet;
  ledger: FirestoreCreditLedgerEntry[];
  onRefresh: () => Promise<void>;
}

const TX_TYPE_LABELS: Record<string, string> = {
  admin_grant: 'Kredi Tanımlama',
  admin_deduct: 'Kredi Düşürme',
  spend: 'Kullanım',
};

const TARGET_TYPE_LABELS: Record<string, string> = {
  question: 'Soru Çözümü',
  test: 'Test Girişi',
  manual: 'Yönetici İşlemi',
  class: 'Sınıf Toplu İşlem',
  group: 'Çalışma Grubu',
};

export default function StudentCreditsTab({
  settings,
  wallet,
  ledger,
  onRefresh,
}: StudentCreditsTabProps) {
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="p-6 sm:p-8 rounded-2xl bg-white border border-slate-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#EFF4FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
              <Coins className="w-5 h-5" aria-hidden="true" />
            </span>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0B1F3A]">
              Kredi Durumum ve Geçmiş
            </h2>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wide border ${
                settings.enabled
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-slate-100 text-slate-600 border-slate-200'
              }`}
            >
              {settings.enabled ? 'SİSTEM AKTİF' : 'SİSTEM PASİF'}
            </span>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            {settings.enabled
              ? 'Toplam, kullanılan ve kalan kredi bilgilerinizi ile tüm işlem geçmişinizi aşağıda görebilirsiniz.'
              : 'Kredi sistemi şu anda pasif durumdadır. Soru çözerken veya testlere girerken hesabınızdan kredi düşülmez.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleRefresh()}
          disabled={refreshing}
          className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-[#0B1F3A] hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          {refreshing ? (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          ) : (
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
          )}
          <span>Yenile</span>
        </button>
      </div>

      {!settings.enabled && (
        <div
          role="status"
          className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-700 flex items-start gap-2.5"
        >
          <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Yönetici kredi sistemini aktif hale getirdiğinde tanımlanan soru başı ve test başı kurallar burada görüntülenecektir.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200/90">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Toplam Kredi
          </p>
          <p className="mt-2 font-display text-3xl font-bold text-[#0B1F3A] tabular-nums">
            {wallet.totalGranted}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Hesabınıza tanımlanan net toplam
          </p>
        </div>

        <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200/90">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Kullanılan Kredi
          </p>
          <p className="mt-2 font-display text-3xl font-bold text-amber-700 tabular-nums">
            {wallet.totalUsed}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Soru ve testlerde harcanan toplam
          </p>
        </div>

        <div className="p-5 sm:p-6 rounded-2xl bg-[#EFF4FF] border border-[#BFDBFE]">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#1D4ED8]">
            Kalan Kredi
          </p>
          <p className="mt-2 font-display text-3xl font-bold text-[#0B1F3A] tabular-nums">
            {wallet.balance}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Şu anda kullanılabilir bakiye
          </p>
        </div>
      </div>

      <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200/90 space-y-3">
        <h3 className="font-display text-base font-bold text-[#0B1F3A]">
          Geçerli Kredi Kuralları
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div className="p-4 rounded-xl bg-[#F8FAFD] border border-slate-200 flex items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-[#0B1F3A]">Soru Bankası (Soru Başı)</p>
              <p className="text-xs text-slate-500 mt-0.5">
                Her soru için ilk kontrol sırasında en fazla bir kez düşülür.
              </p>
            </div>
            <span
              className={`px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 ${
                settings.enabled && settings.questionChargingEnabled && settings.questionCreditCost > 0
                  ? 'bg-amber-50 text-amber-800 border border-amber-200'
                  : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              }`}
            >
              {settings.enabled && settings.questionChargingEnabled && settings.questionCreditCost > 0
                ? `${settings.questionCreditCost} Kredi`
                : 'Ücretsiz'}
            </span>
          </div>

          <div className="p-4 rounded-xl bg-[#F8FAFD] border border-slate-200 flex items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-[#0B1F3A]">Test Girişi (Test Başı)</p>
              <p className="text-xs text-slate-500 mt-0.5">
                Özel maliyet tanımlanmış testlerde testin kendi maliyeti uygulanır.
              </p>
            </div>
            <span
              className={`px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 ${
                settings.enabled && settings.testChargingEnabled
                  ? 'bg-amber-50 text-amber-800 border border-amber-200'
                  : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              }`}
            >
              {settings.enabled && settings.testChargingEnabled
                ? settings.testCreditCost > 0
                  ? `Varsayılan ${settings.testCreditCost} Kredi`
                  : 'Teste Özel'
                : 'Ücretsiz'}
            </span>
          </div>
        </div>
        {settings.enabled && wallet.balance === 0 && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Kalan krediniz <strong>0</strong>. Ücretli soru veya testlere devam edebilmek için yöneticinizden kredi tanımlaması isteyebilirsiniz.
            </span>
          </div>
        )}
      </div>

      <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200/90 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-display text-base font-bold text-[#0B1F3A]">
            Kredi İşlem Geçmişi
          </h3>
          <span className="text-xs font-medium text-slate-500">
            {ledger.length} kayıt
          </span>
        </div>

        {ledger.length === 0 ? (
          <div className="p-8 rounded-xl bg-[#F8FAFD] border border-dashed border-slate-200 text-center text-sm text-slate-600">
            Henüz kredi hareketi bulunmuyor.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2.5 pr-3 font-semibold">İşlem</th>
                  <th className="py-2.5 px-3 font-semibold">Açıklama</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Miktar</th>
                  <th className="py-2.5 px-3 font-semibold text-right">İşlem Sonrası</th>
                  <th className="py-2.5 pl-3 font-semibold text-right">Tarih</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ledger.map((entry) => {
                  const isCredit = entry.direction === 'credit';
                  return (
                    <tr key={entry.id} className="align-top">
                      <td className="py-3 pr-3 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <span
                            className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${
                              isCredit
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-red-50 text-red-700'
                            }`}
                          >
                            {isCredit ? (
                              <ArrowDownLeft className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                          </span>
                          <div>
                            <p className="font-semibold text-[#0B1F3A] text-xs">
                              {TX_TYPE_LABELS[entry.type] ?? entry.type}
                            </p>
                            {entry.targetType && (
                              <p className="text-[11px] text-slate-500">
                                {TARGET_TYPE_LABELS[entry.targetType] ?? entry.targetType}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-700 max-w-xs">
                        {entry.description}
                      </td>
                      <td
                        className={`py-3 px-3 text-right font-mono text-xs font-bold tabular-nums whitespace-nowrap ${
                          isCredit ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {isCredit ? `+${entry.amount}` : `-${entry.amount}`}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs font-semibold text-[#0B1F3A] tabular-nums whitespace-nowrap">
                        {entry.balanceAfter}
                      </td>
                      <td className="py-3 pl-3 text-right text-xs text-slate-500 whitespace-nowrap">
                        {entry.createdAt?.toDate
                          ? entry.createdAt.toDate().toLocaleString('tr-TR')
                          : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
