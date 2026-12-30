"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Plus } from "lucide-react";
import { Galat, Kolom, input, tombol } from "@/components/ui";
import { useAksi } from "@/components/aksi";
import { TombolIkon } from "@/components/tombol-ikon";
import { bukaNanti } from "@/lib/buka-bagian";
import { paketKurang } from "@/lib/dapodik";
import { simpanMode } from "./actions";
import PaketMurid from "./paket-murid";
import { dariWib, keWib, type JalurAdmin } from "./jalur-form";

const BERKAS = ["Kartu Keluarga", "Akta Kelahiran", "KTP Orang Tua", "Pas Foto Anak", "Ijazah TK/PAUD"];
const BIODATA = ["Nama bapak", "Nama ibu", "Alamat lengkap", "Jenis kelamin", "Tempat lahir", "NIK anak", "Agama", "Asal sekolah/TK"];

const MAKS_BIODATA = 45; // 31 isian paket Dapodik + isian sekolah sendiri

/** Yang dicentang tampil di atas sesuai urutan di formulir dan bisa digeser; sisanya pilihan yang belum dipakai. */
function Centang({ id, judul, bantu, saran, nilai, ubah, contoh, maks, children }: {
  children?: React.ReactNode; id: string; judul: string; bantu: string; saran: string[]; nilai: string[]; ubah: (v: string[]) => void; contoh: string; maks: number;
}) {
  const [baru, setBaru] = useState("");
  const [lepas, setLepas] = useState<string[]>([]);
  const kecil = nilai.map((n) => n.toLowerCase());
  const sisa = [...new Set([...saran, ...lepas])].filter((s) => !kecil.includes(s.toLowerCase()));
  const penuh = nilai.length >= maks;
  function tambah() {
    const b = baru.trim();
    if (!b || penuh) return;
    if (!kecil.includes(b.toLowerCase())) ubah([...nilai, sisa.find((x) => x.toLowerCase() === b.toLowerCase()) ?? b]);
    setBaru("");
  }
  const geser = (i: number, arah: 1 | -1) => { const v = [...nilai]; [v[i], v[i + arah]] = [v[i + arah], v[i]]; ubah(v); };
  const kotak = (p: string) => (
    <label className="flex min-h-11 min-w-0 flex-1 items-center gap-3">
      <input type="checkbox" className="size-5 shrink-0 accent-[var(--biru)]" checked={nilai.includes(p)} disabled={!nilai.includes(p) && penuh}
        onChange={(e) => { if (e.target.checked) ubah([...nilai, p]); else { setLepas([...lepas, p]); ubah(nilai.filter((x) => x !== p)); } }} />
      <span className="min-w-0 break-words">{p}</span>
    </label>
  );
  return (
    <fieldset id={id} className="scroll-mt-4 space-y-2 rounded-2xl bg-neutral-50 p-3 ring-1 ring-black/5">
      <legend className="sr-only">{judul}</legend>
      <p className="font-bold">{judul}</p>
      <p className="text-sm text-neutral-600">{bantu}</p>
      {children}
      <ol className="space-y-1.5">
        {nilai.map((p, i) => (
          <li key={p} className="flex items-center gap-1.5 rounded-xl bg-white py-1 pl-3 pr-1 ring-1 ring-black/5">
            {kotak(p)}
            <TombolIkon ikon={ArrowUp} label={`Naikkan ${p}`} disabled={i === 0} onClick={() => geser(i, -1)} />
            <TombolIkon ikon={ArrowDown} label={`Turunkan ${p}`} disabled={i === nilai.length - 1} onClick={() => geser(i, 1)} />
          </li>
        ))}
      </ol>
      {sisa.length > 0 && <ul className="px-3">{sisa.map((p) => <li key={p} className="flex">{kotak(p)}</li>)}</ul>}
      <div className="flex gap-2">
        <input className={`${input} min-w-0`} value={baru} maxLength={60} placeholder={contoh} aria-label={`Tambah ${judul}`} onChange={(e) => setBaru(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); tambah(); } }} />
        <button type="button" className="btn btn-pil btn-lembut h-12 shrink-0" onClick={tambah}><Plus className="size-4" aria-hidden />Tambah</button>
      </div>
    </fieldset>
  );
}

export default function ModeForm({ awal, grup: g0, berkas: b0, biodata: d0, reguler, jalurLain, bisaUbah }: {
  awal: boolean; grup: string; berkas: string[]; biodata: string[]; reguler: JalurAdmin | null; jalurLain: string[]; bisaUbah: boolean;
}) {
  const [langsung, setLangsung] = useState(awal);
  const [grup, setGrup] = useState(g0);
  // sekolah yang belum mengatur apa-apa langsung mendapat pilihan yang paling umum
  const [berkas, setBerkas] = useState(b0.length || awal ? b0 : BERKAS.slice(0, 2));
  const [biodata, setBiodata] = useState(d0.length || awal ? d0.map((x) => (x === "Nama ayah" && !d0.includes("Nama bapak") ? "Nama bapak" : x)) : BIODATA.slice(0, 3));
  const [kuota, setKuota] = useState(reguler?.kuota?.toString() ?? "");
  const [buka, setBuka] = useState(keWib(reguler?.buka ?? null));
  const [tutup, setTutup] = useState(keWib(reguler?.tutup ?? null));
  const kurang = paketKurang(biodata);
  const { pending, galat, jalankan } = useAksi();
  return (
    <form className="space-y-3" onSubmit={(e) => {
      e.preventDefault();
      jalankan(() => simpanMode(langsung, grup, langsung ? { berkas, biodata, kuota, buka: dariWib(buka), tutup: dariWib(tutup) } : undefined), () => { if (awal && !langsung) bukaNanti("jalur"); });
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
          {jalurLain.length > 0 && <p className="rounded-2xl bg-[var(--kuning-muda)] p-3 text-sm">Setelah disimpan, semua pendaftar baru masuk satu jalur, <b>Reguler</b>. Jalur {jalurLain.join(", ")} dimatikan; data pendaftarnya tetap ada.</p>}
          <Centang id="mode-biodata" judul="1. Biodata yang diisi" bantu="Nama anak, tanggal lahir, dan WhatsApp sudah otomatis ada. Panah untuk mengubah urutan." saran={BIODATA} nilai={biodata} ubah={setBiodata} contoh="Isian lain" maks={MAKS_BIODATA}>
            {biodata.length + kurang.length <= MAKS_BIODATA && <PaketMurid kurang={kurang.length} pasang={() => setBiodata([...biodata, ...kurang])} />}
          </Centang>
          <Centang id="mode-berkas" judul="2. Berkas yang diunggah" bantu="Yang dicentang wajib diunggah di formulir." saran={BERKAS} nilai={berkas} ubah={setBerkas} contoh="Berkas lain" maks={15} />
          <div id="mode-kuota" className="scroll-mt-4 space-y-3 rounded-2xl bg-neutral-50 p-3 ring-1 ring-black/5">
            <p className="font-bold">3. Kuota dan tanggal (boleh kosong)</p>
            {!!reguler?.terisi && <p className="text-sm text-neutral-600">Sudah ada {reguler.terisi} pendaftar.</p>}
            <Kolom label="Kuota siswa"><input className={input} inputMode="numeric" placeholder="Tanpa batas" value={kuota} onChange={(e) => setKuota(e.target.value.replace(/\D/g, ""))} /></Kolom>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Kolom label="Buka (WIB)"><input type="datetime-local" className={input} value={buka} onChange={(e) => setBuka(e.target.value)} /></Kolom>
              <Kolom label="Tutup (WIB)"><input type="datetime-local" className={input} value={tutup} onChange={(e) => setTutup(e.target.value)} /></Kolom>
            </div>
          </div>
        </>) : <p className="text-sm text-neutral-600">{awal ? "Setelah disimpan, bagian Jalur, kuota, dan berkas terbuka di bawah. Di sana tanggal dan kuota Domisili, Afirmasi, Prestasi diatur." : <>Tanggal, kuota, dan berkas tiap jalur diatur di <a className="tautan" href="#jalur">Jalur, kuota, dan berkas</a>.</>}</p>}
        <div id="mode-grup" className="scroll-mt-4 rounded-2xl bg-neutral-50 p-3 ring-1 ring-black/5">
          <Kolom label={`${langsung ? "4. " : ""}Link grup WhatsApp (boleh kosong)`} bantu={<span className="text-neutral-600">Tombol Gabung grup muncul hanya untuk anak yang sudah Diterima.</span>}>
            <input className={input} inputMode="url" value={grup} maxLength={200} placeholder="https://chat.whatsapp.com/…" onChange={(e) => setGrup(e.target.value)} />
          </Kolom>
        </div>
        {langsung && !awal && <p className="text-sm text-neutral-600">Form daftar ulang ditutup dan jadwal pengumuman serentak dihapus.</p>}
      </fieldset>
      <Galat>{galat}</Galat>
      {bisaUbah && <button className={tombol} disabled={pending}>{pending ? "Menyimpan…" : awal && !langsung ? "Simpan, lanjut atur jalur" : "Simpan"}</button>}
    </form>
  );
}
