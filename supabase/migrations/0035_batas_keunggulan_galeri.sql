-- Keunggulan sekolah 5 -> 10, foto galeri 6 -> 12.
alter table sekolah drop constraint if exists sekolah_keunggulan_check;
alter table sekolah add constraint sekolah_keunggulan_check check (cardinality(keunggulan) <= 10);

create or replace function batasi_galeri() returns trigger language plpgsql set search_path = public as $$
begin
  if (select count(*) from galeri where sekolah_id = new.sekolah_id) >= 12 then
    raise exception 'galeri_penuh';
  end if;
  return new;
end $$;

-- ROLLBACK (pastikan dulu tidak ada sekolah dengan keunggulan > 5):
-- alter table sekolah drop constraint sekolah_keunggulan_check;
-- alter table sekolah add constraint sekolah_keunggulan_check check (cardinality(keunggulan) <= 5);
-- lalu jalankan ulang fungsi batasi_galeri dengan angka 6.
