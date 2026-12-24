'use client';

import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Download,
  FileSpreadsheet,
  GraduationCap,
  Layers,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  batchImportCurriculumToFirestore,
  createCurriculumUnitInFirestore,
  createCustomOutcomeInFirestore,
  createCustomTopicInFirestore,
  deleteCurriculumUnitFromFirestore,
  deleteCustomOutcomeFromFirestore,
  deleteCustomTopicFromFirestore,
  updateCustomOutcomeInFirestore,
  upsertCurriculumGradeInFirestore,
  upsertCurriculumSubjectInFirestore,
  type FirestoreCurriculumUnit,
  type FirestoreCustomOutcome,
  type FirestoreCustomTopic,
} from '@/lib/firebase/firestore-service';
import { normalizeCurriculumTitle, slugifyTurkish } from '@/lib/data/curriculum/builder';
import {
  downloadCurriculumTemplateCsv,
  parseCurriculumSpreadsheet,
  type ParsedCurriculumImport,
} from '@/lib/curriculum/excel-import';
import type { GradeLevelItem, Subject, SubjectIconKey, SubjectSlug } from '@/lib/types';

interface CurriculumTabProps {
  grades: GradeLevelItem[];
  subjectsByGrade: Record<number, Subject[]>;
  customUnits: FirestoreCurriculumUnit[];
  customTopics: FirestoreCustomTopic[];
  customOutcomes: FirestoreCustomOutcome[];
  firebaseUser: User | null;
  isAdmin: boolean;
  onChanged: () => Promise<void>;
}

type SectionTab = 'browse' | 'add_structure' | 'grades_subjects' | 'import';

const ICON_OPTIONS: Array<{ value: SubjectIconKey; label: string }> = [
  { value: 'calculator', label: 'Hesap Makinesi (Matematik)' },
  { value: 'flask', label: 'Deney Tüpü (Fen)' },
  { value: 'book-open', label: 'Açık Kitap (Türkçe / Genel)' },
  { value: 'globe', label: 'Küre (Sosyal Bilgiler)' },
  { value: 'languages', label: 'Diller (İngilizce)' },
  { value: 'landmark', label: 'Anıt (Din Kültürü / Tarih)' },
];

export default function CurriculumTab({
  grades,
  subjectsByGrade,
  customUnits,
  customTopics,
  customOutcomes,
  firebaseUser,
  isAdmin,
  onChanged,
}: CurriculumTabProps) {
  const [section, setSection] = useState<SectionTab>('browse');

  // Seçili sınıf/ders/ünite/konu filtreleri
  const defaultGrade = grades.find((g) => g.level === 7)?.level ?? grades[0]?.level ?? 7;
  const [selectedGrade, setSelectedGrade] = useState<number>(defaultGrade);
  const gradeSubjects = useMemo(
    () => subjectsByGrade[selectedGrade] ?? [],
    [subjectsByGrade, selectedGrade]
  );
  const [subjectSlug, setSubjectSlug] = useState<SubjectSlug>(gradeSubjects[0]?.slug ?? 'matematik');
  const activeSubjectSlug = gradeSubjects.some((s) => s.slug === subjectSlug)
    ? subjectSlug
    : gradeSubjects[0]?.slug ?? 'matematik';
  const activeSubject = useMemo(
    () => gradeSubjects.find((s) => s.slug === activeSubjectSlug),
    [gradeSubjects, activeSubjectSlug]
  );
  const units = useMemo(() => activeSubject?.units ?? [], [activeSubject]);
  const [unitId, setUnitId] = useState<string>(units[0]?.id ?? '');
  const activeUnitId = units.some((u) => u.id === unitId) ? unitId : units[0]?.id ?? '';
  const activeUnit = useMemo(() => units.find((u) => u.id === activeUnitId), [units, activeUnitId]);
  const topics = useMemo(() => activeUnit?.topics ?? [], [activeUnit]);
  const [topicId, setTopicId] = useState<string>(topics[0]?.id ?? '');
  const activeTopicId = topics.some((t) => t.id === topicId) ? topicId : topics[0]?.id ?? '';
  const activeTopic = useMemo(() => topics.find((t) => t.id === activeTopicId), [topics, activeTopicId]);

  // Bildirim state
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Kazanım ekleme / düzenleme / 2-tıklamalı silme
  const [outcomeCode, setOutcomeCode] = useState('');
  const [outcomeText, setOutcomeText] = useState('');
  const [editingOutcomeId, setEditingOutcomeId] = useState<string | null>(null);
  const [editOutcomeCode, setEditOutcomeCode] = useState('');
  const [editOutcomeText, setEditOutcomeText] = useState('');
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);

  // Ünite / Konu ekleme formu
  const [structMode, setStructMode] = useState<'topic' | 'unit'>('topic');
  const [newUnitTitle, setNewUnitTitle] = useState('');
  const [newUnitKind, setNewUnitKind] = useState<'Ünite' | 'Tema'>('Ünite');
  const [newUnitOrder, setNewUnitOrder] = useState<string>('');
  const [newTopicTitle, setNewTopicTitle] = useState('');
  const [newTopicDesc, setNewTopicDesc] = useState('');
  const [newSubtopics, setNewSubtopics] = useState('');

  // Sınıf ekleme / düzenleme (admin)
  const [gradeLevelInput, setGradeLevelInput] = useState('');
  const [gradeLabelInput, setGradeLabelInput] = useState('');
  const [gradeDescInput, setGradeDescInput] = useState('');
  const [gradeOrderInput, setGradeOrderInput] = useState('');
  const [gradeActiveInput, setGradeActiveInput] = useState(true);

  // Ders ekleme / düzenleme (admin)
  const [subjSlugInput, setSubjSlugInput] = useState('');
  const [subjNameInput, setSubjNameInput] = useState('');
  const [subjShortInput, setSubjShortInput] = useState('');
  const [subjCodeInput, setSubjCodeInput] = useState('');
  const [subjSummaryInput, setSubjSummaryInput] = useState('');
  const [subjIconInput, setSubjIconInput] = useState<SubjectIconKey>('book-open');
  const [subjUnitLabelInput, setSubjUnitLabelInput] = useState<'Ünite' | 'Tema'>('Ünite');
  const [subjGradesInput, setSubjGradesInput] = useState<number[]>([5, 6, 7, 8]);
  const [subjActiveInput, setSubjActiveInput] = useState(true);

  // Excel / CSV import
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importPreview, setImportPreview] = useState<ParsedCurriculumImport | null>(null);
  const [importFileName, setImportFileName] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const resetMessages = () => {
    setError(null);
    setSuccess(null);
  };

  const handleGradeChange = (lvl: number) => {
    setSelectedGrade(lvl);
    const nextSubjects = subjectsByGrade[lvl] ?? [];
    const nextSubj = nextSubjects[0]?.slug ?? 'matematik';
    setSubjectSlug(nextSubj);
    const nextUnits = nextSubjects[0]?.units ?? [];
    setUnitId(nextUnits[0]?.id ?? '');
    setTopicId(nextUnits[0]?.topics[0]?.id ?? '');
    setConfirmDeleteKey(null);
  };

  const handleSubjectChange = (slug: SubjectSlug) => {
    setSubjectSlug(slug);
    const found = gradeSubjects.find((s) => s.slug === slug);
    setUnitId(found?.units[0]?.id ?? '');
    setTopicId(found?.units[0]?.topics[0]?.id ?? '');
    setConfirmDeleteKey(null);
  };

  const handleAddOutcome = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!firebaseUser) {
      setError('Kazanım eklemek için önce hesabınızla giriş yapın.');
      return;
    }
    const cleanText = outcomeText.trim();
    if (cleanText.length < 8 || !activeSubject || !activeUnit || !activeTopic) {
      setError('Geçerli bir ünite, konu ve en az 8 karakterlik kazanım metni girin.');
      return;
    }
    if ((activeTopic.outcomes ?? []).some((o) => normalizeCurriculumTitle(o.text) === normalizeCurriculumTitle(cleanText))) {
      setError('Bu kazanım seçili konu altında zaten kayıtlıdır.');
      return;
    }
    const nextCode =
      outcomeCode.trim().toUpperCase() ||
      `${activeSubject.code}.${selectedGrade}.${activeUnit.order}.${activeTopic.order}.${(activeTopic.outcomes?.length ?? 0) + 1}`;
    setBusy(true);
    try {
      await createCustomOutcomeInFirestore(
        firebaseUser.uid,
        activeSubjectSlug,
        activeUnitId,
        activeTopicId,
        nextCode,
        cleanText,
        selectedGrade
      );
      setOutcomeCode('');
      setOutcomeText('');
      setSuccess('Yeni kazanım Firestore üzerine kaydedildi.');
      await onChanged();
    } catch {
      setError('Kazanım kaydedilirken bir hata oluştu.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveOutcomeEdit = async (outcomeId: string) => {
    resetMessages();
    const cleanText = editOutcomeText.trim();
    const cleanCode = editOutcomeCode.trim().toUpperCase();
    if (cleanCode.length < 2 || cleanText.length < 8) {
      setError('Kazanım kodu en az 2, açıklama en az 8 karakter olmalıdır.');
      return;
    }
    setBusy(true);
    try {
      await updateCustomOutcomeInFirestore(outcomeId, { code: cleanCode, text: cleanText });
      setEditingOutcomeId(null);
      setSuccess('Kazanım güncellendi.');
      await onChanged();
    } catch {
      setError('Kazanım güncellenemedi.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteClick = async (key: string, action: () => Promise<void>, successLabel: string) => {
    if (confirmDeleteKey !== key) {
      setConfirmDeleteKey(key);
      return;
    }
    resetMessages();
    setBusy(true);
    try {
      await action();
      setConfirmDeleteKey(null);
      setSuccess(successLabel);
      await onChanged();
    } catch {
      setError('Silme işlemi tamamlanamadı.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddStructure = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!firebaseUser) {
      setError('Kayıt için önce hesabınızla giriş yapın.');
      return;
    }
    if (!activeSubject) {
      setError('Geçerli bir ders seçin.');
      return;
    }

    if (structMode === 'unit') {
      const cleanTitle = newUnitTitle.trim();
      if (cleanTitle.length < 2) {
        setError('Ünite/Tema adı en az 2 karakter olmalıdır.');
        return;
      }
      if (units.some((u) => normalizeCurriculumTitle(u.title) === normalizeCurriculumTitle(cleanTitle))) {
        setError('Bu ünite/tema seçili sınıf ve derste zaten mevcut.');
        return;
      }
      const orderNum = Number.parseInt(newUnitOrder, 10) || units.length + 1;
      setBusy(true);
      try {
        await createCurriculumUnitInFirestore(firebaseUser.uid, {
          gradeLevel: selectedGrade,
          subjectSlug: activeSubjectSlug,
          order: orderNum,
          kind: newUnitKind,
          title: cleanTitle,
        });
        setNewUnitTitle('');
        setNewUnitOrder('');
        setSuccess(`${selectedGrade}. sınıf ${activeSubject.shortName} dersine yeni ${newUnitKind.toLowerCase()} eklendi.`);
        await onChanged();
      } catch {
        setError('Ünite eklenemedi.');
      } finally {
        setBusy(false);
      }
      return;
    }

    const cleanTitle = newTopicTitle.trim();
    if (cleanTitle.length < 3 || !activeUnit) {
      setError('Geçerli bir ünite ve en az 3 karakterlik konu başlığı girin.');
      return;
    }
    if (activeUnit.topics.some((t) => normalizeCurriculumTitle(t.title) === normalizeCurriculumTitle(cleanTitle))) {
      setError('Bu konu seçili ünite altında zaten kayıtlıdır.');
      return;
    }
    const subtopicsList = newSubtopics
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    setBusy(true);
    try {
      await createCustomTopicInFirestore(
        firebaseUser.uid,
        activeSubjectSlug,
        activeUnitId,
        cleanTitle,
        newTopicDesc.trim(),
        selectedGrade,
        subtopicsList
      );
      setNewTopicTitle('');
      setNewTopicDesc('');
      setNewSubtopics('');
      setSuccess('Yeni konu (ve alt konular) Firestore üzerine eklendi.');
      await onChanged();
    } catch {
      setError('Konu eklenemedi.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!firebaseUser || !isAdmin) {
      setError('Sınıf ekleme/düzenleme işlemi yalnızca yönetici yetkisiyle yapılabilir.');
      return;
    }
    const level = Number.parseInt(gradeLevelInput, 10);
    if (!Number.isInteger(level) || level < 1 || level > 12) {
      setError('Sınıf düzeyi 1 ile 12 arasında bir tam sayı olmalıdır.');
      return;
    }
    const label = gradeLabelInput.trim() || `${level}. Sınıf`;
    const order = Number.parseInt(gradeOrderInput, 10) || level;
    setBusy(true);
    try {
      await upsertCurriculumGradeInFirestore(firebaseUser.uid, {
        level,
        label,
        description: gradeDescInput.trim(),
        order,
        isActive: gradeActiveInput,
      });
      setSuccess(`${label} kaydı başarıyla güncellendi.`);
      await onChanged();
    } catch {
      setError('Sınıf kaydedilemedi.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!firebaseUser || !isAdmin) {
      setError('Ders ekleme/düzenleme işlemi yalnızca yönetici yetkisiyle yapılabilir.');
      return;
    }
    const cleanName = subjNameInput.trim();
    const cleanCode = subjCodeInput.trim().toUpperCase();
    const cleanSlug = (subjSlugInput.trim() ? slugifyTurkish(subjSlugInput) : slugifyTurkish(cleanName)).slice(0, 48);
    if (cleanName.length < 2 || cleanSlug.length < 2 || cleanCode.length < 1) {
      setError('Ders adı, kısa kod ve bağlantı adı (slug) alanlarını eksiksiz girin.');
      return;
    }
    setBusy(true);
    try {
      await upsertCurriculumSubjectInFirestore(firebaseUser.uid, {
        slug: cleanSlug,
        name: cleanName,
        shortName: subjShortInput.trim() || cleanName,
        code: cleanCode,
        summary: subjSummaryInput.trim(),
        iconKey: subjIconInput,
        unitLabel: subjUnitLabelInput,
        gradeLevels: subjGradesInput.length > 0 ? subjGradesInput : [5, 6, 7, 8],
        isActive: subjActiveInput,
      });
      setSuccess(`${cleanName} dersi başarıyla kaydedildi.`);
      await onChanged();
    } catch {
      setError('Ders kaydedilemedi.');
    } finally {
      setBusy(false);
    }
  };

  const handleSpreadsheetPick = async (file: File | null | undefined) => {
    if (!file) return;
    resetMessages();
    setImportPreview(null);
    setImportFileName(file.name);
    try {
      const parsed = await parseCurriculumSpreadsheet(file, grades, subjectsByGrade);
      setImportPreview(parsed);
      if (parsed.rows.length === 0) {
        setError('Dosyada içe aktarılacak satır bulunamadı.');
      }
    } catch {
      setError('Excel / CSV dosyası okunamadı. Lütfen şablona uygun .xlsx, .xls veya .csv dosyası yükleyin.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleConfirmImport = async () => {
    if (!importPreview || !firebaseUser) return;
    resetMessages();
    if (
      importPreview.newUnits.length === 0 &&
      importPreview.newTopics.length === 0 &&
      importPreview.newOutcomes.length === 0
    ) {
      setError('İçe aktarılacak yeni kayıt bulunamadı (tümü hatalı veya mevcut).');
      return;
    }
    setImporting(true);
    try {
      const result = await batchImportCurriculumToFirestore(firebaseUser.uid, {
        units: importPreview.newUnits,
        topics: importPreview.newTopics,
        outcomes: importPreview.newOutcomes,
      });
      setSuccess(
        `İçe aktarma tamamlandı: ${result.units} ünite, ${result.topics} konu ve ${result.outcomes} kazanım Firestore üzerine eklendi.`
      );
      setImportPreview(null);
      setImportFileName(null);
      await onChanged();
    } catch {
      setError('Toplu içe aktarma sırasında bir hata oluştu.');
    } finally {
      setImporting(false);
    }
  };

  const totalUnits = gradeSubjects.reduce((sum, s) => sum + s.units.length, 0);
  const totalTopics = gradeSubjects.reduce((sum, s) => sum + s.topicCount, 0);
  const totalOutcomes = gradeSubjects.reduce((sum, s) => sum + s.outcomeCount, 0);

  return (
    <div className="space-y-6">
      {/* Üst Başlık ve Özet */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
              Sınıf ve Müfredat Yönetimi (5–8. Sınıf)
            </h2>
            <p className="text-sm text-slate-500">
              MEB uyumlu ünite, konu, alt konu ve kazanım yapısını sınıf bazında yönetin veya Excel/CSV ile toplu içe aktarın.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 text-xs font-semibold">
            <span className="px-3 py-1.5 rounded-lg bg-[#EFF4FF] text-[#1D4ED8]">{grades.length} Sınıf</span>
            <span className="px-3 py-1.5 rounded-lg bg-slate-100 text-[#0B1F3A]">{selectedGrade}. Sınıf · {totalUnits} Ünite</span>
            <span className="px-3 py-1.5 rounded-lg bg-slate-100 text-[#0B1F3A]">{totalTopics} Konu</span>
            <span className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-800">{totalOutcomes} Kazanım</span>
          </div>
        </div>

        {/* Sekme Çubuğu */}
        <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-slate-100 w-fit">
          {(
            [
              { key: 'browse', label: 'Müfredat & Kazanımlar', icon: BookOpen },
              { key: 'add_structure', label: 'Ünite & Konu Ekle', icon: Layers },
              { key: 'grades_subjects', label: 'Sınıf & Ders Yönetimi', icon: GraduationCap },
              { key: 'import', label: 'Excel / CSV İçe Aktar', icon: FileSpreadsheet },
            ] as Array<{ key: SectionTab; label: string; icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }> }>
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setSection(tab.key);
                  resetMessages();
                  setConfirmDeleteKey(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  section === tab.key
                    ? 'bg-white text-[#0B1F3A] shadow-xs'
                    : 'text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden={true} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {error && (
          <p role="alert" className="flex items-center gap-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </p>
        )}
        {success && (
          <p role="status" className="flex items-center gap-2 text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{success}</span>
          </p>
        )}
      </div>

      {/* Ortak Sınıf/Ders/Ünite/Konu Seçici (browse & add_structure için) */}
      {(section === 'browse' || section === 'add_structure') && (
        <div className="p-5 rounded-2xl bg-white border border-slate-200/90 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="relative">
            <label htmlFor="ct-grade" className="block text-xs font-semibold text-slate-600 mb-1.5">Sınıf</label>
            <select
              id="ct-grade"
              value={selectedGrade}
              onChange={(e) => handleGradeChange(Number(e.target.value))}
              className="w-full appearance-none min-h-[42px] pl-3.5 pr-9 py-2 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A]"
            >
              {grades.map((g) => (
                <option key={g.level} value={g.level}>{g.label}</option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 bottom-3" aria-hidden="true" />
          </div>

          <div className="relative">
            <label htmlFor="ct-subject" className="block text-xs font-semibold text-slate-600 mb-1.5">Ders</label>
            <select
              id="ct-subject"
              value={activeSubjectSlug}
              onChange={(e) => handleSubjectChange(e.target.value as SubjectSlug)}
              className="w-full appearance-none min-h-[42px] pl-3.5 pr-9 py-2 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A]"
            >
              {gradeSubjects.map((s) => (
                <option key={s.slug} value={s.slug}>{s.name}</option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 bottom-3" aria-hidden="true" />
          </div>

          <div className="relative">
            <label htmlFor="ct-unit" className="block text-xs font-semibold text-slate-600 mb-1.5">Ünite / Tema</label>
            <select
              id="ct-unit"
              value={activeUnitId}
              onChange={(e) => {
                setUnitId(e.target.value);
                const found = units.find((u) => u.id === e.target.value);
                setTopicId(found?.topics[0]?.id ?? '');
              }}
              className="w-full appearance-none min-h-[42px] pl-3.5 pr-9 py-2 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A]"
            >
              {units.length === 0 && <option value="">Henüz ünite eklenmemiş</option>}
              {units.map((u) => (
                <option key={u.id} value={u.id}>{u.order}. {u.title}</option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 bottom-3" aria-hidden="true" />
          </div>

          {section === 'browse' && (
            <div className="relative">
              <label htmlFor="ct-topic" className="block text-xs font-semibold text-slate-600 mb-1.5">Konu</label>
              <select
                id="ct-topic"
                value={activeTopicId}
                onChange={(e) => setTopicId(e.target.value)}
                className="w-full appearance-none min-h-[42px] pl-3.5 pr-9 py-2 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A]"
              >
                {topics.length === 0 && <option value="">Henüz konu eklenmemiş</option>}
                {topics.map((t) => (
                  <option key={t.id} value={t.id}>{t.title}</option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 bottom-3" aria-hidden="true" />
            </div>
          )}
        </div>
      )}

      {/* 1. SEKME: MÜFREDAT & KAZANIMLAR */}
      {section === 'browse' && (
        <div className="space-y-6">
          {/* Alt Konular ve Kazanım Ekleme */}
          {activeTopic && (
            <div className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-base font-bold text-[#0B1F3A]">{activeTopic.title}</h3>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                      {activeTopic.source === 'custom' ? 'Özel Konu' : 'MEB Müfredatı'}
                    </span>
                  </div>
                  {activeTopic.description && <p className="text-xs text-slate-500">{activeTopic.description}</p>}
                  {activeTopic.subtopics && activeTopic.subtopics.length > 0 && (
                    <div className="pt-1 flex flex-wrap gap-1.5">
                      {activeTopic.subtopics.map((sub, i) => (
                        <span key={`${sub}-${i}`} className="text-xs px-2.5 py-1 rounded-md bg-[#EFF4FF] text-[#1D4ED8] font-medium">
                          {sub}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {activeTopic.source === 'custom' && (isAdmin || customTopics.some((t) => t.id === activeTopic.id && t.ownerId === firebaseUser?.uid)) && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void handleDeleteClick(
                        `topic:${activeTopic.id}`,
                        () => deleteCustomTopicFromFirestore(activeTopic.id),
                        'Özel konu silindi.'
                      )
                    }
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      confirmDeleteKey === `topic:${activeTopic.id}`
                        ? 'bg-red-700 text-white border-red-700'
                        : 'text-red-700 border-red-200 hover:bg-red-50'
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{confirmDeleteKey === `topic:${activeTopic.id}` ? 'Silmeyi Onayla' : 'Özel Konuyu Sil'}</span>
                  </button>
                )}
              </div>

              {/* Seçili Konuya Kazanım Ekle */}
              <form onSubmit={handleAddOutcome} className="grid grid-cols-1 md:grid-cols-12 gap-3" noValidate>
                <input
                  type="text"
                  value={outcomeCode}
                  onChange={(e) => setOutcomeCode(e.target.value)}
                  placeholder={`Kod (ör. ${activeSubject?.code ?? 'SB'}.${selectedGrade}.1.1)`}
                  className="md:col-span-3 min-h-[42px] px-3.5 py-2 rounded-lg border border-slate-300 font-mono text-xs text-[#0B1F3A]"
                />
                <input
                  type="text"
                  value={outcomeText}
                  onChange={(e) => setOutcomeText(e.target.value)}
                  placeholder="Yeni kazanım açıklaması..."
                  className="md:col-span-7 min-h-[42px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-[#0B1F3A]"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="md:col-span-2 inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#1D4ED8] disabled:opacity-60"
                >
                  {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> : <Plus className="w-3.5 h-3.5" aria-hidden="true" />}
                  <span>Kazanım Ekle</span>
                </button>
              </form>

              {/* Kazanım Listesi */}
              <ul className="divide-y divide-slate-100">
                {(activeTopic.outcomes ?? []).length === 0 && (
                  <li className="py-4 text-sm text-slate-500">Bu konu altında henüz kayıtlı kazanım yok.</li>
                )}
                {(activeTopic.outcomes ?? []).map((o) => {
                  const customRow = customOutcomes.find((co) => co.id === o.id);
                  const canEditDelete = Boolean(customRow && (isAdmin || (firebaseUser && customRow.ownerId === firebaseUser.uid)));
                  const isEditing = editingOutcomeId === o.id;
                  return (
                    <li key={o.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      {isEditing ? (
                        <div className="flex-1 flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={editOutcomeCode}
                            onChange={(e) => setEditOutcomeCode(e.target.value)}
                            className="sm:w-36 px-3 py-1.5 rounded-lg border border-slate-300 font-mono text-xs"
                          />
                          <input
                            type="text"
                            value={editOutcomeText}
                            onChange={(e) => setEditOutcomeText(e.target.value)}
                            className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
                          />
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleSaveOutcomeEdit(o.id)}
                              className="p-2 rounded-lg bg-emerald-700 text-white hover:bg-emerald-800"
                              aria-label="Kazanım değişikliğini kaydet"
                            >
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingOutcomeId(null)}
                              className="p-2 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200"
                              aria-label="Düzenlemeyi iptal et"
                            >
                              <X className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="space-y-0.5 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-bold text-[#1D4ED8]">{o.code}</span>
                              <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">
                                {customRow ? 'Özel' : 'MEB'}
                              </span>
                            </div>
                            <p className="text-sm text-[#0B1F3A]">{o.text}</p>
                          </div>
                          {canEditDelete && (
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingOutcomeId(o.id);
                                  setEditOutcomeCode(o.code);
                                  setEditOutcomeText(o.text);
                                }}
                                className="p-2 rounded-lg text-slate-500 hover:text-[#1D4ED8] hover:bg-blue-50"
                                aria-label="Kazanımı düzenle"
                              >
                                <Pencil className="w-4 h-4" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  void handleDeleteClick(
                                    `outcome:${o.id}`,
                                    () => deleteCustomOutcomeFromFirestore(o.id),
                                    'Kazanım silindi.'
                                  )
                                }
                                className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold ${
                                  confirmDeleteKey === `outcome:${o.id}`
                                    ? 'bg-red-700 text-white'
                                    : 'text-slate-500 hover:text-red-700 hover:bg-red-50'
                                }`}
                                aria-label="Kazanımı sil"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                {confirmDeleteKey === `outcome:${o.id}` && <span>Onayla</span>}
                              </button>
                            </div>
                          )}
                        </>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* Özel Ünite Silme Listesi */}
          {customUnits.length > 0 && (
            <div className="p-5 rounded-2xl bg-white border border-slate-200/90 space-y-3">
              <h3 className="font-display text-sm font-bold text-[#0B1F3A]">Özel Eklenen Üniteler</h3>
              <ul className="divide-y divide-slate-100">
                {customUnits.map((cu) => {
                  const canDel = isAdmin || (firebaseUser && cu.ownerId === firebaseUser.uid);
                  return (
                    <li key={cu.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                      <div>
                        <p className="font-semibold text-[#0B1F3A]">{cu.order}. {cu.title}</p>
                        <p className="text-xs text-slate-500">{cu.gradeLevel}. Sınıf · {cu.subjectSlug} · {cu.kind}</p>
                      </div>
                      {canDel && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void handleDeleteClick(
                              `unit:${cu.id}`,
                              () => deleteCurriculumUnitFromFirestore(cu.id),
                              'Özel ünite silindi.'
                            )
                          }
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold ${
                            confirmDeleteKey === `unit:${cu.id}` ? 'bg-red-700 text-white' : 'text-red-700 hover:bg-red-50'
                          }`}
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{confirmDeleteKey === `unit:${cu.id}` ? 'Onayla' : 'Sil'}</span>
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* 2. SEKME: ÜNİTE & KONU EKLE */}
      {section === 'add_structure' && (
        <div className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-display text-base font-bold text-[#0B1F3A]">
                {selectedGrade}. Sınıf {activeSubject?.shortName ?? ''} — Yeni Ünite veya Konu
              </h3>
              <p className="text-xs text-slate-500">Eklenen ünite ve konular soru ekleme ekranında hemen görünür.</p>
            </div>
            <div className="inline-flex p-1 rounded-lg bg-slate-100">
              <button type="button" onClick={() => setStructMode('topic')} className={`px-3 py-1.5 text-xs font-semibold rounded-md ${structMode === 'topic' ? 'bg-white text-[#0B1F3A] shadow-xs' : 'text-slate-600'}`}>Konu Ekle</button>
              <button type="button" onClick={() => setStructMode('unit')} className={`px-3 py-1.5 text-xs font-semibold rounded-md ${structMode === 'unit' ? 'bg-white text-[#0B1F3A] shadow-xs' : 'text-slate-600'}`}>Ünite / Tema Ekle</button>
            </div>
          </div>

          <form onSubmit={handleAddStructure} className="space-y-4" noValidate>
            {structMode === 'unit' ? (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-6">
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Ünite / Tema Adı</label>
                  <input type="text" value={newUnitTitle} onChange={(e) => setNewUnitTitle(e.target.value)} placeholder="Ör. Millî Mücadele ve Demokrasi" className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-[#0B1F3A]" />
                </div>
                <div className="md:col-span-3">
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Tür</label>
                  <select value={newUnitKind} onChange={(e) => setNewUnitKind(e.target.value as 'Ünite' | 'Tema')} className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-[#0B1F3A]">
                    <option value="Ünite">Ünite</option>
                    <option value="Tema">Tema</option>
                  </select>
                </div>
                <div className="md:col-span-3">
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Sıra No</label>
                  <input type="number" min={1} max={100} value={newUnitOrder} onChange={(e) => setNewUnitOrder(e.target.value)} placeholder={String(units.length + 1)} className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-[#0B1F3A]" />
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">Konu Başlığı</label>
                    <input type="text" value={newTopicTitle} onChange={(e) => setNewTopicTitle(e.target.value)} placeholder="Ör. Birey ve Toplum İlişkisi" className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-[#0B1F3A]" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">Kısa Açıklama</label>
                    <input type="text" value={newTopicDesc} onChange={(e) => setNewTopicDesc(e.target.value)} placeholder="Konu özeti (isteğe bağlı)" className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-[#0B1F3A]" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Alt Konular (virgül veya noktalı virgül ile ayırın)</label>
                  <input type="text" value={newSubtopics} onChange={(e) => setNewSubtopics(e.target.value)} placeholder="Ör. İletişim becerileri; Empati; Hak ve sorumluluklar" className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-[#0B1F3A]" />
                </div>
              </div>
            )}

            <button type="submit" disabled={busy} className="inline-flex items-center gap-2 min-h-[42px] px-5 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8] disabled:opacity-60">
              {busy ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <Plus className="w-4 h-4" aria-hidden="true" />}
              <span>{structMode === 'unit' ? 'Üniteyi Kaydet' : 'Konuyu Kaydet'}</span>
            </button>
          </form>
        </div>
      )}

      {/* 3. SEKME: SINIF & DERS YÖNETİMİ (ADMIN) */}
      {section === 'grades_subjects' && (
        <div className="space-y-6">
          {!isAdmin && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
              Sınıf ve ders tanımlama/düzenleme işlemleri yalnızca yönetici hesabıyla yapılabilir. Mevcut yapıyı salt okunur görüntüleyebilirsiniz.
            </div>
          )}

          {/* Sınıf Yönetimi */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-5">
            <h3 className="font-display text-base font-bold text-[#0B1F3A]">Sınıf Ekle / Düzenle</h3>
            <div className="flex flex-wrap gap-2">
              {grades.map((g) => (
                <button
                  key={g.level}
                  type="button"
                  onClick={() => {
                    setGradeLevelInput(String(g.level));
                    setGradeLabelInput(g.label);
                    setGradeDescInput(g.description ?? '');
                    setGradeOrderInput(String(g.order ?? g.level));
                    setGradeActiveInput(g.isActive !== false);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-[#F8FAFD] hover:border-[#1D4ED8] text-xs font-semibold text-[#0B1F3A]"
                >
                  {g.label} {g.isActive === false ? '(Pasif)' : ''}
                </button>
              ))}
            </div>
            <form onSubmit={handleSaveGrade} className="grid grid-cols-1 md:grid-cols-12 gap-3" noValidate>
              <input type="number" min={1} max={12} value={gradeLevelInput} onChange={(e) => setGradeLevelInput(e.target.value)} placeholder="Düzey (ör. 5)" className="md:col-span-2 min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm" />
              <input type="text" value={gradeLabelInput} onChange={(e) => setGradeLabelInput(e.target.value)} placeholder="Etiket (ör. 5. Sınıf)" className="md:col-span-3 min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm" />
              <input type="text" value={gradeDescInput} onChange={(e) => setGradeDescInput(e.target.value)} placeholder="Açıklama" className="md:col-span-4 min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm" />
              <input type="number" min={1} max={20} value={gradeOrderInput} onChange={(e) => setGradeOrderInput(e.target.value)} placeholder="Sıra" className="md:col-span-1 min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm" />
              <button type="submit" disabled={busy || !isAdmin} className="md:col-span-2 min-h-[42px] px-4 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#1D4ED8] disabled:opacity-50">
                Sınıfı Kaydet
              </button>
              <label className="md:col-span-12 inline-flex items-center gap-2 text-xs text-slate-600">
                <input type="checkbox" checked={gradeActiveInput} onChange={(e) => setGradeActiveInput(e.target.checked)} />
                <span>Sınıf aktif (soru ve müfredat ekranlarında gösterilsin)</span>
              </label>
            </form>
          </div>

          {/* Ders Yönetimi */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-5">
            <h3 className="font-display text-base font-bold text-[#0B1F3A]">Ders Ekle / Düzenle</h3>
            <div className="flex flex-wrap gap-2">
              {gradeSubjects.map((s) => (
                <button
                  key={s.slug}
                  type="button"
                  onClick={() => {
                    setSubjSlugInput(s.slug);
                    setSubjNameInput(s.name);
                    setSubjShortInput(s.shortName);
                    setSubjCodeInput(s.code);
                    setSubjSummaryInput(s.summary);
                    setSubjIconInput(s.iconKey);
                    setSubjUnitLabelInput(s.unitLabel);
                    setSubjActiveInput(s.isActive !== false);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-[#F8FAFD] hover:border-[#1D4ED8] text-xs font-semibold text-[#0B1F3A]"
                >
                  {s.shortName} ({s.code})
                </button>
              ))}
            </div>
            <form onSubmit={handleSaveSubject} className="space-y-4" noValidate>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <input type="text" value={subjNameInput} onChange={(e) => setSubjNameInput(e.target.value)} placeholder="Ders tam adı" className="min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm" />
                <input type="text" value={subjShortInput} onChange={(e) => setSubjShortInput(e.target.value)} placeholder="Kısa ad" className="min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm" />
                <input type="text" value={subjCodeInput} onChange={(e) => setSubjCodeInput(e.target.value)} placeholder="Kod (ör. SB)" className="min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm" />
                <input type="text" value={subjSlugInput} onChange={(e) => setSubjSlugInput(e.target.value)} placeholder="Slug (otomatik)" className="min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <select value={subjIconInput} onChange={(e) => setSubjIconInput(e.target.value as SubjectIconKey)} className="min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm">
                  {ICON_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
                <select value={subjUnitLabelInput} onChange={(e) => setSubjUnitLabelInput(e.target.value as 'Ünite' | 'Tema')} className="min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm">
                  <option value="Ünite">Ünite</option>
                  <option value="Tema">Tema</option>
                </select>
                <input type="text" value={subjSummaryInput} onChange={(e) => setSubjSummaryInput(e.target.value)} placeholder="Kısa açıklama" className="min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm" />
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <span className="text-xs font-semibold text-slate-600">Geçerli Sınıflar:</span>
                {grades.map((g) => (
                  <label key={g.level} className="inline-flex items-center gap-1.5 text-xs text-[#0B1F3A]">
                    <input
                      type="checkbox"
                      checked={subjGradesInput.includes(g.level)}
                      onChange={(e) =>
                        setSubjGradesInput((prev) =>
                          e.target.checked ? [...prev, g.level].sort((a, b) => a - b) : prev.filter((x) => x !== g.level)
                        )
                      }
                    />
                    <span>{g.label}</span>
                  </label>
                ))}
                <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 ml-auto">
                  <input type="checkbox" checked={subjActiveInput} onChange={(e) => setSubjActiveInput(e.target.checked)} />
                  <span>Ders aktif</span>
                </label>
              </div>
              <button type="submit" disabled={busy || !isAdmin} className="inline-flex items-center gap-2 min-h-[42px] px-5 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8] disabled:opacity-50">
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Dersi Kaydet</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 4. SEKME: EXCEL / CSV İÇE AKTAR */}
      {section === 'import' && (
        <div className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h3 className="font-display text-base font-bold text-[#0B1F3A]">Excel veya CSV ile Müfredat İçe Aktar</h3>
              <p className="text-xs text-slate-500">
                Sütun başlıkları: Sınıf, Ders, Tür (Ünite/Tema), Ünite, Konu, Alt Konu, Kazanım Kodu, Kazanım.
              </p>
            </div>
            <button
              type="button"
              onClick={downloadCurriculumTemplateCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 self-start"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Örnek CSV Şablonu İndir</span>
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={(e) => void handleSpreadsheetPick(e.target.files?.[0])}
            className="sr-only"
            id="curriculum-import-input"
          />
          <label
            htmlFor="curriculum-import-input"
            className="flex flex-col items-center justify-center gap-2 p-8 rounded-xl border-2 border-dashed border-slate-300 bg-[#F8FAFD] hover:border-[#1D4ED8] hover:bg-[#EFF4FF]/40 cursor-pointer transition-colors"
          >
            <Upload className="w-7 h-7 text-[#1D4ED8]" aria-hidden="true" />
            <span className="text-sm font-semibold text-[#0B1F3A]">
              {importFileName ? `Seçili dosya: ${importFileName}` : 'Excel (.xlsx, .xls) veya CSV (.csv) dosyası seçin'}
            </span>
            <span className="text-xs text-slate-500">En fazla 500 satır ön izlenir ve çift kazanımlar otomatik atlanır.</span>
          </label>

          {importPreview && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2 text-xs font-semibold">
                  <span className="px-2.5 py-1 rounded bg-slate-100 text-[#0B1F3A]">Toplam: {importPreview.rows.length}</span>
                  <span className="px-2.5 py-1 rounded bg-emerald-50 text-emerald-800">Geçerli: {importPreview.validCount}</span>
                  <span className="px-2.5 py-1 rounded bg-amber-50 text-amber-800">Yinelenen: {importPreview.duplicateCount}</span>
                  <span className="px-2.5 py-1 rounded bg-red-50 text-red-700">Hatalı: {importPreview.errorCount}</span>
                  <span className="px-2.5 py-1 rounded bg-[#EFF4FF] text-[#1D4ED8]">
                    Eklenecek: {importPreview.newUnits.length} ünite · {importPreview.newTopics.length} konu · {importPreview.newOutcomes.length} kazanım
                  </span>
                </div>
                <button
                  type="button"
                  disabled={importing || !firebaseUser}
                  onClick={() => void handleConfirmImport()}
                  className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-xl bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#1D4ED8] disabled:opacity-50"
                >
                  {importing ? <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> : <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />}
                  <span>Geçerli Kayıtları Firestore&apos;a Aktar</span>
                </button>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl max-h-96 overflow-y-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-600 sticky top-0">
                    <tr>
                      <th className="px-3 py-2 font-semibold">#</th>
                      <th className="px-3 py-2 font-semibold">Sınıf</th>
                      <th className="px-3 py-2 font-semibold">Ders</th>
                      <th className="px-3 py-2 font-semibold">Ünite</th>
                      <th className="px-3 py-2 font-semibold">Konu</th>
                      <th className="px-3 py-2 font-semibold">Kazanım</th>
                      <th className="px-3 py-2 font-semibold">Durum</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {importPreview.rows.slice(0, 120).map((row) => (
                      <tr key={row.rowNumber} className={row.errors.length > 0 ? 'bg-red-50/50' : row.isDuplicateOutcome ? 'bg-amber-50/40' : ''}>
                        <td className="px-3 py-2 font-mono text-slate-400">{row.rowNumber}</td>
                        <td className="px-3 py-2">{row.gradeLevel || '—'}</td>
                        <td className="px-3 py-2">{row.subjectInput || '—'}</td>
                        <td className="px-3 py-2">{row.unitTitle || '—'}</td>
                        <td className="px-3 py-2">{row.topicTitle || '—'}</td>
                        <td className="px-3 py-2 max-w-xs truncate">{row.outcomeCode ? `${row.outcomeCode} — ` : ''}{row.outcomeText || '—'}</td>
                        <td className="px-3 py-2 whitespace-nowrap">
                          {row.errors.length > 0 ? (
                            <span className="text-red-700 font-semibold">{row.errors[0]}</span>
                          ) : row.isDuplicateOutcome ? (
                            <span className="text-amber-800 font-semibold">Mevcut (Atla)</span>
                          ) : row.warnings.length > 0 ? (
                            <span className="text-amber-800">{row.warnings[0]}</span>
                          ) : (
                            <span className="text-emerald-700 font-semibold">Hazır</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
