import Link from "next/link";
import { Kembali } from "@/components/kembali";
import { wajibPemilik } from "@/lib/pemilik";
import { tglId } from "@/lib/pendaftar";

export const dynamic = "force-dynamic";

type Pemakaian = { db_mb: number; file_mb: number; sekolah: { id: string; nama: string; mb: number; berkas: number }[] };
// Batas paket gratis Supabase. Ubah bila sudah naik ke paket Pro (8 GB database, 100 GB file).
const BATAS = { db: 500, file: 1024 };

function Meter({ label, mb, batas }: { label: string; mb: number; batas: number }) {
  const persen = Math.min(100, Math.round((mb / batas) * 100));
  const warna = persen >= 80 ? "bg-red-600" : persen >= 60 ? "bg-amber-500" : "bg-[var(--mint)]";
  return (
    <div>
      <div className="flex justify-between text-sm"><span className="font-semibold">{label}</span><span>{mb} / {batas} MB ({persen}%)</span></div>
      <div className="mt-1 h-3 overflow-hidden rounded-full bg-neutral-100"><div className={`h-full ${warna}`} style={{ width: `${Math.max(2, persen)}%` }} /></div>
    </div>
  );
}

type Baris = { id: number; sumber: string; pesan: string; url: string | null; detail: string | null; waktu: string };

export default async function GalatSuper() {
  const { svc } = await wajibPemilik();
  const [{ data }, { data: pakai }] = await Promise.all([
    svc.from("galat_log").select("id,sumber,pesan,url,detail,waktu").order("waktu", { ascending: false }).limit(200),
    svc.rpc("pemakaian_penyimpanan"),
  ]);
  const p = (pakai ?? { db_mb: 0, file_mb: 0, sekolah: [] }) as Pemakaian;
  // kelompokkan per pesan supaya error yang berulang terlihat sekali dengan jumlahnya
  const grup = new Map<string, { contoh: Baris; n: number }>();
  for (const b of (data ?? []) as Baris[]) {
    const k = `${b.sumber}|${b.pesan}`;
    const g = grup.get(k);
    if (g) g.n++; else grup.set(k, { contoh: b, n: 1 });
  }
  return (
    <main className="mx-auto w-full max-w-2xl space-y-4 px-4 pb-6 pt-4">
      <Kembali href="/super/pengaturan">Pengaturan</Kembali>
      <h1 className="font-serif text-2xl font-bold">Kondisi sistem</h1>
      <section className="space-y-3 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/5">
        <h2 className="font-bold">Penyimpanan</h2>
        <Meter label="Berkas & foto" mb={p.file_mb} batas={BATAS.file} />
        <Meter label="Database" mb={p.db_mb} batas={BATAS.db} />
        {p.file_mb >= BATAS.file * 0.8 && <p className="rounded-2xl bg-red-50 p-3 text-sm text-red-800">Hampir penuh. Naikkan Supabase ke paket Pro, atau minta sekolah mengarsipkan dan menghapus data tahun lalu.</p>}
        {p.sekolah.length > 0 && (
          <details className="text-sm">
            <summary className="cursor-pointer font-semibold text-[var(--biru)]">Pemakaian per sekolah</summary>
            <ul className="mt-2 divide-y divide-neutral-100">
              {p.sekolah.slice(0, 20).map((x) => (
                <li key={x.id} className="flex justify-between gap-2 py-2"><Link className="tautan truncate" href={`/super/sekolah/${x.id}`}>{x.nama}</Link><span className="shrink-0 text-neutral-600">{x.mb} MB · {x.berkas} file</span></li>
              ))}
            </ul>
          </details>
        )}
      </section>

      <h2 className="font-bold">Catatan error</h2>
      <p className="text-sm text-neutral-600">200 catatan terakhir, dikelompokkan per pesan. Dihapus otomatis setelah 30 hari.</p>
      <ul className="space-y-2">
        {[...grup.values()].map(({ contoh: b, n }) => (
          <li key={b.id} className="rounded-2xl bg-white p-4 text-sm shadow-sm ring-1 ring-black/5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className={`rounded-full px-2 py-0.5 font-bold ${b.sumber === "server" ? "bg-red-50 text-red-700" : "bg-[var(--kuning-muda)] text-[#8a5a00]"}`}>{b.sumber} · {n}×</span>
              <span className="text-neutral-500">terakhir {tglId(b.waktu, true)}</span>
            </div>
            <p className="mt-2 break-words font-semibold">{b.pesan}</p>
            {b.url && <p className="text-xs text-neutral-600">{b.url}</p>}
            {b.detail && <details className="mt-2"><summary className="cursor-pointer text-xs text-[var(--biru)]">Detail</summary><pre className="mt-1 max-h-60 overflow-auto whitespace-pre-wrap rounded-xl bg-neutral-50 p-2 text-[11px]">{b.detail}</pre></details>}
          </li>
        ))}
        {grup.size === 0 && <li className="rounded-2xl bg-white p-5 text-center text-sm text-neutral-600 shadow-sm ring-1 ring-black/5">Belum ada error.</li>}
      </ul>
    </main>
  );
}
