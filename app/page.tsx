import { redirect } from "next/navigation";
import { getSessionProfile } from "@/lib/supabase/server";

export default async function Home() {
  const profile = await getSessionProfile();
  if (!profile) redirect("/login");
  if (profile.role === "student") redirect("/dashboard");
  redirect("/units");
}
