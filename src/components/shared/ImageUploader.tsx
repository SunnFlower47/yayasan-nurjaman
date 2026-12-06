"use client";

import React, { useId } from "react";
import { ImageIcon, Trash2, Upload } from "lucide-react";
import { Alert } from "./Alert";
import { Button } from "./Button";

export interface ImageUploaderProps {
  label: string;
  previewUrl?: string | null | undefined;
  accept?: string | undefined;
  helperText?: string | undefined;
  error?: string | null | undefined;
  isUploading?: boolean | undefined;
  disabled?: boolean | undefined;
  onSelectFile: (file: File) => void;
  onRemove?: (() => void) | undefined;
}

function getUploadLabel(isUploading: boolean, previewUrl?: string | null): string {
  if (isUploading) return "Mengunggah...";
  return previewUrl ? "Ganti Berkas" : "Pilih Berkas";
}

function ImagePreviewBox({
  previewUrl,
  label,
}: {
  previewUrl?: string | null | undefined;
  label: string;
}) {
  return (
    <div className="flex h-20 w-24 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-neutral-50">
      {previewUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={previewUrl}
          alt={`Pratinjau ${label}`}
          className="h-full w-full object-contain"
        />
      ) : (
        <ImageIcon
          className="h-6 w-6 text-neutral-400"
          strokeWidth={1.75}
          aria-hidden="true"
        />
      )}
    </div>
  );
}

export function ImageUploader({
  label,
  previewUrl,
  accept = "image/png,image/jpeg,image/webp",
  helperText = "Format PNG, JPEG, atau WebP (maks. 5 MB).",
  error,
  isUploading = false,
  disabled = false,
  onSelectFile,
  onRemove,
}: ImageUploaderProps) {
  const inputId = useId();
  const isBusy = disabled || isUploading;

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) onSelectFile(file);
  }

  return (
    <div className="space-y-3 rounded-lg border border-border bg-card p-4">
      <p className="text-sm font-medium text-neutral-800">{label}</p>
      <div className="flex flex-wrap items-center gap-4">
        <ImagePreviewBox previewUrl={previewUrl} label={label} />
        <div className="flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <label
              htmlFor={inputId}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-input bg-background px-3 text-xs font-medium text-foreground hover:bg-neutral-50"
            >
              <Upload className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              {getUploadLabel(isUploading, previewUrl)}
              <input
                id={inputId}
                type="file"
                accept={accept}
                disabled={isBusy}
                onChange={handleChange}
                className="sr-only"
              />
            </label>
            {previewUrl && onRemove && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isBusy}
                onClick={onRemove}
              >
                <Trash2 className="h-3.5 w-3.5 text-danger" aria-hidden="true" /> Lepas
              </Button>
            )}
          </div>
          <p className="text-xs text-muted-foreground">{helperText}</p>
        </div>
      </div>
      {error && <Alert variant="danger">{error}</Alert>}
    </div>
  );
}
