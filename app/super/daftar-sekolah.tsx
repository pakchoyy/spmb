"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight, Search } from "lucide-react";
import { IkonWa } from "@/components/ikon-merek";

export type SekolahRingkas = {
  id: string; nama: string; slug: string; email: string; status: string; dibatalkan: boolean; sisa: number; akhir: string; pendaftar: number; wa: string | null;
};
const LABEL: Record<string, { teks: string; gaya: string }> = {
  trial: { teks: "Trial", gaya: "bg-[var(--biru-muda)] text-[var(--biru-tua)]" },
  aktif: { teks: "Aktif", gaya: "bg-[var(--mint-muda)] text-[#0b6b52]" },
  tenggang: { teks: "Tenggang", gaya: "bg-[var(--kuning-muda)] text-[#6f4800]" },
  nonaktif: { teks: "Nonaktif", gaya: "bg-[var(--oranye-muda)] text-[#8f3614]" },
};
/** Perlu dihubungi: masa coba tinggal 5 hari, langganan tinggal 30 hari, atau baru habis. */
const segera = (s: SekolahRingkas) => (s.status === "trial" && s.sisa <= 5) || (s.status === "aktif" && s.sisa <= 30) || s.status === "tenggang";

/** Pencarian dan saringan berjalan di HP, jadi hasilnya muncul seketika. */
export default function DaftarSekolah({ sekolah }: { sekolah: SekolahRingkas[] }) {
  const [pilih, setPilih] = useState("semua");
  const [q, setQ] = useState("");
  const kata = q.trim().toLowerCase();
  const cocok = (s: SekolahRingkas, k: string) => k === "semua" || (k === "segera" ? segera(s) : s.status === k);
  const saringan = [["semua", "Semua"], ["segera", "Segera habis"], ...Object.entries(LABEL).map(([k, v]) => [k, v.teks])]
    .map(([k, teks]) => ({ k, teks, n: sekolah.filter((s) => cocok(s, k)).length })).filter((x) => x.k === "semua" || x.n > 0);
  const tampil = sekolah.filter((s) => cocok(s, pilih) && (!kata || `${s.nama} ${s.slug} ${s.email}`.toLowerCase().includes(kata)));

  return (
    <section className="space-y-3">
      <label className="relative block"><Search className="absolute left-3 top-3.5 size-5 text-neutral-400" aria-hidden />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari sekolah" placeholder="Cari nama atau email" className="h-12 w-full rounded-xl border border-neutral-300 bg-white pl-10 pr-3" />
      </label>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Saring status">
        {saringan.map((x) => (
          <button key={x.k} type="button" aria-pressed={pilih === x.k} onClick={() => setPilih(x.k)}
            className={`btn btn-pil ${pilih === x.k ? "bg-[var(--biru)] text-white" : "bg-white text-neutral-700 ring-1 ring-black/10"}`}>{x.teks} <span className={pilih === x.k ? "text-white/80" : "text-neutral-500"}>{x.n}</span></button>
        ))}
      </div>
      <ul className="space-y-3">
        {tampil.map((s) => (
          <li key={s.id} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
            <div className="flex items-start justify-between gap-3">
              <h2 className="min-w-0 font-bold leading-snug [overflow-wrap:anywhere]">{s.nama}</h2>
              <span className={`shrink-0 rounded-full px-3 py-0.5 text-xs font-bold ${LABEL[s.status]?.gaya ?? ""}`}>{s.dibatalkan ? "Dibatalkan" : LABEL[s.status]?.teks ?? s.status}</span>
            </div>
            <p className={`mt-1 text-sm ${segera(s) ? "font-semibold text-[#8f3614]" : "text-neutral-600"}`}>{s.sisa > 0 ? `Sisa ${s.sisa} hari, sampai ${s.akhir}` : `Habis ${s.akhir}`}</p>
            <p className="text-sm text-neutral-600">{s.pendaftar} pendaftar</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {s.wa ? <a href={s.wa} target="_blank" rel="noopener noreferrer" className="btn btn-pil btn-wa"><IkonWa className="size-4" aria-hidden />Chat WA</a>
                : <span className="grid place-items-center rounded-full bg-neutral-100 px-2 text-center text-xs text-neutral-600">Belum ada nomor WA</span>}
              <Link href={`/super/sekolah/${s.id}`} className="btn btn-pil btn-lembut">Kelola<ChevronRight className="size-4" aria-hidden /></Link>
            </div>
          </li>
        ))}
        {tampil.length === 0 && <li className="rounded-2xl bg-white p-5 text-center text-sm text-neutral-600 shadow-sm ring-1 ring-black/5">{sekolah.length ? "Tidak ada sekolah yang cocok. Ganti kata kunci atau saringan." : "Belum ada sekolah yang mendaftar."}</li>}
      </ul>
    </section>
  );
}
