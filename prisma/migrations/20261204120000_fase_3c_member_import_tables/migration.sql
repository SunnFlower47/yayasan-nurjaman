-- Fase 3c: Tabel batch dan error impor anggota + enum DATA_EXPORTED
ALTER TYPE "security_event_type" ADD VALUE IF NOT EXISTS 'DATA_EXPORTED';

CREATE TYPE "import_batch_status" AS ENUM ('RUNNING', 'DONE', 'FAILED');

CREATE TABLE "member_import_batches" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "file_name" TEXT NOT NULL,
    "total_rows" INTEGER NOT NULL,
    "success_rows" INTEGER NOT NULL,
    "failed_rows" INTEGER NOT NULL,
    "status" "import_batch_status" NOT NULL DEFAULT 'RUNNING',
    "created_by" UUID NOT NULL,
    "finished_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "member_import_batches_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "member_import_batches_counts_chk" CHECK (
        "total_rows" >= 0 AND "success_rows" >= 0 AND "failed_rows" >= 0
    ),
    CONSTRAINT "member_import_batches_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "member_import_batches_created_by_created_at_idx"
    ON "member_import_batches"("created_by", "created_at");

CREATE TABLE "member_import_errors" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "batch_id" UUID NOT NULL,
    "row_number" INTEGER NOT NULL,
    "field" TEXT,
    "message" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "member_import_errors_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "member_import_errors_row_number_chk" CHECK ("row_number" >= 1),
    CONSTRAINT "member_import_errors_batch_id_fkey" FOREIGN KEY ("batch_id") REFERENCES "member_import_batches"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "member_import_errors_batch_id_idx"
    ON "member_import_errors"("batch_id");

-- Hak akses minimal db_app (error log hanya INSERT/SELECT, tanpa simpan baris mentah/NIK)
GRANT SELECT, INSERT, UPDATE ON "member_import_batches" TO db_app;
GRANT SELECT, INSERT ON "member_import_errors" TO db_app;
