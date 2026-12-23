import { redirect } from "next/navigation";

export default function MenuUploadRedirectPage() {
  redirect("/dashboard/menu?tab=upload");
}
