"use client";

import { useState } from "react";
import { Galat, Kolom, input, tombol } from "@/components/ui";
import { useAksi } from "@/components/aksi";
import BelumSimpan from "@/components/belum-simpan";
import { pisahBerkas } from "@/lib/daftar-berkas";
import { hapusJalur, simpanJalur } from "./actions";

export type JalurAdmin = {
  id: string; nama: string; aktif: boolean; kuota: number | null; buka: string | null; tutup: string | null;
  syarat_berkas: string[]; terisi: number;
};
const NAMA = ["Reguler", "Domisili", "Afirmasi", "Prestasi", "Mutasi"];

// Waktu diisi dalam WIB (UTC+7), disimpan sebagai waktu absolut.
export const keWib = (iso: string | null) => (iso ? new Date(new Date(iso).getTime() + 7 * 3600e3).toISOString().slice(0, 16) : "");
export const dariWib = (v: string) => (v ? `${v}:00+07:00` : "");

function Baris({ j, bisaUbah, dipakai, onSimpan }: { j?: JalurAdmin; bisaUbah: boolean; dipakai: string[]; onSimpan: (pesan: string) => void }) {
  const [awal] = useState({
    nama: j?.nama ?? NAMA.find((n) => !dipakai.includes(n)) ?? "Domisili",
    aktif: j?.aktif ?? true, kuota: j?.kuota?.toString() ?? "", buka: keWib(j?.buka ?? null), tutup: keWib(j?.tutup ?? null),
    syarat: (j?.syarat_berkas ?? []).join("\n"),
  });
  const [f, setF] = useState(awal);
  const berkas = pisahBerkas(f.syarat);
  const inti = (x: typeof f) => JSON.stringify({ ...x, syarat: pisahBerkas(x.syarat) });
  const kotor = inti(f) !== inti(awal);
  const { pending, galat, jalankan } = useAksi();
  const terisi = j?.terisi ?? 0;
  const set = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }));

  const syarat = (
    <Kolom label="Syarat berkas (pisahkan dengan koma atau baris baru)" bantu={<span className="text-neutral-600">{berkas.length ? <>Orang tua diminta mengunggah <b>{berkas.length} berkas</b>: {berkas.join(" · ")}</> : "Contoh: Kartu Keluarga, Akta Kelahiran"}</span>}>
      <textarea className="min-h-24 w-full rounded-xl border border-neutral-300 bg-white p-3 outline-none focus:border-[var(--biru)] focus:ring-4 focus:ring-[var(--biru-muda)]" value={f.syarat} onChange={(e) => set({ syarat: e.target.value })} />
    </Kolom>
  );

  return (
    <form className="space-y-3 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/5" onSubmit={(e) => {
      e.preventDefault();
      jalankan(() => simpanJalur({ id: j?.id, nama: f.nama, aktif: f.aktif, kuota: f.kuota, buka: dariWib(f.buka), tutup: dariWib(f.tutup), syarat: berkas }),
        () => onSimpan(`Jalur ${f.nama} tersimpan.`));
    }}>
      <fieldset disabled={!bisaUbah || pending} className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <select className="h-12 rounded-xl border border-neutral-300 bg-white px-3 font-semibold" value={f.nama} onChange={(e) => set({ nama: e.target.value })}>
            {NAMA.filter((n) => n === f.nama || !dipakai.includes(n)).map((n) => <option key={n}>{n}</option>)}
          </select>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-5" checked={f.aktif} onChange={(e) => set({ aktif: e.target.checked })} />Aktif</label>
        </div>
        {terisi > 0 && <p className="text-sm text-neutral-600">Sudah ada {terisi} pendaftar.</p>}
        <Kolom label="Kuota (kosongkan bila tanpa batas)"><input className={input} inputMode="numeric" value={f.kuota} onChange={(e) => set({ kuota: e.target.value.replace(/\D/g, "") })} /></Kolom>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Kolom label="Buka (WIB)"><input type="datetime-local" className={input} value={f.buka} onChange={(e) => set({ buka: e.target.value })} /></Kolom>
          <Kolom label="Tutup (WIB)"><input type="datetime-local" className={input} value={f.tutup} onChange={(e) => set({ tutup: e.target.value })} /></Kolom>
        </div>
        {f.tutup.endsWith("T00:00") && <p className="text-sm text-amber-900">Jam 00.00 berarti tutup di awal tanggal itu. Supaya tanggal itu masih bisa mendaftar, isi 23.59.</p>}
        {syarat}
      </fieldset>
      <Galat>{galat}</Galat>
      {bisaUbah && <BelumSimpan kotor={kotor && !pending} tombol="Simpan jalur" />}
      {bisaUbah && (
        <div className="flex gap-2">
          <button className={tombol} disabled={pending}>{pending ? "Menyimpan…" : "Simpan jalur"}</button>
          {j && terisi === 0 && (
            <button type="button" className="btn btn-pil h-12 border-2 border-neutral-300 bg-white" disabled={pending}
              onClick={() => confirm(`Hapus jalur ${j.nama}?`) && jalankan(() => hapusJalur(j.id), () => onSimpan(`Jalur ${j.nama} dihapus.`))}>Hapus</button>
          )}
        </div>
      )}
    </form>
  );
}

export default function JalurForm({ jalur, bisaUbah }: { jalur: JalurAdmin[]; bisaUbah: boolean }) {
  const dipakai = jalur.map((j) => j.nama);
  const [pesan, setPesan] = useState("");
  return (
    <div className="space-y-3">
      <div className="space-y-1 rounded-2xl bg-[var(--biru-muda)] p-3 text-sm text-[var(--biru-tua)]">
          <p><b>Di sinilah berkas diatur.</b> Setiap jalur punya daftar &ldquo;Syarat berkas&rdquo; yang wajib diunggah orang tua.</p>
          <p>Tidak memakai jalur? Pilih jalur <b>Reguler</b> supaya tetap bisa meminta berkas. Tanpa jalur, formulir hanya berisi isian teks.</p>
      </div>
      {jalur.map((j) => <Baris key={JSON.stringify({ ...j, terisi: 0 })} j={j} bisaUbah={bisaUbah} dipakai={dipakai} onSimpan={setPesan} />)}
      {pesan && <p role="status" className="rounded-2xl bg-green-50 p-3 text-sm font-semibold text-green-800">{pesan} {jalur.length > 0 && <>Jalur yang sudah ada: {dipakai.join(", ")}.</>}</p>}
      {bisaUbah && dipakai.length < NAMA.length && <h3 className="pt-2 font-bold">{jalur.length ? "Tambah jalur lain (boleh dilewati)" : "Buat jalur pertama"}</h3>}
      {bisaUbah && dipakai.length < NAMA.length && <Baris key={`baru-${dipakai.length}`} bisaUbah dipakai={dipakai} onSimpan={setPesan} />}
    </div>
  );
}
