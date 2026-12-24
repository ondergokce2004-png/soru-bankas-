'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Loader2,
  Printer,
  ShieldAlert,
  Users,
} from 'lucide-react';
import {
  listAllUserProfilesWithEmail,
  updateStudentAdminSettings,
  type AdminUserListItem,
} from '@/lib/firebase/firestore-service';
import {
  DEFAULT_CLASS_OPTIONS,
  normalizeStudentPermissions,
  STUDENT_PERMISSION_LABELS,
  type StudentPermissions,
} from '@/lib/data/next-gen';

interface StudentClassManagementTabProps {
  isFirebaseAdmin: boolean;
}

function toDateInputValue(ts?: { toDate?: () => Date } | null): string {
  if (!ts?.toDate) return '';
  const d = ts.toDate();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function csvCell(value: unknown): string {
  const s = String(value ?? '').replace(/"/g, '""');
  return `"${s}"`;
}

export default function StudentClassManagementTab({ isFirebaseAdmin }: StudentClassManagementTabProps) {
  const [users, setUsers] = useState<AdminUserListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [viewMode, setViewMode] = useState<'class' | 'individual'>('class');
  const [roleFilter, setRoleFilter] = useState<'all' | 'student' | 'teacher'>('all');
  const [classFilter, setClassFilter] = useState<string>('all');

  const [classDrafts, setClassDrafts] = useState<Record<string, string>>({});
  const [permDrafts, setPermDrafts] = useState<Record<string, StudentPermissions>>({});
  const [startDrafts, setStartDrafts] = useState<Record<string, string>>({});
  const [endDrafts, setEndDrafts] = useState<Record<string, string>>({});
  const [reasonDrafts, setReasonDrafts] = useState<Record<string, string>>({});
  const [blockAllDrafts, setBlockAllDrafts] = useState<Record<string, boolean>>({});

  const refreshUsers = async () => {
    setError(null);
    try {
      const list = await listAllUserProfilesWithEmail();
      setUsers(list);
    } catch {
      setError('Kullanıcı listesi yüklenemedi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isFirebaseAdmin) return;
    let active = true;
    listAllUserProfilesWithEmail()
      .then((list) => {
        if (!active) return;
        setUsers(list);
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError('Kullanıcı listesi yüklenemedi.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isFirebaseAdmin]);

  const classOptions = useMemo(() => {
    const set = new Set<string>(DEFAULT_CLASS_OPTIONS);
    users.forEach((u) => {
      if (u.className && u.className.trim()) set.add(u.className.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'tr'));
  }, [users]);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (classFilter === 'unassigned') {
        if (u.className && u.className.trim()) return false;
      } else if (classFilter !== 'all') {
        if ((u.className ?? '') !== classFilter) return false;
      }
      return true;
    });
  }, [users, roleFilter, classFilter]);

  const groupedByClass = useMemo(() => {
    const groups = new Map<string, AdminUserListItem[]>();
    filteredUsers.forEach((u) => {
      const key = u.className?.trim() || 'Sınıf Atanmamış';
      const arr = groups.get(key) ?? [];
      arr.push(u);
      groups.set(key, arr);
    });
    return Array.from(groups.entries()).sort((a, b) => a[0].localeCompare(b[0], 'tr'));
  }, [filteredUsers]);

  if (!isFirebaseAdmin) {
    return (
      <div className="p-6 rounded-2xl bg-amber-50 border border-amber-200 text-sm text-amber-950 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-bold">Yetkili Google Yönetici Oturumu Gerekli</p>
          <p className="text-xs leading-relaxed">
            Sınıf listeleri, öğrenci modül yetkileri ve tarih aralıklı kısıtlamalar için doğrulanmış yönetici Google hesabıyla oturum açmanız gerekir.
          </p>
        </div>
      </div>
    );
  }

  const exportCsv = () => {
    const header = ['Ad Soyad', 'E-posta', 'Rol', 'Sınıf', 'Branş / Okul', 'Kullanım Kodu'];
    const rows = filteredUsers.map((u) => [
      csvCell(u.displayName),
      csvCell(u.email ?? ''),
      csvCell(u.role === 'teacher' ? 'Öğretmen' : 'Öğrenci'),
      csvCell(u.className ?? 'Sınıf Atanmamış'),
      csvCell(u.role === 'teacher' ? (u.branch ?? u.schoolName ?? '') : (u.schoolName ?? '')),
      csvCell(u.activeAccessCode ?? ''),
    ]);
    const csvContent = '\uFEFF' + [header.map(csvCell).join(';'), ...rows.map((r) => r.join(';'))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sinif-listesi-${classFilter === 'all' ? 'tum' : classFilter}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleSaveStudent = async (student: AdminUserListItem) => {
    setBusyUid(student.uid);
    setError(null);
    setSuccess(null);
    try {
      const nextClass = classDrafts[student.uid] ?? student.className ?? '';
      const nextPerms = permDrafts[student.uid] ?? normalizeStudentPermissions(student.studentPermissions);
      const startStr = startDrafts[student.uid] ?? toDateInputValue(student.restrictionStart);
      const endStr = endDrafts[student.uid] ?? toDateInputValue(student.restrictionEnd);
      const reasonStr = reasonDrafts[student.uid] ?? student.restrictionReason ?? '';
      const blockAll = blockAllDrafts[student.uid] ?? Boolean(student.blockAllDuringRestriction);

      const restrictionStart = startStr ? new Date(`${startStr}T00:00:00`) : null;
      const restrictionEnd = endStr ? new Date(`${endStr}T23:59:59`) : null;

      await updateStudentAdminSettings(student.uid, {
        className: nextClass,
        studentPermissions: nextPerms,
        restrictionStart,
        restrictionEnd,
        restrictionReason: reasonStr,
        blockAllDuringRestriction: blockAll,
      });
      setSuccess(`${student.displayName} için sınıf, yetki ve kısıtlama ayarları kaydedildi.`);
      await refreshUsers();
    } catch {
      setError('Öğrenci ayarları kaydedilemedi.');
    } finally {
      setBusyUid(null);
    }
  };

  const handleClearRestriction = async (student: AdminUserListItem) => {
    setBusyUid(student.uid);
    setError(null);
    setSuccess(null);
    try {
      await updateStudentAdminSettings(student.uid, {
        restrictionStart: null,
        restrictionEnd: null,
        restrictionReason: '',
        blockAllDuringRestriction: false,
      });
      setStartDrafts((prev) => ({ ...prev, [student.uid]: '' }));
      setEndDrafts((prev) => ({ ...prev, [student.uid]: '' }));
      setReasonDrafts((prev) => ({ ...prev, [student.uid]: '' }));
      setBlockAllDrafts((prev) => ({ ...prev, [student.uid]: false }));
      setSuccess(`${student.displayName} için tarih aralıklı kısıtlama kaldırıldı.`);
      await refreshUsers();
    } catch {
      setError('Kısıtlama kaldırılamadı.');
    } finally {
      setBusyUid(null);
    }
  };

  const renderStudentControls = (student: AdminUserListItem) => {
    const classVal = classDrafts[student.uid] ?? student.className ?? '';
    const perms = permDrafts[student.uid] ?? normalizeStudentPermissions(student.studentPermissions);
    const startVal = startDrafts[student.uid] ?? toDateInputValue(student.restrictionStart);
    const endVal = endDrafts[student.uid] ?? toDateInputValue(student.restrictionEnd);
    const reasonVal = reasonDrafts[student.uid] ?? student.restrictionReason ?? '';
    const blockAll = blockAllDrafts[student.uid] ?? Boolean(student.blockAllDuringRestriction);

    return (
      <div className="space-y-4 pt-3 border-t border-slate-200/80 print:hidden">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Sınıf</label>
            <select
              value={classVal}
              onChange={(e) => setClassDrafts((prev) => ({ ...prev, [student.uid]: e.target.value }))}
              className="w-full min-h-[38px] px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
            >
              <option value="">Atanmadı</option>
              {classOptions.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Kısıtlama Başlangıç</label>
            <input
              type="date"
              value={startVal}
              onChange={(e) => setStartDrafts((prev) => ({ ...prev, [student.uid]: e.target.value }))}
              className="w-full min-h-[38px] px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Kısıtlama Bitiş</label>
            <input
              type="date"
              value={endVal}
              onChange={(e) => setEndDrafts((prev) => ({ ...prev, [student.uid]: e.target.value }))}
              className="w-full min-h-[38px] px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Kısıtlama Gerekçesi</label>
            <input
              type="text"
              value={reasonVal}
              onChange={(e) => setReasonDrafts((prev) => ({ ...prev, [student.uid]: e.target.value }))}
              placeholder="Örn. Hafta içi çalışma kısıtı"
              className="w-full min-h-[38px] px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
            />
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-red-800 bg-red-50/70 border border-red-200 rounded-lg px-3 py-2 cursor-pointer">
          <input
            type="checkbox"
            checked={blockAll}
            onChange={(e) => setBlockAllDrafts((prev) => ({ ...prev, [student.uid]: e.target.checked }))}
            className="rounded border-red-300 text-red-700"
          />
          <span>Bu tarih aralığında öğrencinin tüm panele girişini engelle</span>
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {STUDENT_PERMISSION_LABELS.map((item) => (
            <label
              key={item.key}
              className="flex items-start gap-2 text-xs bg-white border border-slate-200 rounded-lg p-2.5 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={perms[item.key]}
                onChange={(e) =>
                  setPermDrafts((prev) => ({
                    ...prev,
                    [student.uid]: { ...perms, [item.key]: e.target.checked },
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

        <div className="flex flex-wrap items-center justify-end gap-2">
          {(startVal || endVal || blockAll) && (
            <button
              type="button"
              disabled={busyUid === student.uid}
              onClick={() => void handleClearRestriction(student)}
              className="min-h-[36px] px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Kısıtlamayı Temizle
            </button>
          )}
          <button
            type="button"
            disabled={busyUid === student.uid}
            onClick={() => void handleSaveStudent(student)}
            className="min-h-[36px] px-4 py-1.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#1D4ED8] disabled:opacity-50"
          >
            Ayarları Kaydet
          </button>
        </div>
      </div>
    );
  };

  const renderUserCard = (u: AdminUserListItem) => (
    <article key={u.uid} className="p-4 rounded-xl bg-[#F8FAFD] border border-slate-200 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-bold text-sm text-[#0B1F3A]">{u.displayName}</p>
            <span
              className={`text-[11px] font-semibold px-2 py-0.5 rounded ${
                u.role === 'teacher' ? 'bg-indigo-50 text-indigo-800' : 'bg-blue-50 text-[#1D4ED8]'
              }`}
            >
              {u.role === 'teacher' ? 'Öğretmen' : 'Öğrenci'}
            </span>
            {u.className && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-200 text-[#0B1F3A]">
                {u.className}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {u.email || 'E-posta yok'}
            {u.branch ? ` · ${u.branch}` : ''}
            {u.schoolName ? ` · ${u.schoolName}` : ''}
            {u.role === 'student' && u.activeAccessCode ? ` · Kod: ${u.activeAccessCode}` : ''}
          </p>
        </div>
      </div>
      {u.role === 'student' && renderStudentControls(u)}
    </article>
  );

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 space-y-4 print:border-0 print:p-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden">
          <h2 className="font-display text-lg font-bold text-[#0B1F3A] flex items-center gap-2">
            <Users className="w-5 h-5 text-[#1D4ED8]" aria-hidden="true" />
            <span>Sınıf Listeleri ve Öğrenci Yetkileri ({filteredUsers.length})</span>
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0B1F3A] hover:border-[#1D4ED8]"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>CSV İndir</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#1D4ED8]"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Yazdır</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 print:hidden">
          <select
            value={viewMode}
            onChange={(e) => setViewMode(e.target.value as 'class' | 'individual')}
            className="min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
          >
            <option value="class">Sınıf Sınıf Görünüm</option>
            <option value="individual">Tek Tek Liste Görünümü</option>
          </select>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as 'all' | 'student' | 'teacher')}
            className="min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
          >
            <option value="all">Tüm Kullanıcılar</option>
            <option value="student">Yalnızca Öğrenciler</option>
            <option value="teacher">Yalnızca Öğretmenler</option>
          </select>
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
          >
            <option value="all">Tüm Sınıflar</option>
            <option value="unassigned">Sınıf Atanmamış</option>
            {classOptions.map((cls) => (
              <option key={cls} value={cls}>
                {cls}
              </option>
            ))}
          </select>
        </div>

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

        {loading ? (
          <div className="py-10 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin text-[#1D4ED8]" aria-hidden="true" />
            <span>Kullanıcılar yükleniyor...</span>
          </div>
        ) : filteredUsers.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">Seçilen filtrelere uygun kullanıcı bulunamadı.</p>
        ) : viewMode === 'class' ? (
          <div className="space-y-6">
            {groupedByClass.map(([classLabel, members]) => (
              <div key={classLabel} className="space-y-3">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <h3 className="font-display text-base font-bold text-[#0B1F3A]">{classLabel}</h3>
                  <span className="font-mono text-xs text-slate-500">{members.length} kişi</span>
                </div>
                <div className="space-y-3">{members.map(renderUserCard)}</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-3">{filteredUsers.map(renderUserCard)}</div>
        )}
      </section>
    </div>
  );
}
