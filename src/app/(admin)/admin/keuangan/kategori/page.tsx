import type { Metadata } from "next";
import { hasPermission, requirePermission } from "@/modules/auth";
import {
  CategoriesManagerView,
  coaService,
  partyCategoryService,
} from "@/modules/finance";

export const metadata: Metadata = {
  title: "Kategori Transaksi | Panel Pengurus",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  const ctx = await requirePermission("finance.view", { httpForbidden: true });
  const [categories, accounts, canManage] = await Promise.all([
    partyCategoryService.listCategories(false),
    coaService.listAccounts(),
    hasPermission(ctx.sessionWithUser.userId, "finance.manage_categories"),
  ]);

  return (
    <CategoriesManagerView
      categories={categories}
      accounts={accounts}
      canManage={canManage}
    />
  );
}
