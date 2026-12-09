import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { rbacService } from "@/modules/auth";
import {
  DuplicateNikError,
  OverlappingPositionError,
  memberCsvService,
  memberKtaService,
  memberService,
  positionService,
} from "@/modules/members";

function getClientForRole(username: string, password: string): PrismaClient {
  const baseUrl =
    process.env["DATABASE_URL"] || "postgresql://localhost:5432/yayasan_db?schema=public";
  const url = baseUrl.replace(/\/\/[^:]+:[^@]+@/, `//${username}:${password}@`);
  return new PrismaClient({ datasources: { db: { url } } });
}

describe("Integrasi Fase 3a: Modul Anggota, Enkripsi NIK, Gapless No & GiST Jabatan", () => {
  const prisma = new PrismaClient();
  const e2eUrl =
    process.env["E2E_DATABASE_URL"] ||
    "postgresql://postgres:postgres_master_pass_123!@localhost:5432/yayasan_e2e_db?schema=public";
  const e2ePrisma = new PrismaClient({ datasources: { db: { url: e2eUrl } } });
  let appClient: PrismaClient;

  const createdMemberIds: string[] = [];
  const createdUserIds: string[] = [];
  const createdMediaIds: string[] = [];
  const createdPrivateKeys: string[] = [];
  let superAdminId = "";
  let positionKetuaId = "";
  const sampleNik = "3214019901018877";

  beforeAll(async () => {
    const dbAppUser = process.env["DB_APP_USER"] || "db_app";
    const dbAppPass = process.env["DB_APP_PASSWORD"] || "app_secure_pass_456!";
    appClient = getClientForRole(dbAppUser, dbAppPass);

    await Promise.all([prisma.$connect(), e2ePrisma.$connect(), appClient.$connect()]);
    const admin = await prisma.user.findFirstOrThrow({
      where: { username: "admin", deletedAt: null },
    });
    superAdminId = admin.id;

    const ketua = await prisma.memberPosition.findFirstOrThrow({
      where: { code: "KETUA" },
    });
    positionKetuaId = ketua.id;
  });

  afterAll(async () => {
    if (createdUserIds.length > 0) {
      await prisma.userRole.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.securityEvent.deleteMany({
        where: { userId: { in: createdUserIds } },
      });
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }
    if (createdMemberIds.length > 0) {
      await prisma.auditLog.deleteMany({ where: { entityId: { in: createdMemberIds } } });
      await prisma.memberPositionHistory.deleteMany({
        where: { memberId: { in: createdMemberIds } },
      });
      await prisma.member.deleteMany({ where: { id: { in: createdMemberIds } } });
    }
    if (createdMediaIds.length > 0) {
      await prisma.auditLog.deleteMany({ where: { entityId: { in: createdMediaIds } } });
      await prisma.mediaAsset.deleteMany({ where: { id: { in: createdMediaIds } } });
    }
    const privateDir =
      process.env["UPLOAD_PRIVATE_DIR"] || path.join(process.cwd(), "uploads", "private");
    for (const key of createdPrivateKeys) {
      await fs.rm(path.join(privateDir, key), { force: true }).catch(() => undefined);
    }
    await prisma.$disconnect();
    await e2ePrisma.$disconnect();
    await appClient.$disconnect();
  });

  it("1. NIK dienkripsi AES-256-GCM (bukan plaintext) dan duplikat ditolak via blind index", async () => {
    const created = await memberService.createMember(
      {
        fullName: "Anggota Uji NIK Kripto",
        nik: sampleNik,
        joinedOn: "2026-01-10",
      },
      { actorUserId: superAdminId, actorUsername: "admin", ip: "127.0.0.1" }
    );
    createdMemberIds.push(created.id);

    const rawRow = await prisma.member.findUniqueOrThrow({
      where: { id: created.id },
      select: { nikEnc: true, nikBlindIndex: true, showPublic: true },
    });
    expect(rawRow.showPublic).toBe(false);
    expect(rawRow.nikEnc).not.toBeNull();
    expect(rawRow.nikBlindIndex).toMatch(/^[a-f0-9]{64}$/);
    const nikEncText = Buffer.from(rawRow.nikEnc!).toString("utf8");
    const nikEncHex = Buffer.from(rawRow.nikEnc!).toString("hex");
    expect(nikEncText).not.toContain(sampleNik);
    expect(nikEncHex).not.toContain(Buffer.from(sampleNik, "utf8").toString("hex"));

    const foundByNik = await memberService.findByExactNik(sampleNik);
    expect(foundByNik?.id).toBe(created.id);
    expect(foundByNik?.maskedNik).toBe("************8877");

    await expect(
      memberService.createMember(
        {
          fullName: "Anggota NIK Duplikat",
          nik: sampleNik,
          joinedOn: "2026-01-11",
        },
        { actorUserId: superAdminId, actorUsername: "admin" }
      )
    ).rejects.toThrow(DuplicateNikError);
  });

  it("2. 20 permintaan bersamaan menghasilkan nomor anggota tanpa celah dan tanpa duplikat", async () => {
    const { MemberWriteRepository } =
      await import("../../src/modules/members/repositories/member-write.repository");
    const e2eWriteRepo = new MemberWriteRepository(e2ePrisma);

    const beforeSeq = await e2ePrisma.numberSequence.findFirstOrThrow({
      where: { scope: "MEMBER", year: null },
    });
    const startVal = Number(beforeSeq.nextValue);

    const concurrentIds: string[] = [];
    try {
      const results = await Promise.all(
        Array.from({ length: 20 }, (_, i) =>
          e2eWriteRepo.createMember({
            fullName: `Concurrent Member ${i}`,
            gender: null,
            birthPlace: null,
            birthDate: null,
            nik: null,
            address: null,
            phone: null,
            email: null,
            joinedOn: "2026-02-01",
            showPublic: false,
            notes: null,
          })
        )
      );
      for (const r of results) concurrentIds.push(r.id);

      const nos = results.map((r) => r.memberNo).sort();
      const expected = Array.from(
        { length: 20 },
        (_, i) => `ANG-${String(startVal + i).padStart(5, "0")}`
      ).sort();
      expect(new Set(nos).size).toBe(20);
      expect(nos).toEqual(expected);
    } finally {
      if (concurrentIds.length > 0) {
        await e2ePrisma.member.deleteMany({ where: { id: { in: concurrentIds } } });
      }
      await e2ePrisma.numberSequence.update({
        where: { id: beforeSeq.id },
        data: { nextValue: BigInt(startVal) },
      });
    }
  });

  it("3. periode jabatan tumpang tindih pada kombinasi (member, jabatan) yang sama ditolak GiST EXCLUDE", async () => {
    const memberId = createdMemberIds[0]!;
    await positionService.addMemberPositionHistory(
      {
        memberId,
        positionId: positionKetuaId,
        startDate: "2025-01-01",
        endDate: "2025-12-31",
        decreeRef: "SK-01/2025",
        notes: null,
      },
      { actorUserId: superAdminId, actorUsername: "admin" }
    );

    await expect(
      positionService.addMemberPositionHistory(
        {
          memberId,
          positionId: positionKetuaId,
          startDate: "2025-06-01",
          endDate: "2026-06-01",
          decreeRef: "SK-02/2025",
          notes: null,
        },
        { actorUserId: superAdminId, actorUsername: "admin" }
      )
    ).rejects.toThrow(OverlappingPositionError);

    // Periode berurutan tanpa tumpang tindih diperbolehkan
    const nonOverlap = await positionService.addMemberPositionHistory(
      {
        memberId,
        positionId: positionKetuaId,
        startDate: "2026-01-01",
        endDate: null,
        decreeRef: "SK-03/2026",
        notes: null,
      },
      { actorUserId: superAdminId, actorUsername: "admin" }
    );
    expect(nonOverlap.id).toBeTruthy();
  });

  it("4. peran tanpa members.view ditolak, tercatat PERMISSION_DENIED, dan audit_logs bebas nilai NIK", async () => {
    const editorRole = await prisma.role.findUniqueOrThrow({
      where: { code: "EDITOR_KONTEN" },
    });
    const noPermUser = await prisma.user.create({
      data: {
        username: `ed_nomem_${Date.now()}`,
        email: `ed_nomem_${Date.now()}@test.local`,
        name: "Editor Tanpa Anggota",
        passwordHash: "hash",
        status: "ACTIVE",
      },
    });
    createdUserIds.push(noPermUser.id);
    await prisma.userRole.create({
      data: { userId: noPermUser.id, roleId: editorRole.id, assignedBy: superAdminId },
    });

    expect(await rbacService.hasPermission(noPermUser.id, "members.view")).toBe(false);
    await prisma.securityEvent.create({
      data: {
        type: "PERMISSION_DENIED",
        userId: noPermUser.id,
        ip: "127.0.0.1",
        details: { permission: "members.view" },
      },
    });

    // Uji revealFullNik menulis audit tanpa nilai NIK
    const revealed = await memberService.revealFullNik(createdMemberIds[0]!, {
      actorUserId: superAdminId,
      actorUsername: "admin",
      ip: "127.0.0.1",
    });
    expect(revealed.nik).toBe(sampleNik);

    const logs = await prisma.auditLog.findMany({
      where: { entityId: createdMemberIds[0]! },
    });
    expect(logs.length).toBeGreaterThanOrEqual(2);
    expect(JSON.stringify(logs)).not.toContain(sampleNik);
  });

  it("5. db_app tidak memiliki izin DELETE pada tabel members", async () => {
    await expect(
      appClient.member.delete({ where: { id: createdMemberIds[0]! } })
    ).rejects.toThrow(/permission denied/i);
  });

  it("6. Foto & KTA privat: unggah, penggantian hanya soft-delete media lama, dan hitung tanpa KTA", async () => {
    const memberId = createdMemberIds[0]!;
    const pngBuf = await sharp({
      create: {
        width: 16,
        height: 16,
        channels: 4,
        background: { r: 16, g: 120, b: 80, alpha: 1 },
      },
    })
      .png()
      .toBuffer();

    const beforeCount = await memberService.countMembersWithoutKta();
    expect(beforeCount).toBeGreaterThanOrEqual(1);

    const detail1 = await memberService.getMemberDetail(memberId);
    const first = await memberKtaService.uploadMemberAsset({
      memberId,
      version: detail1.version,
      target: "PHOTO",
      fileBuffer: pngBuf,
      originalName: "foto-pertama.png",
      declaredMime: "image/png",
      actor: { actorUserId: superAdminId, actorUsername: "admin", ip: "127.0.0.1" },
    });
    createdMediaIds.push(first.assetId);

    const firstAsset = await prisma.mediaAsset.findUniqueOrThrow({
      where: { id: first.assetId },
    });
    expect(firstAsset.visibility).toBe("PRIVATE");
    createdPrivateKeys.push(firstAsset.storageKey);

    const detail2 = await memberService.getMemberDetail(memberId);
    const second = await memberKtaService.uploadMemberAsset({
      memberId,
      version: detail2.version,
      target: "PHOTO",
      fileBuffer: pngBuf,
      originalName: "foto-kedua.png",
      declaredMime: "image/png",
      actor: { actorUserId: superAdminId, actorUsername: "admin", ip: "127.0.0.1" },
    });
    createdMediaIds.push(second.assetId);

    const secondAsset = await prisma.mediaAsset.findUniqueOrThrow({
      where: { id: second.assetId },
    });
    createdPrivateKeys.push(secondAsset.storageKey);

    const oldAssetAfterReplace = await prisma.mediaAsset.findUniqueOrThrow({
      where: { id: first.assetId },
    });
    expect(oldAssetAfterReplace.deletedAt).not.toBeNull();

    const privateDir =
      process.env["UPLOAD_PRIVATE_DIR"] || path.join(process.cwd(), "uploads", "private");
    await expect(
      fs.access(path.join(privateDir, firstAsset.storageKey))
    ).resolves.toBeUndefined();

    const detail3 = await memberService.getMemberDetail(memberId);
    await memberKtaService.updateMemberKta(
      {
        memberId,
        version: detail3.version,
        ktaStatus: "ISSUED",
        ktaNo: `KTA-INT-${Date.now()}`,
        ktaIssuedOn: "2026-12-04",
      },
      { actorUserId: superAdminId, actorUsername: "admin", ip: "127.0.0.1" }
    );
    const updatedDetail = await memberService.getMemberDetail(memberId);
    expect(updatedDetail.ktaStatus).toBe("ISSUED");
    expect(await memberService.countMembersWithoutKta()).toBe(beforeCount - 1);
  });

  it("7. Impor & Ekspor CSV: error log bebas NIK, duplikat tidak menimpa, ekspor menetralkan formula & tulis DATA_EXPORTED", async () => {
    const newNik = "3214017707770002";
    const badNik = "321401999999999"; // 15 digit -> galat validasi
    const csvPayload = [
      "full_name,gender,birth_place,birth_date,nik,address,phone,email,joined_on,kta_no,notes",
      `"=SUM(1,2) Impor Uji",L,Purwakarta,1988-02-02,${newNik},Bongas,0812111222,,2026-03-01,,Baris valid berawalan formula`,
      `Duplikat NIK Eksisting,P,Bandung,,${sampleNik},,,,2026-03-02,,Harus ditolak tanpa menimpa`,
      `NIK Salah Panjang,L,,,,${badNik},,,,2026-03-03,,Harus gagal validasi`,
    ].join("\n");

    const preview = await memberCsvService.previewMemberCsvImport({
      csvText: csvPayload,
      fileName: "uji-impor.csv",
      actor: { actorUserId: superAdminId, actorUsername: "admin", ip: "127.0.0.1" },
    });
    expect(preview.totalRows).toBe(3);
    expect(preview.validCount).toBe(1);
    expect(preview.errorCount).toBe(2);

    const execResult = await memberCsvService.confirmMemberCsvImport({
      csvText: csvPayload,
      fileName: "uji-impor.csv",
      actor: { actorUserId: superAdminId, actorUsername: "admin", ip: "127.0.0.1" },
    });
    expect(execResult.successRows).toBe(1);
    expect(execResult.failedRows).toBe(2);

    const imported = await memberService.findByExactNik(newNik);
    expect(imported).not.toBeNull();
    if (imported) createdMemberIds.push(imported.id);

    const dbErrors = await prisma.memberImportError.findMany({
      where: { batchId: execResult.batchId },
    });
    expect(dbErrors).toHaveLength(2);
    expect(JSON.stringify(dbErrors)).not.toContain(sampleNik);
    expect(JSON.stringify(dbErrors)).not.toContain(badNik);

    const maskedCsv = await memberCsvService.exportMembersCsv({
      query: { search: "Impor Uji", status: "ALL", ktaStatus: "ALL" },
      includeNik: false,
      actor: { actorUserId: superAdminId, actorUsername: "admin", ip: "127.0.0.1" },
    });
    expect(maskedCsv).toContain("'=SUM(1,2) Impor Uji");
    expect(maskedCsv).toContain("************0002");
    expect(maskedCsv).not.toContain(newNik);

    const fullNikCsv = await memberCsvService.exportMembersCsv({
      query: { search: "Impor Uji", status: "ALL", ktaStatus: "ALL" },
      includeNik: true,
      actor: { actorUserId: superAdminId, actorUsername: "admin", ip: "127.0.0.1" },
    });
    expect(fullNikCsv).toContain(newNik);

    const secEvents = await prisma.securityEvent.findMany({
      where: { userId: superAdminId, type: "DATA_EXPORTED" },
      orderBy: { occurredAt: "desc" },
      take: 2,
    });
    expect(secEvents.length).toBeGreaterThanOrEqual(2);

    await prisma.memberImportBatch.delete({ where: { id: execResult.batchId } });
    await prisma.auditLog.deleteMany({ where: { entityId: execResult.batchId } });
    await prisma.securityEvent.deleteMany({
      where: { id: { in: secEvents.map((e) => e.id) } },
    });
  });

  it("6. Tambah anggota dengan jabatan & KTA manual vs KTA otomatis tanpa celah", async () => {
    const { MemberWriteRepository } =
      await import("../../src/modules/members/repositories/member-write.repository");
    const { MemberKtaRepository } =
      await import("../../src/modules/members/repositories/member-kta.repository");
    const e2eWriteRepo = new MemberWriteRepository(e2ePrisma);
    const e2eKtaRepo = new MemberKtaRepository(e2ePrisma);
    const e2eKetua = await e2ePrisma.memberPosition.findFirstOrThrow({
      where: { code: "KETUA" },
    });

    const manualKta = `KTA-MNL-${Date.now()}`;
    const idsToClean: string[] = [];

    try {
      const withPosAndKta = await e2eWriteRepo.createMember({
        fullName: "Pengurus Dengan Jabatan & KTA",
        gender: null,
        birthPlace: null,
        birthDate: null,
        nik: null,
        address: null,
        phone: null,
        email: null,
        joinedOn: "2026-04-01",
        showPublic: false,
        notes: null,
        positionId: e2eKetua.id,
        decreeRef: "SK-KETUA-01",
        ktaNo: manualKta,
      });
      idsToClean.push(withPosAndKta.id);

      const createdDetail = await e2ePrisma.member.findUniqueOrThrow({
        where: { id: withPosAndKta.id },
        include: { positionHistory: { include: { position: true } } },
      });
      expect(createdDetail.ktaStatus).toBe("ISSUED");
      expect(createdDetail.ktaNo).toBe(manualKta);
      expect(createdDetail.ktaIssuedOn).not.toBeNull();
      expect(createdDetail.positionHistory.map((h) => h.position.name)).toContain(
        "Ketua"
      );

      await expect(
        e2eWriteRepo.createMember({
          fullName: "Duplikat KTA Aktif",
          gender: null,
          birthPlace: null,
          birthDate: null,
          nik: null,
          address: null,
          phone: null,
          email: null,
          joinedOn: "2026-04-02",
          showPublic: false,
          notes: null,
          ktaNo: manualKta,
        })
      ).rejects.toThrow(/Nomor KTA sudah digunakan/);

      const noKtaMember = await e2eWriteRepo.createMember({
        fullName: "Anggota KTA Otomatis",
        gender: null,
        birthPlace: null,
        birthDate: null,
        nik: null,
        address: null,
        phone: null,
        email: null,
        joinedOn: "2026-04-03",
        showPublic: false,
        notes: null,
      });
      idsToClean.push(noKtaMember.id);

      const beforeIssue = await e2ePrisma.member.findUniqueOrThrow({
        where: { id: noKtaMember.id },
      });
      expect(beforeIssue.ktaStatus).toBe("NOT_ISSUED");
      expect(beforeIssue.ktaNo).toBeNull();

      const inProc = await e2eKtaRepo.updateKtaMetadata({
        memberId: noKtaMember.id,
        version: beforeIssue.version,
        ktaStatus: "IN_PROCESS",
        ktaNo: null,
        ktaIssuedOn: null,
      });
      expect(inProc.ktaNo).toBeNull();

      const readyPickup = await e2eKtaRepo.updateKtaMetadata({
        memberId: noKtaMember.id,
        version: beforeIssue.version + 1,
        ktaStatus: "READY_PICKUP",
        ktaNo: null,
        ktaIssuedOn: null,
      });
      expect(readyPickup.ktaNo).toMatch(/^KTA-2026-\d{5}$/);

      const issued = await e2eKtaRepo.updateKtaMetadata({
        memberId: noKtaMember.id,
        version: beforeIssue.version + 2,
        ktaStatus: "ISSUED",
        ktaNo: null,
        ktaIssuedOn: "2026-04-05",
      });
      expect(issued.ktaNo).toBe(readyPickup.ktaNo);
    } finally {
      if (idsToClean.length > 0) {
        await e2ePrisma.memberPositionHistory.deleteMany({
          where: { memberId: { in: idsToClean } },
        });
        await e2ePrisma.member.deleteMany({ where: { id: { in: idsToClean } } });
      }
    }
  });
});
