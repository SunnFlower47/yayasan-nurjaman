import { type NextRequest, NextResponse } from "next/server";
import { requirePermission } from "@/modules/auth";
import { ForbiddenError } from "@/lib/errors";
import { mediaService } from "@/modules/media";

export async function GET(
  _request: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  try {
    await requirePermission("media.view");
  } catch (err: unknown) {
    if (err instanceof ForbiddenError) {
      return new NextResponse("Tidak memiliki izin untuk mengakses media ini.", {
        status: 403,
      });
    }
    throw err;
  }

  const { id } = await props.params;
  const asset = await mediaService.getMediaById(id);

  if (!asset) {
    return new NextResponse("Aset media tidak ditemukan.", { status: 404 });
  }

  try {
    const buffer = await mediaService.getMediaBuffer(asset);

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": asset.mime,
        "Content-Disposition": `inline; filename="${encodeURIComponent(asset.originalName)}"`,
        "Cache-Control": "private, no-cache, no-store, must-revalidate",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new NextResponse("Gagal memuat berkas media fisik.", { status: 500 });
  }
}
