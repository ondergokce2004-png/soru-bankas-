'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Coins,
  Loader2,
  MinusCircle,
  Pencil,
  Plus,
  PlusCircle,
  Power,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
  Users,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  adjustCreditsBulk,
  adjustStudentCredits,
  createStudyGroup,
  DEFAULT_CREDIT_SETTINGS,
  deleteStudyGroup,
  getCreditSettings,
  listAllCreditTransactions,
  listAllCreditWallets,
  listAllUserProfilesWithEmail,
  listStudyGroups,
  saveCreditSettings,
  updateStudyGroup,
  type AdminUserListItem,
  type FirestoreCreditSettings,
  type FirestoreCreditTransaction,
  type FirestoreCreditWallet,
  type FirestoreStudyGroup,
} from '@/lib/firebase/firestore-service';
import { DEFAULT_CLASS_OPTIONS } from '@/lib/data/next-gen';
import { LIMITS } from '@/lib/firebase/schema-constants';

interface CreditManagementTabProps {
  firebaseUser: User | null;
  isFirebaseAdmin: boolean;
}

type GrantScope = 'student' | 'class' | 'group';

const TX_TYPE_LABELS: Record<string, string> = {
  admin_grant: 'Yönetici Ekleme',
  admin_deduct: 'Yönetici Düşürme',
  spend: 'Kullanım',
};

export default function CreditManagementTab({
  firebaseUser,
  isFirebaseAdmin,
}: CreditManagementTabProps) {
  const [settings, setSettings] = useState<FirestoreCreditSettings>({ ...DEFAULT_CREDIT_SETTINGS });
  const [users, setUsers] = useState<AdminUserListItem[]>([]);
  const [wallets, setWallets] = useState<FirestoreCreditWallet[]>([]);
  const [transactions, setTransactions] = useState<FirestoreCreditTransaction[]>([]);
  const [groups, setGroups] = useState<FirestoreStudyGroup[]>([]);

  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Kredi tanımlama / düşürme formu
  const [scope, setScope] = useState<GrantScope>('student');
  const [operation, setOperation] = useState<'grant' | 'deduct'>('grant');
  const [selectedStudentUid, setSelectedStudentUid] = useState('');
  const [selectedClassName, setSelectedClassName] = useState('');
  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [amountInput, setAmountInput] = useState<number>(10);
  const [reasonInput, setReasonInput] = useState('');
  const [adjustBusy, setAdjustBusy] = useState(false);

  // Çalışma grubu formu
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [groupName, setGroupName] = useState('');
  const [groupDesc, setGroupDesc] = useState('');
  const [groupMembers, setGroupMembers] = useState<string[]>([]);
  const [groupMemberSearch, setGroupMemberSearch] = useState('');
  const [groupBusy, setGroupBusy] = useState(false);

  // Filtreler
  const [studentSearch, setStudentSearch] = useState('');
  const [txSearch, setTxSearch] = useState('');
  const [txDirectionFilter, setTxDirectionFilter] = useState<'all' | 'credit' | 'debit'>('all');

  const loadAll = useCallback(async () => {
    setError(null);
    try {
      const [cfg, userList, walletList, txList, groupList] = await Promise.all([
        getCreditSettings(),
        listAllUserProfilesWithEmail(),
        listAllCreditWallets().catch(() => []),
        listAllCreditTransactions().catch(() => []),
        listStudyGroups().catch(() => []),
      ]);
      setSettings(cfg);
      setUsers(userList);
      setWallets(walletList);
      setTransactions(txList);
      setGroups(groupList);
    } catch {
      setError('Kredi yönetimi verileri yüklenemedi.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isFirebaseAdmin) return;
    let active = true;
    Promise.all([
      getCreditSettings(),
      listAllUserProfilesWithEmail(),
      listAllCreditWallets().catch(() => []),
      listAllCreditTransactions().catch(() => []),
      listStudyGroups().catch(() => []),
    ])
      .then(([cfg, userList, walletList, txList, groupList]) => {
        if (!active) return;
        setSettings(cfg);
        setUsers(userList);
        setWallets(walletList);
        setTransactions(txList);
        setGroups(groupList);
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError('Kredi yönetimi verileri yüklenemedi.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isFirebaseAdmin]);

  const students = useMemo(
    () => users.filter((u) => u.role === 'student'),
    [users]
  );

  const walletByUid = useMemo(
    () => new Map(wallets.map((w) => [w.uid, w])),
    [wallets]
  );

  const classOptions = useMemo(() => {
    const set = new Set<string>(DEFAULT_CLASS_OPTIONS);
    students.forEach((s) => {
      if (s.className?.trim()) set.add(s.className.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'tr'));
  }, [students]);

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLocaleLowerCase('tr-TR');
    if (!q) return students;
    return students.filter(
      (s) =>
        s.displayName.toLocaleLowerCase('tr-TR').includes(q) ||
        (s.className ?? '').toLocaleLowerCase('tr-TR').includes(q) ||
        (s.email ?? '').toLocaleLowerCase('tr-TR').includes(q)
    );
  }, [students, studentSearch]);

  const filteredGroupCandidates = useMemo(() => {
    const q = groupMemberSearch.trim().toLocaleLowerCase('tr-TR');
    if (!q) return students;
    return students.filter(
      (s) =>
        s.displayName.toLocaleLowerCase('tr-TR').includes(q) ||
        (s.className ?? '').toLocaleLowerCase('tr-TR').includes(q)
    );
  }, [students, groupMemberSearch]);

  const filteredTransactions = useMemo(() => {
    const q = txSearch.trim().toLocaleLowerCase('tr-TR');
    return transactions.filter((tx) => {
      if (txDirectionFilter !== 'all' && tx.direction !== txDirectionFilter) return false;
      if (!q) return true;
      return (
        (tx.studentName ?? '').toLocaleLowerCase('tr-TR').includes(q) ||
        (tx.studentClassName ?? '').toLocaleLowerCase('tr-TR').includes(q) ||
        (tx.groupName ?? '').toLocaleLowerCase('tr-TR').includes(q) ||
        tx.description.toLocaleLowerCase('tr-TR').includes(q)
      );
    });
  }, [transactions, txSearch, txDirectionFilter]);

  const persistSettings = async (
    next: FirestoreCreditSettings,
    message: string
  ) => {
    if (!firebaseUser) {
      setError('Ayarları kaydetmek için Google hesabınızla bağlı olmalısınız.');
      return;
    }
    setSavingSettings(true);
    setError(null);
    setSuccess(null);
    try {
      await saveCreditSettings(firebaseUser, next);
      setSettings(next);
      setSuccess(message);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Kredi ayarları kaydedilemedi.'
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const handleToggleMaster = async () => {
    const nextEnabled = !settings.enabled;
    await persistSettings(
      { ...settings, enabled: nextEnabled },
      nextEnabled
        ? 'Kredi sistemi AKTİF hale getirildi. Seçili kurallar artık uygulanacaktır.'
        : 'Kredi sistemi PASİF hale getirildi. Hiçbir işlem kredi düşürmeyecek.'
    );
  };

  const handleSaveSettingsForm = async (e: React.FormEvent) => {
    e.preventDefault();
    await persistSettings(settings, 'Kredi ayarları ve ücret kuralları güncellendi.');
  };

  const handleAdjustCredits = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      setError('İşlem yapmak için Google hesabınızla bağlı olmalısınız.');
      return;
    }
    const cleanAmount = Math.round(Number(amountInput));
    if (!Number.isFinite(cleanAmount) || cleanAmount < 1 || cleanAmount > LIMITS.CREDIT_MAX_AMOUNT) {
      setError(`Miktar 1 ile ${LIMITS.CREDIT_MAX_AMOUNT} arasında tam sayı olmalıdır.`);
      return;
    }

    setAdjustBusy(true);
    setError(null);
    setSuccess(null);
    try {
      const desc =
        reasonInput.trim() ||
        (operation === 'grant' ? 'Yönetici kredi tanımlaması' : 'Yönetici kredi düşürmesi');

      if (scope === 'student') {
        const student = students.find((s) => s.uid === selectedStudentUid);
        if (!student) {
          setError('Lütfen bir öğrenci seçin.');
          setAdjustBusy(false);
          return;
        }
        const res = await adjustStudentCredits(
          firebaseUser,
          { uid: student.uid, displayName: student.displayName, className: student.className },
          operation,
          cleanAmount,
          'manual',
          desc
        );
        if (res.skipped) {
          setSuccess(`${student.displayName} adlı öğrencinin kalan kredisi zaten 0 olduğu için düşürme yapılmadı.`);
        } else {
          setSuccess(
            `${student.displayName} için ${res.appliedAmount} kredi ${operation === 'grant' ? 'eklendi' : 'düşürüldü'}. Yeni bakiye: ${res.balanceAfter}`
          );
        }
      } else if (scope === 'class') {
        if (!selectedClassName) {
          setError('Lütfen bir sınıf seçin.');
          setAdjustBusy(false);
          return;
        }
        const targets = students
          .filter((s) => (s.className ?? '').trim() === selectedClassName)
          .map((s) => ({ uid: s.uid, displayName: s.displayName, className: s.className }));
        if (targets.length === 0) {
          setError(`${selectedClassName} sınıfında kayıtlı öğrenci bulunamadı.`);
          setAdjustBusy(false);
          return;
        }
        const res = await adjustCreditsBulk(
          firebaseUser,
          targets,
          operation,
          cleanAmount,
          'class',
          `${selectedClassName} sınıfı: ${desc}`,
          selectedClassName
        );
        setSuccess(
          `${selectedClassName} sınıfında ${res.updatedCount} öğrenciye ${cleanAmount} kredi ${operation === 'grant' ? 'eklendi' : 'düşürüldü'}${res.skippedCount > 0 ? ` (${res.skippedCount} atlandı)` : ''}${res.failedCount > 0 ? ` (${res.failedCount} başarısız)` : ''}.`
        );
      } else {
        const group = groups.find((g) => g.id === selectedGroupId);
        if (!group) {
          setError('Lütfen bir çalışma grubu seçin.');
          setAdjustBusy(false);
          return;
        }
        const memberSet = new Set(group.memberUids);
        const targets = students
          .filter((s) => memberSet.has(s.uid))
          .map((s) => ({ uid: s.uid, displayName: s.displayName, className: s.className }));
        if (targets.length === 0) {
          setError(`"${group.name}" grubunda kayıtlı öğrenci bulunmuyor.`);
          setAdjustBusy(false);
          return;
        }
        const res = await adjustCreditsBulk(
          firebaseUser,
          targets,
          operation,
          cleanAmount,
          'group',
          `${group.name} grubu: ${desc}`,
          group.id,
          group.name
        );
        setSuccess(
          `"${group.name}" grubunda ${res.updatedCount} öğrenciye ${cleanAmount} kredi ${operation === 'grant' ? 'eklendi' : 'düşürüldü'}${res.skippedCount > 0 ? ` (${res.skippedCount} atlandı)` : ''}${res.failedCount > 0 ? ` (${res.failedCount} başarısız)` : ''}.`
        );
      }

      setReasonInput('');
      await loadAll();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Kredi işlemi sırasında bir hata oluştu.'
      );
    } finally {
      setAdjustBusy(false);
    }
  };

  const resetGroupForm = () => {
    setEditingGroupId(null);
    setGroupName('');
    setGroupDesc('');
    setGroupMembers([]);
    setGroupMemberSearch('');
  };

  const handleSaveGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setGroupBusy(true);
    setError(null);
    setSuccess(null);
    try {
      if (editingGroupId) {
        await updateStudyGroup(editingGroupId, {
          name: groupName,
          description: groupDesc,
          memberUids: groupMembers,
        });
        setSuccess(`"${groupName.trim()}" çalışma grubu güncellendi.`);
      } else {
        await createStudyGroup(firebaseUser, {
          name: groupName,
          description: groupDesc,
          memberUids: groupMembers,
        });
        setSuccess(`"${groupName.trim()}" çalışma grubu oluşturuldu.`);
      }
      resetGroupForm();
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Çalışma grubu kaydedilemedi.');
    } finally {
      setGroupBusy(false);
    }
  };

  const handleDeleteGroup = async (group: FirestoreStudyGroup) => {
    setGroupBusy(true);
    setError(null);
    setSuccess(null);
    try {
      await deleteStudyGroup(group.id);
      if (selectedGroupId === group.id) setSelectedGroupId('');
      if (editingGroupId === group.id) resetGroupForm();
      setSuccess(`"${group.name}" çalışma grubu silindi.`);
      await loadAll();
    } catch {
      setError('Çalışma grubu silinirken bir hata oluştu.');
    } finally {
      setGroupBusy(false);
    }
  };

  const toggleGroupMember = (uid: string) => {
    setGroupMembers((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  if (!isFirebaseAdmin) {
    return (
      <div className="p-8 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" aria-hidden={true} />
        <div className="text-sm space-y-1">
          <p className="font-bold">Yönetici Girişi Gerekli</p>
          <p>
            Kredi sistemi ayarlarını ve öğrenci bakiyelerini yönetmek için tam yetkili yönetici Google hesabınızla bağlanmalısınız.
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="p-10 rounded-2xl bg-white border border-slate-200 flex items-center justify-center gap-3 text-sm text-[#0B1F3A]">
        <Loader2 className="w-5 h-5 animate-spin text-[#1D4ED8]" aria-hidden={true} />
        <span>Kredi yönetimi yükleniyor...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Üst Ana Şalter Kartı */}
      <div
        className={`p-6 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-4 ${
          settings.enabled
            ? 'bg-emerald-50/70 border-emerald-200'
            : 'bg-white border-slate-200/90'
        }`}
      >
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <Coins className={`w-5 h-5 ${settings.enabled ? 'text-emerald-700' : 'text-slate-500'}`} aria-hidden={true} />
            <h2 className="font-display text-xl font-bold text-[#0B1F3A]">
              Kredi Sistemi Kontrolü
            </h2>
            <span
              className={`px-2.5 py-0.5 rounded-md text-xs font-bold border ${
                settings.enabled
                  ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                  : 'bg-slate-100 text-slate-700 border-slate-300'
              }`}
            >
              {settings.enabled ? 'AKTİF' : 'PASİF'}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-600">
            {settings.enabled
              ? 'Kredi sistemi şu anda açık. Aktif edilen kurallara göre (soru / test) öğrencilerden güvenilir sunucu üzerinden kredi düşülür.'
              : 'Kredi sistemi şu anda pasif. Hiçbir öğrenci işleminde kredi düşülmez ve öğrenciler bakiye sınırı olmadan soru/test çözebilir.'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={savingSettings}
            onClick={() => void handleToggleMaster()}
            className={`inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-bold transition-colors disabled:opacity-60 ${
              settings.enabled
                ? 'bg-slate-800 text-white hover:bg-slate-900'
                : 'bg-emerald-600 text-white hover:bg-emerald-700'
            }`}
          >
            {savingSettings ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden={true} />
            ) : (
              <Power className="w-4 h-4" aria-hidden={true} />
            )}
            <span>{settings.enabled ? 'Sistemi Pasif Yap' : 'Sistemi Aktif Yap'}</span>
          </button>
          <button
            type="button"
            onClick={() => void loadAll()}
            aria-label="Yenile"
            className="min-h-[44px] w-[44px] rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 flex items-center justify-center"
          >
            <RefreshCw className="w-4 h-4" aria-hidden={true} />
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700" aria-hidden={true} />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div role="status" className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex items-start gap-2.5">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" aria-hidden={true} />
          <span>{success}</span>
        </div>
      )}

      {/* Soru & Test Ücretlendirme Kuralları */}
      <form onSubmit={handleSaveSettingsForm} className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-5">
        <div>
          <h3 className="font-display text-base font-bold text-[#0B1F3A]">
            Soru ve Test Kredi Kuralları
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Soru başına ve test başına kredi kesintisi ayrı ayrı açılıp kapatılabilir.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-[#F8FAFD] border border-slate-200 space-y-3">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <p className="text-sm font-bold text-[#0B1F3A]">Soru Başına Kredi</p>
                <p className="text-xs text-slate-500">Soru bankasından çözülen her farklı soru için</p>
              </div>
              <input
                type="checkbox"
                checked={settings.questionChargingEnabled}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, questionChargingEnabled: e.target.checked }))
                }
                className="w-5 h-5 accent-[#1D4ED8]"
              />
            </label>
            <div className="space-y-1">
              <label htmlFor="question-credit-cost" className="text-xs font-semibold text-slate-600">
                Soru Başına Kredi Miktarı
              </label>
              <input
                id="question-credit-cost"
                type="number"
                min={0}
                max={LIMITS.CREDIT_MAX_COST}
                value={settings.questionCreditCost}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    questionCreditCost: Math.max(0, Math.min(LIMITS.CREDIT_MAX_COST, Number(e.target.value) || 0)),
                  }))
                }
                className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm text-[#0B1F3A]"
              />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#F8FAFD] border border-slate-200 space-y-3">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <p className="text-sm font-bold text-[#0B1F3A]">Test Başına Kredi</p>
                <p className="text-xs text-slate-500">Testte özel maliyet yoksa varsayılan değer uygulanır</p>
              </div>
              <input
                type="checkbox"
                checked={settings.testChargingEnabled}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, testChargingEnabled: e.target.checked }))
                }
                className="w-5 h-5 accent-[#1D4ED8]"
              />
            </label>
            <div className="space-y-1">
              <label htmlFor="test-credit-cost" className="text-xs font-semibold text-slate-600">
                Varsayılan Test Kredi Miktarı
              </label>
              <input
                id="test-credit-cost"
                type="number"
                min={0}
                max={LIMITS.CREDIT_MAX_COST}
                value={settings.testCreditCost}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    testCreditCost: Math.max(0, Math.min(LIMITS.CREDIT_MAX_COST, Number(e.target.value) || 0)),
                  }))
                }
                className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm text-[#0B1F3A]"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingSettings}
            className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8] disabled:opacity-60"
          >
            {savingSettings && <Loader2 className="w-4 h-4 animate-spin" aria-hidden={true} />}
            <span>Kuralları Kaydet</span>
          </button>
        </div>
      </form>

      {/* Kredi Tanımlama / Düşürme */}
      <form onSubmit={handleAdjustCredits} className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-5">
        <div>
          <h3 className="font-display text-base font-bold text-[#0B1F3A]">
            Kredi Tanımla / Düşür
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Tek bir öğrenciye, tüm sınıfa veya bir çalışma grubuna kredi ekleyebilir ya da düşürebilirsiniz.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {([
            { key: 'student', label: 'Tekil Öğrenci' },
            { key: 'class', label: 'Sınıf (Toplu)' },
            { key: 'group', label: 'Çalışma Grubu (Toplu)' },
          ] as const).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setScope(item.key)}
              className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                scope === item.key
                  ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600 block">
              {scope === 'student' ? 'Öğrenci' : scope === 'class' ? 'Sınıf' : 'Çalışma Grubu'}
            </label>
            {scope === 'student' && (
              <select
                value={selectedStudentUid}
                onChange={(e) => setSelectedStudentUid(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A]"
              >
                <option value="">Öğrenci seçin...</option>
                {students.map((s) => {
                  const bal = walletByUid.get(s.uid)?.balance ?? 0;
                  return (
                    <option key={s.uid} value={s.uid}>
                      {s.displayName} {s.className ? `(${s.className})` : ''} — {bal} kredi
                    </option>
                  );
                })}
              </select>
            )}
            {scope === 'class' && (
              <select
                value={selectedClassName}
                onChange={(e) => setSelectedClassName(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A]"
              >
                <option value="">Sınıf seçin...</option>
                {classOptions.map((cls) => {
                  const cnt = students.filter((s) => (s.className ?? '').trim() === cls).length;
                  return (
                    <option key={cls} value={cls}>
                      {cls} ({cnt} öğrenci)
                    </option>
                  );
                })}
              </select>
            )}
            {scope === 'group' && (
              <select
                value={selectedGroupId}
                onChange={(e) => setSelectedGroupId(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A]"
              >
                <option value="">Çalışma grubu seçin...</option>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} ({g.memberUids.length} üye)
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600 block">İşlem Türü</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setOperation('grant')}
                className={`min-h-[42px] px-3 rounded-lg text-xs font-semibold border flex items-center justify-center gap-1.5 ${
                  operation === 'grant'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                <PlusCircle className="w-4 h-4" aria-hidden={true} />
                <span>Ekle (+)</span>
              </button>
              <button
                type="button"
                onClick={() => setOperation('deduct')}
                className={`min-h-[42px] px-3 rounded-lg text-xs font-semibold border flex items-center justify-center gap-1.5 ${
                  operation === 'deduct'
                    ? 'bg-red-50 border-red-500 text-red-900'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                <MinusCircle className="w-4 h-4" aria-hidden={true} />
                <span>Düşür (-)</span>
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="credit-amount-input" className="text-xs font-semibold text-slate-600 block">
              Kredi Miktarı
            </label>
            <input
              id="credit-amount-input"
              type="number"
              min={1}
              max={LIMITS.CREDIT_MAX_AMOUNT}
              value={amountInput}
              onChange={(e) => setAmountInput(Math.max(1, Number(e.target.value) || 1))}
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm text-[#0B1F3A]"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 items-end">
          <div className="flex-1 w-full space-y-1.5">
            <label htmlFor="credit-reason-input" className="text-xs font-semibold text-slate-600 block">
              Açıklama (İsteğe bağlı)
            </label>
            <input
              id="credit-reason-input"
              type="text"
              maxLength={LIMITS.CREDIT_DESC_MAX}
              value={reasonInput}
              onChange={(e) => setReasonInput(e.target.value)}
              placeholder="Örn: Dönem başı kredi tanımlaması"
              className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-[#0B1F3A]"
            />
          </div>
          <button
            type="submit"
            disabled={adjustBusy}
            className={`inline-flex items-center justify-center gap-2 min-h-[42px] px-5 py-2 rounded-xl text-sm font-semibold text-white shrink-0 disabled:opacity-60 ${
              operation === 'grant' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-red-600 hover:bg-red-700'
            }`}
          >
            {adjustBusy && <Loader2 className="w-4 h-4 animate-spin" aria-hidden={true} />}
            <span>{operation === 'grant' ? 'Kredi Ekle' : 'Kredi Düşür'}</span>
          </button>
        </div>
      </form>

      {/* Çalışma Grupları Yönetimi */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-[#0B1F3A] flex items-center gap-2">
              <Users className="w-4 h-4 text-[#1D4ED8]" aria-hidden={true} />
              <span>Çalışma Grupları ({groups.length})</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Toplu kredi vermek için çalışma grupları oluşturup öğrencileri gruplayın.
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveGroup} className="p-4 rounded-xl bg-[#F8FAFD] border border-slate-200 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="text"
              required
              minLength={LIMITS.STUDY_GROUP_NAME_MIN}
              maxLength={LIMITS.STUDY_GROUP_NAME_MAX}
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Grup adı (ör. LGS Kamp Grubu)"
              className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A]"
            />
            <input
              type="text"
              maxLength={LIMITS.STUDY_GROUP_DESC_MAX}
              value={groupDesc}
              onChange={(e) => setGroupDesc(e.target.value)}
              placeholder="Kısa açıklama (isteğe bağlı)"
              className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A]"
            />
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-600">
                Üye Öğrenciler ({groupMembers.length} seçili)
              </span>
              <input
                type="text"
                value={groupMemberSearch}
                onChange={(e) => setGroupMemberSearch(e.target.value)}
                placeholder="Öğrenci ara..."
                className="min-h-[34px] px-3 py-1 rounded-lg border border-slate-300 bg-white text-xs text-[#0B1F3A]"
              />
            </div>
            <div className="max-h-40 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 p-2 rounded-lg bg-white border border-slate-200">
              {filteredGroupCandidates.length === 0 ? (
                <p className="text-xs text-slate-400 p-2 col-span-full">Öğrenci bulunamadı.</p>
              ) : (
                filteredGroupCandidates.map((s) => (
                  <label
                    key={s.uid}
                    className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-slate-50 text-xs cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={groupMembers.includes(s.uid)}
                      onChange={() => toggleGroupMember(s.uid)}
                      className="accent-[#1D4ED8]"
                    />
                    <span className="truncate text-[#0B1F3A]">
                      {s.displayName} {s.className ? `(${s.className})` : ''}
                    </span>
                  </label>
                ))
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            {editingGroupId && (
              <button
                type="button"
                onClick={resetGroupForm}
                className="min-h-[38px] px-4 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700"
              >
                İptal
              </button>
            )}
            <button
              type="submit"
              disabled={groupBusy}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-[#0B1F3A] disabled:opacity-60"
            >
              {groupBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden={true} /> : <Plus className="w-3.5 h-3.5" aria-hidden={true} />}
              <span>{editingGroupId ? 'Grubu Güncelle' : 'Grup Oluştur'}</span>
            </button>
          </div>
        </form>

        {groups.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {groups.map((g) => (
              <div key={g.id} className="p-4 rounded-xl border border-slate-200 flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-bold text-[#0B1F3A] truncate">{g.name}</p>
                  {g.description && <p className="text-xs text-slate-500 line-clamp-2">{g.description}</p>}
                  <p className="text-[11px] font-semibold text-[#1D4ED8]">{g.memberUids.length} öğrenci</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingGroupId(g.id);
                      setGroupName(g.name);
                      setGroupDesc(g.description);
                      setGroupMembers(g.memberUids);
                    }}
                    aria-label="Düzenle"
                    className="w-8 h-8 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 flex items-center justify-center"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden={true} />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteGroup(g)}
                    aria-label="Sil"
                    className="w-8 h-8 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 flex items-center justify-center"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden={true} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Öğrenci Bakiyeleri */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="font-display text-base font-bold text-[#0B1F3A]">
            Öğrenci Kredi Bakiyeleri ({students.length})
          </h3>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden={true} />
            <input
              type="text"
              value={studentSearch}
              onChange={(e) => setStudentSearch(e.target.value)}
              placeholder="Öğrenci, sınıf veya e-posta ara..."
              className="w-full min-h-[38px] pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs text-[#0B1F3A]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 text-xs">
                <th className="py-2.5 px-3 font-semibold">Öğrenci</th>
                <th className="py-2.5 px-3 font-semibold">Sınıf</th>
                <th className="py-2.5 px-3 font-semibold text-right">Toplam</th>
                <th className="py-2.5 px-3 font-semibold text-right">Kullanılan</th>
                <th className="py-2.5 px-3 font-semibold text-right">Kalan</th>
                <th className="py-2.5 px-3 font-semibold text-right">Hızlı İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-xs text-slate-500">
                    Öğrenci bulunamadı.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((s) => {
                  const w = walletByUid.get(s.uid);
                  const granted = w?.totalGranted ?? 0;
                  const used = w?.totalUsed ?? 0;
                  const balance = w?.balance ?? 0;
                  return (
                    <tr key={s.uid} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3">
                        <p className="font-semibold text-[#0B1F3A]">{s.displayName}</p>
                        {s.email && <p className="text-[11px] text-slate-400">{s.email}</p>}
                      </td>
                      <td className="py-3 px-3 text-slate-600">{s.className || '—'}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">{granted}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-amber-800">{used}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-[#0B1F3A]">{balance}</td>
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setScope('student');
                            setSelectedStudentUid(s.uid);
                            setOperation('grant');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="text-xs font-semibold text-[#1D4ED8] hover:underline"
                        >
                          Düzenle
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* İşlem Geçmişi */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="font-display text-base font-bold text-[#0B1F3A]">
            Kredi İşlem Geçmişi ({filteredTransactions.length})
          </h3>
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="İşlem yönü"
              value={txDirectionFilter}
              onChange={(e) => setTxDirectionFilter(e.target.value as 'all' | 'credit' | 'debit')}
              className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0B1F3A]"
            >
              <option value="all">Tüm İşlemler</option>
              <option value="credit">Yalnızca Eklenen (+)</option>
              <option value="debit">Yalnızca Düşülen (-)</option>
            </select>
            <input
              type="text"
              value={txSearch}
              onChange={(e) => setTxSearch(e.target.value)}
              placeholder="Öğrenci, sınıf, açıklama ara..."
              className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 text-xs text-[#0B1F3A]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2.5 px-3 font-semibold">Tarih</th>
                <th className="py-2.5 px-3 font-semibold">Öğrenci</th>
                <th className="py-2.5 px-3 font-semibold">Tür</th>
                <th className="py-2.5 px-3 font-semibold">Açıklama</th>
                <th className="py-2.5 px-3 font-semibold text-right">Miktar</th>
                <th className="py-2.5 px-3 font-semibold text-right">Son Bakiye</th>
                <th className="py-2.5 px-3 font-semibold">İşlemi Yapan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-slate-500">
                    Henüz kredi işlemi bulunmuyor.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((tx) => (
                  <tr key={`${tx.uid}_${tx.id}`} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">
                      {tx.createdAt?.toDate?.()?.toLocaleString('tr-TR', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      }) ?? '—'}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="font-semibold text-[#0B1F3A]">{tx.studentName || tx.uid}</span>
                      {tx.studentClassName && (
                        <span className="ml-1.5 text-[11px] text-slate-400">({tx.studentClassName})</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{TX_TYPE_LABELS[tx.type] ?? tx.type}</td>
                    <td className="py-2.5 px-3 text-slate-700">{tx.description}</td>
                    <td
                      className={`py-2.5 px-3 text-right font-mono font-bold whitespace-nowrap ${
                        tx.direction === 'credit' ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {tx.direction === 'credit' ? `+${tx.amount}` : `-${tx.amount}`}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-[#0B1F3A]">{tx.balanceAfter}</td>
                    <td className="py-2.5 px-3 text-slate-500">{tx.actorName}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
