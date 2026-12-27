import Link from "next/link";
import { linkWaBantuan } from "@/lib/merek";
import { Check, ChevronDown } from "lucide-react";
import { hargaTampil, perBulan, rupiahHarga, tglPromo } from "@/lib/harga";
import { statusSaya, wajibAdmin } from "@/lib/sekolah-saya";
import { supabaseService } from "@/lib/supabase/admin";
import KodeForm from "./kode-form";
import Ajakan, { type Ajakan as AjakanData } from "./ajakan";

export const dynamic = "force-dynamic";

type St = { status: "trial" | "aktif" | "tenggang" | "nonaktif"; trial_until: string; active_until: string | null; dibatalkan: boolean; dinonaktifkan: boolean; email: string };
const HARI = 86400000;
const kini = () => Date.now();
const tgl = (d: Date) => d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });
const MANFAAT = [
  "Tidak perlu membuat web, menyewa hosting, atau membeli domain",
  "Jumlah pendaftar tidak dibatasi",
  "Semua fitur sudah termasuk",
];
const HABIS = [
  ["Sebelum habis", "Pengingat muncul di semua halaman admin, mulai 5 hari sebelum masa coba berakhir atau 30 hari sebelum langganan berakhir."],
  ["3 hari pertama", "Orang tua tidak bisa mendaftar. Anda masih bisa melihat dan mengunduh data, tetapi tidak bisa mengubahnya."],
  ["Setelah 3 hari", "Status sekolah menjadi Nonaktif. Halaman informasi sekolah dan Cek status tetap bisa dibuka."],
  ["Setelah membeli paket", "Masukkan kode aktivasi, lalu pendaftaran bisa dibuka lagi. Data sebelumnya tetap ada."],
];

export default async function Langganan({ searchParams }: PageProps<"/admin/langganan">) {
  const { t } = await searchParams;
  const tokenAktivasi = typeof t === "string" && /^[0-9a-f]{8,64}$/.test(t) ? t : null;
  const { db, sekolah } = await wajibAdmin();
  const [{ data }, { data: ajakan }] = await Promise.all([statusSaya(), db.rpc("ajakan_saya")]);
  const st = data as St | null;
  if (!st) return null;

  // tabel pengaturan hanya bisa dibaca server (service_role), tidak oleh admin sekolah
  const { data: p } = await supabaseService().from("pengaturan").select("lynk_url,harga_paket,harga_coret,promo_sampai").eq("id", 1).maybeSingle();
  const lynk = p?.lynk_url && /^https:\/\//.test(p.lynk_url) ? p.lynk_url : null;

  const harga = hargaTampil(p);
  const akhir = new Date(st.active_until ?? st.trial_until);
  const sisa = Math.max(0, Math.ceil((akhir.getTime() - kini()) / HARI));
  const sisaTenggang = Math.max(0, Math.ceil((akhir.getTime() + 3 * HARI - kini()) / HARI));
  const dikunci = st.dibatalkan || st.dinonaktifkan;

  const ringkas = {
    trial: { judul: "Masa coba (trial)", teks: `Berakhir ${tgl(akhir)} (sisa ${sisa} hari). Semua fitur aktif.`, warna: "bg-[var(--biru-muda)] text-[var(--biru-tua)]" },
    aktif: { judul: "Langganan aktif", teks: `Berlaku sampai ${tgl(akhir)} (sisa ${sisa} hari).`, warna: "bg-[var(--mint-muda)] text-[#0b6b52]" },
    tenggang: { judul: "Masa tenggang", teks: `Masa aktif habis ${tgl(akhir)}. Orang tua belum bisa mendaftar, dan data hanya bisa dilihat. Status menjadi nonaktif dalam ${sisaTenggang} hari.`, warna: "bg-[var(--kuning-muda)] text-[#8a5a00]" },
    nonaktif: { judul: "Nonaktif", teks: dikunci ? "Langganan ini dinonaktifkan oleh pemilik aplikasi." : "Orang tua belum bisa mendaftar. Data Anda tetap tersimpan dan bisa diunduh.", warna: "bg-[var(--oranye-muda)] text-[#a2401a]" },
  }[st.status];

  return (
    <main className="mx-auto w-full max-w-2xl lg:max-w-3xl lg:pt-8 space-y-4 px-4 pb-6 pt-4">
      <header className="rounded-3xl bg-[var(--biru)] p-5 text-white">
        <h1 className="font-serif text-2xl font-bold">Langganan</h1>
        <p className="mt-1 text-sm text-white/85">Status paket, pembelian, kode aktivasi, dan program ajak sekolah.</p>
      </header>

      {tokenAktivasi && (
        <section className="space-y-3 rounded-3xl bg-[var(--mint-muda)] p-5 ring-2 ring-[var(--mint)]">
          <p className="text-lg font-bold text-[#0b6b52]">Sekolah sudah terdaftar. Lanjutkan aktivasi paket</p>
          <p className="text-sm">Ketuk tombol di bawah, kode aktivasi untuk <b>{st.email}</b> akan muncul. Salin, lalu tempel di kolom &ldquo;Punya kode aktivasi?&rdquo; di halaman ini.</p>
          <Link className="btn btn-utama w-full" href={`/aktivasi?t=${tokenAktivasi}&email=${encodeURIComponent(st.email)}`}>Dapatkan kode aktivasi</Link>
        </section>
      )}

      <section className={`rounded-3xl p-5 ${ringkas.warna}`}>
        <p className="text-lg font-bold">{ringkas.judul}</p>
        <p className="mt-1 text-sm">{ringkas.teks}</p>
      </section>

      {dikunci ? (
        <p className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/5 text-sm">Hubungi pemilik aplikasi untuk mengaktifkan kembali. Kode aktivasi tidak bisa dipakai saat langganan dinonaktifkan.</p>
      ) : (<>
        <section className="space-y-4 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/5">
          <h2 className="font-bold">{st.status === "aktif" ? "Perpanjang langganan" : "Paket 1 tahun"}</h2>
          {harga && (
            <div>
              {harga.promoSampai && <p className="text-sm font-bold text-[#8a5a00]">Promo sampai {tglPromo(harga.promoSampai)}</p>}
              {harga.coret && <s className="block text-lg text-neutral-500">{rupiahHarga(harga.coret)}</s>}
              <p className="font-serif text-4xl font-bold">{rupiahHarga(harga.harga)}<span className="font-sans text-base font-normal text-neutral-600"> / tahun</span></p>
              <p className="mt-2 inline-block rounded-full bg-[var(--mint-muda)] px-3 py-1 text-sm font-bold text-[#0b6b52]">Sekitar {perBulan(harga.harga)} sebulan</p>
            </div>
          )}
          <ul className="space-y-1.5 text-sm">
            {MANFAAT.map((m) => <li key={m} className="flex gap-2"><Check className="size-5 shrink-0 text-[var(--mint)]" aria-hidden />{m}</li>)}
          </ul>
          {lynk
            ? <a href={lynk} target="_blank" rel="noopener noreferrer" className="btn btn-kuning w-full">{st.status === "aktif" ? "Perpanjang 1 tahun" : "Beli paket 1 tahun"}</a>
            : <p className="rounded-2xl bg-[var(--biru-muda)] p-3 text-sm">Tautan pembelian belum diatur. Hubungi pemilik aplikasi.</p>}
          {st.status === "aktif" && <p className="text-sm text-neutral-600">Sisa {sisa} hari tidak hangus. Masa aktif baru dihitung mulai {tgl(akhir)}.</p>}
          <div className="border-t border-neutral-100 pt-4">
            <h3 className="text-sm font-bold">Cara aktivasi</h3>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm">
              <li>Bayar paket di toko, lalu buka tautan aktivasi yang muncul.</li>
              <li>Isi email admin ini:<span className="mt-1 block w-fit max-w-full rounded-lg bg-neutral-100 px-2 py-1 text-[13px] font-semibold [overflow-wrap:anywhere]">{st.email}</span></li>
              <li>Salin kode yang muncul, lalu masukkan di bawah. Kode berlaku 1 jam.</li>
            </ol>
          </div>
          <a className="block text-center text-sm tautan" href={linkWaBantuan(`Halo, saya admin ${sekolah.nama} (${st.email}). Saya sudah bayar paket SPMB Zone tetapi belum mendapat kode aktivasi.`)} target="_blank" rel="noopener noreferrer">Sudah bayar tetapi belum dapat kode? Chat kami</a>
        </section>

        <section className="space-y-3 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/5">
          <h2 className="font-bold">Punya kode aktivasi?</h2>
          <KodeForm />
        </section>

        <details open={st.status !== "aktif"} className="group rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/5">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-bold [&::-webkit-details-marker]:hidden">
            {st.active_until ? "Kalau langganan habis" : "Kalau masa coba habis"}
            <ChevronDown className="size-5 shrink-0 text-[var(--biru)] transition group-open:rotate-180" aria-hidden />
          </summary>
          <dl className="mt-3 space-y-3 text-sm">
            {HABIS.map(([j, t]) => <div key={j}><dt className="font-semibold">{j}</dt><dd className="text-neutral-600">{t}</dd></div>)}
          </dl>
        </details>
      </>)}

      {ajakan && <Ajakan a={ajakan as AjakanData} situs={(process.env.NEXT_PUBLIC_SITE_URL ?? "https://spmbz.web.id").replace(/\/$/, "")} namaSekolah={sekolah.nama} />}

      {(st.status === "tenggang" || st.status === "nonaktif") && (
        <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/5">
          <h2 className="font-bold">Data Anda</h2>
          <p className="mt-1 text-sm text-neutral-600">Unduh semua data pendaftar sebelum atau sesudah langganan berakhir.</p>
          {/* unduhan berkas, bukan navigasi halaman */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a className="btn btn-lembut mt-3 w-full" href="/admin/pendaftar/unduh">Unduh semua data (Excel)</a>
        </section>
      )}
    </main>
  );
}
