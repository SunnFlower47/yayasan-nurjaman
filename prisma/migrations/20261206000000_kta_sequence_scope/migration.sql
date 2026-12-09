-- Penambahan nilai enum 'KTA' pada sequence_scope untuk penomoran KTA otomatis tanpa celah
ALTER TYPE "sequence_scope" ADD VALUE IF NOT EXISTS 'KTA';
