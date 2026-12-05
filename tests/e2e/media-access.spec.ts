import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { execSync } from "node:child_process";
import { randomUUID, createHash } from "node:crypto";
import { test, expect } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import sharp from "sharp";
import {
  AUTH_COOKIE_NAME_DEV,
  AUTH_COOKIE_NAME_PROD,
} from "../../src/modules/auth/constants";
import {
  cleanupE2eUsersByUsernames,
  createE2eActorWithSession,
  isProdE2eTarget,
} from "./helpers/user-e2e-db";

const e2eDbUrl =
  process.env["E2E_DATABASE_URL"] ||
  "postgresql://postgres:postgres_master_pass_123!@localhost:5432/yayasan_e2e_db?schema=public";

const prisma = new PrismaClient({
  datasources: { db: { url: e2eDbUrl } },
});

const cookieName = isProdE2eTarget ? AUTH_COOKIE_NAME_PROD : AUTH_COOKIE_NAME_DEV;
const suffix = Date.now();
const saUsername = `e2e_media_sa_${suffix}`;
const noMediaUsername = `e2e_media_noperm_${suffix}`;

let saToken = "";
let saUserId = "";
let noMediaToken = "";
let tempDir = "";
let privateAssetId = "";
let privateStorageKey = "";
let originalLogoAssetId: string | null = null;
let originalProfileName = "Yayasan Nurjaman Bongas Purwakarta";
let uploadedLogoKey: string | null = null;

function buildCookie(token: string) {
  return [
    {
      name: cookieName,
      value: token,
      domain: "localhost",
      path: "/",
      httpOnly: true,
      sameSite: "Lax" as const,
      secure: isProdE2eTarget,
    },
  ];
}

function runProdSql(sql: string): string {
  return execSync(
    "docker exec -i yayasan_postgres_prod psql -U postgres -d yayasan_db -t -A",
    {
      input: sql,
      encoding: "utf8",
    }
  ).trim();
}

test.describe("E2E Akses Media Publik (/uploads) vs Privat (/admin/media/[id])", () => {
  test.describe.configure({ mode: "serial" });

  test.beforeAll(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "yayasan-e2e-media-access-"));
    const sa = await createE2eActorWithSession({
      username: saUsername,
      name: "Media Tester SA",
      roleCode: "SUPER_ADMIN",
      password: "KunciAman#2026@YayasanPurwakarta",
    });
    saToken = sa.token;
    saUserId = sa.userId;

    const noMedia = await createE2eActorWithSession({
      username: noMediaUsername,
      name: "Media Tester NoView",
      roleCode: "BENDAHARA", // tidak memiliki media.view
      password: "KunciAman#2026@YayasanPurwakarta",
    });
    noMediaToken = noMedia.token;

    const privatePng = await sharp({
      create: {
        width: 80,
        height: 80,
        channels: 4,
        background: { r: 24, g: 120, b: 80, alpha: 1 },
      },
    })
      .png()
      .toBuffer();

    privateAssetId = randomUUID();
    privateStorageKey = `e2e-private-${suffix}.png`;
    const sha = createHash("sha256").update(privatePng).digest("hex");

    if (isProdE2eTarget) {
      const snap = runProdSql(
        "SELECT name || '|' || COALESCE(logo_asset_id::text, '') FROM foundation_profile WHERE id = 1;"
      );
      const [pname, plogo] = snap.split("|");
      if (pname) originalProfileName = pname;
      originalLogoAssetId = plogo || null;

      execSync(
        `docker exec -i yayasan_app_prod sh -c "cat > /var/data/uploads_private/${privateStorageKey}"`,
        {
          input: privatePng,
          stdio: ["pipe", "pipe", "pipe"],
        }
      );
      runProdSql(`
        INSERT INTO media_assets (id, storage_backend, storage_key, original_name, mime, size_bytes, sha256, visibility, width, height, uploaded_by, created_at)
        VALUES ('${privateAssetId}', 'LOCAL', '${privateStorageKey}', 'private-e2e.png', 'image/png', ${privatePng.length}, '${sha}', 'PRIVATE', 80, 80, '${saUserId}', NOW());
      `);
    } else {
      const currentProfile = await prisma.foundationProfile.findUnique({
        where: { id: 1 },
      });
      if (currentProfile) {
        originalProfileName = currentProfile.name;
        originalLogoAssetId = currentProfile.logoAssetId;
      }
      const privDir = path.resolve(
        process.env["UPLOAD_PRIVATE_DIR"] ||
          path.join(process.cwd(), "uploads", "private")
      );
      await fs.mkdir(privDir, { recursive: true });
      await fs.writeFile(path.join(privDir, privateStorageKey), privatePng);

      await prisma.mediaAsset.create({
        data: {
          id: privateAssetId,
          storageBackend: "LOCAL",
          storageKey: privateStorageKey,
          originalName: "private-e2e.png",
          mime: "image/png",
          sizeBytes: BigInt(privatePng.length),
          sha256: sha,
          visibility: "PRIVATE",
          width: 80,
          height: 80,
          uploadedBy: saUserId,
        },
      });
    }
  });

  test.afterAll(async () => {
    if (isProdE2eTarget) {
      runProdSql(`
        UPDATE foundation_profile SET name = '${originalProfileName.replace(/'/g, "''")}', logo_asset_id = ${originalLogoAssetId ? `'${originalLogoAssetId}'` : "NULL"} WHERE id = 1;
        DELETE FROM media_assets WHERE id = '${privateAssetId}'${uploadedLogoKey ? ` OR storage_key = '${uploadedLogoKey}'` : ""};
      `);
      execSync(
        `docker exec -i yayasan_app_prod sh -c "rm -f /var/data/uploads_private/${privateStorageKey}${uploadedLogoKey ? ` /var/data/uploads_public/${uploadedLogoKey}` : ""}"`,
        {
          stdio: "ignore",
        }
      );
    } else {
      await prisma.foundationProfile.updateMany({
        where: { id: 1 },
        data: { name: originalProfileName, logoAssetId: originalLogoAssetId },
      });
      await prisma.mediaAsset.deleteMany({
        where: {
          OR: [
            { id: privateAssetId },
            ...(uploadedLogoKey ? [{ storageKey: uploadedLogoKey }] : []),
          ],
        },
      });
      const privDir = path.resolve(
        process.env["UPLOAD_PRIVATE_DIR"] ||
          path.join(process.cwd(), "uploads", "private")
      );
      await fs.rm(path.join(privDir, privateStorageKey), { force: true });
      if (uploadedLogoKey) {
        const pubDir = path.resolve(
          process.env["UPLOAD_PUBLIC_DIR"] ||
            path.join(process.cwd(), "uploads", "public")
        );
        await fs.rm(path.join(pubDir, uploadedLogoKey), { force: true });
      }
    }
    await cleanupE2eUsersByUsernames([saUsername, noMediaUsername]);
    if (tempDir) await fs.rm(tempDir, { recursive: true, force: true });
    await prisma.$disconnect();
  });

  test("1. unggah logo via UI (sharp native) mempublikasikan file /uploads/... dengan header X-Content-Type-Options: nosniff", async ({
    page,
    request,
  }) => {
    const logoPath = path.join(tempDir, "logo-langkah0.png");
    const logoBuf = await sharp({
      create: {
        width: 96,
        height: 96,
        channels: 4,
        background: { r: 27, g: 155, b: 79, alpha: 1 },
      },
    })
      .png()
      .toBuffer();
    await fs.writeFile(logoPath, logoBuf);

    await page.context().addCookies(buildCookie(saToken));
    await page.goto("/admin/profil-yayasan");
    await page.click("button:has-text('Aset Logo & Media')");
    await page.setInputFiles("#upload-logo", logoPath);

    const previewImg = page.locator("img[alt='Logo Resmi Yayasan']");
    await expect(previewImg).toBeVisible({ timeout: 15000 });
    const uploadedSrc = await previewImg.getAttribute("src");
    expect(uploadedSrc).toMatch(/^\/uploads\/[a-z0-9-]+\.png$/i);
    uploadedLogoKey = uploadedSrc ? path.posix.basename(uploadedSrc) : null;

    const fileResp = await request.get(uploadedSrc as string);
    expect(fileResp.status()).toBe(200);
    expect(fileResp.headers()["x-content-type-options"]).toBe("nosniff");
    expect(fileResp.headers()["content-type"]).toContain("image/png");
  });

  test("2. file PRIVATE ditolak di /uploads/... (404), ditolak tanpa izin media.view (403), dan berhasil untuk pengguna berizin (200)", async ({
    request,
  }) => {
    const publicAttempt = await request.get(`/uploads/${privateStorageKey}`);
    expect(publicAttempt.status()).toBe(404);

    const unauthAttempt = await request.get(`/admin/media/${privateAssetId}`, {
      maxRedirects: 0,
    });
    expect([302, 303, 307, 401]).toContain(unauthAttempt.status());

    const forbiddenAttempt = await request.get(`/admin/media/${privateAssetId}`, {
      headers: { Cookie: `${cookieName}=${noMediaToken}` },
    });
    expect(forbiddenAttempt.status()).toBe(403);

    const authorizedAttempt = await request.get(`/admin/media/${privateAssetId}`, {
      headers: { Cookie: `${cookieName}=${saToken}` },
    });
    expect(authorizedAttempt.status()).toBe(200);
    expect(authorizedAttempt.headers()["x-content-type-options"]).toBe("nosniff");
    expect(authorizedAttempt.headers()["content-type"]).toContain("image/png");
  });
});
