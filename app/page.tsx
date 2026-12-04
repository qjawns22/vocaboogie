import LegacyApp from "./legacy-app";
import { redirect } from "next/navigation";
import { isOwner } from "../lib/owner-auth";

export const dynamic = "force-dynamic";
export default async function Home() {
  if (!await isOwner()) redirect("/login");
  return <LegacyApp />;
}
