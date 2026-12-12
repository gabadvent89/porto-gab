import { getData } from "@/lib/data";
import Portfolio from "./Portfolio";

export const revalidate = 60; // data Supabase diperbarui tiap 60 detik

export default async function Page() {
  return <Portfolio {...(await getData())} />;
}
