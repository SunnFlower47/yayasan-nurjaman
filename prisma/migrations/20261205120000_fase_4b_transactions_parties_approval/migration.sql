-- Fase 4b: Pihak Terkait (parties), Kategori Transaksi, Transaksi Operasional, Lampiran Privat & Kebijakan/Alur Approval
-- Catatan: FK project_id pada financial_transactions & journal_lines ditunda ke Fase 5 (Modul Proyek);
-- FK restricted_fund_id ditambahkan di Sub-fase 4c saat tabel restricted_funds dibuat.

CREATE TYPE "transaction_category_type" AS ENUM ('INCOME', 'EXPENSE');
CREATE TYPE "transaction_type" AS ENUM ('INCOME', 'EXPENSE', 'TRANSFER');
CREATE TYPE "transaction_status" AS ENUM ('DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'POSTED', 'REJECTED', 'VOID');
CREATE TYPE "approval_applies_to" AS ENUM ('INCOME', 'EXPENSE', 'TRANSFER', 'MANUAL_JOURNAL', 'VOID');
CREATE TYPE "approval_request_status" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED');
CREATE TYPE "approval_decision" AS ENUM ('APPROVE', 'REJECT');

CREATE TABLE "parties" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "is_donor" BOOLEAN NOT NULL DEFAULT false,
    "is_vendor" BOOLEAN NOT NULL DEFAULT false,
    "is_beneficiary" BOOLEAN NOT NULL DEFAULT false,
    "tax_id_enc" BYTEA,
    "tax_id_mask" TEXT,
    "address" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "parties_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "parties_deleted_at_idx" ON "parties"("deleted_at");

CREATE TABLE "transaction_categories" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "type" "transaction_category_type" NOT NULL,
    "name" TEXT NOT NULL,
    "account_id" UUID NOT NULL,
    "default_net_asset_class" "net_asset_class",
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "transaction_categories_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "transaction_categories_type_name_key" UNIQUE ("type", "name"),
    CONSTRAINT "transaction_categories_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "chart_of_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "transaction_categories_account_id_idx" ON "transaction_categories"("account_id");
CREATE INDEX "transaction_categories_type_is_active_idx" ON "transaction_categories"("type", "is_active");

CREATE TABLE "financial_transactions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "txn_no" TEXT,
    "type" "transaction_type" NOT NULL,
    "txn_date" DATE NOT NULL,
    "cash_bank_account_id" UUID NOT NULL,
    "counter_account_id" UUID,
    "category_id" UUID,
    "party_id" UUID,
    "project_id" UUID,
    "restricted_fund_id" UUID,
    "net_asset_class" "net_asset_class",
    "amount" BIGINT NOT NULL,
    "description" TEXT NOT NULL,
    "reference_no" TEXT,
    "status" "transaction_status" NOT NULL DEFAULT 'DRAFT',
    "journal_entry_id" UUID,
    "created_by" UUID NOT NULL,
    "posted_at" TIMESTAMPTZ(6),
    "posted_by" UUID,
    "void_reason" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "financial_transactions_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "financial_transactions_journal_entry_id_key" UNIQUE ("journal_entry_id"),
    CONSTRAINT "financial_transactions_amount_positive_chk" CHECK ("amount" > 0),
    CONSTRAINT "financial_transactions_transfer_accounts_chk" CHECK (
        ("type" = 'TRANSFER'::transaction_type AND "counter_account_id" IS NOT NULL AND "counter_account_id" <> "cash_bank_account_id")
        OR ("type" <> 'TRANSFER'::transaction_type AND "counter_account_id" IS NULL)
    ),
    CONSTRAINT "financial_transactions_cash_bank_account_id_fkey" FOREIGN KEY ("cash_bank_account_id") REFERENCES "cash_bank_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "financial_transactions_counter_account_id_fkey" FOREIGN KEY ("counter_account_id") REFERENCES "cash_bank_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "financial_transactions_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "transaction_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "financial_transactions_party_id_fkey" FOREIGN KEY ("party_id") REFERENCES "parties"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "financial_transactions_journal_entry_id_fkey" FOREIGN KEY ("journal_entry_id") REFERENCES "journal_entries"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "financial_transactions_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "financial_transactions_posted_by_fkey" FOREIGN KEY ("posted_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "financial_transactions_txn_no_unique_idx" ON "financial_transactions"("txn_no") WHERE "txn_no" IS NOT NULL;
CREATE INDEX "financial_transactions_txn_date_idx" ON "financial_transactions"("txn_date");
CREATE INDEX "financial_transactions_status_idx" ON "financial_transactions"("status");
CREATE INDEX "financial_transactions_type_idx" ON "financial_transactions"("type");
CREATE INDEX "financial_transactions_cash_bank_account_id_idx" ON "financial_transactions"("cash_bank_account_id");
CREATE INDEX "financial_transactions_category_id_idx" ON "financial_transactions"("category_id");
CREATE INDEX "financial_transactions_party_id_idx" ON "financial_transactions"("party_id");
CREATE INDEX "financial_transactions_project_id_idx" ON "financial_transactions"("project_id");
CREATE INDEX "financial_transactions_restricted_fund_id_idx" ON "financial_transactions"("restricted_fund_id");

CREATE TABLE "transaction_attachments" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "transaction_id" UUID NOT NULL,
    "media_asset_id" UUID NOT NULL,
    "description" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "transaction_attachments_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "transaction_attachments_transaction_id_media_asset_id_key" UNIQUE ("transaction_id", "media_asset_id"),
    CONSTRAINT "transaction_attachments_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "financial_transactions"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "transaction_attachments_media_asset_id_fkey" FOREIGN KEY ("media_asset_id") REFERENCES "media_assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "transaction_attachments_media_asset_id_idx" ON "transaction_attachments"("media_asset_id");

CREATE TABLE "approval_policies" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "applies_to" "approval_applies_to" NOT NULL,
    "min_amount" BIGINT NOT NULL DEFAULT 0,
    "max_amount" BIGINT,
    "required_role_id" UUID NOT NULL,
    "steps_required" SMALLINT NOT NULL DEFAULT 1,
    "forbid_self_approval" BOOLEAN NOT NULL DEFAULT true,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "approval_policies_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "approval_policies_min_nonneg_chk" CHECK ("min_amount" >= 0),
    CONSTRAINT "approval_policies_range_chk" CHECK ("max_amount" IS NULL OR "max_amount" >= "min_amount"),
    CONSTRAINT "approval_policies_steps_positive_chk" CHECK ("steps_required" >= 1),
    CONSTRAINT "approval_policies_required_role_id_fkey" FOREIGN KEY ("required_role_id") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "approval_policies_applies_to_is_active_priority_idx" ON "approval_policies"("applies_to", "is_active", "priority");
CREATE INDEX "approval_policies_required_role_id_idx" ON "approval_policies"("required_role_id");

CREATE TABLE "approval_requests" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "transaction_id" UUID,
    "journal_entry_id" UUID,
    "policy_id" UUID NOT NULL,
    "requested_by" UUID NOT NULL,
    "requested_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "approval_request_status" NOT NULL DEFAULT 'PENDING',
    "decided_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "approval_requests_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "approval_requests_exactly_one_target_chk" CHECK (
        ("transaction_id" IS NOT NULL AND "journal_entry_id" IS NULL)
        OR ("transaction_id" IS NULL AND "journal_entry_id" IS NOT NULL)
    ),
    CONSTRAINT "approval_requests_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "financial_transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "approval_requests_journal_entry_id_fkey" FOREIGN KEY ("journal_entry_id") REFERENCES "journal_entries"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "approval_requests_policy_id_fkey" FOREIGN KEY ("policy_id") REFERENCES "approval_policies"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "approval_requests_requested_by_fkey" FOREIGN KEY ("requested_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "approval_requests_transaction_id_idx" ON "approval_requests"("transaction_id");
CREATE INDEX "approval_requests_journal_entry_id_idx" ON "approval_requests"("journal_entry_id");
CREATE INDEX "approval_requests_policy_id_idx" ON "approval_requests"("policy_id");
CREATE INDEX "approval_requests_status_idx" ON "approval_requests"("status");
CREATE INDEX "approval_requests_requested_by_idx" ON "approval_requests"("requested_by");

CREATE TABLE "approval_actions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "request_id" UUID NOT NULL,
    "step_no" SMALLINT NOT NULL,
    "actor_user_id" UUID NOT NULL,
    "decision" "approval_decision" NOT NULL,
    "comment" TEXT,
    "decided_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "approval_actions_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "approval_actions_request_id_step_no_actor_user_id_key" UNIQUE ("request_id", "step_no", "actor_user_id"),
    CONSTRAINT "approval_actions_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "approval_requests"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "approval_actions_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "approval_actions_request_id_idx" ON "approval_actions"("request_id");
CREATE INDEX "approval_actions_actor_user_id_idx" ON "approval_actions"("actor_user_id");

-- Tambahan FK party_id pada journal_lines (tabel parties baru tersedia di 4b)
ALTER TABLE "journal_lines"
    ADD CONSTRAINT "journal_lines_party_id_fkey" FOREIGN KEY ("party_id") REFERENCES "parties"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Trigger 1: Lampiran transaksi wajib media PRIVATE dan dilarang dihapus/diubah jika transaksi sudah POSTED/VOID
CREATE OR REPLACE FUNCTION fn_protect_transaction_attachments()
RETURNS TRIGGER AS $$
DECLARE
    v_txn_status transaction_status;
    v_visibility media_visibility;
    v_deleted TIMESTAMPTZ;
BEGIN
    IF TG_OP IN ('INSERT', 'UPDATE') THEN
        SELECT visibility, deleted_at INTO v_visibility, v_deleted
        FROM media_assets
        WHERE id = NEW.media_asset_id;
        IF NOT FOUND OR v_deleted IS NOT NULL THEN
            RAISE EXCEPTION 'Berkas media lampiran tidak ditemukan atau telah dihapus.';
        END IF;
        IF v_visibility <> 'PRIVATE'::media_visibility THEN
            RAISE EXCEPTION 'Lampiran transaksi keuangan wajib berstatus PRIVATE.';
        END IF;
    END IF;

    SELECT status INTO v_txn_status
    FROM financial_transactions
    WHERE id = COALESCE(OLD.transaction_id, NEW.transaction_id);

    IF v_txn_status IN ('POSTED'::transaction_status, 'VOID'::transaction_status) THEN
        RAISE EXCEPTION 'Lampiran transaksi berstatus % terkunci permanen dan tidak boleh diubah atau dihapus.', v_txn_status;
    END IF;

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_txn_attach_private_and_lock
    BEFORE INSERT OR UPDATE OR DELETE ON "transaction_attachments"
    FOR EACH ROW EXECUTE FUNCTION fn_protect_transaction_attachments();

-- Trigger 2: Tolak soft-delete atau perubahan visibilitas media_assets bila terikat pada transaksi POSTED/VOID
CREATE OR REPLACE FUNCTION fn_protect_media_referenced_by_posted_txn()
RETURNS TRIGGER AS $$
BEGIN
    IF (NEW.deleted_at IS NOT NULL AND OLD.deleted_at IS NULL)
       OR (NEW.visibility <> 'PRIVATE'::media_visibility AND OLD.visibility = 'PRIVATE'::media_visibility)
    THEN
        IF EXISTS (
            SELECT 1
            FROM transaction_attachments ta
            JOIN financial_transactions ft ON ft.id = ta.transaction_id
            WHERE ta.media_asset_id = OLD.id
              AND ft.status IN ('POSTED'::transaction_status, 'VOID'::transaction_status)
        ) THEN
            RAISE EXCEPTION 'Berkas bukti yang terlampir pada transaksi POSTED/VOID tidak boleh dihapus atau dipublikasikan.';
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_media_protect_posted_txn
    BEFORE UPDATE OF deleted_at, visibility ON "media_assets"
    FOR EACH ROW EXECUTE FUNCTION fn_protect_media_referenced_by_posted_txn();

-- Trigger 3: Kekebalan financial_transactions setelah POSTED/VOID (kecuali transisi POSTED -> VOID via void_reason)
CREATE OR REPLACE FUNCTION fn_protect_posted_financial_transactions()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        IF OLD.status IN ('POSTED'::transaction_status, 'VOID'::transaction_status) THEN
            RAISE EXCEPTION 'Transaksi berstatus % tidak boleh dihapus.', OLD.status;
        END IF;
        RETURN OLD;
    END IF;

    IF OLD.status = 'VOID'::transaction_status THEN
        RAISE EXCEPTION 'Transaksi berstatus VOID bersifat permanen dan tidak boleh diubah.';
    END IF;

    IF OLD.status = 'POSTED'::transaction_status THEN
        IF NEW.status = 'VOID'::transaction_status
           AND COALESCE(trim(NEW.void_reason), '') <> ''
           AND NEW.txn_no IS NOT DISTINCT FROM OLD.txn_no
           AND NEW.type IS NOT DISTINCT FROM OLD.type
           AND NEW.txn_date IS NOT DISTINCT FROM OLD.txn_date
           AND NEW.amount IS NOT DISTINCT FROM OLD.amount
           AND NEW.cash_bank_account_id IS NOT DISTINCT FROM OLD.cash_bank_account_id
           AND NEW.counter_account_id IS NOT DISTINCT FROM OLD.counter_account_id
           AND NEW.category_id IS NOT DISTINCT FROM OLD.category_id
           AND NEW.journal_entry_id IS NOT DISTINCT FROM OLD.journal_entry_id
           AND NEW.posted_at IS NOT DISTINCT FROM OLD.posted_at
           AND NEW.posted_by IS NOT DISTINCT FROM OLD.posted_by
        THEN
            RETURN NEW;
        END IF;
        RAISE EXCEPTION 'Transaksi berstatus POSTED hanya boleh dibatalkan (VOID) dengan alasan wajib.';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_financial_transactions_immutable
    BEFORE UPDATE OR DELETE ON "financial_transactions"
    FOR EACH ROW EXECUTE FUNCTION fn_protect_posted_financial_transactions();

-- Trigger 4: Append-only approval_actions & pelarangan self-approval di lapisan database
CREATE OR REPLACE FUNCTION fn_approval_actions_append_only()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'approval_actions bersifat append-only dan tidak boleh diubah atau dihapus.';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_approval_actions_append_only
    BEFORE UPDATE OR DELETE ON "approval_actions"
    FOR EACH ROW EXECUTE FUNCTION fn_approval_actions_append_only();

CREATE OR REPLACE FUNCTION fn_check_forbid_self_approval()
RETURNS TRIGGER AS $$
DECLARE
    v_requested_by UUID;
    v_forbid BOOLEAN;
BEGIN
    SELECT ar.requested_by, ap.forbid_self_approval
    INTO v_requested_by, v_forbid
    FROM approval_requests ar
    JOIN approval_policies ap ON ap.id = ar.policy_id
    WHERE ar.id = NEW.request_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Permintaan persetujuan tidak ditemukan.';
    END IF;

    IF v_forbid AND v_requested_by = NEW.actor_user_id THEN
        RAISE EXCEPTION 'Pelanggaran pemisahan tugas: pemohon dilarang menyetujui atau menindak permohonannya sendiri.';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_approval_actions_self_approval
    BEFORE INSERT ON "approval_actions"
    FOR EACH ROW EXECUTE FUNCTION fn_check_forbid_self_approval();

-- Kepemilikan oleh db_migrator & hak minimal untuk db_app
DO $$
BEGIN
    IF EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'db_migrator') THEN
        ALTER TABLE "parties" OWNER TO db_migrator;
        ALTER TABLE "transaction_categories" OWNER TO db_migrator;
        ALTER TABLE "financial_transactions" OWNER TO db_migrator;
        ALTER TABLE "transaction_attachments" OWNER TO db_migrator;
        ALTER TABLE "approval_policies" OWNER TO db_migrator;
        ALTER TABLE "approval_requests" OWNER TO db_migrator;
        ALTER TABLE "approval_actions" OWNER TO db_migrator;
    END IF;
END
$$;

GRANT SELECT, INSERT, UPDATE ON "parties", "transaction_categories", "financial_transactions", "approval_policies", "approval_requests" TO db_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON "transaction_attachments" TO db_app;
GRANT SELECT, INSERT ON "approval_actions" TO db_app;
REVOKE DELETE, TRUNCATE ON "financial_transactions" FROM db_app;
REVOKE UPDATE, DELETE, TRUNCATE ON "approval_actions" FROM db_app;
