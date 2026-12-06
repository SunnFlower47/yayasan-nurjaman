import React from "react";
import Image from "next/image";

export interface AuthShellProps {
  title: string;
  subtitle: string;
  foundationName?: string | undefined;
  logoUrl?: string | null | undefined;
  footerAction?: React.ReactNode | undefined;
  children: React.ReactNode;
}

export function AuthShell({
  title,
  subtitle,
  foundationName = "Yayasan Nurjaman Bongas Purwakarta",
  logoUrl,
  footerAction,
  children,
}: AuthShellProps) {
  const effectiveLogo = logoUrl || "/brand/logo-yayasan-nurjaman.png";

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-neutral-50 px-4 py-10 sm:px-6">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <div className="relative mb-3 h-16 w-16">
            <Image
              src={effectiveLogo}
              alt={`Logo ${foundationName}`}
              fill
              sizes="64px"
              priority
              unoptimized={effectiveLogo.startsWith("/uploads/")}
              className="object-contain"
            />
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary-800">
            {foundationName}
          </p>
          <h1 className="mt-1 font-serif text-2xl font-bold tracking-tight text-foreground">
            {title}
          </h1>
          <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-muted-foreground sm:text-sm">
            {subtitle}
          </p>
        </div>

        <div className="rounded-lg border border-border bg-card p-6 sm:p-8">
          {children}
        </div>

        {footerAction && <div className="text-center">{footerAction}</div>}

        <p className="text-center text-xs text-muted-foreground">
          Sistem Manajemen Internal &copy; {new Date().getFullYear()} Yayasan Nurjaman
          Bongas Purwakarta
        </p>
      </div>
    </main>
  );
}
