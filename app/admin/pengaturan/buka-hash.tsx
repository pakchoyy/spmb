"use client";

import { useEffect } from "react";
import { bukaBagian } from "@/lib/buka-bagian";

/** Membuka bagian akordeon sesuai #hash di alamat (mis. dari Panduan awal). */
export default function BukaHash() {
  useEffect(() => {
    const buka = () => { if (location.hash.length > 1) bukaBagian(location.hash.slice(1)); };
    buka();
    addEventListener("hashchange", buka);
    return () => removeEventListener("hashchange", buka);
  }, []);
  return null;
}
