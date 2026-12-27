import "server-only";
import { cache } from "react";
import { supabaseAnon } from "@/lib/supabase/anon";
import type { SekolahPublik } from "@/lib/berkas";

/** Data publik sekolah. cache(): layout dan halaman berbagi satu pengambilan per render. */
export const ambilSekolah = cache(async (slug: string) => {
  const { data } = await supabaseAnon().rpc("sekolah_publik", { p_slug: slug });
  return data as SekolahPublik | null;
});
