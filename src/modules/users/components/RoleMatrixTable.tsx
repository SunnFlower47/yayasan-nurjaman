"use client";

import React from "react";
import { Lock } from "lucide-react";
import { Button, Checkbox, StatusBadge } from "@/components/shared";
import type { PermissionCatalogItem, RoleMatrixItem } from "../types";

interface RoleMatrixTableProps {
  roles: RoleMatrixItem[];
  groupedModules: Array<[string, PermissionCatalogItem[]]>;
  drafts: Record<string, string[]>;
  dirtyRoles: Set<string>;
  savingRole: string | null;
  canUpdate: boolean;
  onTogglePermission: (roleCode: string, permCode: string) => void;
  onSaveRole: (roleCode: string) => void;
}

export function RoleMatrixTable({
  roles,
  groupedModules,
  drafts,
  dirtyRoles,
  savingRole,
  canUpdate,
  onTogglePermission,
  onSaveRole,
}: RoleMatrixTableProps) {
  return (
    <div className="w-full overflow-x-auto rounded-lg border border-border bg-card">
      <table className="w-full border-collapse text-left text-xs">
        <thead className="border-b border-border bg-neutral-50">
          <tr>
            <th
              scope="col"
              className="sticky left-0 z-10 min-w-[230px] border-r border-border bg-neutral-50 px-4 py-3 font-semibold text-foreground"
            >
              Izin Sistem per Modul
            </th>
            {roles.map((r) => {
              const isLocked = r.code === "SUPER_ADMIN";
              const isDirty = dirtyRoles.has(r.code);
              return (
                <th
                  key={r.code}
                  scope="col"
                  className="min-w-[132px] px-3 py-3 text-center"
                >
                  <div className="flex flex-col items-center gap-1.5">
                    <span className="font-semibold text-foreground">{r.name}</span>
                    {isLocked ? (
                      <StatusBadge variant="primary">
                        <Lock className="h-3 w-3" aria-hidden="true" /> Terkunci Penuh
                      </StatusBadge>
                    ) : canUpdate && isDirty ? (
                      <Button
                        size="sm"
                        isLoading={savingRole === r.code}
                        onClick={() => onSaveRole(r.code)}
                      >
                        Simpan
                      </Button>
                    ) : (
                      <span className="text-[11px] tabular-nums text-muted-foreground">
                        {r.userCount} akun
                      </span>
                    )}
                  </div>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {groupedModules.map(([moduleName, perms]) => (
            <React.Fragment key={moduleName}>
              <tr className="bg-neutral-50/80">
                <td
                  colSpan={roles.length + 1}
                  className="px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground"
                >
                  Modul: {moduleName}
                </td>
              </tr>
              {perms.map((perm) => (
                <tr key={perm.code} className="hover:bg-neutral-50/70">
                  <td className="sticky left-0 z-10 border-r border-border bg-card px-4 py-2">
                    <p className="font-mono text-xs font-semibold text-foreground">
                      {perm.code}
                    </p>
                    <p className="text-[11px] leading-snug text-muted-foreground">
                      {perm.description}
                    </p>
                  </td>
                  {roles.map((role) => {
                    const checked = (drafts[role.code] ?? role.permissionCodes).includes(
                      perm.code
                    );
                    const disabled = !canUpdate || role.code === "SUPER_ADMIN";
                    return (
                      <td key={role.code} className="px-3 py-2 text-center">
                        <div className="inline-flex justify-center">
                          <Checkbox
                            ariaLabel={`${perm.code} untuk ${role.code}`}
                            checked={checked}
                            disabled={disabled}
                            onCheckedChange={() =>
                              onTogglePermission(role.code, perm.code)
                            }
                          />
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </React.Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}
