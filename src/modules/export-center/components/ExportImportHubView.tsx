"use client";

import React, { useState } from "react";
import { FileSpreadsheet } from "lucide-react";
import { Alert } from "@/components/shared/Alert";
import { LoadingActionDialog } from "@/components/shared/LoadingActionDialog";
import { PageHeader } from "@/components/shared/PageHeader";
import {
  ReauthDialog,
  type ReauthenticateHandler,
} from "@/components/shared/ReauthDialog";
import { TabPanel, Tabs, type TabItemDef } from "@/components/shared/Tabs";
import { useToast } from "@/components/shared/Toast";
import { downloadExportDocument } from "./download-helper";
import { FinanceExportTab } from "./FinanceExportTab";
import { MembersExportTab } from "./MembersExportTab";

interface HubPermissions {
  canExportMembers: boolean;
  canViewNik: boolean;
  canImportMembers: boolean;
  canExportFinance: boolean;
}

interface ExportImportHubViewProps {
  permissions: HubPermissions;
  onReauthenticate: ReauthenticateHandler;
  onCheckExportNikReauth: () => Promise<{
    success: boolean;
    error?: string | undefined;
    requiresReauth?: boolean | undefined;
  }>;
  importSlot?: React.ReactNode | undefined;
}

function buildHubTabs(p: HubPermissions): TabItemDef[] {
  const items: TabItemDef[] = [];
  if (p.canExportMembers)
    items.push({ value: "members-export", label: "Ekspor Anggota" });
  if (p.canExportFinance)
    items.push({ value: "finance-export", label: "Ekspor Keuangan" });
  if (p.canImportMembers) {
    items.push({ value: "members-import", label: "Impor CSV Anggota" });
  }
  return items;
}

export function ExportImportHubView({
  permissions,
  onReauthenticate,
  onCheckExportNikReauth,
  importSlot,
}: ExportImportHubViewProps) {
  const { notify } = useToast();
  const [loadingTitle, setLoadingTitle] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingRetry, setPendingRetry] = useState<(() => Promise<void>) | null>(null);

  const tabItems = buildHubTabs(permissions);
  const [activeTab, setActiveTab] = useState(tabItems[0]?.value ?? "members-export");

  async function handleStartExport(url: string, fallbackName: string, label: string) {
    setError(null);
    setLoadingTitle(label);
    try {
      const res = await downloadExportDocument(url, fallbackName);
      if (!res.ok) {
        setError(res.error ?? "Gagal menyiapkan berkas ekspor.");
        return;
      }
      notify({
        title: "Berkas Siap Diunduh",
        description: `${res.fileName ?? fallbackName} berhasil disiapkan.`,
        variant: "success",
      });
    } finally {
      setLoadingTitle(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={[{ label: "Ringkasan", href: "/admin" }, { label: "Ekspor & Impor" }]}
        title="Pusat Ekspor & Impor Data"
        description="Kelola pengunduhan dokumen Excel, PDF, Word, CSV, cetak langsung, serta impor massal data anggota secara terpusat."
        icon={<FileSpreadsheet className="h-5 w-5" aria-hidden="true" />}
      />

      {error && <Alert variant="danger">{error}</Alert>}

      <Tabs
        items={tabItems}
        value={activeTab}
        onValueChange={(next) => {
          setError(null);
          setActiveTab(next);
        }}
      >
        {permissions.canExportMembers && (
          <TabPanel value="members-export">
            <MembersExportTab
              canViewNik={permissions.canViewNik}
              busy={Boolean(loadingTitle)}
              onStartExport={(url, name, label) =>
                void handleStartExport(url, name, label)
              }
              onCheckExportNikReauth={onCheckExportNikReauth}
              onRequireReauth={(retry) => setPendingRetry(() => retry)}
              onError={setError}
            />
          </TabPanel>
        )}

        {permissions.canExportFinance && (
          <TabPanel value="finance-export">
            <FinanceExportTab
              busy={Boolean(loadingTitle)}
              onStartExport={(url, name, label) =>
                void handleStartExport(url, name, label)
              }
            />
          </TabPanel>
        )}

        {permissions.canImportMembers && importSlot && (
          <TabPanel value="members-import">{importSlot}</TabPanel>
        )}
      </Tabs>

      <LoadingActionDialog
        open={Boolean(loadingTitle)}
        title={loadingTitle ?? "Menyiapkan Berkas..."}
        description="Berkas sedang diproses dan diunduh dari server. Mohon tunggu dan jangan menutup halaman ini."
      />

      <ReauthDialog
        open={Boolean(pendingRetry)}
        onClose={() => setPendingRetry(null)}
        onReauthenticate={onReauthenticate}
        onSuccess={async () => {
          const fn = pendingRetry;
          setPendingRetry(null);
          if (fn) await fn();
        }}
      />
    </div>
  );
}
