"use client";

import { useState } from "react";
import { ImagePlus, UserRound } from "lucide-react";
import { Galat, Kolom, input, tombol } from "@/components/ui";
import { useAksi } from "@/components/aksi";
import { urlAset, type Kepsek } from "@/lib/berkas";
import { siapkan } from "./gambar-form";
import { simpanKepsek } from "./actions";

export default function KepsekForm({ awal, bisaUbah }: { awal: Kepsek | null; bisaUbah: boolean }) {
  const aksi = useAksi();
  const [pilih, setPilih] = useState<{ nama: string; url: string } | null>(null);
  const [hapusFoto, setHapusFoto] = useState(false);
  const fotoLama = !hapusFoto && awal?.foto ? urlAset(awal.foto) : null;
  const pratinjau = pilih?.url ?? fotoLama;

  return (
    <form className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        if (hapusFoto) fd.set("hapusFoto", "1");
        aksi.jalankan(async () => {
          const f = fd.get("file");
          if (f instanceof File && f.size > 0) fd.set("file", await siapkan(f, 800));
          return simpanKepsek(fd);
        }, () => { setPilih(null); setHapusFoto(false); });
      }}>
      <fieldset disabled={!bisaUbah || aksi.pending} className="space-y-3">
        <div className="flex items-center gap-3">
          {pratinjau
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={pratinjau} alt="" className="size-20 shrink-0 rounded-2xl object-cover" />
            : <span className="grid size-20 shrink-0 place-items-center rounded-2xl bg-[var(--biru-muda)]"><UserRound className="size-8 text-[var(--biru-tua)]" aria-hidden /></span>}
          <div className="min-w-0 flex-1 space-y-2">
            <label className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[var(--biru)]/40 bg-white px-3 text-sm font-semibold text-[var(--biru-tua)]">
              <ImagePlus className="size-5 shrink-0" aria-hidden /><span className="min-w-0 truncate">{pilih?.nama || (pratinjau ? "Ganti foto" : "Pilih foto")}</span>
              <input name="file" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only"
                onChange={(e) => { const f = e.target.files?.[0]; setPilih(f ? { nama: f.name, url: URL.createObjectURL(f) } : null); if (f) setHapusFoto(false); }} />
            </label>
            {fotoLama && !pilih && <button type="button" className="text-sm font-semibold text-red-700 underline" onClick={() => setHapusFoto(true)}>Hapus foto</button>}
          </div>
        </div>
        <Kolom label="Nama kepala sekolah"><input name="nama" className={input} maxLength={100} defaultValue={awal?.nama} placeholder="Drs. Budi Santoso, M.Pd." /></Kolom>
        <Kolom label={`Kata sambutan singkat (maks 600 huruf)`}>
          <textarea name="sambutan" className={input} rows={4} maxLength={600} defaultValue={awal?.sambutan} placeholder="Selamat datang di sekolah kami…" />
        </Kolom>
      </fieldset>
      <Galat>{aksi.galat}</Galat>
      {bisaUbah && <button className={tombol} disabled={aksi.pending}>{aksi.pending ? "Menyimpan…" : aksi.tersimpan ? "Tersimpan ✓" : "Simpan"}</button>}
    </form>
  );
}
