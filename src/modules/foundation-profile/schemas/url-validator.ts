/**
 * Validator URL aman untuk mencegah skema berbahaya (javascript:, data:, vbscript:, file:).
 * Hanya mengizinkan protokol HTTP atau HTTPS yang valid.
 */
export function isSafeHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}
