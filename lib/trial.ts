import "server-only";
import { supabaseService } from "@/lib/supabase/admin";
import { HARI_TRIAL } from "@/lib/merek";

/** Bawaan database 7 hari; sekolah baru langsung disesuaikan ke HARI_TRIAL. Gagal = tetap 7 hari, pendaftaran tidak terganggu. */
export async function aturTrial(sekolahId: unknown) {
  if (typeof sekolahId !== "string") return;
  const sampai = new Date(Date.now() + HARI_TRIAL * 86400000).toISOString();
  const { error } = await supabaseService().from("langganan").update({ trial_until: sampai }).eq("sekolah_id", sekolahId).is("active_until", null);
  if (error) console.error("aturTrial", error.message);
}
