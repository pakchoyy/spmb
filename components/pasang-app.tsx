"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Share } from "lucide-react";

type PromptPasang = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/**
 * Tombol kecil "Install APK" ("Install" di iPhone) di pojok kanan atas. Android/Chrome: memakai prompt bawaan browser.
 * iPhone/iPad: membuka petunjuk Bagikan → Tambahkan ke Layar Utama.
 * Tersembunyi bila sudah terpasang atau browser tidak mendukung.
 */
export default function PasangApp({ nama, ikon }: { nama: string; ikon: string }) {
  const [prompt, setPrompt] = useState<PromptPasang | null>(null);
  const [ios, setIos] = useState(false);
  const petunjuk = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- deteksi perangkat hanya di klien
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios/i.test(navigator.userAgent));
    const tangkap = (e: Event) => { e.preventDefault(); setPrompt(e as PromptPasang); };
    const terpasang = () => setPrompt(null);
    addEventListener("beforeinstallprompt", tangkap);
    addEventListener("appinstalled", terpasang);
    return () => { removeEventListener("beforeinstallprompt", tangkap); removeEventListener("appinstalled", terpasang); };
  }, []);

  if (!prompt && !ios) return null;

  async function pasang() {
    if (!prompt) return petunjuk.current?.showModal();
    await prompt.prompt();
    await prompt.userChoice;
    setPrompt(null); // prompt browser hanya bisa dipakai sekali
  }

  return (
    <>
      <button type="button" onClick={pasang} title={`Install ${nama} di HP`} className="btn btn-pil btn-kuning whitespace-nowrap print:hidden">
        <Download className="size-4" aria-hidden />{ios ? "Install" : "Install APK"}
      </button>
      {ios && (
        <dialog ref={petunjuk} aria-labelledby="pasang-judul" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
          className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl bg-white p-0 text-neutral-900 backdrop:bg-black/50">
          <div className="p-5 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ikon} alt="" width={64} height={64} loading="lazy" className="mx-auto size-16 rounded-2xl shadow-md" />
            <h2 id="pasang-judul" className="mt-3 text-lg font-bold">Pasang di layar utama</h2>
            <p className="mt-2 text-neutral-700">Ketuk tombol Bagikan <Share className="inline size-5 align-[-4px]" aria-hidden /> di Safari, lalu pilih <b>Tambahkan ke Layar Utama</b>.</p>
            <form method="dialog"><button className="btn btn-utama mt-4 w-full">Mengerti</button></form>
          </div>
        </dialog>
      )}
    </>
  );
}
