"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Galat, Kolom, input, tombol } from "@/components/ui";
import { useAksi } from "@/components/aksi";
import { isianAngka, peringatanNik } from "@/lib/dapodik";
import { simpanPendaftar } from "./kelola-actions";

export type Pertanyaan = { label: string; tipe: string; opsi: string[] | null };
export type DataPendaftar = { id?: string; nama: string; tglLahir: string; wa: string; jalur: string; isian: Record<string, string> };

export default function PendaftarForm({ awal, jalur, form }: { awal: DataPendaftar; jalur: { id: string; nama: string }[]; form: Pertanyaan[] }) {
  const router = useRouter();
  const [f, setF] = useState(awal);
  const [setuju, setSetuju] = useState(false);
  const { pending, galat, jalankan } = useAksi();
  const set = (p: Partial<DataPendaftar>) => setF((x) => ({ ...x, ...p }));
  const isi = (k: string, v: string) => set({ isian: { ...f.isian, [k]: v } });
  const area = "min-h-24 w-full rounded-xl border border-neutral-300 bg-white p-3 text-base outline-none focus:border-[var(--biru)] focus:ring-4 focus:ring-[var(--biru-muda)]";

  return (
    <form className="space-y-4 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/5" onSubmit={(e) => {
      e.preventDefault();
      jalankan(async () => {
        const r = await simpanPendaftar({ ...f, setuju });
        if (r.ok) router.push(`/admin/pendaftar/${r.id}`);
        return r;
      });
    }}>
      <fieldset disabled={pending} className="space-y-4">
        {jalur.length > 0 && (
          <Kolom label="Jalur">
            <select className={input} value={f.jalur} onChange={(e) => set({ jalur: e.target.value })}>
              <option value="">Pilih jalur</option>{jalur.map((j) => <option key={j.id} value={j.id}>{j.nama}</option>)}
            </select>
          </Kolom>
        )}
        <Kolom label="Nama lengkap anak"><input className={input} value={f.nama} maxLength={100} required onChange={(e) => set({ nama: e.target.value })} /></Kolom>
        <Kolom label="Tanggal lahir"><input type="date" className={input} value={f.tglLahir} required onChange={(e) => set({ tglLahir: e.target.value })} /></Kolom>
        <Kolom label="WhatsApp orang tua (boleh kosong)"><input type="tel" className={input} value={f.wa} maxLength={20} placeholder="081234567890" onChange={(e) => set({ wa: e.target.value })} /></Kolom>
        {form.map((q) => {
          const v = f.isian[q.label] ?? "";
          return (
            <Kolom key={q.label} label={q.label}>
              {q.tipe === "paragraf" ? <textarea className={area} maxLength={500} value={v} onChange={(e) => isi(q.label, e.target.value)} />
                : q.tipe === "pilihan" ? (
                  <select className={input} value={v} onChange={(e) => isi(q.label, e.target.value)}>
                    <option value="">Pilih</option>{[...new Set([...(q.opsi ?? []), ...(v ? [v] : [])])].map((o) => <option key={o}>{o}</option>)}
                  </select>
                ) : <input className={input} type={q.tipe === "tanggal" ? "date" : "text"} inputMode={q.tipe === "angka" || isianAngka(q.label) ? "numeric" : undefined} maxLength={500} value={v} onChange={(e) => isi(q.label, e.target.value)} />}
              {q.label === "NIK anak" && peringatanNik(v, f.tglLahir) && <span role="status" className="mt-1 block rounded-xl bg-[var(--kuning-muda)] p-2 text-sm">{peringatanNik(v, f.tglLahir)}</span>}
            </Kolom>
          );
        })}
        {!f.id && (
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" className="mt-0.5 size-5 shrink-0" checked={setuju} onChange={(e) => setSetuju(e.target.checked)} />
            <span>Orang tua/wali sudah menyetujui data anak diproses sekolah untuk keperluan SPMB.</span>
          </label>
        )}
      </fieldset>
      <Galat>{galat}</Galat>
      <button className={tombol} disabled={pending}>{pending ? "Menyimpan…" : f.id ? "Simpan perubahan" : "Simpan, lanjut unggah berkas"}</button>
    </form>
  );
}
