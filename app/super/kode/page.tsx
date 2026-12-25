import { wajibPemilik } from "@/lib/pemilik";
import { tglId } from "@/lib/pendaftar";
import { namaPeristiwa } from "@/lib/peristiwa";
import BuatKode from "../buat-kode";

export const dynamic = "force-dynamic";

export default async function Kode() {
  const { svc } = await wajibPemilik();
  const { data: log } = await svc.from("log_langganan").select("id,peristiwa,waktu,sekolah(nama)").order("waktu", { ascending: false }).limit(25);
  return (
    <main className="mx-auto w-full max-w-2xl space-y-5 px-4 pb-6 pt-5">
      <h1 className="font-serif text-2xl font-bold">Kode aktivasi</h1>
      <BuatKode />
      <section>
        <h2 className="mb-2 font-bold">Catatan terbaru</h2>
        <ul className="divide-y divide-neutral-100 rounded-2xl bg-white text-sm shadow-sm ring-1 ring-black/5">
          {(log ?? []).map((l) => {
            const s = (Array.isArray(l.sekolah) ? l.sekolah[0] : l.sekolah) as { nama: string } | null;
            return <li key={l.id} className="p-3"><p className="font-semibold">{namaPeristiwa(l.peristiwa)}</p><p className="text-neutral-600">{s && `${s.nama}, `}{tglId(l.waktu, true)}</p></li>;
          })}
          {!log?.length && <li className="p-3 text-neutral-600">Belum ada catatan. Kode yang dibuat atau dipakai muncul di sini.</li>}
        </ul>
      </section>
    </main>
  );
}
