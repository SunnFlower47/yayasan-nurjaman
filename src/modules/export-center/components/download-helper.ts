export interface DownloadRequestResult {
  ok: boolean;
  fileName?: string | undefined;
  error?: string | undefined;
  status?: number | undefined;
}

function parseDispositionFilename(headerVal: string | null): string | null {
  if (!headerVal) return null;
  const match = headerVal.match(/filename="([^"]+)"/i);
  return match?.[1] ?? null;
}

export async function downloadExportDocument(
  url: string,
  fallbackFileName: string
): Promise<DownloadRequestResult> {
  const response = await fetch(url, {
    method: "GET",
    credentials: "same-origin",
  });

  if (!response.ok) {
    let errText = `Gagal menyiapkan dokumen (HTTP ${response.status}).`;
    try {
      const payload = (await response.json()) as { error?: string };
      if (payload?.error) errText = payload.error;
    } catch {
      // Gunakan pesan fallback HTTP standar
    }
    return { ok: false, error: errText, status: response.status };
  }

  const blob = await response.blob();
  const fileName =
    parseDispositionFilename(response.headers.get("content-disposition")) ??
    fallbackFileName;

  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = fileName;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);

  return { ok: true, fileName };
}
