import { type NextRequest, NextResponse } from "next/server";
import { requirePermission } from "@/modules/auth";
import { ForbiddenError } from "@/lib/errors";
import { mediaService } from "@/modules/media";
import { transactionService } from "@/modules/finance";

export async function GET(
  _request: NextRequest,
  props: { params: Promise<{ assetId: string }> }
) {
  try {
    await requirePermission("finance.view");
  } catch (err: unknown) {
    if (err instanceof ForbiddenError) {
      return new NextResponse(
        "Tidak memiliki izin melihat lampiran bukti transaksi keuangan.",
        { status: 403 }
      );
    }
    throw err;
  }

  const { assetId } = await props.params;
  const isAttached = await transactionService.isTransactionAttachmentAsset(assetId);
  if (!isAttached) {
    return new NextResponse("Lampiran transaksi tidak ditemukan.", { status: 404 });
  }

  const asset = await mediaService.getMediaById(assetId);
  if (!asset || asset.visibility !== "PRIVATE") {
    return new NextResponse("Berkas media privat tidak ditemukan.", { status: 404 });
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
    return new NextResponse("Gagal memuat berkas lampiran fisik.", { status: 500 });
  }
}
