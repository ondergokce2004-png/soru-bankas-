'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  ShieldAlert,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  approveTeacherWithInvite,
  createBulkTeacherInvites,
  createTeacherInvite,
  deleteTeacherInvite,
  listAllUserProfilesWithEmail,
  listTeacherInvites,
  updateTeacherAdminSettings,
  type AdminUserListItem,
  type FirestoreTeacherInvite,
  type TeacherInviteInput,
} from '@/lib/firebase/firestore-service';
import {
  DEFAULT_CLASS_OPTIONS,
  DEFAULT_TEACHER_PERMISSIONS,
  normalizeTeacherPermissions,
  TEACHER_PERMISSION_LABELS,
  type TeacherApprovalStatus,
  type TeacherPermissions,
} from '@/lib/data/next-gen';

interface TeacherManagementTabProps {
  adminUid: string | null;
  isFirebaseAdmin: boolean;
}

const STATUS_META: Record<TeacherApprovalStatus, { label: string; className: string }> = {
  pending: { label: 'Onay Bekliyor', className: 'bg-amber-50 text-amber-800 border-amber-200' },
  approved: { label: 'Onaylı', className: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  rejected: { label: 'Reddedildi', className: 'bg-red-50 text-red-700 border-red-200' },
  suspended: { label: 'Askıda', className: 'bg-slate-100 text-slate-700 border-slate-300' },
};

function parseBulkTeacherLines(raw: string): TeacherInviteInput[] {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const results: TeacherInviteInput[] = [];
  for (const line of lines) {
    const parts = line.split(/[;,]/).map((p) => p.trim());
    if (parts.length < 2) continue;
    const [fullName, email, branch, className, schoolName] = parts;
    if (!email || !email.includes('@')) continue;
    results.push({
      fullName: fullName || email.split('@')[0],
      email: email.toLowerCase(),
      branch: branch || undefined,
      className: className || undefined,
      schoolName: schoolName || undefined,
      permissions: { ...DEFAULT_TEACHER_PERMISSIONS },
    });
  }
  return results;
}

export default function TeacherManagementTab({ adminUid, isFirebaseAdmin }: TeacherManagementTabProps) {
  const [teachers, setTeachers] = useState<AdminUserListItem[]>([]);
  const [invites, setInvites] = useState<FirestoreTeacherInvite[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Single invite form
  const [singleName, setSingleName] = useState('');
  const [singleEmail, setSingleEmail] = useState('');
  const [singleBranch, setSingleBranch] = useState('Matematik');
  const [singleClass, setSingleClass] = useState('');
  const [singleSchool, setSingleSchool] = useState('');
  const [singlePerms, setSinglePerms] = useState<TeacherPermissions>({ ...DEFAULT_TEACHER_PERMISSIONS });
  const [singleBusy, setSingleBusy] = useState(false);

  // Bulk invite form
  const [bulkText, setBulkText] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);

  // Local editable permissions per teacher
  const [permDrafts, setPermDrafts] = useState<Record<string, TeacherPermissions>>({});
  const [branchDrafts, setBranchDrafts] = useState<Record<string, string>>({});
  const [classDrafts, setClassDrafts] = useState<Record<string, string>>({});

  const refreshAll = async () => {
    setError(null);
    try {
      const [allUsers, inviteList] = await Promise.all([
        listAllUserProfilesWithEmail(),
        listTeacherInvites(),
      ]);
      setTeachers(allUsers.filter((u) => u.role === 'teacher'));
      setInvites(inviteList);
    } catch {
      setError('Öğretmen ve davet listesi yüklenemedi. Yetkili Google yönetici hesabınızla giriş yaptığınızdan emin olun.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isFirebaseAdmin) return;
    let active = true;
    Promise.all([listAllUserProfilesWithEmail(), listTeacherInvites()])
      .then(([allUsers, inviteList]) => {
        if (!active) return;
        setTeachers(allUsers.filter((u) => u.role === 'teacher'));
        setInvites(inviteList);
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError('Öğretmen ve davet listesi yüklenemedi.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isFirebaseAdmin]);

  const inviteByEmail = useMemo(() => {
    const map = new Map<string, FirestoreTeacherInvite>();
    invites.forEach((inv) => map.set(inv.email.toLowerCase(), inv));
    return map;
  }, [invites]);

  const pendingTeachers = useMemo(
    () => teachers.filter((t) => (t.approvalStatus ?? 'approved') === 'pending'),
    [teachers]
  );

  if (!isFirebaseAdmin || !adminUid) {
    return (
      <div className="p-6 rounded-2xl bg-amber-50 border border-amber-200 text-sm text-amber-950 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-bold">Yetkili Google Yönetici Oturumu Gerekli</p>
          <p className="text-xs leading-relaxed">
            Öğretmen onaylama, davet ekleme ve yetki düzenleme işlemleri canlı güvenlik kuralları gereği yalnızca doğrulanmış yönetici Google hesabı ile yapılabilir.
          </p>
        </div>
      </div>
    );
  }

  const handleSingleInvite = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!singleName.trim() || !singleEmail.trim() || !singleEmail.includes('@')) {
      setError('Lütfen öğretmen ad soyad ve geçerli e-posta adresini girin.');
      return;
    }
    setSingleBusy(true);
    try {
      await createTeacherInvite(adminUid, {
        fullName: singleName,
        email: singleEmail,
        branch: singleBranch,
        className: singleClass,
        schoolName: singleSchool,
        permissions: singlePerms,
      });
      setSingleName('');
      setSingleEmail('');
      setSingleClass('');
      setSingleSchool('');
      setSuccess('Öğretmen ön-onay daveti başarıyla oluşturuldu.');
      await refreshAll();
    } catch {
      setError('Öğretmen daveti kaydedilemedi.');
    } finally {
      setSingleBusy(false);
    }
  };

  const handleBulkFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const content = await file.text();
      setBulkText(content);
    } catch {
      setError('CSV/metin dosyası okunamadı.');
    }
  };

  const handleBulkSubmit = async () => {
    setError(null);
    setSuccess(null);
    const parsed = parseBulkTeacherLines(bulkText);
    if (parsed.length === 0) {
      setError('Geçerli satır bulunamadı. Biçim: Ad Soyad;ornek@okul.k12.tr;Branş;Sınıf;Okul');
      return;
    }
    setBulkBusy(true);
    try {
      const result = await createBulkTeacherInvites(adminUid, parsed);
      setBulkText('');
      setSuccess(
        `${result.createdCount} öğretmen ön-onay daveti eklendi.${
          result.failedEmails.length > 0 ? ` Eklenemeyen: ${result.failedEmails.join(', ')}` : ''
        }`
      );
      await refreshAll();
    } catch {
      setError('Toplu öğretmen ekleme sırasında hata oluştu.');
    } finally {
      setBulkBusy(false);
    }
  };

  const handleStatusChange = async (teacher: AdminUserListItem, status: TeacherApprovalStatus) => {
    setBusyId(teacher.uid);
    setError(null);
    setSuccess(null);
    try {
      const matchedInvite = teacher.email ? inviteByEmail.get(teacher.email.toLowerCase()) : undefined;
      if (status === 'approved' && matchedInvite && matchedInvite.status === 'pending_signup') {
        await approveTeacherWithInvite(teacher.uid, matchedInvite);
      } else {
        await updateTeacherAdminSettings(teacher.uid, { approvalStatus: status });
      }
      setSuccess(`${teacher.displayName} için durum "${STATUS_META[status].label}" olarak güncellendi.`);
      await refreshAll();
    } catch {
      setError('Öğretmen durumu güncellenemedi.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveTeacherSettings = async (teacher: AdminUserListItem) => {
    setBusyId(teacher.uid);
    setError(null);
    setSuccess(null);
    try {
      const nextPerms = permDrafts[teacher.uid] ?? normalizeTeacherPermissions(teacher.teacherPermissions);
      const nextBranch = branchDrafts[teacher.uid] ?? teacher.branch ?? '';
      const nextClass = classDrafts[teacher.uid] ?? teacher.className ?? '';
      await updateTeacherAdminSettings(teacher.uid, {
        teacherPermissions: nextPerms,
        branch: nextBranch,
        className: nextClass,
      });
      setSuccess(`${teacher.displayName} yetki ve sınıf bilgileri kaydedildi.`);
      await refreshAll();
    } catch {
      setError('Öğretmen yetkileri kaydedilemedi.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteInvite = async (inviteId: string) => {
    setBusyId(inviteId);
    setError(null);
    setSuccess(null);
    try {
      await deleteTeacherInvite(inviteId);
      setSuccess('Ön-onay daveti silindi.');
      await refreshAll();
    } catch {
      setError('Davet silinemedi.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div role="alert" className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div role="status" className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" aria-hidden="true" />
          <span>{success}</span>
        </div>
      )}

      {/* Bilgilendirme */}
      <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 text-xs text-[#0B1F3A] leading-relaxed">
        <strong>Not:</strong> Tarayıcı tabanlı Firebase Auth diğer kullanıcılar için doğrudan şifre üretemediğinden, tek tek veya toplu eklenen öğretmenler <strong>Ön-Onay Davet Listesi</strong>&apos;ne kaydedilir. Öğretmen aynı e-posta ile kayıt olduğunda buradan tek tıkla onaylayıp davet yetkilerini otomatik tanımlayabilirsiniz.
      </div>

      {/* Onay Bekleyen Öğretmenler */}
      <section className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-[#0B1F3A] flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-amber-600" aria-hidden="true" />
            <span>Onay Bekleyen Öğretmen Başvuruları ({pendingTeachers.length})</span>
          </h2>
        </div>

        {loading ? (
          <div className="py-6 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8]" aria-hidden="true" />
            <span>Yükleniyor...</span>
          </div>
        ) : pendingTeachers.length === 0 ? (
          <p className="text-sm text-slate-500">Şu anda onay bekleyen öğretmen başvurusu yok.</p>
        ) : (
          <div className="space-y-3">
            {pendingTeachers.map((t) => {
              const inviteMatch = t.email ? inviteByEmail.get(t.email.toLowerCase()) : undefined;
              return (
                <div
                  key={t.uid}
                  className="p-4 rounded-xl bg-amber-50/50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 text-sm">
                    <p className="font-bold text-[#0B1F3A]">{t.displayName}</p>
                    <p className="text-xs text-slate-600">
                      {t.email || 'E-posta gizli'} {t.branch ? `· ${t.branch}` : ''} {t.schoolName ? `· ${t.schoolName}` : ''}
                    </p>
                    {inviteMatch && (
                      <p className="text-[11px] font-semibold text-emerald-700">
                        Ön-onay davet listesinde eşleşme bulundu! Onaylandığında davet yetkileri uygulanır.
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={busyId === t.uid}
                      onClick={() => void handleStatusChange(t, 'approved')}
                      className="min-h-[38px] px-4 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 disabled:opacity-50"
                    >
                      Onayla
                    </button>
                    <button
                      type="button"
                      disabled={busyId === t.uid}
                      onClick={() => void handleStatusChange(t, 'rejected')}
                      className="min-h-[38px] px-4 py-1.5 rounded-lg border border-red-200 bg-white text-red-700 text-xs font-semibold hover:bg-red-50 disabled:opacity-50"
                    >
                      Reddet
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Tek Tek & Toplu Öğretmen Ekleme */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleSingleInvite}
          className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 space-y-4"
        >
          <h2 className="font-display text-base font-bold text-[#0B1F3A] flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
            <span>Tek Tek Öğretmen Ekle (Ön-Onay)</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={singleName}
              onChange={(e) => setSingleName(e.target.value)}
              placeholder="Ad Soyad"
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#1D4ED8]"
            />
            <input
              type="email"
              required
              value={singleEmail}
              onChange={(e) => setSingleEmail(e.target.value)}
              placeholder="ogretmen@okul.k12.tr"
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#1D4ED8]"
            />
            <input
              type="text"
              value={singleBranch}
              onChange={(e) => setSingleBranch(e.target.value)}
              placeholder="Branş (örn. Matematik)"
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#1D4ED8]"
            />
            <select
              value={singleClass}
              onChange={(e) => setSingleClass(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:border-[#1D4ED8]"
            >
              <option value="">Sınıf / Şube (Opsiyonel)</option>
              {DEFAULT_CLASS_OPTIONS.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </div>
          <input
            type="text"
            value={singleSchool}
            onChange={(e) => setSingleSchool(e.target.value)}
            placeholder="Okul adı (isteğe bağlı)"
            className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#1D4ED8]"
          />

          <div className="space-y-2 pt-1">
            <p className="text-xs font-semibold text-slate-600">Varsayılan Öğretmen Yetkileri</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {TEACHER_PERMISSION_LABELS.map((item) => (
                <label
                  key={item.key}
                  className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={singlePerms[item.key]}
                    onChange={(e) =>
                      setSinglePerms((prev) => ({ ...prev, [item.key]: e.target.checked }))
                    }
                    className="rounded border-slate-300 text-[#1D4ED8]"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={singleBusy}
            className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8] disabled:opacity-50"
          >
            {singleBusy ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <UserPlus className="w-4 h-4" aria-hidden="true" />}
            <span>Öğretmeni Ekle</span>
          </button>
        </form>

        <div className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-[#0B1F3A] flex items-center gap-2">
              <Upload className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
              <span>Toplu Öğretmen Ekle (CSV / Liste)</span>
            </h2>
            <label className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer">
              CSV Yükle
              <input
                type="file"
                accept=".csv,.txt"
                onChange={(e) => void handleBulkFile(e.target.files?.[0])}
                className="sr-only"
              />
            </label>
          </div>
          <p className="text-xs text-slate-500">
            Her satıra bir öğretmen yazın: <code className="font-mono bg-slate-100 px-1 rounded">Ad Soyad;eposta;Branş;Sınıf;Okul</code>
          </p>
          <textarea
            rows={6}
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            placeholder={'Mehmet Kaya;mehmet@okul.k12.tr;Matematik;7-A;Atatürk Ortaokulu\nZeynep Demir;zeynep@okul.k12.tr;Türkçe;7-B;Atatürk Ortaokulu'}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-mono text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
          />
          <button
            type="button"
            disabled={bulkBusy || !bulkText.trim()}
            onClick={() => void handleBulkSubmit()}
            className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#0B1F3A] disabled:opacity-50"
          >
            {bulkBusy ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <Upload className="w-4 h-4" aria-hidden="true" />}
            <span>Toplu Listeyi Kaydet</span>
          </button>
        </div>
      </div>

      {/* Kayıtlı Öğretmenler ve Yetkileri */}
      <section className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-[#0B1F3A] flex items-center gap-2">
          <Users className="w-5 h-5 text-[#1D4ED8]" aria-hidden="true" />
          <span>Kayıtlı Öğretmenler ve Yetki Yönetimi ({teachers.length})</span>
        </h2>

        {teachers.length === 0 ? (
          <p className="text-sm text-slate-500">Henüz kayıtlı öğretmen bulunmuyor.</p>
        ) : (
          <div className="space-y-4">
            {teachers.map((teacher) => {
              const status: TeacherApprovalStatus = teacher.approvalStatus ?? 'approved';
              const perms = permDrafts[teacher.uid] ?? normalizeTeacherPermissions(teacher.teacherPermissions);
              const branchVal = branchDrafts[teacher.uid] ?? teacher.branch ?? '';
              const classVal = classDrafts[teacher.uid] ?? teacher.className ?? '';

              return (
                <article
                  key={teacher.uid}
                  className="p-4 sm:p-5 rounded-xl bg-[#F8FAFD] border border-slate-200 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-sm text-[#0B1F3A]">{teacher.displayName}</h3>
                        <span className={`text-[11px] font-bold px-2 py-0.5 rounded border ${STATUS_META[status].className}`}>
                          {STATUS_META[status].label}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {teacher.email || 'E-posta yok'} · {teacher.authProvider === 'password' ? 'E-posta/Şifre' : 'Google'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {status !== 'approved' && (
                        <button
                          type="button"
                          disabled={busyId === teacher.uid}
                          onClick={() => void handleStatusChange(teacher, 'approved')}
                          className="min-h-[34px] px-3 py-1 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 disabled:opacity-50"
                        >
                          Onayla
                        </button>
                      )}
                      {status === 'approved' && (
                        <button
                          type="button"
                          disabled={busyId === teacher.uid}
                          onClick={() => void handleStatusChange(teacher, 'suspended')}
                          className="min-h-[34px] px-3 py-1 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 text-xs font-semibold hover:bg-amber-100 disabled:opacity-50"
                        >
                          Askıya Al
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">Branş</label>
                      <input
                        type="text"
                        value={branchVal}
                        onChange={(e) => setBranchDrafts((prev) => ({ ...prev, [teacher.uid]: e.target.value }))}
                        className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                        placeholder="Branş"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">Sorumlu Sınıf</label>
                      <select
                        value={classVal}
                        onChange={(e) => setClassDrafts((prev) => ({ ...prev, [teacher.uid]: e.target.value }))}
                        className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                      >
                        <option value="">Atanmadı</option>
                        {DEFAULT_CLASS_OPTIONS.map((cls) => (
                          <option key={cls} value={cls}>
                            {cls}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold text-slate-500">Modül Yetkileri</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {TEACHER_PERMISSION_LABELS.map((item) => (
                        <label
                          key={item.key}
                          className="flex items-start gap-2 text-xs text-slate-700 bg-white border border-slate-200 rounded-lg p-2.5 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={perms[item.key]}
                            onChange={(e) =>
                              setPermDrafts((prev) => ({
                                ...prev,
                                [teacher.uid]: { ...perms, [item.key]: e.target.checked },
                              }))
                            }
                            className="mt-0.5 rounded border-slate-300 text-[#1D4ED8]"
                          />
                          <span>
                            <span className="font-semibold block text-[#0B1F3A]">{item.label}</span>
                            <span className="text-[11px] text-slate-500">{item.description}</span>
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={busyId === teacher.uid}
                      onClick={() => void handleSaveTeacherSettings(teacher)}
                      className="min-h-[38px] px-4 py-1.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#1D4ED8] disabled:opacity-50"
                    >
                      Yetki ve Sınıfı Kaydet
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Ön-Onay Davet Listesi */}
      <section className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-[#0B1F3A]">
          Ön-Onay Davet Listesi ({invites.length})
        </h2>
        {invites.length === 0 ? (
          <p className="text-sm text-slate-500">Henüz ön-onay daveti eklenmemiş.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-semibold">Ad Soyad</th>
                  <th className="py-2 pr-3 font-semibold">E-posta</th>
                  <th className="py-2 pr-3 font-semibold">Branş / Sınıf</th>
                  <th className="py-2 pr-3 font-semibold">Durum</th>
                  <th className="py-2 text-right font-semibold">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invites.map((inv) => (
                  <tr key={inv.id}>
                    <td className="py-2.5 pr-3 font-semibold text-[#0B1F3A]">{inv.fullName}</td>
                    <td className="py-2.5 pr-3 text-slate-600">{inv.email}</td>
                    <td className="py-2.5 pr-3 text-slate-600">
                      {[inv.branch, inv.className].filter(Boolean).join(' · ') || '—'}
                    </td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`px-2 py-0.5 rounded font-semibold ${
                          inv.status === 'claimed'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-blue-50 text-[#1D4ED8]'
                        }`}
                      >
                        {inv.status === 'claimed' ? 'Kullanıldı' : 'Kayıt Bekliyor'}
                      </span>
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        disabled={busyId === inv.id}
                        onClick={() => void handleDeleteInvite(inv.id)}
                        className="inline-flex items-center gap-1 text-red-700 hover:underline disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Sil</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
