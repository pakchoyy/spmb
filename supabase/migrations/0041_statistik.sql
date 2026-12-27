-- Statistik beranda admin dihitung di database: pendaftar aktif per hari (14 hari terakhir, WIB) dan per jalur.
-- Sebelumnya semua baris pendaftar diambil ke server lalu dihitung di sana.
create or replace function statistik_saya() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'hari', coalesce((
      select jsonb_object_agg(h.tgl, h.n) from (
        select (p.dibuat_pada at time zone 'Asia/Jakarta')::date as tgl, count(*) as n
        from pendaftar p
        where p.sekolah_id = sekolah_saya() and not p.diarsip
          and (p.dibuat_pada at time zone 'Asia/Jakarta')::date > (now() at time zone 'Asia/Jakarta')::date - 14
        group by 1) h), '{}'),
    'jalur', coalesce((
      select jsonb_object_agg(j.jalur_id, j.n) from (
        select p.jalur_id, count(*) as n
        from pendaftar p
        where p.sekolah_id = sekolah_saya() and not p.diarsip and p.jalur_id is not null
        group by 1) j), '{}'))
$$;
revoke execute on function statistik_saya() from public, anon;
grant execute on function statistik_saya() to authenticated;
