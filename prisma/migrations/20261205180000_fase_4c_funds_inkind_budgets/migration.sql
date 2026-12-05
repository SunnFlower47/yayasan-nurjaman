-- Fase 4c: Dana Terikat (restricted_funds), Pelepasan Pembatasan, Donasi Non-Kas & Anggaran (budget_versions, budget_lines)
-- Catatan: Saldo dana terikat TIDAK pernah disimpan statis di restricted_funds; selalu dihitung dinamis dari journal_lines.
-- FK project_id pada restricted_funds, in_kind_donations, dan budget_versions ditunda ke Fase 5 (Modul Proyek).

CREATE TYPE "restriction_type" AS ENUM ('PURPOSE', 'TIME', 'PURPOSE_AND_TIME');
CREATE TYPE "restricted_fund_status" AS ENUM ('ACTIVE', 'FULLY_RELEASED', 'EXPIRED', 'CLOSED');
CREATE TYPE "release_reason" AS ENUM ('PURPOSE_MET', 'TIME_EXPIRED', 'OTHER');
CREATE TYPE "budget_scope" AS ENUM ('ORGANIZATION', 'PROJECT');
CREATE TYPE "budget_status" AS ENUM ('DRAFT', 'APPROVED', 'SUPERSEDED');

CREATE TABLE "restricted_funds" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "donor_party_id" UUID,
    "project_id" UUID,
    "restriction_type" "restriction_type" NOT NULL,
    "expires_on" DATE,
    "target_amount" BIGINT,
    "status" "restricted_fund_status" NOT NULL DEFAULT 'ACTIVE',
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "restricted_funds_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "restricted_funds_code_key" UNIQUE ("code"),
    CONSTRAINT "restricted_funds_target_positive_chk" CHECK ("target_amount" IS NULL OR "target_amount" > 0),
    CONSTRAINT "restricted_funds_donor_party_id_fkey" FOREIGN KEY ("donor_party_id") REFERENCES "parties"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "restricted_funds_donor_party_id_idx" ON "restricted_funds"("donor_party_id");
CREATE INDEX "restricted_funds_project_id_idx" ON "restricted_funds"("project_id");
CREATE INDEX "restricted_funds_status_idx" ON "restricted_funds"("status");

CREATE TABLE "restriction_releases" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "restricted_fund_id" UUID NOT NULL,
    "release_date" DATE NOT NULL,
    "amount" BIGINT NOT NULL,
    "reason" "release_reason" NOT NULL,
    "journal_entry_id" UUID NOT NULL,
    "transaction_id" UUID,
    "notes" TEXT,
    "created_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "restriction_releases_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "restriction_releases_journal_entry_id_key" UNIQUE ("journal_entry_id"),
    CONSTRAINT "restriction_releases_amount_positive_chk" CHECK ("amount" > 0),
    CONSTRAINT "restriction_releases_restricted_fund_id_fkey" FOREIGN KEY ("restricted_fund_id") REFERENCES "restricted_funds"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "restriction_releases_journal_entry_id_fkey" FOREIGN KEY ("journal_entry_id") REFERENCES "journal_entries"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "restriction_releases_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "financial_transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "restriction_releases_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "restriction_releases_restricted_fund_id_idx" ON "restriction_releases"("restricted_fund_id");
CREATE INDEX "restriction_releases_transaction_id_idx" ON "restriction_releases"("transaction_id");
CREATE INDEX "restriction_releases_created_by_idx" ON "restriction_releases"("created_by");

CREATE TABLE "in_kind_donations" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "donation_date" DATE NOT NULL,
    "donor_party_id" UUID,
    "description" TEXT NOT NULL,
    "quantity" DECIMAL(14,3),
    "unit" TEXT,
    "estimated_value" BIGINT NOT NULL,
    "valuation_basis" TEXT,
    "net_asset_class" "net_asset_class" NOT NULL,
    "project_id" UUID,
    "restricted_fund_id" UUID,
    "is_recognized" BOOLEAN NOT NULL DEFAULT true,
    "journal_entry_id" UUID,
    "created_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "in_kind_donations_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "in_kind_donations_journal_entry_id_key" UNIQUE ("journal_entry_id"),
    CONSTRAINT "in_kind_donations_value_positive_chk" CHECK ("estimated_value" > 0),
    CONSTRAINT "in_kind_donations_recognized_journal_chk" CHECK (
        ("is_recognized" = true AND "journal_entry_id" IS NOT NULL)
        OR ("is_recognized" = false AND "journal_entry_id" IS NULL)
    ),
    CONSTRAINT "in_kind_donations_donor_party_id_fkey" FOREIGN KEY ("donor_party_id") REFERENCES "parties"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "in_kind_donations_restricted_fund_id_fkey" FOREIGN KEY ("restricted_fund_id") REFERENCES "restricted_funds"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "in_kind_donations_journal_entry_id_fkey" FOREIGN KEY ("journal_entry_id") REFERENCES "journal_entries"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "in_kind_donations_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "in_kind_donations_donation_date_idx" ON "in_kind_donations"("donation_date");
CREATE INDEX "in_kind_donations_donor_party_id_idx" ON "in_kind_donations"("donor_party_id");
CREATE INDEX "in_kind_donations_restricted_fund_id_idx" ON "in_kind_donations"("restricted_fund_id");
CREATE INDEX "in_kind_donations_project_id_idx" ON "in_kind_donations"("project_id");
CREATE INDEX "in_kind_donations_created_by_idx" ON "in_kind_donations"("created_by");

CREATE TABLE "budget_versions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "fiscal_year_id" UUID NOT NULL,
    "scope" "budget_scope" NOT NULL DEFAULT 'ORGANIZATION',
    "project_id" UUID,
    "version_no" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "status" "budget_status" NOT NULL DEFAULT 'DRAFT',
    "approved_by" UUID,
    "approved_at" TIMESTAMPTZ(6),
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "budget_versions_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "budget_versions_fiscal_year_id_project_id_version_no_key" UNIQUE ("fiscal_year_id", "project_id", "version_no"),
    CONSTRAINT "budget_versions_version_positive_chk" CHECK ("version_no" >= 1),
    CONSTRAINT "budget_versions_fiscal_year_id_fkey" FOREIGN KEY ("fiscal_year_id") REFERENCES "fiscal_years"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "budget_versions_approved_by_fkey" FOREIGN KEY ("approved_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "budget_versions_org_unique_idx" ON "budget_versions"("fiscal_year_id", "version_no") WHERE "project_id" IS NULL;
CREATE INDEX "budget_versions_fiscal_year_id_idx" ON "budget_versions"("fiscal_year_id");
CREATE INDEX "budget_versions_project_id_idx" ON "budget_versions"("project_id");
CREATE INDEX "budget_versions_status_idx" ON "budget_versions"("status");

CREATE TABLE "budget_lines" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "budget_version_id" UUID NOT NULL,
    "account_id" UUID NOT NULL,
    "period_no" SMALLINT,
    "amount" BIGINT NOT NULL,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "budget_lines_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "budget_lines_budget_version_id_account_id_period_no_key" UNIQUE ("budget_version_id", "account_id", "period_no"),
    CONSTRAINT "budget_lines_amount_nonneg_chk" CHECK ("amount" >= 0),
    CONSTRAINT "budget_lines_period_range_chk" CHECK ("period_no" IS NULL OR ("period_no" >= 1 AND "period_no" <= 12)),
    CONSTRAINT "budget_lines_budget_version_id_fkey" FOREIGN KEY ("budget_version_id") REFERENCES "budget_versions"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "budget_lines_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "chart_of_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "budget_lines_annual_unique_idx" ON "budget_lines"("budget_version_id", "account_id") WHERE "period_no" IS NULL;
CREATE INDEX "budget_lines_budget_version_id_idx" ON "budget_lines"("budget_version_id");
CREATE INDEX "budget_lines_account_id_idx" ON "budget_lines"("account_id");

-- Menghubungkan FK restricted_fund_id pada tabel 4a & 4b
ALTER TABLE "financial_transactions"
    ADD CONSTRAINT "financial_transactions_restricted_fund_id_fkey"
    FOREIGN KEY ("restricted_fund_id") REFERENCES "restricted_funds"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "journal_lines"
    ADD CONSTRAINT "journal_lines_restricted_fund_id_fkey"
    FOREIGN KEY ("restricted_fund_id") REFERENCES "restricted_funds"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Trigger: Pagu anggaran berstatus APPROVED/SUPERSEDED terkunci (tidak dapat diubah/dihapus barisnya; revisi harus versi baru)
CREATE OR REPLACE FUNCTION fn_protect_locked_budget_versions()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        IF OLD.status IN ('APPROVED'::budget_status, 'SUPERSEDED'::budget_status) THEN
            RAISE EXCEPTION 'Versi anggaran berstatus % terkunci dan tidak boleh dihapus.', OLD.status;
        END IF;
        RETURN OLD;
    END IF;

    IF OLD.status = 'SUPERSEDED'::budget_status THEN
        RAISE EXCEPTION 'Versi anggaran SUPERSEDED bersifat permanen dan tidak boleh diubah.';
    END IF;

    IF OLD.status = 'APPROVED'::budget_status THEN
        IF NEW.status = 'SUPERSEDED'::budget_status
           AND NEW.fiscal_year_id = OLD.fiscal_year_id
           AND NEW.scope = OLD.scope
           AND NEW.project_id IS NOT DISTINCT FROM OLD.project_id
           AND NEW.version_no = OLD.version_no
           AND NEW.name = OLD.name
        THEN
            RETURN NEW;
        END IF;
        RAISE EXCEPTION 'Pagu anggaran berstatus APPROVED terkunci; buat revisi versi baru untuk perubahan.';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_budget_versions_locked
    BEFORE UPDATE OR DELETE ON "budget_versions"
    FOR EACH ROW EXECUTE FUNCTION fn_protect_locked_budget_versions();

CREATE OR REPLACE FUNCTION fn_protect_locked_budget_lines()
RETURNS TRIGGER AS $$
DECLARE
    v_status budget_status;
BEGIN
    SELECT status INTO v_status
    FROM budget_versions
    WHERE id = COALESCE(NEW.budget_version_id, OLD.budget_version_id);

    IF v_status IN ('APPROVED'::budget_status, 'SUPERSEDED'::budget_status) THEN
        RAISE EXCEPTION 'Baris pagu pada anggaran berstatus % terkunci dan tidak boleh diubah.', v_status;
    END IF;
    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_budget_lines_locked
    BEFORE INSERT OR UPDATE OR DELETE ON "budget_lines"
    FOR EACH ROW EXECUTE FUNCTION fn_protect_locked_budget_lines();

-- Kepemilikan oleh db_migrator & hak minimal role db_app
DO $$
BEGIN
    IF EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'db_migrator') THEN
        ALTER TABLE "restricted_funds" OWNER TO db_migrator;
        ALTER TABLE "restriction_releases" OWNER TO db_migrator;
        ALTER TABLE "in_kind_donations" OWNER TO db_migrator;
        ALTER TABLE "budget_versions" OWNER TO db_migrator;
        ALTER TABLE "budget_lines" OWNER TO db_migrator;
    END IF;
END
$$;

GRANT SELECT, INSERT, UPDATE ON "restricted_funds", "restriction_releases", "in_kind_donations", "budget_versions" TO db_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON "budget_lines" TO db_app;
REVOKE DELETE, TRUNCATE ON "restricted_funds", "restriction_releases", "in_kind_donations", "budget_versions" FROM db_app;
