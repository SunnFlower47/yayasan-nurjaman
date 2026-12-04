"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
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
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <input
          type="text"
          value={platform}
          onChange={(e) => setPlatform(e.target.value)}
          placeholder="Platform (misal: Facebook, Instagram, YouTube)"
          disabled={disabled}
          className="shadow-xs focus:outline-hidden rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 disabled:bg-stone-100"
        />
        <input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://..."
          disabled={disabled}
          className="shadow-xs focus:outline-hidden rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 disabled:bg-stone-100"
        />
        <button
          type="button"
          onClick={handleAdd}
          disabled={disabled || !platform.trim() || !url.trim()}
          className="shadow-xs inline-flex items-center justify-center gap-1.5 rounded-md bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah Tautan</span>
        </button>
      </div>

      <div className="divide-y divide-stone-200 rounded-md border border-stone-200 bg-white">
        {socialLinks.length === 0 ? (
          <div className="p-4 text-center text-xs text-stone-500">
            Belum ada tautan media sosial.
          </div>
        ) : (
          socialLinks.map((s, idx) => (
            <div
              key={s.id || idx}
              className="flex items-center justify-between gap-3 p-3"
            >
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold uppercase text-stone-800">
                  {s.platform}:
                </span>
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="max-w-xs truncate text-xs text-emerald-800 hover:underline sm:max-w-md"
                >
                  {s.url}
                </a>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleToggle(idx)}
                  disabled={disabled}
                  className="rounded-sm px-2 py-1 text-xs font-medium text-stone-600 hover:bg-stone-100"
                >
                  {s.isActive ? "Aktif" : "Nonaktif"}
                </button>
                <button
                  type="button"
                  onClick={() => handleRemove(idx)}
                  disabled={disabled}
                  className="rounded-sm p-1 text-red-600 hover:bg-red-50"
                  title="Hapus tautan"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
