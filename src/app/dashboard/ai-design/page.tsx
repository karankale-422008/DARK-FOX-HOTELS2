import { redirect } from "next/navigation";

export default function AiDesignRedirectPage() {
  redirect("/dashboard/menu?tab=upload");
}
