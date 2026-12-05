export const FINANCE_PERMISSIONS = [
  {
    code: "coa.view",
    module: "finance",
    action: "coa_view",
    description: "Melihat bagan akun (COA) dan daftar rekening kas/bank",
  },
  {
    code: "coa.manage",
    module: "finance",
    action: "coa_manage",
    description: "Mengelola bagan akun (COA) dan rekening kas/bank yayasan",
  },
  {
    code: "finance.view",
    module: "finance",
    action: "view",
    description: "Melihat tahun buku, periode, jurnal umum, buku besar, dan neraca saldo",
  },
  {
    code: "journal.create",
    module: "finance",
    action: "journal_create",
    description: "Membuat dan menyunting draf jurnal umum manual",
  },
  {
    code: "journal.post",
    module: "finance",
    action: "journal_post",
    description: "Memposting draf jurnal ke buku besar resmi",
  },
  {
    code: "journal.void",
    module: "finance",
    action: "journal_void",
    description:
      "Membatalkan jurnal posted melalui jurnal pembalik (memerlukan re-autentikasi)",
  },
  {
    code: "period.close",
    module: "finance",
    action: "period_close",
    description: "Menutup periode akuntansi bulanan (memerlukan re-autentikasi)",
  },
  {
    code: "period.reopen",
    module: "finance",
    action: "period_reopen",
    description:
      "Membuka kembali periode akuntansi tertutup dengan alasan wajib & re-autentikasi",
  },
  {
    code: "finance.create",
    module: "finance",
    action: "create",
    description:
      "Membuat & menyunting draf transaksi pemasukan/pengeluaran/transfer serta lampiran",
  },
  {
    code: "finance.approve",
    module: "finance",
    action: "approve",
    description: "Menyetujui atau menolak pengajuan transaksi/jurnal berjenjang",
  },
  {
    code: "finance.manage_policies",
    module: "finance",
    action: "manage_policies",
    description: "Mengelola kebijakan dan ambang batas approval keuangan (butuh step-up)",
  },
  {
    code: "finance.manage_parties",
    module: "finance",
    action: "manage_parties",
    description: "Mengelola data pihak terkait (donatur, vendor, penerima manfaat)",
  },
  {
    code: "finance.manage_categories",
    module: "finance",
    action: "manage_categories",
    description: "Mengelola kategori transaksi operasional dan pemetaan akun COA",
  },
  {
    code: "finance.manage_funds",
    module: "finance",
    action: "manage_funds",
    description: "Mengelola master dan status dana terikat ISAK 35",
  },
  {
    code: "finance.release_funds",
    module: "finance",
    action: "release_funds",
    description: "Mencatat pelepasan pembatasan dana terikat (restriction releases)",
  },
  {
    code: "finance.manage_in_kind",
    module: "finance",
    action: "manage_in_kind",
    description: "Mencatat penerimaan donasi non-kas (diakui di neraca atau CaLK)",
  },
  {
    code: "finance.manage_budgets",
    module: "finance",
    action: "manage_budgets",
    description: "Menyusun, mengunci/menyetujui, dan merevisi pagu anggaran",
  },
] as const;
