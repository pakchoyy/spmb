"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, BookOpen, ChevronDown, CircleHelp, X } from "lucide-react";
import { IkonWa } from "@/components/ikon-merek";
import { bukaBagian } from "@/lib/buka-bagian";
import { linkWaBantuan, PESAN_WA } from "@/lib/merek";

type Tanya = { t: string; j: string; href: string; ke: string };
const KUNCI = "asisten-admin";

/** Tombol tanya melayang: ketuk pertanyaan, baca jawabannya, lalu langsung dibukakan tempatnya. */
export default function AsistenAdmin({ langsung }: { langsung: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [pernah, setPernah] = useState(true);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage hanya ada di klien
    try { setPernah(!!localStorage.getItem(KUNCI)); } catch {}
  }, []);

  const p = "/admin/pengaturan";
  const kelompok: { judul: string; isi: Tanya[] }[] = [
    { judul: "Formulir pendaftaran", isi: [
      { t: "Apa beda langsung diterima dan seleksi?", j: `Langsung diterima: begitu data dan berkas lengkap, anak otomatis Diterima. Seleksi: admin yang menetapkan hasilnya. Sekolah Anda sekarang memakai ${langsung ? "langsung diterima" : "seleksi"}.`, href: `${p}#mode`, ke: "Buka cara penerimaan" },
      { t: "Bagaimana mengatur biodata yang diisi?", j: langsung ? "Centang isian yang diperlukan, misalnya nama bapak dan alamat. Geser urutannya dengan panah, lalu Simpan." : "Tambahkan isian yang diperlukan, misalnya nama bapak dan alamat. Geser urutannya dengan panah.", href: langsung ? `${p}#mode-biodata` : `${p}#form`, ke: "Atur biodata" },
      { t: "Bagaimana meminta KK, akta, atau berkas lain?", j: langsung ? "Centang berkas yang wajib diunggah, lalu Simpan. Berkas yang tidak ada di daftar bisa ditambah sendiri." : "Tulis nama berkas di Syarat berkas pada setiap jalur, satu per baris.", href: langsung ? `${p}#mode-berkas` : `${p}#jalur`, ke: "Atur berkas" },
      { t: "Bagaimana membatasi kuota dan tanggal?", j: "Isi kuota, tanggal buka, dan tanggal tutup. Kalau dikosongkan, pendaftaran tanpa batas. Bisa diubah kapan saja, misalnya untuk memperpanjang.", href: langsung ? `${p}#mode-kuota` : `${p}#jalur`, ke: "Atur kuota" },
      { t: "Bagaimana mengarahkan orang tua ke grup WhatsApp?", j: "Tempel link undangan grup. Tombol Gabung grup muncul untuk anak yang sudah Diterima.", href: `${p}#mode-grup`, ke: "Isi link grup" },
    ] },
    { judul: "Data pendaftar", isi: [
      { t: "Orang tua datang ke sekolah, bisa diisikan?", j: "Bisa. Admin mengisi data dan mengunggah berkasnya, walau pendaftaran sudah tutup.", href: "/admin/pendaftar/baru", ke: "Tambah pendaftar" },
      { t: "Bagaimana mengubah, menghapus, atau melihat berkas?", j: "Di daftar pendaftar, ikon pensil untuk mengubah dan ikon tempat sampah untuk menghapus. Ketuk nama anak untuk melihat data dan berkasnya.", href: "/admin#daftar", ke: "Buka daftar pendaftar" },
      { t: "Bagaimana mengunduh semua berkas?", j: "Tekan Unduh semua pendaftar (ZIP) di atas daftar. Isinya data Excel dan satu folder berkas per anak. Kalau hanya perlu beberapa, centang anaknya lalu tekan Unduh data.", href: "/admin#daftar", ke: "Buka daftar pendaftar" },
      ...(langsung ? [] : [{ t: "Bagaimana membuka daftar ulang?", j: "Nyalakan form daftar ulang. Form muncul di Cek status untuk anak yang Diterima.", href: `${p}#daftar-ulang`, ke: "Atur daftar ulang" }]),
    ] },
    { judul: "Halaman sekolah", isi: [
      { t: "Bagaimana mengganti nama, alamat, atau nomor WhatsApp?", j: "Ubah di Profil sekolah, lalu Simpan profil.", href: `${p}#profil`, ke: "Buka profil" },
      { t: "Bagaimana memasang logo dan foto?", j: "Pasang logo, satu banner, dan beberapa foto galeri. Foto dikecilkan otomatis.", href: `${p}#gambar`, ke: "Pasang foto" },
      { t: "Bagaimana membagikan link pendaftaran?", j: "Salin link atau unduh QR untuk grup WhatsApp dan brosur.", href: `${p}#qr`, ke: "Buka QR dan tautan" },
    ] },
  ];

  function buka() {
    dialog.current?.showModal();
    setPernah(true);
    try { localStorage.setItem(KUNCI, "1"); } catch {}
  }
  function pergi(e: React.MouseEvent, href: string) {
    dialog.current?.close();
    const [jalan, hash] = href.split("#");
    // sudah di halaman yang sama: buka bagiannya tanpa memuat ulang
    if (hash && location.pathname === jalan && bukaBagian(hash)) { e.preventDefault(); history.replaceState(history.state, "", href); }
  }

  return (
    <div className="print:hidden">
      <button type="button" onClick={buka} aria-haspopup="dialog" aria-label="Bantuan"
        className={`fixed bottom-20 right-3 z-20 mb-[env(safe-area-inset-bottom)] grid size-11 place-items-center rounded-full bg-[var(--kuning)] text-[#1b1b1b] shadow-md shadow-black/20 transition active:scale-95 lg:bottom-6 lg:right-6 ${pernah ? "" : "asisten-denyut"}`}>
        <CircleHelp className="size-6" aria-hidden />
      </button>
      <dialog ref={dialog} aria-labelledby="asisten-judul" onClick={(e) => { if (e.target === dialog.current) dialog.current?.close(); }}
        className="asisten m-0 mx-auto mt-auto max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-0 text-[var(--foreground)] shadow-2xl lg:mb-6 lg:mr-6 lg:rounded-3xl">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-black/5 bg-white px-5 py-3">
          <h2 id="asisten-judul" className="font-serif text-xl font-bold">Ada yang bingung?</h2>
          <button type="button" aria-label="Tutup" className="grid size-11 place-items-center rounded-full bg-neutral-100" onClick={() => dialog.current?.close()}><X className="size-5" aria-hidden /></button>
        </div>
        <div className="space-y-4 p-4">
          {kelompok.map((k) => (
            <section key={k.judul}>
              <h3 className="mb-1 px-1 text-sm font-semibold text-neutral-600">{k.judul}</h3>
              <ul className="divide-y divide-black/5 overflow-hidden rounded-2xl bg-neutral-50 ring-1 ring-black/5">
                {k.isi.map((m) => (
                  <li key={m.t}><details name="tanya" className="akordeon">
                    <summary className="flex min-h-14 items-center gap-3 p-3">
                      <span className="min-w-0 flex-1 font-semibold">{m.t}</span>
                      <ChevronDown className="akordeon-panah size-5 shrink-0 text-neutral-500 transition-transform" aria-hidden />
                    </summary>
                    <div className="space-y-3 px-3 pb-4">
                      <p className="text-neutral-700">{m.j}</p>
                      <a href={m.href} onClick={(e) => pergi(e, m.href)} className="btn btn-utama w-full">{m.ke}<ArrowRight className="size-4" aria-hidden /></a>
                    </div>
                  </details></li>
                ))}
              </ul>
            </section>
          ))}
          <div className="grid gap-2 sm:grid-cols-2">
            <a href={linkWaBantuan(PESAN_WA.sekolah)} target="_blank" rel="noopener noreferrer" className="btn btn-wa w-full"><IkonWa className="size-5" aria-hidden />Tanya lewat WhatsApp</a>
            <a href="/cara-pakai" target="_blank" className="btn btn-lembut w-full"><BookOpen className="size-5" aria-hidden />Cara pakai bergambar</a>
          </div>
        </div>
      </dialog>
    </div>
  );
}
