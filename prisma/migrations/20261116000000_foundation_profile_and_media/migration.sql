-- CreateEnum
CREATE TYPE "storage_backend" AS ENUM ('LOCAL', 'S3');

-- CreateEnum
CREATE TYPE "media_visibility" AS ENUM ('PUBLIC', 'PRIVATE');

-- CreateTable
CREATE TABLE "media_assets" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "storage_backend" "storage_backend" NOT NULL DEFAULT 'LOCAL',
    "bucket" TEXT,
    "storage_key" TEXT NOT NULL,
    "original_name" TEXT NOT NULL,
    "mime" TEXT NOT NULL,
    "size_bytes" BIGINT NOT NULL,
    "sha256" TEXT NOT NULL,
    "visibility" "media_visibility" NOT NULL DEFAULT 'PUBLIC',
    "width" INTEGER,
    "height" INTEGER,
    "alt_text" TEXT,
    "uploaded_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "media_assets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "foundation_profile" (
    "id" SMALLINT NOT NULL DEFAULT 1,
    "name" TEXT NOT NULL,
    "short_name" TEXT,
    "tagline" TEXT,
    "description" TEXT NOT NULL,
    "history" TEXT,
    "vision" TEXT,
    "logo_asset_id" UUID,
    "favicon_asset_id" UUID,
    "hero_asset_id" UUID,
    "address" TEXT NOT NULL,
    "map_url" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "deed_no" TEXT,
    "deed_date" DATE,
    "decree_no" TEXT,
    "decree_date" DATE,
    "letterhead_note" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "updated_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "foundation_profile_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "foundation_profile_singleton_check" CHECK ("id" = 1)
);

-- CreateTable
CREATE TABLE "foundation_missions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "text" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "foundation_missions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "foundation_social_links" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "platform" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "foundation_social_links_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "media_assets_storage_key_key" ON "media_assets"("storage_key");
CREATE INDEX "media_assets_sha256_idx" ON "media_assets"("sha256");
CREATE INDEX "media_assets_uploaded_by_idx" ON "media_assets"("uploaded_by");
CREATE INDEX "media_assets_visibility_idx" ON "media_assets"("visibility");

-- CreateIndex
CREATE INDEX "foundation_profile_updated_by_idx" ON "foundation_profile"("updated_by");

-- CreateIndex
CREATE INDEX "foundation_missions_sort_order_idx" ON "foundation_missions"("sort_order");

-- CreateIndex
CREATE INDEX "foundation_social_links_sort_order_idx" ON "foundation_social_links"("sort_order");

-- AddForeignKey
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_uploaded_by_fkey" FOREIGN KEY ("uploaded_by") REFERENCES "users"("id") ON UPDATE CASCADE ON DELETE RESTRICT;

-- AddForeignKey
ALTER TABLE "foundation_profile" ADD CONSTRAINT "foundation_profile_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE "foundation_profile" ADD CONSTRAINT "foundation_profile_logo_asset_id_fkey" FOREIGN KEY ("logo_asset_id") REFERENCES "media_assets"("id") ON UPDATE CASCADE ON DELETE SET NULL;
ALTER TABLE "foundation_profile" ADD CONSTRAINT "foundation_profile_favicon_asset_id_fkey" FOREIGN KEY ("favicon_asset_id") REFERENCES "media_assets"("id") ON UPDATE CASCADE ON DELETE SET NULL;
ALTER TABLE "foundation_profile" ADD CONSTRAINT "foundation_profile_hero_asset_id_fkey" FOREIGN KEY ("hero_asset_id") REFERENCES "media_assets"("id") ON UPDATE CASCADE ON DELETE SET NULL;

-- Permissions Least Privilege: Berikan hak DML kepada role db_app
DO $$
BEGIN
    IF EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'db_app') THEN
        GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "media_assets" TO db_app;
        GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "foundation_profile" TO db_app;
        GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "foundation_missions" TO db_app;
        GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "foundation_social_links" TO db_app;
    END IF;
END
$$;
