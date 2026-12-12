import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { ForbiddenError } from "@/lib/errors";
import { buildExportHttpResponse } from "@/lib/export-documents";
import { getClientIp, requirePermission } from "@/modules/auth";
import { financeExportService } from "@/modules/finance";

const financeExportQuerySchema = z.object({
  dataset: z
    .enum(["trial_balance", "journals", "transactions"])
    .optional()
    .default("trial_balance"),
  fileFormat: z.enum(["csv", "xlsx", "pdf", "docx"]).optional().default("xlsx"),
  asOfDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

export async function GET(request: NextRequest) {
  try {
    const auth = await requirePermission("finance.view");
    const sp = request.nextUrl.searchParams;
    const raw = {
      dataset: sp.get("dataset") ?? undefined,
      fileFormat: sp.get("fileFormat") ?? undefined,
      asOfDate: sp.get("asOfDate") || undefined,
    };
    const parsed = financeExportQuerySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Parameter ekspor keuangan tidak valid." },
        { status: 400 }
      );
    }

    const { fileBaseName, document } = await financeExportService.buildExportDataset({
      dataset: parsed.data.dataset,
      format: parsed.data.fileFormat,
      asOfDate: parsed.data.asOfDate,
      actor: {
        actorUserId: auth.sessionWithUser.userId,
        actorUsername: auth.sessionWithUser.user.username,
        ip: getClientIp(request.headers),
        userAgent: request.headers.get("user-agent") ?? undefined,
        requestId: request.headers.get("x-request-id") ?? undefined,
      },
    });

    return buildExportHttpResponse({
      input: document,
      format: parsed.data.fileFormat,
      fileBaseName,
    });
  } catch (err: unknown) {
    if (err instanceof ForbiddenError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    throw err;
  }
}
