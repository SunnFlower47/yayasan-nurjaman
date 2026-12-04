import crypto from "node:crypto";
import sharp, { type Sharp } from "sharp";
import type { ProcessedImage } from "../types";

export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const UPLOAD_RATE_LIMIT_MAX = 15; // Maksimal 15 unggahan per jendela
export const UPLOAD_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 menit

const PNG_HEADER = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function isPng(buf: Buffer): boolean {
  if (buf.length < 8) return false;
  return PNG_HEADER.every((b, idx) => buf[idx] === b);
}

function isJpeg(buf: Buffer): boolean {
  return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
}

function isWebp(buf: Buffer): boolean {
  if (buf.length < 12) return false;
  return (
    buf.subarray(0, 4).toString("latin1") === "RIFF" &&
    buf.subarray(8, 12).toString("latin1") === "WEBP"
  );
}

export function detectImageFormat(buffer: Buffer): "png" | "jpeg" | "webp" {
  if (buffer.length < 12) {
    throw new Error("Berkas terlalu kecil untuk dianalisis sebagai gambar yang valid.");
  }
  if (isPng(buffer)) return "png";
  if (isJpeg(buffer)) return "jpeg";
  if (isWebp(buffer)) return "webp";

  throw new Error(
    "Format berkas tidak diizinkan. Hanya format biner PNG, JPEG, dan WebP yang didukung. Format SVG ditolak demi keamanan (pencegahan XSS)."
  );
}

async function encodeBuffer(
  img: Sharp,
  format: "png" | "jpeg" | "webp"
): Promise<{ buffer: Buffer; mime: string }> {
  if (format === "png") {
    return {
      buffer: await img.png({ compressionLevel: 9 }).toBuffer(),
      mime: "image/png",
    };
  }
  if (format === "jpeg") {
    return {
      buffer: await img.jpeg({ quality: 85, mozjpeg: true }).toBuffer(),
      mime: "image/jpeg",
    };
  }
  return {
    buffer: await img.webp({ quality: 85 }).toBuffer(),
    mime: "image/webp",
  };
}

export async function processAndValidateImage(
  rawBuffer: Buffer
): Promise<ProcessedImage> {
  if (rawBuffer.length > MAX_FILE_SIZE_BYTES) {
    throw new Error("Ukuran berkas melebihi batas maksimal 5 MB.");
  }

  const format = detectImageFormat(rawBuffer);
  const image = sharp(rawBuffer, { failOn: "error" });
  const metadata = await image.metadata();

  if (!metadata.width || !metadata.height) {
    throw new Error(
      "Dimensi gambar tidak valid atau gambar mengalami kerusakan struktur."
    );
  }

  const { buffer: processedBuffer, mime: targetMime } = await encodeBuffer(image, format);
  const sha256 = crypto.createHash("sha256").update(processedBuffer).digest("hex");

  return {
    buffer: processedBuffer,
    mime: targetMime,
    width: metadata.width,
    height: metadata.height,
    sizeBytes: processedBuffer.length,
    sha256,
  };
}
