import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { supabaseServer } from "@/lib/supabase/server";
import Accueil from "@/components/Accueil";
import assets from "@/lib/hubAssets.json";

export const metadata: Metadata = {
  title: "Hub Universe — vos réunions, vos tâches et votre jumeau digital",
  description: "Enregistrez une réunion : la synthèse et la to-do list arrivent toutes seules. Connectez votre agenda, vos mails et votre Drive, et créez votre jumeau digital. Gratuit pour commencer.",
  openGraph: { title: "Hub Universe", description: "Votre travail, enfin rangé tout seul.", url: "https://www.hub-universe.fr", siteName: "Hub Universe", locale: "fr_FR", type: "website" },
};

// Accueil public : présentation et formules. Les membres connectés vont directement à leurs hubs.
export default async function Home() {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) redirect("/app");
  return <Accueil assets={assets} />;
}
