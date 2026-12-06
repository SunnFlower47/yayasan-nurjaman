"use client";

import React, { useState } from "react";
import { ChevronDown, Info, Layers, Plus, Trash2 } from "lucide-react";
import {
  Breadcrumb,
  Button,
  ConfirmDialog,
  Dialog,
  DropdownMenu,
  Input,
  PageHeader,
  StatusBadge,
  TabPanel,
  Tabs,
  Tooltip,
  useToast,
} from "@/components/shared";

export function OverlaysNavSection() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [tab, setTab] = useState("ringkasan");
  const { notify } = useToast();

  return (
    <section
      aria-labelledby="sec-overlays"
      className="space-y-6 rounded-lg border border-border bg-card p-6"
    >
      <h2 id="sec-overlays" className="font-serif text-lg font-bold text-foreground">
        3. Dialog, Toast, Tabs, Breadcrumb, Tooltip &amp; Dropdown
      </h2>
      <Breadcrumb
        items={[
          { label: "Ringkasan", href: "/admin" },
          { label: "Anggota", href: "/admin/anggota" },
          { label: "Galeri Komponen" },
        ]}
      />
      <PageHeader
        title="Contoh PageHeader Standar"
        description="Judul Serif, ikon konsisten, dan satu tombol aksi utama."
        icon={<Layers className="h-5 w-5" />}
        actions={
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="h-4 w-4" /> Buka Dialog
          </Button>
        }
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="danger" onClick={() => setConfirmOpen(true)}>
          <Trash2 className="h-4 w-4" /> ConfirmDialog Destruktif
        </Button>
        <Button
          variant="secondary"
          onClick={() =>
            notify({
              title: "Berhasil Disimpan",
              description: "Contoh toast sukses dengan kontras AA.",
              variant: "success",
            })
          }
        >
          Tampilkan Toast Sukses
        </Button>
        <Tooltip content="Penjelasan singkat aksesibel saat hover atau fokus keyboard.">
          <Button variant="outline" size="sm">
            <Info className="h-4 w-4" /> Arahkan / Fokus (Tooltip)
          </Button>
        </Tooltip>
        <DropdownMenu
          trigger={
            <Button variant="outline" size="sm">
              Menu Aksi <ChevronDown className="h-3.5 w-3.5" />
            </Button>
          }
          items={[
            {
              id: "edit",
              label: "Ubah Data",
              onSelect: () =>
                notify({ title: "Menu Dipilih", description: "Ubah Data diklik." }),
            },
            {
              id: "del",
              label: "Hapus Catatan",
              variant: "danger",
              separatorBefore: true,
              onSelect: () => setConfirmOpen(true),
            },
          ]}
        />
      </div>
      <Tabs
        value={tab}
        onValueChange={setTab}
        items={[
          { value: "ringkasan", label: "Ringkasan" },
          {
            value: "riwayat",
            label: "Riwayat",
            badge: <StatusBadge variant="primary">2</StatusBadge>,
          },
        ]}
      >
        <TabPanel
          value="ringkasan"
          className="rounded-md border border-border bg-neutral-50 p-4 text-xs text-muted-foreground"
        >
          Konten panel tab pertama mendukung navigasi panah kiri/kanan.
        </TabPanel>
        <TabPanel
          value="riwayat"
          className="rounded-md border border-border bg-neutral-50 p-4 text-xs text-muted-foreground"
        >
          Konten panel tab kedua tetap fokus dan terstruktur.
        </TabPanel>
      </Tabs>
      <Dialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="Contoh Radix Dialog"
        description="Mendukung focus-trap, tombol Esc, dan penutupan aksesibel."
        footer={<Button onClick={() => setDialogOpen(false)}>Tutup Dialog</Button>}
      >
        <Input label="Nama Kegiatan" placeholder="Santunan Yatim Purwakarta" />
      </Dialog>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Hapus Anggota?"
        targetName="Ahmad Nurjaman (ANG-00012)"
        description="Data anggota ini akan dinonaktifkan (soft delete) demi keutuhan jejak audit organisasi."
        confirmLabel="Ya, Hapus Anggota"
        onConfirm={() => {
          setConfirmOpen(false);
          notify({
            title: "Tindakan Dikonfirmasi",
            description: "Simulasi penghapusan selesai.",
            variant: "info",
          });
        }}
      />
    </section>
  );
}
