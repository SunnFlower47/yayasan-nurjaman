-- Penambahan status siklus pembuatan KTA: sedang diproses dan selesai namun belum diambil
ALTER TYPE "kta_status" ADD VALUE IF NOT EXISTS 'IN_PROCESS';
ALTER TYPE "kta_status" ADD VALUE IF NOT EXISTS 'READY_PICKUP';
