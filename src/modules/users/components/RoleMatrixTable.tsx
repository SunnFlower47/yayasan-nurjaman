"use client";

import React from "react";
import { Lock } from "lucide-react";
import { Button } from "@/components/shared/Button";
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
    <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white shadow-sm">
      <table className="w-full border-collapse text-left text-xs">
        <thead className="border-b border-stone-200 bg-stone-50">
          <tr>
            <th className="min-w-[240px] px-4 py-3 font-semibold text-stone-700">
              Izin Sistem per Modul
            </th>
            {roles.map((r) => {
              const isLocked = r.code === "SUPER_ADMIN";
              const isDirty = dirtyRoles.has(r.code);
              return (
                <th key={r.code} className="min-w-[130px] px-3 py-3 text-center">
                  <div className="flex flex-col items-center gap-1">
                    <span className="font-semibold text-stone-900">{r.name}</span>
                    {isLocked ? (
                      <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-800">
                        <Lock className="h-3 w-3" /> Terkunci Penuh
                      </span>
                    ) : canUpdate && isDirty ? (
                      <Button
                        size="sm"
                        isLoading={savingRole === r.code}
                        onClick={() => onSaveRole(r.code)}
                      >
                        Simpan
                      </Button>
                    ) : (
                      <span className="text-[10px] text-stone-400">
                        {r.userCount} akun
                      </span>
                    )}
                  </div>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-100">
          {groupedModules.map(([moduleName, perms]) => (
            <React.Fragment key={moduleName}>
              <tr className="bg-stone-50/70">
                <td
                  colSpan={roles.length + 1}
                  className="px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-stone-500"
                >
                  Modul: {moduleName}
                </td>
              </tr>
              {perms.map((perm) => (
                <tr key={perm.code} className="hover:bg-stone-50/50">
                  <td className="px-4 py-2.5">
                    <p className="font-mono text-xs font-semibold text-stone-800">
                      {perm.code}
                    </p>
                    <p className="text-[11px] text-stone-500">{perm.description}</p>
                  </td>
                  {roles.map((role) => {
                    const checked = (drafts[role.code] ?? role.permissionCodes).includes(
                      perm.code
                    );
                    const disabled = !canUpdate || role.code === "SUPER_ADMIN";
                    return (
                      <td key={role.code} className="px-3 py-2.5 text-center">
                        <input
                          type="checkbox"
                          aria-label={`${perm.code} untuk ${role.code}`}
                          checked={checked}
                          disabled={disabled}
                          onChange={() => onTogglePermission(role.code, perm.code)}
                          className="h-4 w-4 rounded border-stone-300 text-emerald-700 disabled:opacity-60"
                        />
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
