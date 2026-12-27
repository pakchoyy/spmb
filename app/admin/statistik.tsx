import { BarChart3 } from "lucide-react";

/** Jumlah pendaftar aktif per tanggal WIB (YYYY-MM-DD) dan per id jalur; bentuk hasil RPC statistik_saya. */
export type DataStatistik = { hari: Record<string, number>; jalur: Record<string, number> };
type Jalur = { id: string; nama: string; kuota: number | null };

const HARI = 14;
const tglWib = (ms: number) => new Date(ms + 7 * 3600000).toISOString().slice(0, 10);

/** Cadangan selama migrasi 0041 belum dijalankan di Supabase. Hapus setelah itu. */
export function hitungStatistik(baris: { dibuat_pada: string; jalur_id: string | null }[]): DataStatistik {
  const d: DataStatistik = { hari: {}, jalur: {} };
  for (const b of baris) {
    const h = tglWib(Date.parse(b.dibuat_pada));
    d.hari[h] = (d.hari[h] ?? 0) + 1;
    if (b.jalur_id) d.jalur[b.jalur_id] = (d.jalur[b.jalur_id] ?? 0) + 1;
  }
  return d;
}

/** Statistik sederhana pendaftar aktif: per hari (14 hari), per jalur, tanpa pustaka grafik. */
export default function Statistik({ data, jalur, kini }: { data: DataStatistik; jalur: Jalur[]; kini: number }) {
  const hari = Array.from({ length: HARI }, (_, i) => {
    const tgl = tglWib(kini - (HARI - 1 - i) * 86400000);
    return { tgl, n: data.hari[tgl] ?? 0 };
  });
  const maks = Math.max(1, ...hari.map((h) => h.n));
  const total14 = hari.reduce((a, h) => a + h.n, 0);
  const maksJalur = Math.max(1, ...jalur.map((j) => Math.max(j.kuota ?? 0, data.jalur[j.id] ?? 0)));

  return (
    <details className="group rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/5 print:hidden">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 font-bold [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2"><BarChart3 className="size-5 text-[var(--biru)]" aria-hidden />Statistik</span>
        <span className="text-sm font-normal text-neutral-600">{total14} pendaftar dalam {HARI} hari</span>
      </summary>

      <h3 className="mt-4 text-sm font-semibold text-neutral-600">Pendaftar per hari</h3>
      <div className="mt-2 flex h-32 items-end gap-1" role="img" aria-label={`Grafik pendaftar ${HARI} hari terakhir, total ${total14}`}>
        {hari.map(({ tgl, n }) => (
            <div key={tgl} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
              {n > 0 && <span className="text-[10px] font-bold text-neutral-700">{n}</span>}
              <div className="w-full rounded-t-md bg-[var(--biru)]" style={{ height: `${(n / maks) * 85}%`, minHeight: n ? 4 : 2, opacity: n ? 1 : 0.15 }} />
            </div>
        ))}
      </div>
      <div className="mt-1 flex gap-1 text-center text-[10px] text-neutral-500">
        {hari.map(({ tgl }, i) => <span key={tgl} className="flex-1">{i % 2 === HARI % 2 ? "" : Number(tgl.slice(8))}</span>)}
      </div>

      {jalur.length > 0 && (<>
        <h3 className="mt-5 text-sm font-semibold text-neutral-600">Per jalur</h3>
        <ul className="mt-2 space-y-2">
          {jalur.map((j) => {
            const n = data.jalur[j.id] ?? 0;
            return (
              <li key={j.id} className="text-sm">
                <div className="flex justify-between"><span className="font-semibold">{j.nama}</span><span>{n}{j.kuota != null && ` / ${j.kuota}`}</span></div>
                <div className="relative mt-1 h-3 overflow-hidden rounded-full bg-neutral-100">
                  {j.kuota != null && <div className="absolute inset-y-0 left-0 bg-[var(--biru-muda)]" style={{ width: `${(j.kuota / maksJalur) * 100}%` }} />}
                  <div className="absolute inset-y-0 left-0 rounded-full bg-[var(--mint)]" style={{ width: `${(n / maksJalur) * 100}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      </>)}
    </details>
  );
}
