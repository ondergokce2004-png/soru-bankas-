'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  GripVertical,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  createStudyGroup,
  deleteStudyGroup,
  listStudentDirectoryForStaff,
  listStudyGroups,
  updateStudyGroup,
  type FirestoreStudentDirectoryEntry,
  type FirestoreStudyGroup,
} from '@/lib/firebase/firestore-service';
import { DEFAULT_CLASS_OPTIONS } from '@/lib/data/next-gen';
import { LIMITS } from '@/lib/firebase/schema-constants';

interface StudyGroupsTabProps {
  firebaseUser: User | null;
  isFirebaseAdmin: boolean;
}

export default function StudyGroupsTab({ firebaseUser, isFirebaseAdmin }: StudyGroupsTabProps) {
  const [groups, setGroups] = useState<FirestoreStudyGroup[]>([]);
  const [students, setStudents] = useState<FirestoreStudentDirectoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Form state
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [className, setClassName] = useState('');
  const [memberUids, setMemberUids] = useState<string[]>([]);

  // Search / filter
  const [leftSearch, setLeftSearch] = useState('');
  const [rightSearch, setRightSearch] = useState('');
  const [rightClassFilter, setRightClassFilter] = useState('');

  // Drag-and-drop visual states
  const [draggingUid, setDraggingUid] = useState<string | null>(null);
  const [dragOrigin, setDragOrigin] = useState<'in' | 'out' | null>(null);
  const [overZone, setOverZone] = useState<'in' | 'out' | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setError(null);
    try {
      const [groupList, studentList] = await Promise.all([
        listStudyGroups(),
        listStudentDirectoryForStaff(isFirebaseAdmin),
      ]);
      setGroups(groupList);
      setStudents(studentList);
    } catch {
      setError('Çalışma grupları veya öğrenci listesi yüklenirken bir hata oluştu.');
    } finally {
      setLoading(false);
    }
  }, [isFirebaseAdmin]);

  useEffect(() => {
    let active = true;
    Promise.all([
      listStudyGroups(),
      listStudentDirectoryForStaff(isFirebaseAdmin),
    ])
      .then(([groupList, studentList]) => {
        if (!active) return;
        setGroups(groupList);
        setStudents(studentList);
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError('Çalışma grupları veya öğrenci listesi yüklenirken bir hata oluştu.');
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
    students.forEach((s) => {
      if (s.className) set.add(s.className);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'tr'));
  }, [students]);

  const studentGroupNamesMap = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const g of groups) {
      for (const uid of g.memberUids ?? []) {
        const list = map.get(uid) ?? [];
        list.push(g.name);
        map.set(uid, list);
      }
    }
    return map;
  }, [groups]);

  const memberSet = useMemo(() => new Set(memberUids), [memberUids]);

  const inGroupStudents = useMemo(() => {
    const q = leftSearch.trim().toLocaleLowerCase('tr');
    return students
      .filter((s) => memberSet.has(s.uid))
      .filter(
        (s) =>
          !q ||
          s.displayName.toLocaleLowerCase('tr').includes(q) ||
          (s.className ?? '').toLocaleLowerCase('tr').includes(q)
      );
  }, [students, memberSet, leftSearch]);

  const availableStudents = useMemo(() => {
    const q = rightSearch.trim().toLocaleLowerCase('tr');
    return students
      .filter((s) => !memberSet.has(s.uid))
      .filter((s) => !rightClassFilter || s.className === rightClassFilter)
      .filter(
        (s) =>
          !q ||
          s.displayName.toLocaleLowerCase('tr').includes(q) ||
          (s.className ?? '').toLocaleLowerCase('tr').includes(q)
      );
  }, [students, memberSet, rightSearch, rightClassFilter]);

  const addMember = (uid: string) => {
    setMemberUids((prev) => (prev.includes(uid) ? prev : [...prev, uid]));
  };

  const removeMember = (uid: string) => {
    setMemberUids((prev) => prev.filter((id) => id !== uid));
  };

  const addAllFilteredAvailable = () => {
    const toAdd = availableStudents.map((s) => s.uid);
    if (toAdd.length === 0) return;
    setMemberUids((prev) => Array.from(new Set([...prev, ...toAdd])));
  };

  const resetForm = () => {
    setEditingGroupId(null);
    setName('');
    setDescription('');
    setClassName('');
    setMemberUids([]);
    setLeftSearch('');
    setRightSearch('');
    setRightClassFilter('');
  };

  const handleEditGroup = (group: FirestoreStudyGroup) => {
    setNotice(null);
    setError(null);
    setEditingGroupId(group.id);
    setName(group.name);
    setDescription(group.description ?? '');
    setClassName(group.className ?? '');
    setMemberUids(Array.isArray(group.memberUids) ? [...group.memberUids] : []);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!firebaseUser || busy) return;
    setError(null);
    setNotice(null);

    if (name.trim().length < LIMITS.STUDY_GROUP_NAME_MIN) {
      setError(`Grup adı en az ${LIMITS.STUDY_GROUP_NAME_MIN} karakter olmalıdır.`);
      return;
    }

    setBusy(true);
    try {
      if (editingGroupId) {
        await updateStudyGroup(editingGroupId, {
          name: name.trim(),
          description: description.trim(),
          className: className.trim() || undefined,
          memberUids,
        });
        setNotice(`"${name.trim()}" çalışma grubu güncellendi.`);
      } else {
        await createStudyGroup(firebaseUser, {
          name: name.trim(),
          description: description.trim(),
          className: className.trim() || undefined,
          memberUids,
        });
        setNotice(`"${name.trim()}" çalışma grubu oluşturuldu.`);
      }
      resetForm();
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Grup kaydedilemedi.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (group: FirestoreStudyGroup) => {
    setBusy(true);
    setError(null);
    try {
      await deleteStudyGroup(group.id);
      if (editingGroupId === group.id) resetForm();
      setConfirmDeleteId(null);
      setNotice(`"${group.name}" grubu silindi.`);
      await loadData();
    } catch {
      setError('Grup silinemedi. Yalnızca kendi oluşturduğunuz grupları silebilirsiniz.');
    } finally {
      setBusy(false);
    }
  };

  const handleDragStart = (uid: string, origin: 'in' | 'out', e: React.DragEvent) => {
    setDraggingUid(uid);
    setDragOrigin(origin);
    e.dataTransfer.setData('text/plain', uid);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDrop = (zone: 'in' | 'out', e: React.DragEvent) => {
    e.preventDefault();
    const uid = e.dataTransfer.getData('text/plain') || draggingUid;
    setOverZone(null);
    setDraggingUid(null);
    setDragOrigin(null);
    if (!uid) return;
    if (zone === 'in') addMember(uid);
    else removeMember(uid);
  };

  const canModifyGroup = (g: FirestoreStudyGroup) =>
    isFirebaseAdmin || (firebaseUser && g.createdBy === firebaseUser.uid);

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl bg-white border border-slate-200/90 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-[#EFF4FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" aria-hidden={true} />
          </span>
          <div>
            <h2 className="font-display text-lg font-bold text-[#0B1F3A]">Çalışma Grupları</h2>
            <p className="text-sm text-slate-500">
              Öğrencileri sürükle-bırak veya ekle/çıkar düğmeleriyle yönetin. Bir öğrenci birden fazla grupta yer alabilir.
            </p>
          </div>
        </div>
        <span className="font-mono text-xs font-semibold text-slate-500">
          {groups.length} Grup · {students.length} Öğrenci
        </span>
      </div>

      {error && (
        <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden={true} />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div role="status" className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden={true} />
            {notice}
          </span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Kapat">
            <X className="w-4 h-4" aria-hidden={true} />
          </button>
        </div>
      )}

      {/* Grup Oluşturma / Düzenleme Formu */}
      <form onSubmit={handleSave} className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-5">
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <h3 className="font-display text-base font-bold text-[#0B1F3A]">
            {editingGroupId ? 'Çalışma Grubunu Düzenle' : 'Yeni Çalışma Grubu Oluştur'}
          </h3>
          {editingGroupId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-semibold text-slate-600 hover:text-[#0B1F3A]"
            >
              Yeni Grup Moduna Geç
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="sg-name" className="block text-xs font-semibold text-slate-600 mb-1">
              Grup Adı *
            </label>
            <input
              id="sg-name"
              type="text"
              maxLength={LIMITS.STUDY_GROUP_NAME_MAX}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Örn: LGS Matematik Destek"
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
              required
            />
          </div>
          <div>
            <label htmlFor="sg-class" className="block text-xs font-semibold text-slate-600 mb-1">
              İlgili Sınıf (İsteğe Bağlı)
            </label>
            <select
              id="sg-class"
              value={className}
              onChange={(e) => {
                setClassName(e.target.value);
                if (e.target.value && !rightClassFilter) {
                  setRightClassFilter(e.target.value);
                }
              }}
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
            >
              <option value="">Karma / Tüm Sınıflar</option>
              {classOptions.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="sg-desc" className="block text-xs font-semibold text-slate-600 mb-1">
              Grup Açıklaması
            </label>
            <input
              id="sg-desc"
              type="text"
              maxLength={LIMITS.STUDY_GROUP_DESC_MAX}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Haftalık soru çözümü ve tekrar grubu"
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>
        </div>

        {/* İki Bölümlü Sürükle-Bırak Öğrenci Yönetimi */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
          {/* Sol: Grupta Bulunan Öğrenciler */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              if (dragOrigin === 'out') setOverZone('in');
            }}
            onDragLeave={() => setOverZone((prev) => (prev === 'in' ? null : prev))}
            onDrop={(e) => handleDrop('in', e)}
            className={`rounded-2xl border-2 p-4 space-y-3 transition-colors min-h-[280px] flex flex-col ${
              overZone === 'in'
                ? 'border-[#1D4ED8] bg-[#EFF4FF]/70 border-dashed'
                : 'border-slate-200 bg-[#F8FAFD]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="font-display text-sm font-bold text-[#0B1F3A]">
                  Grupta Bulunan Öğrenciler
                </p>
                <p className="text-[11px] text-slate-500">
                  Öğrencileri buraya sürükleyerek ekleyin ({memberUids.length} seçili)
                </p>
              </div>
              {memberUids.length > 0 && (
                <button
                  type="button"
                  onClick={() => setMemberUids([])}
                  className="text-[11px] font-semibold text-red-700 hover:underline shrink-0"
                >
                  Tümünü Çıkar
                </button>
              )}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden={true} />
              <input
                type="text"
                value={leftSearch}
                onChange={(e) => setLeftSearch(e.target.value)}
                placeholder="Grup içinde ara..."
                className="w-full min-h-[36px] pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-[#0B1F3A]"
              />
            </div>

            <div className="flex-1 space-y-2 max-h-[320px] overflow-y-auto pr-1">
              {inGroupStudents.length === 0 ? (
                <div className="h-full min-h-[160px] rounded-xl border border-dashed border-slate-300 bg-white/60 flex items-center justify-center p-4 text-center text-xs text-slate-500">
                  {memberUids.length === 0
                    ? 'Sağ taraftaki öğrencilerden sürükleyip buraya bırakın veya "Ekle" düğmesini kullanın.'
                    : 'Aramanıza uygun grup üyesi bulunamadı.'}
                </div>
              ) : (
                inGroupStudents.map((s) => (
                  <div
                    key={s.uid}
                    draggable
                    onDragStart={(e) => handleDragStart(s.uid, 'in', e)}
                    onDragEnd={() => {
                      setDraggingUid(null);
                      setDragOrigin(null);
                      setOverZone(null);
                    }}
                    className={`p-2.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-2 cursor-grab active:cursor-grabbing ${
                      draggingUid === s.uid ? 'opacity-50' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <GripVertical className="w-4 h-4 text-slate-400 shrink-0" aria-hidden={true} />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#0B1F3A] truncate">{s.displayName}</p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {s.className || 'Sınıf belirtilmemiş'}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeMember(s.uid)}
                      aria-label={`${s.displayName} öğrencisini çıkar`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 shrink-0"
                    >
                      <span>Çıkar</span>
                      <ArrowRight className="w-3 h-3" aria-hidden={true} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Sağ: Gruba Eklenebilecek Öğrenciler */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              if (dragOrigin === 'in') setOverZone('out');
            }}
            onDragLeave={() => setOverZone((prev) => (prev === 'out' ? null : prev))}
            onDrop={(e) => handleDrop('out', e)}
            className={`rounded-2xl border-2 p-4 space-y-3 transition-colors min-h-[280px] flex flex-col ${
              overZone === 'out'
                ? 'border-amber-500 bg-amber-50/60 border-dashed'
                : 'border-slate-200 bg-white'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="font-display text-sm font-bold text-[#0B1F3A]">
                  Gruba Eklenebilecek Öğrenciler
                </p>
                <p className="text-[11px] text-slate-500">
                  Sürükleyerek sol bölüme bırakın ({availableStudents.length} öğrenci)
                </p>
              </div>
              {availableStudents.length > 0 && (
                <button
                  type="button"
                  onClick={addAllFilteredAvailable}
                  className="text-[11px] font-semibold text-[#1D4ED8] hover:underline shrink-0"
                >
                  Tümünü Ekle
                </button>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden={true} />
                <input
                  type="text"
                  value={rightSearch}
                  onChange={(e) => setRightSearch(e.target.value)}
                  placeholder="Öğrenci adı ara..."
                  className="w-full min-h-[36px] pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-[#0B1F3A]"
                />
              </div>
              <select
                value={rightClassFilter}
                onChange={(e) => setRightClassFilter(e.target.value)}
                aria-label="Sınıf filtresi"
                className="min-h-[36px] px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-[#0B1F3A]"
              >
                <option value="">Tüm Sınıflar</option>
                {classOptions.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="flex-1 space-y-2 max-h-[320px] overflow-y-auto pr-1">
              {loading ? (
                <div className="h-full min-h-[160px] flex items-center justify-center gap-2 text-xs text-slate-500">
                  <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8]" aria-hidden={true} />
                  <span>Öğrenciler yükleniyor...</span>
                </div>
              ) : availableStudents.length === 0 ? (
                <div className="h-full min-h-[160px] rounded-xl border border-dashed border-slate-200 bg-slate-50 flex items-center justify-center p-4 text-center text-xs text-slate-500">
                  {students.length === 0
                    ? 'Henüz kayıtlı öğrenci bulunmuyor. Öğrenciler panellerine giriş yaptıkça otomatik listelenir.'
                    : 'Filtreye uygun eklenebilecek öğrenci kalmadı.'}
                </div>
              ) : (
                availableStudents.map((s) => {
                  const otherGroups = (studentGroupNamesMap.get(s.uid) ?? []).filter(
                    (gn) => gn !== groups.find((g) => g.id === editingGroupId)?.name
                  );
                  return (
                    <div
                      key={s.uid}
                      draggable
                      onDragStart={(e) => handleDragStart(s.uid, 'out', e)}
                      onDragEnd={() => {
                        setDraggingUid(null);
                        setDragOrigin(null);
                        setOverZone(null);
                      }}
                      className={`p-2.5 rounded-xl bg-[#F8FAFD] border border-slate-200 flex items-center justify-between gap-2 cursor-grab active:cursor-grabbing ${
                        draggingUid === s.uid ? 'opacity-50' : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => addMember(s.uid)}
                        aria-label={`${s.displayName} öğrencisini ekle`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-[#1D4ED8] bg-[#EFF4FF] border border-[#BFDBFE] hover:bg-blue-100 shrink-0"
                      >
                        <ArrowLeft className="w-3 h-3" aria-hidden={true} />
                        <span>Ekle</span>
                      </button>
                      <div className="flex items-center gap-2 min-w-0 flex-1 justify-end text-right">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#0B1F3A] truncate">{s.displayName}</p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {s.className || 'Sınıf belirtilmemiş'}
                            {otherGroups.length > 0 && ` · ${otherGroups.join(', ')}`}
                          </p>
                        </div>
                        <GripVertical className="w-4 h-4 text-slate-400 shrink-0" aria-hidden={true} />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={busy || !firebaseUser}
            className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8] disabled:opacity-60"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden={true} /> : <Plus className="w-4 h-4" aria-hidden={true} />}
            <span>{editingGroupId ? 'Grubu Güncelle' : 'Grubu Oluştur'}</span>
          </button>
          {editingGroupId && (
            <button
              type="button"
              onClick={resetForm}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Vazgeç
            </button>
          )}
        </div>
      </form>

      {/* Mevcut Çalışma Grupları */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-4">
        <h3 className="font-display text-base font-bold text-[#0B1F3A]">Mevcut Çalışma Grupları</h3>
        {loading ? (
          <div className="py-8 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8]" aria-hidden={true} />
            <span>Gruplar yükleniyor...</span>
          </div>
        ) : groups.length === 0 ? (
          <div className="p-8 rounded-xl border border-dashed border-slate-200 text-center text-sm text-slate-500">
            Henüz oluşturulmuş bir çalışma grubu bulunmuyor.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {groups.map((g) => {
              const editable = canModifyGroup(g);
              const memberNames = (g.memberUids ?? [])
                .map((uid) => students.find((s) => s.uid === uid)?.displayName)
                .filter(Boolean) as string[];
              return (
                <div
                  key={g.id}
                  className="p-5 rounded-2xl bg-[#F8FAFD] border border-slate-200 flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-display text-base font-bold text-[#0B1F3A]">{g.name}</h4>
                        {g.className && (
                          <span className="px-2 py-0.5 rounded bg-blue-50 border border-blue-200 text-[11px] font-semibold text-[#1D4ED8]">
                            {g.className}
                          </span>
                        )}
                      </div>
                      {g.description && (
                        <p className="mt-1 text-xs text-slate-600">{g.description}</p>
                      )}
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 font-mono text-xs font-bold text-[#0B1F3A] shrink-0">
                      {g.memberUids?.length ?? 0} öğrenci
                    </span>
                  </div>

                  {memberNames.length > 0 && (
                    <p className="text-xs text-slate-500 line-clamp-2">
                      Üyeler: {memberNames.slice(0, 8).join(', ')}
                      {memberNames.length > 8 ? ` ve ${memberNames.length - 8} kişi daha` : ''}
                    </p>
                  )}

                  {editable && (
                    <div className="mt-auto pt-3 border-t border-slate-200/80 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => handleEditGroup(g)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-[#0B1F3A] hover:border-[#1D4ED8]"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden={true} />
                        <span>Düzenle / Öğrenci Yönet</span>
                      </button>
                      {confirmDeleteId === g.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleDelete(g)}
                            className="px-3 py-1.5 rounded-lg bg-red-700 text-white text-xs font-semibold"
                          >
                            Sil
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 text-xs text-slate-600"
                          >
                            İptal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(g.id)}
                          aria-label="Grubu sil"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden={true} />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
