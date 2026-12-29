import { createBrowserClient } from "@supabase/ssr";

// Klien di browser, hanya untuk mengirim berkas langsung ke Storage (uploadToSignedUrl).
export const supabaseBrowser = () =>
  createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
