-- 0038 menambah kolom visi dan misi tanpa izin tulis, sehingga simpan profil ditolak (42501).
grant update (visi, misi) on sekolah to authenticated;

-- ROLLBACK:
-- revoke update (visi, misi) on sekolah from authenticated;
