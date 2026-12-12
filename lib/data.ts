import { supabase } from "./supabase";

export type Project = { name: string; category: string; role: string; year: string; stack: string; description: string; live_url: string | null; repo_url: string | null; highlight: string };
export type Activity = { period: string; title: string; points: string[] };
export type Cert = { name: string; issuer_date: string };
export type Profile = { name: string; tagline: string; bio: string; fields: [string, string][]; tools: string[]; email: string; github: string; linkedin: string; instagram: string; photo_url: string; music_url: string; spotify_url: string };
export type Poster = { title: string; image_url: string };
export type Data = { projects: Project[]; activities: Activity[]; certs: Cert[]; profile: Profile; posters: Poster[] };

export const defaultProfile: Profile = {
  name: "Nama Kamu",
  tagline: "Mahasiswa [Jurusan] di [Kampus] — menjembatani Fullstack Development, Database & Sistem, dan UI/UX Design.",
  bio: "Halo, saya [Nama]! Ceritakan singkat siapa Anda, apa yang Anda bangun, dan pencapaian terbaik Anda.",
  fields: [
    ["Bahasa", "Indonesia (native), English (proficient)"],
    ["Pendidikan", "S1 [Jurusan], [Kampus] (IPK 3.xx / 4.00)"],
    ["Aktivitas saat ini", "[Jabatan] · [Komunitas]"],
    ["Tech stack", "PHP, TypeScript, SQL, Laravel, Next.js, React, Tailwind CSS"],
    ["Skill utama", "Fullstack Web, Database 3NF, BPMN, UI/UX Prototyping"],
  ],
  tools: ["Figma", "PostgreSQL", "Supabase", "GitHub", "Vercel", "VS Code", "Canva"],
  email: "email@kamu.com",
  github: "https://github.com/username",
  linkedin: "https://linkedin.com/in/username",
  instagram: "https://instagram.com/username",
  photo_url: "",
  music_url: "",
  spotify_url: "",
};

export async function getProfile(): Promise<Profile> {
  if (!supabase) return defaultProfile;
  const { data, error } = await supabase.from("profile").select("*").eq("id", 1).maybeSingle();
  if (error || !data) return defaultProfile;
  const clean = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== null));
  const p = { ...defaultProfile, ...clean } as Profile;
  if (!Array.isArray(p.fields)) p.fields = defaultProfile.fields;
  return p;
}

const fallback: Omit<Data, "profile" | "posters"> = {
  projects: [
    { name: "Proyek Satu", category: "Fullstack", role: "Fullstack Developer", year: "2026", stack: "Next.js · Supabase", description: "Deskripsi proyek. Ganti lewat tabel projects di Supabase.", live_url: null, repo_url: null, highlight: "Hasil utama proyek" },
  ],
  activities: [{ period: "2026", title: "[Nama Kegiatan]", points: ["[Peran]", "[Hasil]"] }],
  certs: [{ name: "[Nama Sertifikat]", issuer_date: "[Penerbit] · 2026" }],
};

export async function getData(): Promise<Data> {
  if (!supabase) return { ...fallback, profile: defaultProfile, posters: [] };
  const [p, a, c, profile, po] = await Promise.all([
    supabase.from("projects").select("*").order("sort_order"),
    supabase.from("activities").select("*").order("sort_order"),
    supabase.from("certificates").select("*").order("sort_order"),
    getProfile(),
    supabase.from("posters").select("*").order("sort_order"),
  ]);
  const posters = po.error ? [] : ((po.data ?? []) as Poster[]).filter((x) => x.image_url);
  if (p.error || a.error || c.error) return { ...fallback, profile, posters };
  return {
    profile,
    posters,
    projects: p.data?.length ? (p.data as Project[]) : fallback.projects,
    activities: a.data?.length ? (a.data as Activity[]) : fallback.activities,
    certs: c.data?.length ? (c.data as Cert[]) : fallback.certs,
  };
}
