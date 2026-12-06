import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DevUiGalleryClient } from "./components/dev-ui-gallery-client";
import { DataTableStatesSection } from "./components/datatable-states-section";

export const metadata: Metadata = {
  title: "Galeri Komponen UI | Dev Only",
  robots: { index: false, follow: false },
};

export default function DevUiGalleryPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <main className="min-h-screen bg-neutral-50">
      <DevUiGalleryClient />
      <DataTableStatesSection />
    </main>
  );
}
