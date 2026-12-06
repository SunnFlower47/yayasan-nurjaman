import React from "react";
import { Breadcrumb, type BreadcrumbItem } from "./Breadcrumb";

export interface PageHeaderProps {
  title: string;
  description?: string | undefined;
  icon?: React.ReactNode | undefined;
  actions?: React.ReactNode | undefined;
  breadcrumb?: BreadcrumbItem[] | undefined;
}

export function PageHeader({
  title,
  description,
  icon,
  actions,
  breadcrumb,
}: PageHeaderProps) {
  return (
    <div className="space-y-3">
      {breadcrumb && breadcrumb.length > 0 && <Breadcrumb items={breadcrumb} />}
      <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-start gap-3 sm:items-center">
          {icon && (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-primary-200 bg-primary-50 text-primary-800">
              {icon}
            </div>
          )}
          <div className="min-w-0">
            <h1 className="font-serif text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              {title}
            </h1>
            {description && (
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {description}
              </p>
            )}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}
