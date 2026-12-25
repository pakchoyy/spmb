import Toaster from "@/components/toast";
import MenuSuper from "@/components/menu-super";
import { wajibPemilik } from "@/lib/pemilik";

export default async function LayoutSuper({ children }: { children: React.ReactNode }) {
  const { svc } = await wajibPemilik();
  const { count } = await svc.from("masukan").select("id", { count: "exact", head: true }).eq("selesai", false);
  return (
    <div className="min-h-screen pb-28 lg:pb-10 lg:pl-60">
      {children}
      <Toaster />
      <MenuSuper masukan={count ?? 0} />
    </div>
  );
}
