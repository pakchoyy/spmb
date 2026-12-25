import Link from "next/link";
import { ChevronRight, LogOut } from "lucide-react";
import { wajibPemilik } from "@/lib/pemilik";
import { tglId } from "@/lib/pendaftar";
import { linkWaSekolah, pesanFollowUp } from "@/lib/merek";
import DaftarSekolah, { type SekolahRingkas } from "./daftar-sekolah";

export const dynamic = "force-dynamic";

type Baris = {
  id: string; slug: string; nama: string; email: string | null; dibuat_pada: string; status: string;
  trial_until: string | null; active_until: string | null; dibatalkan: boolean; jumlah_pendaftar: number;
};
const kini = () => Date.now();

export default async function Super() {
  const { svc } = await wajibPemilik();
  const [{ data }, { count: masukan }, { data: kontak }] = await Promise.all([
    svc.rpc("ringkasan_sekolah"),
    svc.from("masukan").select("id", { count: "exact", head: true }).eq("selesai", false),
    svc.from("sekolah").select("id,kontak_wa"),
  ]);
  const wa = new Map((kontak ?? []).map((k: { id: string; kontak_wa: string | null }) => [k.id, k.kontak_wa]));
  const sekolah: SekolahRingkas[] = ((data ?? []) as Baris[]).map((s) => {
    const akhir = s.active_until ?? s.trial_until;
    const sisa = akhir ? Math.ceil((new Date(akhir).getTime() - kini()) / 86400000) : 0;
    return {
      id: s.id, nama: s.nama, slug: s.slug, email: s.email ?? "", status: s.status, dibatalkan: s.dibatalkan, sisa, pendaftar: s.jumlah_pendaftar,
      akhir: akhir ? tglId(akhir) : "-", wa: linkWaSekolah(wa.get(s.id), pesanFollowUp(s.nama, s.status)),
    };
  });

  return (
    <main className="mx-auto w-full max-w-3xl space-y-5 px-4 pb-6 pt-5">
      <header className="flex items-center justify-between gap-4">
        <div><p className="text-sm text-neutral-600">Pemilik aplikasi</p><h1 className="font-serif text-2xl font-bold">Sekolah</h1></div>
        <form action="/keluar" method="post"><button className="btn btn-pil bg-white text-neutral-700 ring-1 ring-black/10"><LogOut className="size-4" aria-hidden />Keluar</button></form>
      </header>
      {!!masukan && (
        <Link href="/super/masukan" className="flex items-center gap-3 rounded-2xl bg-[var(--kuning-muda)] p-4 font-semibold text-[#6f4800]">
          <span className="flex-1">{masukan} masukan sekolah belum dibaca</span><ChevronRight className="size-5" aria-hidden />
        </Link>
      )}
      <DaftarSekolah sekolah={sekolah} />
    </main>
  );
}
