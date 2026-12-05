-- Fase 4a: Mesin Buku Besar (app_settings, fiscal_years, accounting_periods, period_status_log, chart_of_accounts, cash_bank_accounts, journal_entries, journal_lines)
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TYPE "period_status" AS ENUM ('OPEN', 'CLOSED');
CREATE TYPE "period_log_action" AS ENUM ('CLOSE', 'REOPEN');
CREATE TYPE "account_type" AS ENUM ('ASSET', 'LIABILITY', 'NET_ASSET', 'REVENUE', 'EXPENSE');
CREATE TYPE "normal_balance" AS ENUM ('DEBIT', 'CREDIT');
CREATE TYPE "cash_flow_category" AS ENUM ('OPERATING', 'INVESTING', 'FINANCING');
CREATE TYPE "expense_function" AS ENUM ('PROGRAM', 'GENERAL_ADMIN', 'FUNDRAISING');
CREATE TYPE "net_asset_class" AS ENUM ('WITHOUT_RESTRICTION', 'WITH_RESTRICTION');
CREATE TYPE "cash_bank_kind" AS ENUM ('CASH', 'BANK');
CREATE TYPE "journal_source" AS ENUM ('MANUAL', 'TRANSACTION', 'REVERSAL', 'CLOSING', 'OPENING', 'RELEASE', 'TAX_PAYMENT');
CREATE TYPE "journal_status" AS ENUM ('DRAFT', 'POSTED', 'VOID');

CREATE TABLE "app_settings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "description" TEXT,
    "updated_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "app_settings_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "app_settings_key_key" UNIQUE ("key"),
    CONSTRAINT "app_settings_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "app_settings_updated_by_idx" ON "app_settings"("updated_by");

CREATE TABLE "fiscal_years" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "status" "period_status" NOT NULL DEFAULT 'OPEN',
    "closed_at" TIMESTAMPTZ(6),
    "closed_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "fiscal_years_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "fiscal_years_code_key" UNIQUE ("code"),
    CONSTRAINT "fiscal_years_dates_chk" CHECK ("end_date" > "start_date"),
    CONSTRAINT "fiscal_years_no_overlap_excl" EXCLUDE USING gist (daterange("start_date", "end_date", '[]') WITH &&),
    CONSTRAINT "fiscal_years_closed_by_fkey" FOREIGN KEY ("closed_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "fiscal_years_closed_by_idx" ON "fiscal_years"("closed_by");

CREATE TABLE "accounting_periods" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "fiscal_year_id" UUID NOT NULL,
    "period_no" SMALLINT NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "status" "period_status" NOT NULL DEFAULT 'OPEN',
    "closed_at" TIMESTAMPTZ(6),
    "closed_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "accounting_periods_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "accounting_periods_fy_period_uq" UNIQUE ("fiscal_year_id", "period_no"),
    CONSTRAINT "accounting_periods_period_no_chk" CHECK ("period_no" BETWEEN 1 AND 12),
    CONSTRAINT "accounting_periods_dates_chk" CHECK ("end_date" >= "start_date"),
    CONSTRAINT "accounting_periods_no_overlap_excl" EXCLUDE USING gist (daterange("start_date", "end_date", '[]') WITH &&),
    CONSTRAINT "accounting_periods_fiscal_year_id_fkey" FOREIGN KEY ("fiscal_year_id") REFERENCES "fiscal_years"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "accounting_periods_closed_by_fkey" FOREIGN KEY ("closed_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "accounting_periods_fiscal_year_id_idx" ON "accounting_periods"("fiscal_year_id");
CREATE INDEX "accounting_periods_status_idx" ON "accounting_periods"("status");
CREATE INDEX "accounting_periods_closed_by_idx" ON "accounting_periods"("closed_by");

CREATE TABLE "period_status_log" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "period_id" UUID NOT NULL,
    "action" "period_log_action" NOT NULL,
    "reason" TEXT,
    "performed_by" UUID NOT NULL,
    "performed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "period_status_log_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "period_status_log_reopen_reason_chk" CHECK ("action" <> 'REOPEN'::period_log_action OR ("reason" IS NOT NULL AND length(trim("reason")) > 0)),
    CONSTRAINT "period_status_log_period_id_fkey" FOREIGN KEY ("period_id") REFERENCES "accounting_periods"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "period_status_log_performed_by_fkey" FOREIGN KEY ("performed_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "period_status_log_period_id_performed_at_idx" ON "period_status_log"("period_id", "performed_at");
CREATE INDEX "period_status_log_performed_by_idx" ON "period_status_log"("performed_by");

CREATE TABLE "chart_of_accounts" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "account_type" NOT NULL,
    "normal_balance" "normal_balance" NOT NULL,
    "parent_id" UUID,
    "is_postable" BOOLEAN NOT NULL DEFAULT true,
    "is_cash_bank" BOOLEAN NOT NULL DEFAULT false,
    "cash_flow_category" "cash_flow_category",
    "expense_function" "expense_function",
    "is_system" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "chart_of_accounts_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "chart_of_accounts_code_key" UNIQUE ("code"),
    CONSTRAINT "chart_of_accounts_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "chart_of_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "chart_of_accounts_parent_id_idx" ON "chart_of_accounts"("parent_id");
CREATE INDEX "chart_of_accounts_type_idx" ON "chart_of_accounts"("type");

CREATE TABLE "cash_bank_accounts" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "account_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "kind" "cash_bank_kind" NOT NULL,
    "bank_name" TEXT,
    "account_number_enc" BYTEA,
    "account_number_mask" TEXT,
    "holder_name" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cash_bank_accounts_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "cash_bank_accounts_account_id_key" UNIQUE ("account_id"),
    CONSTRAINT "cash_bank_accounts_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "chart_of_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "journal_entries" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "entry_no" TEXT,
    "entry_date" DATE NOT NULL,
    "period_id" UUID NOT NULL,
    "source" "journal_source" NOT NULL DEFAULT 'MANUAL',
    "description" TEXT NOT NULL,
    "status" "journal_status" NOT NULL DEFAULT 'DRAFT',
    "reverses_entry_id" UUID,
    "posted_at" TIMESTAMPTZ(6),
    "posted_by" UUID,
    "created_by" UUID NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "journal_entries_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "journal_entries_reverses_entry_id_key" UNIQUE ("reverses_entry_id"),
    CONSTRAINT "journal_entries_period_id_fkey" FOREIGN KEY ("period_id") REFERENCES "accounting_periods"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "journal_entries_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "journal_entries_posted_by_fkey" FOREIGN KEY ("posted_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "journal_entries_reverses_entry_id_fkey" FOREIGN KEY ("reverses_entry_id") REFERENCES "journal_entries"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "journal_entries_entry_no_unique_idx" ON "journal_entries"("entry_no") WHERE "entry_no" IS NOT NULL;
CREATE INDEX "journal_entries_period_id_idx" ON "journal_entries"("period_id");
CREATE INDEX "journal_entries_entry_date_idx" ON "journal_entries"("entry_date");
CREATE INDEX "journal_entries_status_idx" ON "journal_entries"("status");
CREATE INDEX "journal_entries_created_by_idx" ON "journal_entries"("created_by");
CREATE INDEX "journal_entries_posted_by_idx" ON "journal_entries"("posted_by");

CREATE TABLE "journal_lines" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "entry_id" UUID NOT NULL,
    "line_no" SMALLINT NOT NULL,
    "account_id" UUID NOT NULL,
    "debit" BIGINT NOT NULL DEFAULT 0,
    "credit" BIGINT NOT NULL DEFAULT 0,
    "memo" TEXT,
    "net_asset_class" "net_asset_class",
    "restricted_fund_id" UUID,
    "project_id" UUID,
    "party_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "journal_lines_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "journal_lines_entry_line_uq" UNIQUE ("entry_id", "line_no"),
    CONSTRAINT "journal_lines_amounts_nonneg_chk" CHECK ("debit" >= 0 AND "credit" >= 0),
    CONSTRAINT "journal_lines_one_side_chk" CHECK (("debit" > 0 AND "credit" = 0) OR ("credit" > 0 AND "debit" = 0)),
    CONSTRAINT "journal_lines_entry_id_fkey" FOREIGN KEY ("entry_id") REFERENCES "journal_entries"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "journal_lines_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "chart_of_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "journal_lines_entry_id_idx" ON "journal_lines"("entry_id");
CREATE INDEX "journal_lines_account_id_idx" ON "journal_lines"("account_id");
CREATE INDEX "journal_lines_restricted_fund_id_idx" ON "journal_lines"("restricted_fund_id");
CREATE INDEX "journal_lines_project_id_idx" ON "journal_lines"("project_id");
CREATE INDEX "journal_lines_party_id_idx" ON "journal_lines"("party_id");

-- 1. Trigger: Cek periode OPEN & rentang tanggal saat posting jurnal
CREATE OR REPLACE FUNCTION fn_reject_closed_period_posting()
RETURNS TRIGGER AS $$
DECLARE
    v_period_status period_status;
    v_fy_status period_status;
    v_start DATE;
    v_end DATE;
BEGIN
    IF NEW.status = 'POSTED'::journal_status AND (
        TG_OP = 'INSERT'
        OR OLD.status IS DISTINCT FROM 'POSTED'::journal_status
        OR NEW.period_id IS DISTINCT FROM OLD.period_id
        OR NEW.entry_date IS DISTINCT FROM OLD.entry_date
    ) THEN
        SELECT ap.status, fy.status, ap.start_date, ap.end_date
        INTO v_period_status, v_fy_status, v_start, v_end
        FROM accounting_periods ap
        JOIN fiscal_years fy ON fy.id = ap.fiscal_year_id
        WHERE ap.id = NEW.period_id;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Periode akuntansi tidak ditemukan.';
        END IF;
        IF v_period_status <> 'OPEN'::period_status OR v_fy_status <> 'OPEN'::period_status THEN
            RAISE EXCEPTION 'Posting jurnal ditolak: periode akuntansi atau tahun buku berstatus CLOSED.';
        END IF;
        IF NEW.entry_date < v_start OR NEW.entry_date > v_end THEN
            RAISE EXCEPTION 'Tanggal jurnal (%) di luar rentang periode (% s.d. %).', NEW.entry_date, v_start, v_end;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_journal_closed_period
    BEFORE INSERT OR UPDATE ON "journal_entries"
    FOR EACH ROW EXECUTE FUNCTION fn_reject_closed_period_posting();

-- 2. Trigger: Kekebalan jurnal POSTED/VOID (tolak UPDATE/DELETE langsung)
CREATE OR REPLACE FUNCTION fn_protect_posted_journal_entries()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        IF OLD.status IN ('POSTED'::journal_status, 'VOID'::journal_status) THEN
            RAISE EXCEPTION 'Jurnal berstatus % tidak boleh dihapus.', OLD.status;
        END IF;
        RETURN OLD;
    END IF;

    IF OLD.status = 'VOID'::journal_status THEN
        RAISE EXCEPTION 'Jurnal berstatus VOID bersifat permanen dan tidak boleh diubah.';
    END IF;

    IF OLD.status = 'POSTED'::journal_status THEN
        IF NEW.status = 'VOID'::journal_status
           AND current_setting('app.allow_journal_void', true) = 'true'
           AND NEW.entry_no IS NOT DISTINCT FROM OLD.entry_no
           AND NEW.entry_date IS NOT DISTINCT FROM OLD.entry_date
           AND NEW.period_id IS NOT DISTINCT FROM OLD.period_id
           AND NEW.source IS NOT DISTINCT FROM OLD.source
           AND NEW.description IS NOT DISTINCT FROM OLD.description
           AND NEW.reverses_entry_id IS NOT DISTINCT FROM OLD.reverses_entry_id
           AND NEW.posted_at IS NOT DISTINCT FROM OLD.posted_at
           AND NEW.posted_by IS NOT DISTINCT FROM OLD.posted_by
           AND NEW.created_at IS NOT DISTINCT FROM OLD.created_at
           AND NEW.created_by IS NOT DISTINCT FROM OLD.created_by
        THEN
            RETURN NEW;
        END IF;
        RAISE EXCEPTION 'Jurnal berstatus POSTED tidak boleh diubah (hanya boleh dibatalkan via jurnal pembalik VOID).';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_journal_entries_immutable
    BEFORE UPDATE OR DELETE ON "journal_entries"
    FOR EACH ROW EXECUTE FUNCTION fn_protect_posted_journal_entries();

-- 3. Trigger: Tolak INSERT, UPDATE, DELETE baris pada jurnal POSTED/VOID
CREATE OR REPLACE FUNCTION fn_protect_posted_journal_lines()
RETURNS TRIGGER AS $$
DECLARE
    v_status journal_status;
    v_entry_id UUID;
BEGIN
    v_entry_id := COALESCE(NEW.entry_id, OLD.entry_id);
    SELECT status INTO v_status FROM journal_entries WHERE id = v_entry_id;
    IF v_status IN ('POSTED'::journal_status, 'VOID'::journal_status) THEN
        RAISE EXCEPTION 'Baris pada jurnal berstatus % tidak dapat ditambah, diubah, atau dihapus.', v_status;
    END IF;
    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_journal_lines_immutable
    BEFORE INSERT OR UPDATE OR DELETE ON "journal_lines"
    FOR EACH ROW EXECUTE FUNCTION fn_protect_posted_journal_lines();

-- 4. Trigger: Validasi akun postable & kewajiban net_asset_class pada REVENUE/EXPENSE/NET_ASSET
CREATE OR REPLACE FUNCTION fn_validate_journal_line_account()
RETURNS TRIGGER AS $$
DECLARE
    v_type account_type;
    v_postable BOOLEAN;
BEGIN
    SELECT type, is_postable INTO v_type, v_postable
    FROM chart_of_accounts
    WHERE id = NEW.account_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Akun COA tidak ditemukan.';
    END IF;
    IF NOT v_postable THEN
        RAISE EXCEPTION 'Akun induk non-postable tidak dapat menerima baris jurnal.';
    END IF;
    IF v_type IN ('REVENUE'::account_type, 'EXPENSE'::account_type, 'NET_ASSET'::account_type)
       AND NEW.net_asset_class IS NULL THEN
        RAISE EXCEPTION 'Kolom net_asset_class wajib diisi untuk akun bertipe %.', v_type;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_journal_lines_validate_account
    BEFORE INSERT OR UPDATE ON "journal_lines"
    FOR EACH ROW EXECUTE FUNCTION fn_validate_journal_line_account();

-- 5. Constraint Trigger DEFERRABLE INITIALLY DEFERRED: Total Debit = Total Kredit untuk jurnal POSTED/VOID
CREATE OR REPLACE FUNCTION fn_check_journal_entry_balance()
RETURNS TRIGGER AS $$
DECLARE
    v_entry_id UUID;
    v_status journal_status;
    v_debit BIGINT;
    v_credit BIGINT;
    v_cnt BIGINT;
BEGIN
    IF TG_TABLE_NAME = 'journal_entries' THEN
        v_entry_id := NEW.id;
    ELSE
        v_entry_id := COALESCE(NEW.entry_id, OLD.entry_id);
    END IF;

    SELECT status INTO v_status FROM journal_entries WHERE id = v_entry_id;
    IF NOT FOUND THEN
        RETURN NULL;
    END IF;

    IF v_status IN ('POSTED'::journal_status, 'VOID'::journal_status) THEN
        SELECT COALESCE(SUM(debit), 0), COALESCE(SUM(credit), 0), COUNT(*)
        INTO v_debit, v_credit, v_cnt
        FROM journal_lines
        WHERE entry_id = v_entry_id;

        IF v_cnt < 2 OR v_debit <= 0 OR v_debit <> v_credit THEN
            RAISE EXCEPTION 'Invarian akuntansi dilanggar: jurnal % harus memiliki minimal 2 baris dan total Debit (%) = total Kredit (%)', v_status, v_debit, v_credit
                USING ERRCODE = 'check_violation';
        END IF;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_journal_entries_balance_chk
    AFTER INSERT OR UPDATE ON "journal_entries"
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_check_journal_entry_balance();

CREATE CONSTRAINT TRIGGER trg_journal_lines_balance_chk
    AFTER INSERT OR UPDATE OR DELETE ON "journal_lines"
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_check_journal_entry_balance();

-- 6. Kepemilikan tabel oleh db_migrator & hak minimal role db_app
DO $$
BEGIN
    IF EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'db_migrator') THEN
        ALTER TABLE "app_settings" OWNER TO db_migrator;
        ALTER TABLE "fiscal_years" OWNER TO db_migrator;
        ALTER TABLE "accounting_periods" OWNER TO db_migrator;
        ALTER TABLE "period_status_log" OWNER TO db_migrator;
        ALTER TABLE "chart_of_accounts" OWNER TO db_migrator;
        ALTER TABLE "cash_bank_accounts" OWNER TO db_migrator;
        ALTER TABLE "journal_entries" OWNER TO db_migrator;
        ALTER TABLE "journal_lines" OWNER TO db_migrator;
    END IF;
END
$$;

GRANT SELECT, INSERT, UPDATE ON "app_settings", "fiscal_years", "accounting_periods", "chart_of_accounts", "cash_bank_accounts", "journal_entries", "journal_lines" TO db_app;
GRANT SELECT, INSERT ON "period_status_log" TO db_app;
REVOKE DELETE, TRUNCATE ON "journal_entries", "journal_lines" FROM db_app;
REVOKE UPDATE, DELETE, TRUNCATE ON "period_status_log" FROM db_app;
