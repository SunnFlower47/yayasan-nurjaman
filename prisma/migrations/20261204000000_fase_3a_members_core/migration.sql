-- Fase 3a: Modul Anggota (number_sequences, member_positions, members, member_position_history) + FK users.member_id
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TYPE "sequence_scope" AS ENUM ('JOURNAL', 'TRANSACTION', 'MEMBER', 'WHT_SLIP');
CREATE TYPE "position_category" AS ENUM ('PEMBINA', 'PENGURUS', 'PENGAWAS', 'ANGGOTA', 'LAINNYA');
CREATE TYPE "gender" AS ENUM ('L', 'P');
CREATE TYPE "kta_status" AS ENUM ('NOT_ISSUED', 'ISSUED');
CREATE TYPE "member_status" AS ENUM ('ACTIVE', 'INACTIVE', 'RESIGNED');

CREATE TABLE "number_sequences" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "scope" "sequence_scope" NOT NULL,
    "year" INTEGER,
    "prefix" TEXT,
    "next_value" BIGINT NOT NULL DEFAULT 1,
    "pad_length" SMALLINT NOT NULL DEFAULT 5,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "number_sequences_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "number_sequences_next_value_chk" CHECK ("next_value" >= 1),
    CONSTRAINT "number_sequences_pad_length_chk" CHECK ("pad_length" BETWEEN 1 AND 12)
);

CREATE UNIQUE INDEX "number_sequences_scope_year_uq"
    ON "number_sequences"("scope", "year") NULLS NOT DISTINCT;

CREATE TABLE "member_positions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" "position_category" NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "show_in_structure" BOOLEAN NOT NULL DEFAULT true,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "member_positions_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "member_positions_code_key" UNIQUE ("code")
);

CREATE INDEX "member_positions_sort_order_idx" ON "member_positions"("sort_order");

CREATE TABLE "members" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "member_no" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "gender" "gender",
    "birth_place" TEXT,
    "birth_date" DATE,
    "nik_enc" BYTEA,
    "nik_blind_index" TEXT,
    "address" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "photo_asset_id" UUID,
    "kta_no" TEXT,
    "kta_status" "kta_status" NOT NULL DEFAULT 'NOT_ISSUED',
    "kta_issued_on" DATE,
    "kta_photo_asset_id" UUID,
    "status" "member_status" NOT NULL DEFAULT 'ACTIVE',
    "joined_on" DATE NOT NULL,
    "left_on" DATE,
    "show_public" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "members_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "members_left_on_chk" CHECK ("left_on" IS NULL OR "left_on" >= "joined_on"),
    CONSTRAINT "members_kta_issued_on_chk" CHECK ("kta_status" <> 'ISSUED' OR "kta_issued_on" IS NOT NULL),
    CONSTRAINT "members_photo_asset_id_fkey" FOREIGN KEY ("photo_asset_id") REFERENCES "media_assets"("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "members_kta_photo_asset_id_fkey" FOREIGN KEY ("kta_photo_asset_id") REFERENCES "media_assets"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "members_member_no_unique_idx"
    ON "members"("member_no") WHERE "deleted_at" IS NULL;
CREATE UNIQUE INDEX "members_nik_blind_index_unique_idx"
    ON "members"("nik_blind_index") WHERE "deleted_at" IS NULL AND "nik_blind_index" IS NOT NULL;
CREATE UNIQUE INDEX "members_kta_no_unique_idx"
    ON "members"("kta_no") WHERE "deleted_at" IS NULL AND "kta_no" IS NOT NULL;
CREATE INDEX "members_full_name_idx" ON "members"("full_name");
CREATE INDEX "members_status_idx" ON "members"("status");
CREATE INDEX "members_kta_status_idx" ON "members"("kta_status");
CREATE INDEX "members_nik_blind_index_idx" ON "members"("nik_blind_index");

CREATE TABLE "member_position_history" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "member_id" UUID NOT NULL,
    "position_id" UUID NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE,
    "decree_ref" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "member_position_history_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "member_position_history_dates_chk" CHECK ("end_date" IS NULL OR "end_date" >= "start_date"),
    CONSTRAINT "member_position_history_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "member_position_history_position_id_fkey" FOREIGN KEY ("position_id") REFERENCES "member_positions"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "member_position_history_no_overlap_excl" EXCLUDE USING gist (
        "member_id" WITH =,
        "position_id" WITH =,
        daterange("start_date", "end_date", '[]') WITH &&
    )
);

CREATE INDEX "member_position_history_member_id_idx" ON "member_position_history"("member_id");
CREATE INDEX "member_position_history_position_id_idx" ON "member_position_history"("position_id");

CREATE UNIQUE INDEX "users_member_id_key" ON "users"("member_id");
ALTER TABLE "users"
    ADD CONSTRAINT "users_member_id_fkey"
    FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Prinsip hak minimal untuk role aplikasi db_app (tanpa DELETE pada members)
GRANT SELECT, INSERT, UPDATE ON "number_sequences", "member_positions", "members", "member_position_history" TO db_app;
REVOKE DELETE ON "members" FROM db_app;
