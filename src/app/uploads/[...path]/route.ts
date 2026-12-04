import fs from "node:fs/promises";
import path from "node:path";
import { type NextRequest, NextResponse } from "next/server";
import { env } from "@/lib/env";

const MIME_MAP: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
};

function resolveSafeDevUploadPath(pathSegments: string[]): string | null {
  if (pathSegments.length !== 1) return null;
  const segment = pathSegments[0] ?? "";
  if (
    !segment ||
    segment.includes("..") ||
    segment.includes("/") ||
    segment.includes("\\")
  ) {
    return null;
  }

  const baseDir = path.resolve(
    env.UPLOAD_PUBLIC_DIR ?? path.join(process.cwd(), "uploads", "public")
  );
  const filePath = path.resolve(baseDir, segment);
  return filePath.startsWith(baseDir + path.sep) ? filePath : null;
}

export async function GET(
  _request: NextRequest,
  props: { params: Promise<{ path: string[] }> }
) {
  // Di lingkungan produksi, Caddy reverse-proxy melayani /uploads/* secara langsung.
  if (process.env.NODE_ENV === "production") {
    return new NextResponse("Not Found", { status: 404 });
  }

  const { path: pathSegments } = await props.params;
  const filePath = resolveSafeDevUploadPath(pathSegments);
  if (!filePath) {
    return new NextResponse("Akses dilarang.", { status: 403 });
  }

  try {
    const stat = await fs.lstat(filePath);
    if (stat.isSymbolicLink() || !stat.isFile()) {
      return new NextResponse("Akses dilarang.", { status: 403 });
    }

    const fileBuffer = await fs.readFile(filePath);
    const contentType =
      MIME_MAP[path.extname(filePath).toLowerCase()] ?? "application/octet-stream";

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new NextResponse("Aset media tidak ditemukan.", { status: 404 });
  }
}
