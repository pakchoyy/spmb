-- Masa coba 7 -> 14 hari. Sekolah baru sudah diatur aplikasi (lib/trial.ts); ini menyamakan bawaan database.
alter table langganan alter column trial_until set default now() + interval '14 days';
-- Sekolah yang masa cobanya masih berjalan ikut mendapat 14 hari sejak mendaftar.
update langganan l set trial_until = s.dibuat_pada + interval '14 days'
  from sekolah s
  where s.id = l.sekolah_id and l.active_until is null and l.trial_until > now()
    and l.trial_until < s.dibuat_pada + interval '14 days';

-- ROLLBACK (bawaan saja; tanggal yang sudah diperpanjang tidak dikurangi):
-- alter table langganan alter column trial_until set default now() + interval '7 days';
