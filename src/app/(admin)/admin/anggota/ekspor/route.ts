import { NextResponse, type NextRequest } from "next/server";
import { ForbiddenError } from "@/lib/errors";
import { buildExportHttpResponse } from "@/lib/export-documents";
import {
  getClientIp,
  ReauthRequiredError,
  requirePermission,
  requireRecentReauth,
  type PermissionContext,
} from "@/modules/auth";
import {
  exportMembersQuerySchema,
  generateMemberImportTemplateCsv,
  memberCsvService,
} from "@/modules/members";

function csvAttachment(body: string, fileName: string): NextResponse {
  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "private, no-cache, no-store, must-revalidate",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

async function handleTemplateRequest(): Promise<NextResponse> {
  try {
    await requirePermission("members.import");
    return csvAttachment(
      generateMemberImportTemplateCsv(),
      "template-impor-anggota-ynbp.csv"
    );
  } catch (err: unknown) {
    if (err instanceof ForbiddenError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    throw err;
  }
}

async function authorizeExport(
  includeNik: boolean
): Promise<{ ok: true; ctx: PermissionContext } | { ok: false; response: NextResponse }> {
  try {
    const ctx = await requirePermission("members.export");
    if (includeNik) {
      await requirePermission("members.view_nik");
      await requireRecentReauth(ctx.sessionWithUser, 5);
    }
    return { ok: true, ctx };
  } catch (err: unknown) {
    if (err instanceof ForbiddenError || err instanceof ReauthRequiredError) {
      return {
        ok: false,
        response: NextResponse.json({ error: err.message }, { status: 403 }),
      };
    }
    throw err;
  }
}

function parseExportParams(sp: URLSearchParams) {
  const keys = [
    "search",
    "status",
    "positionId",
    "ktaStatus",
    "includeNik",
    "fileFormat",
  ] as const;
  const raw = Object.fromEntries(keys.map((k) => [k, sp.get(k) ?? undefined]));
  return exportMembersQuerySchema.safeParse(raw);
}

const COMPACT_DOC_HEADERS = [
  "No. Anggota",
  "Nama Lengkap",
  "L/P",
  "NIK",
  "Telepon",
  "Status",
  "No. KTA",
  "Tgl Gabung",
  "Jabatan Aktif",
];

function toCompactRows(rows: string[][]): string[][] {
  return rows.map((r) => [
    r[0] ?? "",
    r[1] ?? "",
    r[2] ?? "",
    r[5] ?? "",
    r[7] ?? "",
    r[9] ?? "",
    r[10] ?? "",
    r[13] ?? "",
    r[15] ?? "",
  ]);
}

function buildActor(request: NextRequest, ctx: PermissionContext) {
  return {
    actorUserId: ctx.sessionWithUser.userId,
    actorUsername: ctx.sessionWithUser.user.username,
    ip: getClientIp(request.headers),
    userAgent: request.headers.get("user-agent") ?? undefined,
    requestId: request.headers.get("x-request-id") ?? undefined,
  };
}

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  if (sp.get("format") === "template") return handleTemplateRequest();

  const parsed = parseExportParams(sp);
  if (!parsed.success) {
    return NextResponse.json({ error: "Parameter ekspor tidak valid." }, { status: 400 });
  }

  const includeNik = parsed.data.includeNik === "true";
  const auth = await authorizeExport(includeNik);
  if (!auth.ok) return auth.response;

  const format = parsed.data.fileFormat;
  const actor = buildActor(request, auth.ctx);
  const dateTag = new Date().toISOString().slice(0, 10);
  const fileBaseName = includeNik
    ? `anggota-ynbp-dengan-nik-${dateTag}`
    : `anggota-ynbp-${dateTag}`;

  if (format === "csv") {
    const csvBody = await memberCsvService.exportMembersCsv({
      query: parsed.data,
      includeNik,
      actor,
    });
    return csvAttachment(csvBody, `${fileBaseName}.csv`);
  }

  const dataset = await memberCsvService.exportMembersDataset({
    query: parsed.data,
    includeNik,
    formatLabel: format,
    actor,
  });

  const isDocReport = format === "pdf" || format === "docx";
  return buildExportHttpResponse({
    format,
    fileBaseName,
    input: {
      title: "Daftar Anggota Yayasan Nurjaman Bongas Purwakarta",
      subtitle: `Total ${dataset.rows.length} anggota | Status: ${parsed.data.status}`,
      sheetName: "Data Anggota",
      headers: isDocReport ? COMPACT_DOC_HEADERS : dataset.headers,
      rows: isDocReport ? toCompactRows(dataset.rows) : dataset.rows,
    },
  });
}
