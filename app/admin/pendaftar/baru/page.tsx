import Link from "next/link";
import { Kembali } from "@/components/kembali";
import { wajibAdmin } from "@/lib/sekolah-saya";
import PendaftarForm, { type Pertanyaan } from "../pendaftar-form";

export const dynamic = "force-dynamic";

export default async function Baru() {
  const { db } = await wajibAdmin();
  const [{ data: jalur }, { data: form }] = await Promise.all([
    db.from("jalur").select("id,nama").eq("aktif", true).order("nama"),
    db.from("form_field").select("label,tipe,opsi").order("urutan").order("id"),
  ]);
  return (
    <main className="mx-auto w-full max-w-2xl lg:max-w-3xl lg:pt-8 space-y-4 px-4 pb-6 pt-4">
      <Kembali href="/admin">Daftar pendaftar</Kembali>
      <h1 className="font-serif text-2xl font-bold">Tambah pendaftar</h1>
      <p className="text-sm text-neutral-600">Untuk orang tua yang mendaftar langsung di sekolah. Bisa diisi walau jadwal sudah tutup atau kuota penuh. Pertanyaan formulir diatur di <Link className="tautan" href="/admin/pengaturan#form">Pengaturan</Link>.</p>
      <PendaftarForm awal={{ nama: "", tglLahir: "", wa: "", jalur: jalur?.length === 1 ? jalur[0].id : "", isian: {} }} jalur={jalur ?? []} form={(form ?? []) as Pertanyaan[]} />
    </main>
  );
}
