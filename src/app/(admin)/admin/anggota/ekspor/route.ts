import { NextResponse, type NextRequest } from "next/server";
import { ForbiddenError } from "@/lib/errors";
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
  const keys = ["search", "status", "positionId", "ktaStatus", "includeNik"] as const;
  const raw = Object.fromEntries(keys.map((k) => [k, sp.get(k) ?? undefined]));
  return exportMembersQuerySchema.safeParse(raw);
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

  const userAgent = request.headers.get("user-agent");
  const requestId = request.headers.get("x-request-id");
  const csvBody = await memberCsvService.exportMembersCsv({
    query: parsed.data,
    includeNik,
    actor: {
      actorUserId: auth.ctx.sessionWithUser.userId,
      actorUsername: auth.ctx.sessionWithUser.user.username,
      ip: getClientIp(request.headers),
      userAgent: userAgent ?? undefined,
      requestId: requestId ?? undefined,
    },
  });

  const dateTag = new Date().toISOString().slice(0, 10);
  const fileName = includeNik
    ? `anggota-ynbp-dengan-nik-${dateTag}.csv`
    : `anggota-ynbp-${dateTag}.csv`;
  return csvAttachment(csvBody, fileName);
}
