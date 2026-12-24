"use client";

import { useState } from "react";
import { ImagePlus, Pencil, Trash2, Trophy } from "lucide-react";
import { Galat, Kolom, input, tombol } from "@/components/ui";
import { useAksi } from "@/components/aksi";
import { TombolIkon } from "@/components/tombol-ikon";
import { urlAset, type Prestasi } from "@/lib/berkas";
import { siapkan } from "./gambar-form";
import { hapusPrestasi, setPrestasiGerak, simpanPrestasi } from "./actions";

/** Form tambah (tanpa `awal`) atau ubah satu prestasi. */
function Editor({ awal, i, judul, onSelesai }: { awal?: Prestasi; i?: number; judul: string; onSelesai: () => void }) {
  const aksi = useAksi();
  const [foto, setFoto] = useState("");
  return (
    <form className="space-y-3 rounded-2xl bg-[var(--kuning-muda)]/60 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        aksi.jalankan(async () => {
          const f = fd.get("file");
          if (f instanceof File && f.size > 0) fd.set("file", await siapkan(f, 1080));
          return simpanPrestasi(fd, i);
        }, onSelesai);
      }}>
      <p className="font-bold">{judul}</p>
      <fieldset disabled={aksi.pending} className="space-y-3">
        <Kolom label="Gelar"><input name="judul" className={input} maxLength={60} defaultValue={awal?.judul} placeholder="Juara 1 / Medali Emas" required /></Kolom>
        <Kolom label="Nama siswa"><input name="nama" className={input} maxLength={80} defaultValue={awal?.nama} required /></Kolom>
        <Kolom label="Lomba (boleh kosong)"><input name="ket" className={input} maxLength={160} defaultValue={awal?.ket} placeholder="Olimpiade Sains Kota 2025" /></Kolom>
        <label className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[var(--biru)]/40 bg-white px-3 text-sm font-semibold text-[var(--biru-tua)]">
          <ImagePlus className="size-5 shrink-0" aria-hidden /><span className="min-w-0 truncate">{foto || (awal?.foto ? "Ganti foto" : "Pilih foto (boleh kosong)")}</span>
          <input name="file" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => setFoto(e.target.files?.[0]?.name ?? "")} />
        </label>
      </fieldset>
      <Galat>{aksi.galat}</Galat>
      <button className={tombol} disabled={aksi.pending}>{aksi.pending ? "Menyimpan…" : awal ? "Simpan perubahan" : "Tambah prestasi"}</button>
      {awal && <button type="button" className="btn btn-lembut w-full" disabled={aksi.pending} onClick={onSelesai}>Batal</button>}
    </form>
  );
}

export default function PrestasiForm({ daftar, gerak, bisaUbah }: { daftar: Prestasi[]; gerak: boolean; bisaUbah: boolean }) {
  const hapus = useAksi(), mode = useAksi();
  const [edit, setEdit] = useState<number | null>(null);
  const [versi, setVersi] = useState(0);

  return (
    <div className="space-y-4">
      {daftar.length > 0 && (
        <ul className="space-y-2">
          {daftar.map((p, i) => (
            <li key={i}>
              {edit === i ? <Editor awal={p} i={i} judul="Ubah prestasi" onSelesai={() => setEdit(null)} /> : (
                <div className="flex items-center gap-2 rounded-2xl p-2 ring-1 ring-black/10">
                  {p.foto
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={urlAset(p.foto)!} alt="" className="size-14 shrink-0 rounded-xl object-cover" />
                    : <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-[var(--kuning-muda)]"><Trophy className="size-6 text-[#b7780a]" aria-hidden /></span>}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold">{p.judul}</p>
                    <p className="truncate text-sm text-neutral-600">{p.nama}</p>
                  </div>
                  {bisaUbah && (<>
                    <TombolIkon ikon={Pencil} label={`Ubah ${p.judul}`} disabled={hapus.pending} onClick={() => setEdit(i)} />
                    <TombolIkon ikon={Trash2} bahaya label={`Hapus ${p.judul}`} disabled={hapus.pending}
                      onClick={() => confirm(`Hapus prestasi "${p.judul}" (${p.nama})?`) && hapus.jalankan(() => hapusPrestasi(i), () => setEdit(null))} />
                  </>)}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <Galat>{hapus.galat}</Galat>

      <fieldset disabled={!bisaUbah || mode.pending}>
        <legend className="mb-1 text-sm font-semibold">Tampilan di halaman sekolah</legend>
        <div className="grid grid-cols-2 gap-2">
          {([[false, "Geser manual", "Orang tua menggeser sendiri"], [true, "Bergerak otomatis", "Berjalan pelan ke kanan"]] as const).map(([v, j, t]) => (
            <button key={j} type="button" aria-pressed={gerak === v} onClick={() => gerak !== v && mode.jalankan(() => setPrestasiGerak(v))}
              className={`rounded-2xl p-3 text-left ring-2 ${gerak === v ? "bg-[var(--biru-muda)] ring-[var(--biru)]" : "ring-black/10"}`}>
              <span className="block font-bold">{j}</span><span className="block text-xs text-neutral-600">{t}</span>
            </button>
          ))}
        </div>
      </fieldset>
      <Galat>{mode.galat}</Galat>

      {bisaUbah && daftar.length < 12 && <Editor key={versi} judul={`Tambah prestasi (${daftar.length}/12)`} onSelesai={() => setVersi((v) => v + 1)} />}
    </div>
  );
}
