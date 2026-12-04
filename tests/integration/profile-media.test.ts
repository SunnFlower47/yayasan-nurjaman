import { describe, it, expect, beforeAll, afterAll } from "vitest";
import sharp from "sharp";
import { PrismaClient } from "@prisma/client";
import { getPrismaClient } from "../../src/lib/db";
import {
  foundationProfileService,
  foundationProfileRepository,
  OptimisticConcurrencyError,
} from "../../src/modules/foundation-profile";
import { mediaService, UPLOAD_RATE_LIMIT_MAX } from "../../src/modules/media";
import { rateLimitService } from "../../src/modules/auth";

function getClientForRole(username: string, password: string): PrismaClient {
  const baseUrl =
    process.env["DATABASE_URL"] || "postgresql://localhost:5432/yayasan_db?schema=public";
  const url = baseUrl.replace(/\/\/[^:]+:[^@]+@/, `//${username}:${password}@`);
  return new PrismaClient({ datasources: { db: { url } } });
}

describe("Foundation Profile & Media Integration Tests", () => {
  const prisma = getPrismaClient();
  let appClient: PrismaClient;

  beforeAll(() => {
    const dbAppUser = process.env["DB_APP_USER"] || "db_app";
    const dbAppPass = process.env["DB_APP_PASSWORD"] || "app_secure_pass_456!";
    appClient = getClientForRole(dbAppUser, dbAppPass);
  });

  afterAll(async () => {
    await appClient.$disconnect();
  });

  it("memastikan aturan basis data singleton: menolak pembuatan profile dengan id != 1", async () => {
    const admin = await prisma.user.findFirstOrThrow({ where: { username: "admin" } });

    await expect(
      prisma.foundationProfile.create({
        data: {
          id: 2,
          name: "Yayasan Ilegal Duplikat",
          description: "Mencoba melanggar batas singleton",
          address: "Bongas",
          updatedBy: admin.id,
        },
      })
    ).rejects.toThrow();
  });

  it("menerapkan optimistic concurrency control: melempar OptimisticConcurrencyError bila versi konflik", async () => {
    const current = await foundationProfileRepository.getProfile();
    expect(current).not.toBeNull();

    const staleVersion = current!.version - 1;

    await expect(
      foundationProfileService.updateProfile(
        {
          name: "Nama Baru Tidak Sah",
          description: "Deskripsi update",
          address: "Kp. Bongas",
          version: staleVersion <= 0 ? 9999 : staleVersion,
        },
        { id: current!.updatedBy, username: "admin" }
      )
    ).rejects.toThrow(OptimisticConcurrencyError);
  });

  it("berhasil memperbarui data profil yayasan dan menaikkan nomor versi secara atomik", async () => {
    const current = await foundationProfileRepository.getProfile();
    expect(current).not.toBeNull();

    const updated = await foundationProfileService.updateProfile(
      {
        name: "Yayasan Nurjaman Bongas Purwakarta",
        shortName: "Yayasan Nurjaman",
        tagline: "Menebar Kebaikan dan Keberkahan Umat",
        description:
          "Lembaga nirlaba terpercaya di Purwakarta berbasis transparansi dan akuntabilitas.",
        history: "Didirikan oleh keluarga besar Nurjaman di Desa Cibatu.",
        vision: "Menjadi yayasan terkemuka dalam bidang dakwah dan sosial.",
        address: "Kp. Bongas RT 02/01, Desa Cibatu, Purwakarta",
        phone: "0812-3456-7890",
        email: "sekretariat@yayasannurjaman.org",
        version: current!.version,
      },
      { id: current!.updatedBy, username: "admin" }
    );

    expect(updated.version).toBe(current!.version + 1);
    expect(updated.tagline).toBe("Menebar Kebaikan dan Keberkahan Umat");

    const latestAudit = await prisma.auditLog.findFirst({
      where: { action: "profile.update" },
      orderBy: { occurredAt: "desc" },
    });
    expect(latestAudit).not.toBeNull();
    expect(latestAudit?.entityType).toBe("foundation_profile");
  });

  it("berhasil mengelola butir misi yayasan dan mencatat audit log", async () => {
    const admin = await prisma.user.findFirstOrThrow({ where: { username: "admin" } });

    const missions = await foundationProfileService.manageMissions(
      {
        missions: [
          {
            text: "Meningkatkan mutu pendidikan santri dan dhuafa",
            sortOrder: 1,
            isActive: true,
          },
          {
            text: "Mengembangkan kemandirian ekonomi umat melalui wakaf produktif",
            sortOrder: 2,
            isActive: true,
          },
        ],
      },
      { id: admin.id, username: admin.username }
    );

    expect(missions).toHaveLength(2);
    expect(missions[0]?.sortOrder).toBe(1);

    const latestAudit = await prisma.auditLog.findFirst({
      where: { action: "profile.update_missions" },
      orderBy: { occurredAt: "desc" },
    });
    expect(latestAudit).not.toBeNull();
  });

  it("berhasil mengunggah media dan mencatat audit log secara transaksional", async () => {
    const admin = await prisma.user.findFirstOrThrow({ where: { username: "admin" } });

    const samplePng = await sharp({
      create: {
        width: 80,
        height: 80,
        channels: 4,
        background: { r: 6, g: 95, b: 70, alpha: 1 },
      },
    })
      .png()
      .toBuffer();

    const asset = await mediaService.uploadMedia({
      fileBuffer: samplePng,
      originalName: "logo-uji.png",
      declaredMime: "image/png",
      visibility: "PUBLIC",
      uploadedBy: admin.id,
      altText: "Logo Uji Yayasan",
    });

    expect(asset.id).toBeDefined();
    expect(asset.sha256).toBeDefined();
    expect(asset.publicUrl).toContain("/uploads/");

    const audit = await prisma.auditLog.findFirst({
      where: { action: "media.upload", entityId: asset.id },
    });
    expect(audit).not.toBeNull();
  });

  it("rate limit unggahan media memblokir percobaan melebihi batas", async () => {
    const testActor = `rate_limit_actor_${Date.now()}`;
    const testIp = "198.51.100.42";
    const maxAllowed = Math.min(UPLOAD_RATE_LIMIT_MAX, 3);

    try {
      for (let i = 0; i < maxAllowed; i++) {
        await mediaService.enforceUploadRateLimit(testActor, testIp, maxAllowed, 60_000);
      }

      await expect(
        mediaService.enforceUploadRateLimit(testActor, testIp, maxAllowed, 60_000)
      ).rejects.toThrow(/Terlalu banyak percobaan unggahan/);
    } finally {
      await rateLimitService.resetActionQuota(`media:upload:user:${testActor}`);
      await rateLimitService.resetActionQuota(`media:upload:ip:${testIp}`);
    }
  });

  it("role db_app hanya memiliki hak DML terbatas pada media_assets dan foundation_profile (gagal DDL/TRUNCATE)", async () => {
    // 1. Hak SELECT berhasil
    const profile = await appClient.foundationProfile.findUnique({ where: { id: 1 } });
    expect(profile).not.toBeNull();

    const assets = await appClient.mediaAsset.findMany({ take: 1 });
    expect(Array.isArray(assets)).toBe(true);

    // 2. Hak DDL / TRUNCATE wajib ditolak oleh PostgreSQL
    await expect(
      appClient.$executeRawUnsafe("TRUNCATE TABLE media_assets CASCADE;")
    ).rejects.toThrow(/permission denied|must be owner/i);

    await expect(
      appClient.$executeRawUnsafe("TRUNCATE TABLE foundation_profile CASCADE;")
    ).rejects.toThrow(/permission denied|must be owner/i);

    await expect(
      appClient.$executeRawUnsafe("ALTER TABLE media_assets ADD COLUMN evil TEXT;")
    ).rejects.toThrow(/permission denied|must be owner/i);
  });
});
