import type { Metadata } from "next";
import MenuAdmin from "@/components/menu-admin";
import AsistenAdmin from "@/components/asisten-admin";
import PengingatLangganan from "@/components/pengingat-langganan";
import { pengingatLangganan } from "@/lib/pengingat";
import Toaster from "@/components/toast";
import { statusSaya, wajibAdmin } from "@/lib/sekolah-saya";

export const metadata: Metadata = { manifest: "/api/manifest-admin", appleWebApp: { capable: true, title: "Admin SPMB", statusBarStyle: "default" } };

export default async function LayoutAdmin({ children }: { children: React.ReactNode }) {
  const { db, sekolah } = await wajibAdmin();
  // jumlah pendaftar yang belum diperiksa, untuk tanda merah di menu
  const [{ count: baru }, { data: s }, { data: st }] = await Promise.all([
    db.from("pendaftar").select("id", { count: "exact", head: true }).eq("status", "Baru").eq("diarsip", false),
    db.from("sekolah").select("daftar_ulang").eq("id", sekolah.id).maybeSingle(),
    statusSaya(),
  ]);
  const pengingat = pengingatLangganan(st);
  return (
    <div className="min-h-screen pb-40 lg:pb-24 lg:pl-60">
      {pengingat && <PengingatLangganan p={pengingat} />}
      {children}
      <AsistenAdmin langsung={!!(s?.daftar_ulang as { langsung?: boolean } | null)?.langsung} />
      <Toaster />
      <MenuAdmin slug={sekolah.slug} baru={baru ?? 0} />
    </div>
  );
}
