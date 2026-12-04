import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, it, expect, afterEach } from "vitest";
import sharp from "sharp";
import {
  detectImageFormat,
  processAndValidateImage,
  MAX_FILE_SIZE_BYTES,
  LocalStorageProvider,
} from "../../src/modules/media";
import {
  isSafeHttpUrl,
  updateFoundationProfileSchema,
  updateSocialLinksSchema,
} from "../../src/modules/foundation-profile";

const tempDirs: string[] = [];

async function makeTempDir(prefix: string): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) {
      await fs.rm(dir, { recursive: true, force: true });
    }
  }
});

describe("Media Validation & Image Security Helpers", () => {
  it("mendeteksi magic bytes PNG dengan benar", () => {
    const pngHeader = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    expect(detectImageFormat(pngHeader)).toBe("png");
  });

  it("mendeteksi magic bytes JPEG dengan benar", () => {
    const jpegHeader = Buffer.from([
      0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
    ]);
    expect(detectImageFormat(jpegHeader)).toBe("jpeg");
  });

  it("mendeteksi magic bytes WebP dengan benar", () => {
    const webpHeader = Buffer.from([
      0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
    ]);
    expect(detectImageFormat(webpHeader)).toBe("webp");
  });

  it("menolak berkas SVG demi pencegahan Cross-Site Scripting (XSS)", () => {
    const svgBuffer = Buffer.from(
      "<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>"
    );
    expect(() => detectImageFormat(svgBuffer)).toThrow(
      /Hanya format biner PNG, JPEG, dan WebP yang didukung/
    );
  });

  it("menolak berkas acak atau teks biasa", () => {
    const textBuffer = Buffer.from("Ini adalah berkas teks biasa bukan gambar");
    expect(() => detectImageFormat(textBuffer)).toThrow(
      /Hanya format biner PNG, JPEG, dan WebP yang didukung/
    );
  });

  it("menolak berkas palsu dengan magic bytes tidak cocok / payload rusak saat decode", async () => {
    // Kasus 1: berkas teks/PDF disamarkan sebagai PNG (magic bytes tidak cocok)
    const pdfDisguisedAsPng = Buffer.from("%PDF-1.7\n1 0 obj\n<< /Type /Catalog >>");
    await expect(processAndValidateImage(pdfDisguisedAsPng)).rejects.toThrow(
      /Hanya format biner PNG, JPEG, dan WebP yang didukung/
    );

    // Kasus 2: header magic bytes PNG dipalsukan tetapi isi biner bukan gambar valid
    const spoofedPngHeader = Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      Buffer.from("PAYLOAD_HTML_ATAU_TEKS_PALSU_BUKAN_PNG"),
    ]);
    await expect(processAndValidateImage(spoofedPngHeader)).rejects.toThrow();
  });

  it("menolak berkas yang melebihi batas 5 MB", async () => {
    const largeBuffer = Buffer.alloc(MAX_FILE_SIZE_BYTES + 1);
    await expect(processAndValidateImage(largeBuffer)).rejects.toThrow(
      /melebihi batas maksimal 5 MB/
    );
  });

  it("berhasil memproses gambar PNG asli, membuang EXIF, dan mengekstrak dimensi serta SHA-256", async () => {
    const samplePng = await sharp({
      create: {
        width: 100,
        height: 50,
        channels: 4,
        background: { r: 6, g: 95, b: 70, alpha: 1 },
      },
    })
      .png()
      .toBuffer();

    const result = await processAndValidateImage(samplePng);
    expect(result.mime).toBe("image/png");
    expect(result.width).toBe(100);
    expect(result.height).toBe(50);
    expect(result.sha256).toMatch(/^[a-f0-9]{64}$/);
    expect(result.sizeBytes).toBeGreaterThan(0);
  });
});

describe("URL Protocol Validation (XSS Prevention)", () => {
  it("menolak skema berbahaya javascript:, data:, vbscript:, dan file:", () => {
    expect(isSafeHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeHttpUrl("JAVASCRIPT:alert(document.cookie)")).toBe(false);
    expect(isSafeHttpUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
    expect(isSafeHttpUrl("vbscript:msgbox(1)")).toBe(false);
    expect(isSafeHttpUrl("file:///etc/passwd")).toBe(false);

    expect(isSafeHttpUrl("https://yayasan-nurjaman.org")).toBe(true);
    expect(isSafeHttpUrl("http://localhost:3000")).toBe(true);
  });

  it("skema Zod profil & media sosial menolak URL javascript: dan data:", () => {
    const badProfile = updateFoundationProfileSchema.safeParse({
      name: "Yayasan Nurjaman Bongas Purwakarta",
      description: "Deskripsi resmi yayasan yang sah dan valid.",
      address: "Kp. Bongas, Purwakarta",
      mapUrl: "javascript:alert(1)",
      version: 1,
    });
    expect(badProfile.success).toBe(false);

    const badSocial = updateSocialLinksSchema.safeParse({
      socialLinks: [
        {
          platform: "Website",
          url: "data:text/html,<script>alert(1)</script>",
          sortOrder: 1,
          isActive: true,
        },
      ],
    });
    expect(badSocial.success).toBe(false);
  });
});

describe("LocalStorageProvider Path Traversal & Symlink Defense", () => {
  it("menolak percobaan path traversal (../, \\\\, subdirektori, null byte)", async () => {
    const root = await makeTempDir("nurjaman-storage-");
    const provider = new LocalStorageProvider({
      publicDir: path.join(root, "public"),
      privateDir: path.join(root, "private"),
    });

    const badKeys = [
      "../secret.png",
      "..\\secret.png",
      "../../etc/passwd",
      "subdir/file.png",
      "file.png\0.jpg",
      "",
    ];

    for (const badKey of badKeys) {
      await expect(
        provider.putObject({
          key: badKey,
          buffer: Buffer.from("test"),
          mimeType: "image/png",
          visibility: "PUBLIC",
        })
      ).rejects.toThrow(/Path Traversal/);

      await expect(provider.getObject(badKey, "PUBLIC")).rejects.toThrow(
        /Path Traversal/
      );
    }
  });

  it("menolak akses symlink (directory junction maupun file symlink)", async () => {
    const root = await makeTempDir("nurjaman-symlink-");
    const outsideDir = path.join(root, "outside");
    await fs.mkdir(outsideDir, { recursive: true });
    await fs.writeFile(path.join(outsideDir, "rahasia.png"), "RAHASIA");

    // Uji 1: Direktori baseDir berupa symlink/junction
    const symlinkBaseDir = path.join(root, "public_link");
    await fs.symlink(
      outsideDir,
      symlinkBaseDir,
      process.platform === "win32" ? "junction" : "dir"
    );

    const providerWithLinkBase = new LocalStorageProvider({
      publicDir: symlinkBaseDir,
      privateDir: path.join(root, "private"),
    });

    await expect(providerWithLinkBase.getObject("rahasia.png", "PUBLIC")).rejects.toThrow(
      /Symlink Attack/
    );

    // Uji 2: File symlink di dalam direktori penyimpanan (jika OS mengizinkan file symlink)
    const normalPublic = path.join(root, "public_normal");
    await fs.mkdir(normalPublic, { recursive: true });
    const fileLinkPath = path.join(normalPublic, "evil.png");
    let createdFileSymlink = false;
    try {
      await fs.symlink(path.join(outsideDir, "rahasia.png"), fileLinkPath, "file");
      createdFileSymlink = true;
    } catch {
      // Pada Windows non-elevated tanpa Developer Mode, pembuatan file symlink dapat ditolak OS (EPERM)
    }

    if (createdFileSymlink) {
      const normalProvider = new LocalStorageProvider({
        publicDir: normalPublic,
        privateDir: path.join(root, "private"),
      });
      await expect(normalProvider.getObject("evil.png", "PUBLIC")).rejects.toThrow(
        /Symlink Attack/
      );
    }
  });
});
