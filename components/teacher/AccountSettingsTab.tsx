'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, KeyRound, ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import { useFirebase } from '@/components/providers/FirebaseProvider';
import { grantAdminRole, listAdminRecords, revokeAdminRole, updateOwnProfile, type FirestoreAdminRecord } from '@/lib/firebase/firestore-service';
import { ID_PATTERN } from '@/lib/firebase/schema-constants';

export default function AccountSettingsTab() {
  const { user, isFirebaseAdmin, isBootstrappedAdmin, adminSession } = useFirebase();
  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [schoolName, setSchoolName] = useState('');
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);
  const [admins, setAdmins] = useState<FirestoreAdminRecord[]>([]);
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminNote, setNewAdminNote] = useState('');
  const [adminMsg, setAdminMsg] = useState<string | null>(null);
  const [adminErr, setAdminErr] = useState<string | null>(null);

  useEffect(() => {
    if (!user || !isFirebaseAdmin) return;
    let active = true;
    listAdminRecords().then((rows) => { if (active) setAdmins(rows); }).catch(() => { if (active) setAdmins([]); });
    return () => { active = false; };
  }, [user, isFirebaseAdmin]);

  const handleSaveProfile = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setProfileMsg(null);
    setProfileErr(null);
    if (!user) return;
    if (displayName.trim().length < 2) { setProfileErr('Ad Soyad en az 2 karakter olmalıdır.'); return; }
    try {
      await updateOwnProfile(user.uid, displayName, schoolName);
      setProfileMsg('Profil bilgileriniz Firestore üzerinde güncellendi.');
    } catch {
      setProfileErr('Profil güncellenemedi.');
    }
  };

  const handleAddAdmin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setAdminMsg(null);
    setAdminErr(null);
    if (!user || !isFirebaseAdmin) return;
    const cleanUid = newAdminUid.trim();
    if (!ID_PATTERN.test(cleanUid)) { setAdminErr('Geçerli bir Firebase kullanıcı UID değeri girin.'); return; }
    try {
      await grantAdminRole(cleanUid, newAdminNote, user.uid);
      setNewAdminUid('');
      setNewAdminNote('');
      setAdminMsg('Yeni yönetici yetkisi kaydedildi.');
      setAdmins(await listAdminRecords());
    } catch {
      setAdminErr('Yönetici eklenemedi.');
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-3">
        <div className="flex items-center gap-2.5 text-[#0B1F3A]">
          <KeyRound className="w-5 h-5 text-[#1D4ED8]" aria-hidden="true" />
          <h2 className="font-display text-lg font-bold">Ana Yönetici Güvenlik Durumu</h2>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed">
          Ana yönetici kullanıcı adı ve şifresi panel arayüzünden değiştirilemez; sunucu tarafında ortam değişkeni (<strong>ADMIN_USERNAME</strong> / <strong>ADMIN_PASSWORD</strong>) veya kilitlenmiş ilk kurulum özeti olarak korunur.
        </p>
        <div className="text-xs font-mono text-slate-600 space-y-1 pt-2 border-t border-slate-100">
          <p>Aktif Yönetici Oturumu: <strong className="text-[#0B1F3A]">{adminSession ? adminSession.username : 'Bağlı Değil'}</strong></p>
          <p>Firebase Yetki Durumu: <strong className="text-[#0B1F3A]">{isBootstrappedAdmin ? 'Kurucu Tam Yetkili Yönetici' : isFirebaseAdmin ? 'Atanmış Yönetici' : user ? 'Öğretmen Hesabı' : 'Google Hesabı Bağlı Değil'}</strong></p>
          {user && <p>Firebase UID: {user.uid}</p>}
        </div>
      </div>

      {user && (
        <form onSubmit={handleSaveProfile} className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-4">
          <h3 className="font-display text-lg font-bold text-[#0B1F3A]">Hesap Ayarları</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Ad Soyad" className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-[#0B1F3A]" />
            <input type="text" value={schoolName} onChange={(e) => setSchoolName(e.target.value)} placeholder="Okul Adı (isteğe bağlı)" className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-[#0B1F3A]" />
          </div>
          {profileErr && <p className="text-sm text-red-700">{profileErr}</p>}
          {profileMsg && <p className="flex items-center gap-1.5 text-sm text-emerald-700"><CheckCircle2 className="w-4 h-4" aria-hidden="true" /><span>{profileMsg}</span></p>}
          <button type="submit" className="min-h-[42px] px-5 py-2 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8]">Profili Kaydet</button>
        </form>
      )}

      {isFirebaseAdmin && (
        <div className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-5">
          <div className="flex items-center gap-2.5"><ShieldCheck className="w-5 h-5 text-[#1D4ED8]" aria-hidden="true" /><h3 className="font-display text-lg font-bold text-[#0B1F3A]">Ek Yönetici Atama</h3></div>
          <form onSubmit={handleAddAdmin} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <input type="text" value={newAdminUid} onChange={(e) => setNewAdminUid(e.target.value)} placeholder="Firebase UID" className="sm:col-span-5 min-h-[42px] px-3.5 py-2 rounded-lg border border-slate-300 font-mono text-xs text-[#0B1F3A]" />
            <input type="text" value={newAdminNote} onChange={(e) => setNewAdminNote(e.target.value)} placeholder="Not (örn: Zümre Başkanı)" className="sm:col-span-4 min-h-[42px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-[#0B1F3A]" />
            <button type="submit" className="sm:col-span-3 inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] whitespace-nowrap"><UserPlus className="w-4 h-4" aria-hidden="true" /><span>Yetki Ver</span></button>
          </form>
          {adminErr && <p className="text-sm text-red-700">{adminErr}</p>}
          {adminMsg && <p className="text-sm text-emerald-700">{adminMsg}</p>}
          {admins.length > 0 && (
            <ul className="divide-y divide-slate-100 border-t border-slate-100 pt-2">
              {admins.map((admin) => (
                <li key={admin.uid} className="py-3 flex items-center justify-between gap-4 text-sm">
                  <div className="min-w-0"><p className="font-mono text-xs font-semibold text-[#0B1F3A] truncate">{admin.uid}</p>{admin.note && <p className="text-xs text-slate-500">{admin.note}</p>}</div>
                  <button type="button" onClick={() => void revokeAdminRole(admin.uid).then(async () => setAdmins(await listAdminRecords()))} aria-label="Yönetici yetkisini kaldır" className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-red-700 hover:bg-red-50"><Trash2 className="w-4 h-4" aria-hidden="true" /></button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
