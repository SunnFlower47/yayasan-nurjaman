export function parseIsoDateOnly(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00.000Z`);
}

export function formatIsoDateOnly(date: Date | null | undefined): string {
  if (!date) return "";
  return date.toISOString().slice(0, 10);
}

export function formatTimestampIso(date: Date | null | undefined): string | null {
  if (!date) return null;
  return date.toISOString();
}
