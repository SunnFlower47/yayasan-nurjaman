import { PrismaClient } from "@prisma/client";
import * as argon2 from "@node-rs/argon2";
import { SYSTEM_PERMISSIONS } from "../src/modules/auth/permissions";
import { validatePasswordPolicy, PASSWORD_MIN_LENGTH } from "../src/modules/auth";
import {
  syncFoundationProfile,
  syncDefaultMissions,
  syncDefaultSocialLinks,
} from "./seeds/profile-seed";
import {
  syncKtaFormatSetting,
  syncMemberNumberSequence,
  syncMemberPositions,
} from "./seeds/members-seed";
import { syncFinanceDraftSeeds } from "./seeds/finance-seed";

function getMigratorDatabaseUrl(): string {
  const envUrl = process.env["DATABASE_URL"] || "";
  const migratorUser = process.env["DB_MIGRATOR_USER"] || "db_migrator";
  const migratorPass = process.env["DB_MIGRATOR_PASSWORD"] || "migrator_secure_pass_123!";

  if (envUrl.includes("@")) {
    return envUrl.replace(/\/\/[^:]+:[^@]+@/, `//${migratorUser}:${migratorPass}@`);
  }
  return envUrl;
}

const prisma = new PrismaClient({
  datasources: { db: { url: getMigratorDatabaseUrl() } },
});

interface SystemRoleDef {
  code: string;
  name: string;
  description: string;
  permissions: string[];
}

const SYSTEM_ROLES: SystemRoleDef[] = [
  {
    code: "SUPER_ADMIN",
    name: "Super Admin",
    description: "Akses penuh tak terbatas ke seluruh modul sistem (Pemilik)",
    permissions: SYSTEM_PERMISSIONS.map((p) => p.code),
  },
  {
    code: "PEMBINA",
    name: "Pembina",
    description: "Dewan Pembina Yayasan (perlu ditinjau pemilik)",
    permissions: [
      "users.view",
      "roles.view",
      "settings.view",
      "audit.view",
      "members.view",
      "coa.view",
      "finance.view",
    ],
  },
  {
    code: "KETUA",
    name: "Ketua",
    description: "Ketua Pengurus Yayasan (perlu ditinjau pemilik)",
    permissions: [
      "users.view",
      "roles.view",
      "settings.view",
      "settings.manage",
      "profile.view",
      "profile.update",
      "media.view",
      "media.upload",
      "audit.view",
      "members.view",
      "coa.view",
      "finance.view",
      "journal.post",
      "journal.void",
      "period.close",
      "period.reopen",
      "finance.approve",
      "finance.manage_policies",
      "finance.release_funds",
      "finance.manage_budgets",
    ],
  },
  {
    code: "SEKRETARIS",
    name: "Sekretaris",
    description: "Sekretaris Yayasan (perlu ditinjau pemilik)",
    permissions: [
      "users.view",
      "users.create",
      "users.update",
      "roles.view",
      "settings.view",
      "profile.view",
      "profile.update",
      "media.view",
      "media.upload",
      "audit.view",
      "members.view",
      "members.create",
      "members.update",
      "members.export",
      "members.import",
      "positions.manage",
      "kta.manage",
    ],
  },
  {
    code: "BENDAHARA",
    name: "Bendahara",
    description: "Bendahara Keuangan Yayasan (perlu ditinjau pemilik)",
    permissions: [
      "users.view",
      "roles.view",
      "settings.view",
      "audit.view",
      "members.view",
      "coa.view",
      "coa.manage",
      "finance.view",
      "journal.create",
      "journal.post",
      "period.close",
      "finance.create",
      "finance.manage_parties",
      "finance.manage_categories",
      "finance.manage_funds",
      "finance.manage_in_kind",
      "finance.manage_budgets",
    ],
  },
  {
    code: "PENGAWAS",
    name: "Pengawas",
    description: "Dewan Pengawas Yayasan (perlu ditinjau pemilik)",
    permissions: [
      "users.view",
      "roles.view",
      "settings.view",
      "audit.view",
      "members.view",
      "coa.view",
      "finance.view",
    ],
  },
  {
    code: "EDITOR_KONTEN",
    name: "Editor Konten",
    description: "Pengelola konten publikasi dan warta yayasan (perlu ditinjau pemilik)",
    permissions: ["settings.view", "profile.view", "media.view"],
  },
];

const DEPRECATED_PERMISSION_CODES = ["users.manage", "users.assign_role", "roles.manage"];

async function syncPermissions(): Promise<Map<string, string>> {
  console.log(`-> Menyinkronkan ${SYSTEM_PERMISSIONS.length} izin resmi...`);
  const permissionMap = new Map<string, string>();
  for (const perm of SYSTEM_PERMISSIONS) {
    const record = await prisma.permission.upsert({
      where: { code: perm.code },
      update: { module: perm.module, action: perm.action, description: perm.description },
      create: {
        code: perm.code,
        module: perm.module,
        action: perm.action,
        description: perm.description,
      },
    });
    permissionMap.set(record.code, record.id);
  }

  // Bersihkan kode izin lama Fase 1c yang telah dipecah menjadi izin granular Fase 2b
  const deprecatedPerms = await prisma.permission.findMany({
    where: { code: { in: DEPRECATED_PERMISSION_CODES } },
    select: { id: true },
  });
  if (deprecatedPerms.length > 0) {
    const depIds = deprecatedPerms.map((p) => p.id);
    await prisma.rolePermission.deleteMany({ where: { permissionId: { in: depIds } } });
    await prisma.permission.deleteMany({ where: { id: { in: depIds } } });
  }

  return permissionMap;
}

async function syncRoles(
  permissionMap: Map<string, string>
): Promise<Map<string, string>> {
  console.log(`-> Menyinkronkan ${SYSTEM_ROLES.length} peran sistem bawaan...`);
  const roleMap = new Map<string, string>();
  for (const r of SYSTEM_ROLES) {
    const roleRecord = await prisma.role.upsert({
      where: { code: r.code },
      update: { name: r.name, description: r.description, isSystem: true },
      create: { code: r.code, name: r.name, description: r.description, isSystem: true },
    });
    roleMap.set(roleRecord.code, roleRecord.id);

    for (const permCode of r.permissions) {
      const permId = permissionMap.get(permCode);
      if (permId) {
        await prisma.rolePermission.upsert({
          where: { roleId_permissionId: { roleId: roleRecord.id, permissionId: permId } },
          update: {},
          create: { roleId: roleRecord.id, permissionId: permId },
        });
      }
    }
  }
  return roleMap;
}

function getValidatedAdminCredentials(): {
  username: string;
  email: string;
  password: string;
} {
  const username = process.env["INITIAL_ADMIN_USERNAME"]?.toLowerCase().trim();
  const email = process.env["INITIAL_ADMIN_EMAIL"]?.toLowerCase().trim();
  const password = process.env["INITIAL_ADMIN_PASSWORD"];

  if (!username || !email || !password) {
    console.error(
      "❌ Inisialisasi admin gagal: Variabel lingkungan INITIAL_ADMIN_USERNAME, INITIAL_ADMIN_EMAIL, dan INITIAL_ADMIN_PASSWORD wajib diisi saat akun admin belum terdaftar."
    );
    process.exit(1);
  }

  const policy = validatePasswordPolicy(password, { username, email });
  if (!policy.valid) {
    console.error(
      `❌ Inisialisasi admin gagal: Kata sandi INITIAL_ADMIN_PASSWORD tidak memenuhi kebijakan keamanan yayasan (min. ${PASSWORD_MIN_LENGTH} karakter): ${policy.error}`
    );
    process.exit(1);
  }

  return { username, email, password };
}

async function createSuperAdmin(
  creds: { username: string; email: string; password: string },
  roleId: string
): Promise<string> {
  console.log(`-> Menginisialisasi akun Super Admin baru: username='${creds.username}'`);
  const passwordHash = await argon2.hash(creds.password, {
    memoryCost: 65536,
    timeCost: 3,
    outputLen: 32,
    parallelism: 4,
    algorithm: 2,
  });

  const superAdminUser = await prisma.user.create({
    data: {
      username: creds.username,
      email: creds.email,
      name: "Super Administrator",
      passwordHash,
      status: "ACTIVE",
      mustChangePassword: true,
    },
  });

  await prisma.userRole.create({
    data: { userId: superAdminUser.id, roleId, assignedBy: superAdminUser.id },
  });
  console.log(
    "   [BARU] Akun Super Admin berhasil dibuat (must_change_password = true)."
  );
  return superAdminUser.id;
}

async function initSuperAdmin(superAdminRoleId: string): Promise<string> {
  const existingRole = await prisma.userRole.findFirst({
    where: { roleId: superAdminRoleId },
    include: { user: true },
  });

  if (existingRole?.user && existingRole.user.deletedAt === null) {
    console.log(
      `   [LEWATI] Akun Super Admin ('${existingRole.user.username}') sudah terdaftar.`
    );
    return existingRole.user.id;
  }

  const creds = getValidatedAdminCredentials();
  return createSuperAdmin(creds, superAdminRoleId);
}

async function main() {
  console.log("=== [MEMULAI SEED DATABASE IDENTITAS & AKSES] ===");
  const permissionMap = await syncPermissions();
  const roleMap = await syncRoles(permissionMap);
  const superAdminRoleId = roleMap.get("SUPER_ADMIN");

  if (superAdminRoleId) {
    const adminUserId = await initSuperAdmin(superAdminRoleId);
    await syncFoundationProfile(prisma, adminUserId);
    await syncDefaultMissions(prisma);
    await syncDefaultSocialLinks(prisma);
    await syncFinanceDraftSeeds(prisma, adminUserId);
    await syncKtaFormatSetting(prisma, adminUserId);
  }
  await syncMemberPositions(prisma);
  await syncMemberNumberSequence(prisma);
  console.log("=== [SEED BERHASIL SELESAI SECARA IDEMPOTEN] ===");
}

main()
  .catch((e) => {
    console.error("❌ Terjadi kesalahan saat menjalankan seed:", e.message || e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
