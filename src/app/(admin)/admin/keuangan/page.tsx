import { redirect } from "next/navigation";
import { requirePermission } from "@/modules/auth";

export const dynamic = "force-dynamic";

export default async function FinanceIndexPage() {
  await requirePermission("finance.view", { httpForbidden: true });
  redirect("/admin/keuangan/jurnal");
}
