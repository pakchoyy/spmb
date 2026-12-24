"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Galat, input, tombol } from "@/components/ui";
import { useAksi } from "@/components/aksi";
import { simpanMode } from "./actions";

const BERKAS = ["Kartu Keluarga", "Akta Kelahiran", "KTP Orang Tua", "Pas Foto Anak", "Ijazah TK/PAUD"];
const BIODATA = ["Nama ayah", "Nama ibu", "Alamat lengkap", "Jenis kelamin", "Tempat lahir", "NIK anak", "Agama", "Asal sekolah/TK"];

/** Daftar centang + tambah sendiri. Yang sudah tersimpan selalu ikut tampil, ditulis persis seperti di pengaturan. */
function Centang({ id, judul, bantu, saran, nilai, ubah, contoh, maks }: {
  id: string; judul: string; bantu: string; saran: string[]; nilai: string[]; ubah: (v: string[]) => void; contoh: string; maks: number;
}) {
  const [baru, setBaru] = useState("");
  const [pilihan, setPilihan] = useState(() => {
    const kecil = nilai.map((n) => n.toLowerCase());
    return [...nilai, ...saran.filter((s) => !kecil.includes(s.toLowerCase()))];
  });
  function tambah() {
    const b = baru.trim();
    if (!b) return;
    const ada = pilihan.find((x) => x.toLowerCase() === b.toLowerCase());
    if (!ada) setPilihan([...pilihan, b]);
    if (!nilai.includes(ada ?? b)) ubah([...nilai, ada ?? b]);
    setBaru("");
  }
  return (
    <fieldset id={id} className="scroll-mt-4 space-y-2 rounded-2xl bg-neutral-50 p-3 ring-1 ring-black/5">
      <legend className="sr-only">{judul}</legend>
      <p className="font-bold">{judul}</p>
      <p className="text-sm text-neutral-600">{bantu}</p>
      <ul>
        {pilihan.map((p) => (
          <li key={p}><label className="flex min-h-11 items-center gap-3">
            <input type="checkbox" className="size-5 shrink-0 accent-[var(--biru)]" checked={nilai.includes(p)} disabled={!nilai.includes(p) && nilai.length >= maks}
              onChange={(e) => ubah(e.target.checked ? [...nilai, p] : nilai.filter((x) => x !== p))} />{p}
          </label></li>
        ))}
      </ul>
      <div className="flex gap-2">
        <input className={`${input} min-w-0`} value={baru} maxLength={60} placeholder={contoh} aria-label={`Tambah ${judul}`} onChange={(e) => setBaru(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); tambah(); } }} />
        <button type="button" className="btn btn-pil btn-lembut h-12 shrink-0" onClick={tambah}><Plus className="size-4" aria-hidden />Tambah</button>
      </div>
    </fieldset>
  );
}

export default function ModeForm({ awal, berkas: b0, biodata: d0, banyakJalur, beda, bisaUbah }: {
  awal: boolean; berkas: string[]; biodata: string[]; banyakJalur: boolean; beda: boolean; bisaUbah: boolean;
}) {
  const [langsung, setLangsung] = useState(awal);
  // sekolah yang belum mengatur apa-apa langsung mendapat pilihan yang paling umum
  const [berkas, setBerkas] = useState(b0.length || awal ? b0 : BERKAS.slice(0, 2));
  const [biodata, setBiodata] = useState(d0.length || awal ? d0 : BIODATA.slice(0, 3));
  const [diubah, setDiubah] = useState(false);
  const { pending, galat, jalankan } = useAksi();
  return (
    <form className="space-y-3" onSubmit={(e) => {
      e.preventDefault();
      jalankan(() => simpanMode(langsung, langsung ? { berkas: beda && !diubah ? null : berkas, biodata } : undefined));
    }}>
      <fieldset disabled={!bisaUbah || pending} className="space-y-3">
        <div className="grid gap-2 sm:grid-cols-2">
          {([
            [true, "Langsung diterima", "Orang tua mengisi data dan mengunggah berkas sekaligus. Begitu lengkap, anak otomatis Diterima."],
            [false, "Seleksi dulu", "Admin memeriksa lalu menetapkan Diterima, Cadangan, atau Ditolak. Yang diterima bisa diminta daftar ulang."],
          ] as const).map(([v, j, t]) => (
            <button key={j} type="button" aria-pressed={langsung === v} onClick={() => setLangsung(v)}
              className={`rounded-2xl p-3 text-left ring-2 ${langsung === v ? "bg-[var(--biru-muda)] ring-[var(--biru)]" : "ring-black/10"}`}>
              <span className="block font-bold">{j}</span><span className="block text-sm text-neutral-600">{t}</span>
            </button>
          ))}
        </div>
        {langsung ? (<>
          <Centang id="mode-berkas" judul="1. Berkas yang diunggah" bantu={`Yang dicentang wajib diunggah di formulir${banyakJalur ? ", berlaku untuk semua jalur" : ""}.`} saran={BERKAS} nilai={berkas} ubah={(v) => { setBerkas(v); setDiubah(true); }} contoh="Berkas lain" maks={15} />
          {beda && !diubah && <p className="rounded-2xl bg-[var(--kuning-muda)] p-3 text-sm">Saat ini berkas tiap jalur berbeda. Kalau centang di atas diubah, semua jalur jadi sama. Untuk membedakan, atur di <a className="tautan" href="#jalur">Jalur &amp; syarat berkas</a>.</p>}
          <Centang id="mode-biodata" judul="2. Biodata yang diisi" bantu="Nama anak, tanggal lahir, dan WhatsApp sudah otomatis ada." saran={BIODATA} nilai={biodata} ubah={setBiodata} contoh="Isian lain" maks={40} />
          <p className="text-sm text-neutral-600">Berlaku untuk pendaftaran berikutnya. Form daftar ulang ditutup dan jadwal pengumuman serentak dihapus.</p>
        </>) : <p className="text-sm text-neutral-600">Berkas diatur di <a className="tautan" href="#jalur">Jalur &amp; syarat berkas</a>. Form untuk anak yang diterima dibuka di bagian Daftar ulang.</p>}
      </fieldset>
      <Galat>{galat}</Galat>
      {bisaUbah && <button className={tombol} disabled={pending}>{pending ? "Menyimpan…" : "Simpan"}</button>}
    </form>
  );
}
