"use client";

import { useState } from "react";
import { Galat, input } from "@/components/ui";
import { useAksi } from "@/components/aksi";
import { kompres, MAKS_BYTE } from "@/lib/berkas";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { tautBerkas } from "../actions";
import { hapusBerkas, mintaUnggahAdmin, selesaiUnggahAdmin } from "../kelola-actions";

type Berkas = { id: string; jenis: string; ukuran: number };

export default function BerkasList({ id, bisaUbah, syarat, berkas }: { id: string; bisaUbah: boolean; syarat: string[]; berkas: Berkas[] }) {
  const aksi = useAksi();
  const [lain, setLain] = useState("");
  const [sibuk, setSibuk] = useState("");
  const jenis = [...new Set([...syarat, ...berkas.map((b) => b.jenis)])];

  async function buka(berkasId: string) {
    // jendela dibuka dulu (gestur klik) supaya tidak diblokir popup blocker
    const w = window.open("", "_blank");
    aksi.jalankan(async () => {
      const r = await tautBerkas(berkasId);
      if (r.ok && w) { w.location.href = r.url; return { ok: true }; }
      w?.close();
      return r.ok ? { ok: false, pesan: "Izinkan jendela baru untuk membuka berkas." } : r;
    });
  }

  function unggah(j: string, f: File | undefined) {
    if (!f) return;
    setSibuk(j);
    aksi.jalankan(async () => {
      try {
        const kecil = await kompres(f).catch((e: Error) => e);
        if (kecil instanceof Error) return { ok: false, pesan: kecil.message };
        if (kecil.size > MAKS_BYTE) return { ok: false, pesan: "PDF maksimal 2 MB. Foto dokumennya saja, nanti otomatis dikecilkan." };
        const izin = await mintaUnggahAdmin(id, j, kecil.type, kecil.size);
        if (!izin.ok) return izin;
        const { error } = await supabaseBrowser().storage.from("berkas")
          .uploadToSignedUrl(izin.path, izin.token, kecil, { contentType: kecil.type, upsert: true });
        if (error) return { ok: false, pesan: "Unggah gagal. Coba lagi." };
        return await selesaiUnggahAdmin(id, j, izin.path);
      } finally { setSibuk(""); }
    }, () => { if (j === lain.trim()) setLain(""); });
  }

  const Pilih = ({ j, label, mati = false }: { j: string; label: string; mati?: boolean }) => (
    <label className={`btn btn-pil btn-lembut shrink-0 cursor-pointer whitespace-nowrap ${aksi.pending || mati ? "pointer-events-none opacity-50" : ""}`}>
      {sibuk === j && j ? "Mengunggah…" : label}
      <input type="file" accept="image/*,application/pdf" className="sr-only" disabled={aksi.pending || mati} aria-label={`${label} ${j}`}
        onChange={(e) => { unggah(j, e.target.files?.[0]); e.target.value = ""; }} />
    </label>
  );

  return (
    <div className="space-y-2">
      {jenis.length === 0 && <p className="text-sm text-neutral-600">Jalur ini tidak meminta berkas.</p>}
      {jenis.map((j) => {
        const b = berkas.find((x) => x.jenis === j);
        return (
          <div key={j} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-neutral-50 p-3 ring-1 ring-black/5">
            <div className="min-w-0"><p className="break-words font-medium">{j}</p><p className="text-sm text-neutral-600">{b ? `${Math.round(b.ukuran / 1024)} KB` : "Belum diunggah"}</p></div>
            <div className="flex flex-wrap gap-2 print:hidden">
              {b && <button type="button" className="btn btn-pil btn-lembut" disabled={aksi.pending} onClick={() => buka(b.id)}>Buka</button>}
              {bisaUbah && Pilih({ j, label: b ? "Ganti" : "Unggah" })}
              {bisaUbah && b && <button type="button" className="btn btn-pil border-2 border-red-200 bg-white text-red-700" disabled={aksi.pending}
                onClick={() => confirm(`Hapus berkas "${j}"?`) && aksi.jalankan(() => hapusBerkas(b.id))}>Hapus</button>}
            </div>
          </div>
        );
      })}
      {bisaUbah && (
        <div className="space-y-1 rounded-2xl border-2 border-dashed border-neutral-300 p-3 print:hidden">
          <label className="block text-sm font-semibold" htmlFor="berkas-lain">Tambah berkas lain</label>
          <div className="flex items-center gap-2">
            <input id="berkas-lain" className={`${input} min-w-0`} value={lain} maxLength={80} placeholder="Contoh: Kartu Keluarga" onChange={(e) => setLain(e.target.value)} />
            {Pilih({ j: lain.trim(), label: "Pilih file", mati: !lain.trim() })}
          </div>
          <p className="text-sm text-neutral-600">Foto otomatis dikecilkan. PDF maksimal 2 MB.</p>
        </div>
      )}
      <Galat>{aksi.galat}</Galat>
    </div>
  );
}
