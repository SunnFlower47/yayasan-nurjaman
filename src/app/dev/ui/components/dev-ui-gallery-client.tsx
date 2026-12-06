"use client";

import React from "react";
import { Layers } from "lucide-react";
import { PageHeader, StatusBadge, ToastProvider } from "@/components/shared";
import { ButtonsInputsSection } from "./buttons-inputs-section";
import { SpecializedInputsSection } from "./specialized-inputs-section";
import { OverlaysNavSection } from "./overlays-nav-section";

export function DevUiGalleryClient() {
  return (
    <ToastProvider>
      <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
        <PageHeader
          breadcrumb={[
            { label: "Dev", href: "/dev/tokens" },
            { label: "Galeri Komponen UI" },
          ]}
          title="Galeri Komponen Bersama Yayasan Nurjaman"
          description="Pratinjau terpusat seluruh primitif Radix dan komponen bersama lintas fase dalam semua state."
          icon={<Layers className="h-5 w-5" />}
          actions={<StatusBadge variant="accent">DEV ONLY</StatusBadge>}
        />
        <ButtonsInputsSection />
        <SpecializedInputsSection />
        <OverlaysNavSection />
      </div>
    </ToastProvider>
  );
}
