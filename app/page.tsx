import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { supabaseServer } from "@/lib/supabase/server";
import Construction from "@/components/Construction";

export const metadata: Metadata = {
  title: "Hub Universe — en cours de construction",
  description: "Hub Universe : vos équipes, vos réunions et vos décisions, réunies dans un même univers. En cours de construction.",
};

// Accueil public : page « en cours de construction ». Les membres connectés vont directement à leurs hubs.
export default async function Home() {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) redirect("/app");
  return <Construction />;
}
