import Link from "next/link";
import { Activity, ChevronRight } from "lucide-react";
import { wajibPemilik } from "@/lib/pemilik";
import { CORET_BAWAAN } from "@/lib/harga";
import Form from "./form";
import TautanAktivasi from "./tautan-aktivasi";

export const dynamic = "force-dynamic";

export default async function Pengaturan() {
  const { svc } = await wajibPemilik();
  const { data: p } = await svc.from("pengaturan").select("*").eq("id", 1).single();
  return (
    <main className="mx-auto w-full max-w-2xl space-y-4 px-4 pb-6 pt-5">
      <h1 className="font-serif text-2xl font-bold">Pengaturan</h1>
      <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/5">
        <h2 className="mb-4 font-bold">Harga, toko, dan komisi</h2>
        <Form awal={{ lynk: p?.lynk_url ?? "", harga: String(p?.harga_paket ?? ""), coret: String(p?.harga_coret ?? CORET_BAWAAN), promo: p?.promo_sampai ? new Date(new Date(p.promo_sampai).getTime() + 7 * 3600000).toISOString().slice(0, 16) : "", komisi: String(p?.komisi_nominal ?? 7000), batas: String(p?.batas_pencairan ?? 25000) }} />
      </section>
      <TautanAktivasi url={`${(process.env.NEXT_PUBLIC_SITE_URL ?? "https://spmbz.web.id").replace(/\/$/, "")}/aktivasi?t=${p?.token_aktivasi ?? ""}`} />
      <Link href="/super/galat" className="flex items-center gap-3 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/5">
        <Activity className="size-6 shrink-0 text-[var(--biru)]" aria-hidden />
        <span className="flex-1"><b className="block">Kondisi sistem</b><span className="text-sm text-neutral-600">Sisa penyimpanan dan catatan error</span></span>
        <ChevronRight className="size-5" aria-hidden />
      </Link>
    </main>
  );
}
