"use client";

import { useOptimistic, useState } from "react";
import { ArrowDown, ArrowUp, Pencil, Trash2 } from "lucide-react";
import { TombolIkon } from "@/components/tombol-ikon";
import { Galat, Kolom, input, tombol } from "@/components/ui";
import { useAksi } from "@/components/aksi";
import BelumSimpan from "@/components/belum-simpan";
import { paketKurang } from "@/lib/dapodik";
import { geserField, hapusField, pasangPaketMurid, simpanField } from "./actions";
import PaketMurid from "./paket-murid";

export type FieldAdmin = { id: string; label: string; tipe: string; opsi: string[] | null; wajib: boolean };
const TIPE: Record<string, string> = { teks: "Teks pendek", paragraf: "Teks panjang", angka: "Angka", tanggal: "Tanggal", pilihan: "Pilihan" };

function Editor({ fd, bisaUbah, onSelesai }: { fd?: FieldAdmin; bisaUbah: boolean; onSelesai?: (nama: string) => void }) {
  const [f, setF] = useState({ label: fd?.label ?? "", tipe: fd?.tipe ?? "teks", opsi: (fd?.opsi ?? []).join("\n"), wajib: fd?.wajib ?? true });
  const { pending, galat, jalankan } = useAksi();
  const kotor = fd ? f.label !== fd.label || f.tipe !== fd.tipe || f.wajib !== fd.wajib || f.opsi !== (fd.opsi ?? []).join("\n") : !!(f.label.trim() || f.opsi.trim());
  const nama = fd ? "Simpan" : "Simpan isian";
  const set = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }));
  return (
    <form className="space-y-3 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/5" onSubmit={(e) => {
      e.preventDefault();
      jalankan(() => simpanField({ id: fd?.id, ...f }), () => { if (!fd) setF({ label: "", tipe: "teks", opsi: "", wajib: true }); onSelesai?.(f.label.trim()); });
    }}>
      <fieldset disabled={!bisaUbah || pending} className="space-y-3">
        <Kolom label="Nama isian"><input className={input} value={f.label} maxLength={80} placeholder="Contoh: Nama orang tua" onChange={(e) => set({ label: e.target.value })} /></Kolom>
        <Kolom label="Jenis" bantu={<span className="text-neutral-600">Untuk foto/berkas (KK, akta, rapor), jangan buat di sini: atur di bagian <a href="#jalur" className="tautan">Jalur, kuota, dan berkas</a>.</span>}>
          <select className={input} value={f.tipe} onChange={(e) => set({ tipe: e.target.value })}>
            {Object.entries(TIPE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </Kolom>
        {f.tipe === "pilihan" && (
          <Kolom label="Pilihan (satu per baris)"><textarea className="min-h-20 w-full rounded-xl border border-neutral-300 bg-white p-3 outline-none focus:border-[var(--biru)] focus:ring-4 focus:ring-[var(--biru-muda)]" value={f.opsi} onChange={(e) => set({ opsi: e.target.value })} /></Kolom>
        )}
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-5" checked={f.wajib} onChange={(e) => set({ wajib: e.target.checked })} />Wajib diisi</label>
      </fieldset>
      <Galat>{galat}</Galat>
      {bisaUbah && <BelumSimpan kotor={kotor && !pending} tombol={nama} />}
      {bisaUbah && <button className={tombol} disabled={pending}>{pending ? "Menyimpan…" : nama}</button>}
    </form>
  );
}

export default function FieldForm({ fields, bisaUbah }: { fields: FieldAdmin[]; bisaUbah: boolean }) {
  const [edit, setEdit] = useState<string | null>(null);
  const [pesan, setPesan] = useState("");
  const aksi = useAksi();
  // panah terasa instan: urutan di layar berubah dulu, server menyusul
  const [urut, tukar] = useOptimistic(fields, (xs, { i, arah }: { i: number; arah: -1 | 1 }) => {
    const v = [...xs]; [v[i], v[i + arah]] = [v[i + arah], v[i]]; return v;
  });
  const geser = (i: number, arah: -1 | 1) => aksi.jalankan(() => { tukar({ i, arah }); return geserField(urut[i].id, arah); });
  return (
    <div className="space-y-3">
      <p className="text-sm text-neutral-600">Nama anak, tanggal lahir, dan WhatsApp orang tua sudah otomatis ada. Tambahkan pertanyaan lain yang sekolah butuhkan, mis. nama bapak/ibu, asal TK, alamat.</p>
      {bisaUbah && <PaketMurid kurang={paketKurang(fields.map((f) => f.label)).length} pending={aksi.pending}
        pasang={() => aksi.jalankan(pasangPaketMurid, () => setPesan("Paket data murid terpasang. Hapus isian yang tidak diperlukan."))} />}
      <ul className="space-y-2">
        {urut.map((fd, i) => (
          <li key={fd.id}>
            {edit === fd.id ? <Editor fd={fd} bisaUbah={bisaUbah} onSelesai={(n) => { setEdit(null); setPesan(`Isian "${n}" tersimpan.`); }} /> : (
              <div className="flex flex-wrap items-center justify-end gap-1.5 rounded-2xl bg-neutral-50 p-3 ring-1 ring-black/5">
                <div className="min-w-0 basis-full sm:flex-1 sm:basis-0">
                  <p className="break-words font-semibold">{fd.label}{fd.wajib && <span className="text-red-600"> *</span>}</p>
                  <p className="text-sm text-neutral-600">{TIPE[fd.tipe]}</p>
                </div>
                {bisaUbah && (<>
                  <TombolIkon ikon={ArrowUp} label={`Naikkan ${fd.label}`} disabled={i === 0 || aksi.pending} onClick={() => geser(i, -1)} />
                  <TombolIkon ikon={ArrowDown} label={`Turunkan ${fd.label}`} disabled={i === fields.length - 1 || aksi.pending} onClick={() => geser(i, 1)} />
                  <TombolIkon ikon={Pencil} label={`Ubah ${fd.label}`} onClick={() => setEdit(fd.id)} />
                  <TombolIkon ikon={Trash2} bahaya label={`Hapus ${fd.label}`} disabled={aksi.pending} onClick={() => confirm(`Hapus isian "${fd.label}"?`) && aksi.jalankan(() => hapusField(fd.id))} />
                </>)}
              </div>
            )}
          </li>
        ))}
      </ul>
      <Galat>{aksi.galat}</Galat>
      {pesan && <p role="status" className="rounded-2xl bg-green-50 p-3 text-sm font-semibold text-green-800">{pesan}</p>}
      {bisaUbah && <h3 className="pt-2 font-bold">Tambah isian baru</h3>}
      <Editor key={fields.length} bisaUbah={bisaUbah} onSelesai={(n) => setPesan(`Isian "${n}" tersimpan.`)} />
    </div>
  );
}
