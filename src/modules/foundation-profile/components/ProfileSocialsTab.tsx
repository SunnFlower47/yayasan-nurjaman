"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Input } from "@/components/shared/Input";
import { Button } from "@/components/shared/Button";
import { EmptyState } from "@/components/shared/EmptyState";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { SocialIcon } from "@/components/shared/SocialIcon";
import type { SocialLinkItemInput } from "../schemas/social-link.schema";

interface Props {
  socialLinks: SocialLinkItemInput[];
  onChange: (links: SocialLinkItemInput[]) => void;
  disabled: boolean;
}

export function ProfileSocialsTab({ socialLinks, onChange, disabled }: Props) {
  const [platform, setPlatform] = useState("");
  const [url, setUrl] = useState("");

  const handleAdd = () => {
    if (!platform.trim() || !url.trim()) return;
    const nextOrder =
      socialLinks.length > 0 ? Math.max(...socialLinks.map((s) => s.sortOrder)) + 1 : 1;
    onChange([
      ...socialLinks,
      {
        platform: platform.trim(),
        url: url.trim(),
        sortOrder: nextOrder,
        isActive: true,
      },
    ]);
    setPlatform("");
    setUrl("");
  };

  const handleRemove = (idx: number) => {
    onChange(socialLinks.filter((_, i) => i !== idx));
  };

  const handleToggle = (idx: number) => {
    const item = socialLinks[idx];
    if (!item) return;
    const next = [...socialLinks];
    next[idx] = { ...item, isActive: !item.isActive };
    onChange(next);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-3">
        <Input
          label="Platform Media Sosial"
          value={platform}
          onChange={(e) => setPlatform(e.target.value)}
          placeholder="Platform (misal: Facebook, Instagram, YouTube, TikTok)"
          disabled={disabled}
        />
        <Input
          label="Tautan Profil (URL)"
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://..."
          disabled={disabled}
        />
        <Button
          type="button"
          onClick={handleAdd}
          disabled={disabled || !platform.trim() || !url.trim()}
          className="w-full"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Tambah Tautan</span>
        </Button>
      </div>

      {socialLinks.length === 0 ? (
        <EmptyState
          title="Belum Ada Tautan Media Sosial"
          description="Tambahkan kanal resmi media sosial yayasan agar tampil di halaman publik."
        />
      ) : (
        <div className="divide-y divide-border rounded-lg border border-border bg-card">
          {socialLinks.map((s, idx) => (
            <div
              key={s.id || idx}
              className="flex flex-wrap items-center justify-between gap-3 p-3.5"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-neutral-50">
                  <SocialIcon platform={s.platform} />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-foreground">
                    {s.platform}
                  </p>
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block max-w-xs truncate text-xs text-primary-800 hover:underline sm:max-w-md"
                  >
                    {s.url}
                  </a>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge variant={s.isActive ? "success" : "neutral"}>
                  {s.isActive ? "Aktif" : "Nonaktif"}
                </StatusBadge>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => handleToggle(idx)}
                  disabled={disabled}
                >
                  {s.isActive ? "Nonaktifkan" : "Aktifkan"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => handleRemove(idx)}
                  disabled={disabled}
                  aria-label="Hapus tautan"
                  className="text-red-700 hover:bg-red-50 hover:text-red-800"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
