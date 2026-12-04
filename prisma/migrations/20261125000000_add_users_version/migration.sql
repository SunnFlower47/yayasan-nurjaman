-- Expand-only migration: menambahkan kolom optimistic locking `version` pada tabel `users` (Fase 2b).
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "version" INTEGER NOT NULL DEFAULT 1;
