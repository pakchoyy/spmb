"use client";

import { useEffect, useRef, useState } from "react";
import { BookOpen, ChevronRight, ClipboardCheck, FileUp, ImageIcon, LifeBuoy, ListPlus, Pencil, QrCode, Route, School, UserCheck, UserPlus, X, type LucideIcon } from "lucide-react";
import { IkonWa } from "@/components/ikon-merek";
import { bukaBagian } from "@/lib/buka-bagian";
import { linkWaBantuan, PESAN_WA } from "@/lib/merek";

type Menu = { ikon: LucideIcon; judul: string; teks: string; href: string };
const KUNCI = "asisten-admin";

/** Tombol Bantuan melayang: admin memilih mau apa, lalu langsung dibukakan tempatnya. */
export default function AsistenAdmin({ langsung }: { langsung: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [pernah, setPernah] = useState(true);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage hanya ada di klien
    try { setPernah(!!localStorage.getItem(KUNCI)); } catch {}
  }, []);

  const p = "/admin/pengaturan";
  const kelompok: { judul: string; isi: Menu[] }[] = [
    { judul: "Formulir pendaftaran", isi: [
      { ikon: UserCheck, judul: "Langsung diterima atau seleksi", teks: langsung ? "Sekarang: langsung diterima." : "Sekarang: seleksi dulu.", href: `${p}#mode` },
      { ikon: FileUp, judul: "Berkas yang wajib diunggah", teks: "KK, akta, pas foto, dan lainnya.", href: langsung ? `${p}#mode-berkas` : `${p}#jalur` },
      { ikon: ListPlus, judul: "Biodata yang diisi", teks: "Nama ayah, nama ibu, alamat, dan lainnya.", href: langsung ? `${p}#mode-biodata` : `${p}#form` },
      { ikon: Route, judul: "Kuota dan tanggal buka-tutup", teks: "Diatur per jalur: domisili, prestasi, dan lainnya.", href: `${p}#jalur` },
    ] },
    { judul: "Data pendaftar", isi: [
      { ikon: UserPlus, judul: "Isikan pendaftar dari sekolah", teks: "Untuk orang tua yang datang langsung.", href: "/admin/pendaftar/baru" },
      { ikon: Pencil, judul: "Ubah, hapus, atau lihat berkas", teks: "Ketuk nama anak di daftar pendaftar.", href: "/admin#daftar" },
      ...(langsung ? [] : [{ ikon: ClipboardCheck, judul: "Buka daftar ulang", teks: "Form untuk anak yang diterima.", href: `${p}#daftar-ulang` }]),
    ] },
    { judul: "Halaman sekolah", isi: [
      { ikon: School, judul: "Nama, alamat, dan WhatsApp sekolah", teks: "Yang dilihat orang tua.", href: `${p}#profil` },
      { ikon: ImageIcon, judul: "Logo dan foto sekolah", teks: "Logo, banner, dan galeri.", href: `${p}#gambar` },
      { ikon: QrCode, judul: "Bagikan link atau QR", teks: "Untuk grup WhatsApp dan brosur.", href: `${p}#qr` },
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
        <LifeBuoy className="size-5" aria-hidden />
      </button>
      <dialog ref={dialog} aria-labelledby="asisten-judul" onClick={(e) => { if (e.target === dialog.current) dialog.current?.close(); }}
        className="asisten m-0 mx-auto mt-auto max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-0 text-[var(--foreground)] shadow-2xl lg:mb-6 lg:mr-6 lg:rounded-3xl">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-black/5 bg-white px-5 py-3">
          <h2 id="asisten-judul" className="font-serif text-xl font-bold">Mau atur apa?</h2>
          <button type="button" aria-label="Tutup" className="grid size-11 place-items-center rounded-full bg-neutral-100" onClick={() => dialog.current?.close()}><X className="size-5" aria-hidden /></button>
        </div>
        <div className="space-y-4 p-4">
          {kelompok.map((k) => (
            <section key={k.judul}>
              <h3 className="mb-1 px-1 text-sm font-semibold text-neutral-600">{k.judul}</h3>
              <ul className="divide-y divide-black/5 overflow-hidden rounded-2xl bg-neutral-50 ring-1 ring-black/5">
                {k.isi.map((m) => (
                  <li key={m.judul}><a href={m.href} onClick={(e) => pergi(e, m.href)} className="flex min-h-14 items-center gap-3 p-3 active:bg-[var(--biru-muda)]">
                    <m.ikon className="size-5 shrink-0 text-[var(--biru)]" aria-hidden />
                    <span className="min-w-0 flex-1"><span className="block font-semibold">{m.judul}</span><span className="block text-sm text-neutral-600">{m.teks}</span></span>
                    <ChevronRight className="size-4 shrink-0 text-neutral-400" aria-hidden />
                  </a></li>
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
