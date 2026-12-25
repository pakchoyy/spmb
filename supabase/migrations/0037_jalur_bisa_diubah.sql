-- Kuota dan tanggal jalur boleh diubah kapan saja (mis. memperpanjang pendaftaran).
-- Yang tetap dijaga: jalur yang masih punya pendaftar aktif tidak bisa dihapus.
create or replace function jaga_jalur() returns trigger language plpgsql set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    if exists (select 1 from pendaftar where jalur_id = old.id and not diarsip) then raise exception 'jalur_terkunci'; end if;
    return old;
  end if;
  if new.buka is not null and new.tutup is not null and new.tutup <= new.buka then
    raise exception 'periode_tidak_valid';
  end if;
  return new;
end $$;

-- ROLLBACK: jalankan ulang fungsi jaga_jalur dari 0008_arsip_data.sql (tambahkan set search_path = public).
