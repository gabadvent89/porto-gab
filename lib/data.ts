import { supabase } from "./supabase";

export type Project = { name: string; category: string; role: string; year: string; stack: string; description: string; live_url: string | null; repo_url: string | null; highlight: string };
export type Activity = { period: string; title: string; points: string[] };
export type Cert = { name: string; issuer_date: string };
export type Data = { projects: Project[]; activities: Activity[]; certs: Cert[] };

const fallback: Data = {
  projects: [
    { name: "Proyek Satu", category: "Fullstack", role: "Fullstack Developer", year: "2026", stack: "Next.js · Supabase", description: "Deskripsi proyek. Ganti lewat tabel projects di Supabase.", live_url: null, repo_url: null, highlight: "Hasil utama proyek" },
  ],
  activities: [{ period: "2026", title: "[Nama Kegiatan]", points: ["[Peran]", "[Hasil]"] }],
  certs: [{ name: "[Nama Sertifikat]", issuer_date: "[Penerbit] · 2026" }],
};

export async function getData(): Promise<Data> {
  if (!supabase) return fallback;
  const [p, a, c] = await Promise.all([
    supabase.from("projects").select("*").order("sort_order"),
    supabase.from("activities").select("*").order("sort_order"),
    supabase.from("certificates").select("*").order("sort_order"),
  ]);
  if (p.error || a.error || c.error) return fallback;
  return {
    projects: p.data?.length ? (p.data as Project[]) : fallback.projects,
    activities: a.data?.length ? (a.data as Activity[]) : fallback.activities,
    certs: c.data?.length ? (c.data as Cert[]) : fallback.certs,
  };
}
