"use client";

import { useState } from "react";
import { Galat, tombol } from "@/components/ui";
import { useAksi } from "@/components/aksi";
import { simpanMode } from "./actions";

export default function ModeForm({ awal, bisaUbah }: { awal: boolean; bisaUbah: boolean }) {
  const [langsung, setLangsung] = useState(awal);
  const { pending, galat, jalankan } = useAksi();
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); jalankan(() => simpanMode(langsung)); }}>
      <fieldset disabled={!bisaUbah || pending} className="grid gap-2 sm:grid-cols-2">
        {([
          [true, "Langsung diterima", "Orang tua mengisi data dan mengunggah berkas sekaligus. Begitu lengkap, anak otomatis Diterima."],
          [false, "Seleksi dulu", "Admin memeriksa lalu menetapkan Diterima, Cadangan, atau Ditolak. Yang diterima bisa diminta daftar ulang."],
        ] as const).map(([v, j, t]) => (
          <button key={j} type="button" aria-pressed={langsung === v} onClick={() => setLangsung(v)}
            className={`rounded-2xl p-3 text-left ring-2 ${langsung === v ? "bg-[var(--biru-muda)] ring-[var(--biru)]" : "ring-black/10"}`}>
            <span className="block font-bold">{j}</span><span className="block text-sm text-neutral-600">{t}</span>
          </button>
        ))}
      </fieldset>
      <p className="text-sm text-neutral-600">{langsung
        ? <>Atur biodata di <a className="tautan" href="#form">Pertanyaan formulir</a> dan KK/akta di <a className="tautan" href="#jalur">Jalur &amp; syarat berkas</a>. Berlaku untuk pendaftaran berikutnya. Form daftar ulang ditutup dan jadwal pengumuman serentak dihapus.</>
        : <>Form lanjutan untuk anak yang diterima dibuka di bagian <a className="tautan" href="#daftar-ulang">Daftar ulang</a>.</>}</p>
      <Galat>{galat}</Galat>
      {bisaUbah && <button className={tombol} disabled={pending}>{pending ? "Menyimpan…" : "Simpan cara penerimaan"}</button>}
    </form>
  );
}
