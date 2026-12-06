"use client";

import React, { useEffect, useState } from "react";
import { ToastProvider } from "@/components/shared";
import { AdminHeader } from "./AdminHeader";
import { AdminSidebar } from "./AdminSidebar";

interface AdminShellProps {
  user: { name: string; username: string };
  roles: Array<{ code: string; name: string }>;
  permissions: string[];
  foundationName: string;
  logoUrl?: string | null | undefined;
  onLogout: () => Promise<void>;
  children: React.ReactNode;
}

const STORAGE_KEY = "ynbp_sidebar_collapsed";

export function AdminShell({
  user,
  roles,
  permissions,
  foundationName,
  logoUrl,
  onLogout,
  children,
}: AdminShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(STORAGE_KEY) === "1") {
        setCollapsed(true);
      }
    } catch {
      // Abaikan bila localStorage dibatasi
    }
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setMobileOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  function handleToggleCollapse() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      } catch {
        // Abaikan bila gagal tulis storage
      }
      return next;
    });
  }

  return (
    <ToastProvider>
      <div className="flex min-h-screen bg-neutral-50 text-foreground">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground focus:shadow-lg"
        >
          Lewati ke konten utama
        </a>

        {mobileOpen && (
          <div
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
            className="bg-neutral-950/40 fixed inset-0 z-40 lg:hidden"
          />
        )}

        <div className="flex print:hidden">
          <AdminSidebar
            permissions={permissions}
            foundationName={foundationName}
            logoUrl={logoUrl}
            collapsed={collapsed}
            mobileOpen={mobileOpen}
            onToggleCollapse={handleToggleCollapse}
            onCloseMobile={() => setMobileOpen(false)}
          />
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="print:hidden">
            <AdminHeader
              user={user}
              roles={roles}
              mobileOpen={mobileOpen}
              onOpenMobileMenu={() => setMobileOpen(true)}
              onLogout={onLogout}
            />
          </div>
          <main
            id="main-content"
            tabIndex={-1}
            className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8"
          >
            {children}
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}
