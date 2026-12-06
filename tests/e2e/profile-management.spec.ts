/**
 * tests/e2e/profile-management.spec.ts
 * Pengujian E2E lengkap Modul Profil Yayasan & Media Assets (port 3100 terisolasi):
 * 1. Proteksi rute tanpa sesi (/masuk).
 * 2. Tampilan halaman profil dan seluruh tab.
 * 3. Perpindahan tab dan kelengkapan form.
 * 4. Unggah logo PNG valid -> tampil di AdminSidebar dan halaman publik /masuk.
 * 5. Penolakan file berbahaya/palsu (txt -> png, SVG, dan gambar > 5 MB) dengan pesan ramah.
 * 6. Deteksi konflik versi optimistik pada dua tab bersamaan.
 * 7. Pengguna tanpa izin profile.update ditolak dan tercatat PERMISSION_DENIED di security_events.
 */

import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test, expect } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { hash } from "@node-rs/argon2";
import sharp from "sharp";
import {
  generateSessionToken,
  hashSessionToken,
} from "../../src/modules/auth/helpers/token";
import {
  AUTH_COOKIE_NAME_DEV,
  AUTH_COOKIE_NAME_PROD,
} from "../../src/modules/auth/constants";

const e2eDbUrl =
  process.env["E2E_DATABASE_URL"] ||
  "postgresql://postgres:postgres_master_pass_123!@localhost:5432/yayasan_e2e_db?schema=public";

const prisma = new PrismaClient({
  datasources: { db: { url: e2eDbUrl } },
});

const isProdTarget =
  process.env["NEXT_PUBLIC_APP_URL"]?.startsWith("https://") ||
  process.env["NODE_ENV"] === "production";

const cookieName = isProdTarget ? AUTH_COOKIE_NAME_PROD : AUTH_COOKIE_NAME_DEV;

const runSuffix = Date.now();
const testUser = `profile_e2e_${runSuffix}`;
const noPermUser = `profile_noperm_${runSuffix}`;
let testUserId: string;
let noPermUserId: string;
let originalProfileSnapshot: {
  name: string;
  logoAssetId: string | null;
  updatedBy: string;
} | null = null;
let validToken: string;
let noPermToken: string;
let tempDir: string;
let capturedActionId: string | null = null;

function buildAuthCookies(token: string) {
  return [
    {
      name: cookieName,
      value: token,
      domain: "localhost",
      path: "/",
      httpOnly: true,
      sameSite: "Lax" as const,
      secure: isProdTarget,
    },
  ];
}

test.describe("E2E Profil Yayasan & Tata Kelola Kelembagaan", () => {
  test.describe.configure({ mode: "serial" });

  test.beforeAll(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "yayasan-e2e-media-"));
    const passwordHash = await hash("KunciAman#2026@YayasanPurwakarta", {
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 4,
      algorithm: 2,
    });

    const superAdminRole = await prisma.role.findUniqueOrThrow({
      where: { code: "SUPER_ADMIN" },
    });
    const bendaharaRole = await prisma.role.findUniqueOrThrow({
      where: { code: "BENDAHARA" },
    });

    const currentProfile = await prisma.foundationProfile.findUnique({
      where: { id: 1 },
    });
    if (currentProfile) {
      originalProfileSnapshot = {
        name: currentProfile.name,
        logoAssetId: currentProfile.logoAssetId,
        updatedBy: currentProfile.updatedBy,
      };
    }

    const user = await prisma.user.create({
      data: {
        username: testUser,
        email: `${testUser}@yayasan-nurjaman.org`,
        name: "E2E Profil Tester",
        passwordHash,
        mustChangePassword: false,
        status: "ACTIVE",
      },
    });
    testUserId = user.id;
    await prisma.userRole.create({
      data: { userId: user.id, roleId: superAdminRole.id, assignedBy: user.id },
    });

    const userNoPerm = await prisma.user.create({
      data: {
        username: noPermUser,
        email: `${noPermUser}@yayasan-nurjaman.org`,
        name: "E2E No Profile Update",
        passwordHash,
        mustChangePassword: false,
        status: "ACTIVE",
      },
    });
    noPermUserId = userNoPerm.id;
    await prisma.userRole.create({
      data: { userId: userNoPerm.id, roleId: bendaharaRole.id, assignedBy: user.id },
    });

    const now = Date.now();
    validToken = generateSessionToken();
    await prisma.session.create({
      data: {
        userId: user.id,
        tokenHash: hashSessionToken(validToken),
        mfaVerifiedAt: new Date(),
        idleExpiresAt: new Date(now + 3600000),
        absoluteExpiresAt: new Date(now + 28800000),
      },
    });

    noPermToken = generateSessionToken();
    await prisma.session.create({
      data: {
        userId: userNoPerm.id,
        tokenHash: hashSessionToken(noPermToken),
        mfaVerifiedAt: new Date(),
        idleExpiresAt: new Date(now + 3600000),
        absoluteExpiresAt: new Date(now + 28800000),
      },
    });
  });

  test.afterAll(async () => {
    try {
      if (originalProfileSnapshot) {
        await prisma.foundationProfile.update({
          where: { id: 1 },
          data: {
            name: originalProfileSnapshot.name,
            logoAssetId: originalProfileSnapshot.logoAssetId,
            updatedBy: originalProfileSnapshot.updatedBy,
          },
        });
      }
      if (testUserId) {
        await prisma.mediaAsset.deleteMany({ where: { uploadedBy: testUserId } });
        await prisma.rateLimitCounter.deleteMany({
          where: { key: { contains: testUserId } },
        });
        await prisma.session.deleteMany({ where: { userId: testUserId } });
        await prisma.userRole.deleteMany({ where: { userId: testUserId } });
        await prisma.auditLog.deleteMany({ where: { actorUserId: testUserId } });
        await prisma.securityEvent.deleteMany({ where: { userId: testUserId } });
      }
      if (noPermUserId) {
        await prisma.session.deleteMany({ where: { userId: noPermUserId } });
        await prisma.userRole.deleteMany({ where: { userId: noPermUserId } });
        await prisma.auditLog.deleteMany({ where: { actorUserId: noPermUserId } });
        await prisma.securityEvent.deleteMany({ where: { userId: noPermUserId } });
      }
      if (testUserId) {
        await prisma.user.deleteMany({ where: { id: testUserId } });
      }
      if (noPermUserId) {
        await prisma.user.deleteMany({ where: { id: noPermUserId } });
      }
      if (tempDir) {
        await fs.rm(tempDir, { recursive: true, force: true });
      }
    } finally {
      await prisma.$disconnect();
    }
  });

  test("1. akses /admin/profil-yayasan tanpa sesi diarahkan ke /masuk", async ({
    page,
  }) => {
    await page.goto("/admin/profil-yayasan");
    await expect(page).toHaveURL(/\/masuk/);
  });

  test("2. admin terautentikasi dapat melihat halaman profil dan tab-tabnya", async ({
    page,
    context,
  }) => {
    await context.addCookies(buildAuthCookies(validToken));
    await page.goto("/admin/profil-yayasan");
    await expect(page).toHaveURL(/\/admin\/profil-yayasan/);
    await expect(page.locator("h1")).toContainText("Profil Yayasan");

    await expect(page.locator("button:has-text('Identitas')")).toBeVisible();
    await expect(page.locator("button:has-text('Aset Logo & Media')")).toBeVisible();
    await expect(page.locator("button:has-text('Legalitas')")).toBeVisible();
    await expect(page.locator("button:has-text('Kontak & Alamat')")).toBeVisible();
    await expect(page.locator("button:has-text('Misi Lembaga')")).toBeVisible();
    await expect(page.locator("button:has-text('Media Sosial')")).toBeVisible();

    await expect(page.locator("#name")).toHaveValue("Yayasan Nurjaman Bongas Purwakarta");
  });

  test("3. perpindahan antar-tab dan formulir dapat dibuka", async ({
    page,
    context,
  }) => {
    await context.addCookies(buildAuthCookies(validToken));
    await page.goto("/admin/profil-yayasan");

    await page.click("button:has-text('Legalitas')");
    await expect(page.locator("#deedNo")).toBeVisible();

    await page.click("button:has-text('Kontak & Alamat')");
    await expect(page.locator("#email")).toBeVisible();
    await expect(page.locator("#address")).toBeVisible();

    await page.click("button:has-text('Misi Lembaga')");
    await expect(page.locator("button:has-text('Tambah Misi')")).toBeVisible();

    await page.click("button:has-text('Media Sosial')");
    await expect(page.locator("input[placeholder*='Platform']")).toBeVisible();
  });

  test("4. unggah logo valid berhasil disimpan serta tampil di sidebar dan halaman /masuk", async ({
    page,
    context,
    browser,
  }) => {
    const logoPath = path.join(tempDir, "valid-logo.png");
    const pngBuffer = await sharp({
      create: {
        width: 120,
        height: 120,
        channels: 4,
        background: { r: 27, g: 155, b: 79, alpha: 1 },
      },
    })
      .png()
      .toBuffer();
    await fs.writeFile(logoPath, pngBuffer);

    await context.addCookies(buildAuthCookies(validToken));
    await page.goto("/admin/profil-yayasan");

    const updatedName = "Yayasan Nurjaman Bongas E2E Logo";
    await page.fill("#name", updatedName);

    await page.click("button:has-text('Aset Logo & Media')");
    await page.setInputFiles("#upload-logo", logoPath);

    const previewImg = page.locator("img[alt='Logo Resmi Yayasan']");
    await expect(previewImg).toBeVisible({ timeout: 10000 });
    const uploadedSrc = await previewImg.getAttribute("src");
    expect(uploadedSrc).toMatch(/^\/uploads\/.+\.png$/);

    // Tangkap Next-Action ID milik updateProfileAction untuk pengujian otorisasi HTTP di tes 7
    const actionReqPromise = page.waitForRequest(
      (req) =>
        req.method() === "POST" &&
        Boolean(req.headers()["next-action"]) &&
        Boolean(req.postData()?.includes(updatedName))
    );
    await page.click("button:has-text('Simpan Perubahan')");
    const actionReq = await actionReqPromise;
    capturedActionId = actionReq.headers()["next-action"] ?? null;

    await expect(
      page.locator("main [role='alert']").filter({ hasText: "berhasil disimpan" })
    ).toBeVisible({
      timeout: 10000,
    });

    // Reload untuk verifikasi sidebar menampilkan nama & logo dari database
    await page.reload();
    const sidebarLogo = page.locator(`aside img[alt="Logo ${updatedName}"]`);
    await expect(sidebarLogo).toBeVisible();
    expect(await sidebarLogo.getAttribute("src")).toBe(uploadedSrc);
    await expect(page.locator("aside")).toContainText(updatedName);

    // Cek di halaman publik /masuk dengan konteks baru (tanpa sesi)
    const guestContext = await browser.newContext({ ignoreHTTPSErrors: true });
    try {
      const guestPage = await guestContext.newPage();
      await guestPage.goto("/masuk");
      const loginLogo = guestPage.locator(`img[alt="Logo ${updatedName}"]`);
      await expect(loginLogo).toBeVisible();
      expect(await loginLogo.getAttribute("src")).toBe(uploadedSrc);
      await expect(guestPage.locator("main")).toContainText(updatedName);
    } finally {
      await guestContext.close();
    }
  });

  test("5. penolakan file teks disamarkan .png, berkas SVG, dan gambar di atas 5 MB", async ({
    page,
    context,
  }) => {
    const fakePngPath = path.join(tempDir, "teks-palsu.png");
    await fs.writeFile(fakePngPath, "Ini bukan file PNG melainkan teks polos biasa!");

    const svgPath = path.join(tempDir, "berbahaya.svg");
    await fs.writeFile(
      svgPath,
      "<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>"
    );

    const oversizedPath = path.join(tempDir, "kebesaran.png");
    const over5MbBuffer = Buffer.concat([
      Buffer.from([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
      ]),
      Buffer.alloc(5 * 1024 * 1024 + 100),
    ]);
    await fs.writeFile(oversizedPath, over5MbBuffer);

    await context.addCookies(buildAuthCookies(validToken));
    await page.goto("/admin/profil-yayasan");
    await page.click("button:has-text('Aset Logo & Media')");

    // 1) Teks diganti ekstensi .png
    await page.setInputFiles("#upload-logo", fakePngPath);
    await expect(
      page
        .locator("main [role='alert']")
        .filter({ hasText: /Format berkas tidak diizinkan/ })
    ).toBeVisible();

    // 2) SVG ditolak
    await page.setInputFiles("#upload-logo", svgPath);
    await expect(
      page
        .locator("main [role='alert']")
        .filter({ hasText: /Format SVG ditolak|Format berkas tidak diizinkan/ })
    ).toBeVisible();

    // 3) > 5 MB ditolak dengan pesan ramah
    await page.setInputFiles("#upload-logo", oversizedPath);
    await expect(
      page
        .locator("main [role='alert']")
        .filter({ hasText: /melebihi batas maksimal 5 MB/ })
    ).toBeVisible();
  });

  test("6. konflik versi optimistik pada dua tab menghasilkan pesan konflik yang ramah", async ({
    context,
  }) => {
    await context.addCookies(buildAuthCookies(validToken));

    const tabA = await context.newPage();
    const tabB = await context.newPage();

    await tabA.goto("/admin/profil-yayasan");
    await tabB.goto("/admin/profil-yayasan");

    await tabA.fill("#name", "Yayasan Nurjaman Tab A Update");
    await tabA.click("button:has-text('Simpan Perubahan')");
    await expect(
      tabA.locator("main [role='alert']").filter({ hasText: "berhasil disimpan" })
    ).toBeVisible({
      timeout: 10000,
    });

    // Tab B masih memegang nomor versi lama
    await tabB.fill("#name", "Yayasan Nurjaman Tab B Konflik");
    await tabB.click("button:has-text('Simpan Perubahan')");
    await expect(
      tabB
        .locator("main [role='alert']")
        .filter({ hasText: /Konflik|diubah oleh pengurus lain|Muat ulang/i })
    ).toBeVisible({
      timeout: 10000,
    });

    await tabA.close();
    await tabB.close();
  });

  test("7. pengguna tanpa izin profile.update ditolak dan tercatat PERMISSION_DENIED", async ({
    request,
    baseURL,
  }) => {
    expect(capturedActionId).toBeTruthy();

    const beforeCount = await prisma.securityEvent.count({
      where: { userId: noPermUserId, type: "PERMISSION_DENIED" },
    });

    const targetOrigin = baseURL || "http://localhost:3100";
    const response = await request.post("/admin/profil-yayasan", {
      headers: {
        Cookie: `${cookieName}=${noPermToken}`,
        Origin: targetOrigin,
        "Next-Action": capturedActionId as string,
        Accept: "text/x-component",
        "Content-Type": "text/plain;charset=UTF-8",
      },
      data: JSON.stringify([
        {
          name: "Perubahan Ilegal Tanpa Izin",
          description: "Percobaan eksekusi Server Action tanpa profile.update",
          address: "Kp. Bongas",
          version: 1,
        },
      ]),
    });

    const bodyText = await response.text();
    expect(bodyText).toContain("Akses ditolak");

    const afterCount = await prisma.securityEvent.count({
      where: { userId: noPermUserId, type: "PERMISSION_DENIED" },
    });
    expect(afterCount).toBeGreaterThan(beforeCount);
  });
});
