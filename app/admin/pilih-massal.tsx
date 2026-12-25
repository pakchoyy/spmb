"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ListChecks } from "lucide-react";
import { Galat } from "@/components/ui";
import { useAksi } from "@/components/aksi";
import { STATUS, WARNA_STATUS } from "@/lib/pendaftar";
import { ubahStatusMassal } from "./pendaftar/actions";
import UnduhZip from "./pendaftar/unduh-zip";

const KOTAK = 'input[form="massal"]';
const dicentang = () => Array.from(document.querySelectorAll<HTMLInputElement>(`${KOTAK}:checked`), (i) => i.value);
function centangSemua(cek: boolean) {
  document.querySelectorAll<HTMLInputElement>(KOTAK).forEach((i) => { i.checked = cek; });
  document.dispatchEvent(new Event("change"));
}

/** Id pendaftar yang dicentang. Kotaknya dirender di server (atribut form="massal"), jadi dibaca dari halaman. */
function useDicentang() {
  const [ids, setIds] = useState<string[]>([]);
  useEffect(() => {
    const hitung = () => setIds(dicentang());
    hitung();
    document.addEventListener("change", hitung);
    return () => document.removeEventListener("change", hitung);
  }, []);
  return ids;
}

/** Kotak "Pilih semua" di atas daftar. */
export function PilihSemua({ jumlah }: { jumlah: number }) {
  const n = useDicentang().length;
  return (
    <label className="flex min-h-11 items-center gap-3 px-3 text-sm font-semibold print:hidden">
      <input type="checkbox" className="size-6 shrink-0 accent-[var(--biru)]" checked={n > 0 && n === jumlah} onChange={(e) => centangSemua(e.target.checked)} />
      Pilih semua di halaman ini
    </label>
  );
}

/** Bar bawah yang muncul begitu ada pendaftar dicentang. */
export default function PilihMassal({ sekolah, bisaUbah }: { sekolah: string; bisaUbah: boolean }) {
  const router = useRouter();
  const ids = useDicentang();
  const [buka, setBuka] = useState(false);
  const [status, setStatus] = useState("Diterima");
  const [catatan, setCatatan] = useState("");
  const { pending, galat, jalankan } = useAksi();
  const n = ids.length;
  const perluCatatan = status === "Ditolak" || status === "Cadangan";

  return (
    <form id="massal" hidden={n === 0} className="fixed inset-x-0 bottom-16 z-30 mb-[env(safe-area-inset-bottom)] border-t bg-white p-3 shadow-[0_-8px_24px_-12px_rgb(0_0_0/.25)] lg:bottom-0 lg:left-60 print:hidden"
      onSubmit={(e) => {
        e.preventDefault();
        if (!confirm(`Ubah status ${n} pendaftar menjadi ${status}?`)) return;
        jalankan(() => ubahStatusMassal(ids, status, catatan), () => { centangSemua(false); setBuka(false); setCatatan(""); router.refresh(); });
      }}>
      <div className="mx-auto max-w-2xl space-y-2 pb-4 lg:pb-0">
        <div className="flex items-center justify-between gap-2">
          <b>{n} anak dipilih</b>
          <button type="button" className="tautan min-h-10 px-2 text-sm" onClick={() => { centangSemua(false); setBuka(false); }}>Batal</button>
        </div>
        {buka ? (<>
          <div className="grid grid-cols-4 gap-1.5">
            {STATUS.map((x) => (
              <button key={x} type="button" aria-pressed={status === x} onClick={() => setStatus(x)}
                className={`h-11 rounded-xl border-2 text-xs font-semibold sm:text-sm ${status === x ? `${WARNA_STATUS[x]} border-current` : "border-neutral-200 bg-white"}`}>{x}</button>
            ))}
          </div>
          {perluCatatan && <input className="h-11 w-full rounded-xl border border-neutral-300 px-3" maxLength={500} placeholder="Alasan (wajib, terlihat orang tua)" value={catatan} onChange={(e) => setCatatan(e.target.value)} />}
          <Galat>{galat}</Galat>
          <button className="btn btn-utama w-full" disabled={pending}>{pending ? "Menyimpan…" : `Jadikan ${status}`}</button>
        </>) : (
          <div className={`grid gap-2 ${bisaUbah ? "grid-cols-2" : ""}`}>
            {bisaUbah && <button type="button" className="btn btn-pil btn-utama min-h-12" onClick={() => setBuka(true)}><ListChecks className="size-4" aria-hidden />Ubah status</button>}
            <UnduhZip ids={ids} nama={`pendaftar-${sekolah}-${n}-anak`} label="Unduh data" className="btn btn-pil btn-lembut min-h-12" />
          </div>
        )}
      </div>
    </form>
  );
}
