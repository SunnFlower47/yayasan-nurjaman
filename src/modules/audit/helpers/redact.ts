/**
 * src/modules/audit/helpers/redact.ts
 * Utilitas redaksi data sensitif untuk jejak audit (audit_logs).
 * Mencegah data kredensial, rahasia, atau privasi tersimpan di basis data.
 */

const SAFE_ALLOWLIST = new Set([
  "mustchangepassword",
  "passwordpolicymet",
  "passwordchangedat",
  "passwordexpiresat",
]);

const SENSITIVE_KEY_DENYLIST = new Set([
  "password",
  "passwordhash",
  "newpassword",
  "currentpassword",
  "oldpassword",
  "confirmpassword",
  "token",
  "rawtoken",
  "tokenhash",
  "secret",
  "secretkey",
  "totpsecret",
  "recoverycode",
  "recoverycodes",
  "nik",
  "nikenc",
  "nikblindindex",
  "rawrow",
  "csvrow",
  "accountnumber",
  "nomorrekening",
  "rekening",
  "creditcard",
  "pin",
  "cvv",
  "twofactorsecret",
  "authsecret",
  "encryptionkey",
  "encryptionkeys",
  "blindindexsecret",
]);

const MAX_SAFE_STRING_LENGTH = 256;

function normalizeKey(key: string): string {
  return key.toLowerCase().replace(/[-_]/g, "");
}

function isSensitiveKey(key: string): boolean {
  const normalized = normalizeKey(key);
  if (SAFE_ALLOWLIST.has(normalized)) {
    return false;
  }
  return SENSITIVE_KEY_DENYLIST.has(normalized);
}

function redactValue(val: unknown): unknown {
  if (val === null || val === undefined) {
    return val;
  }
  if (typeof val === "string" && val.length > MAX_SAFE_STRING_LENGTH) {
    return `[STRING (length: ${val.length})]`;
  }
  if (Array.isArray(val)) {
    return val.map((item) => redactValue(item));
  }
  if (typeof val === "object") {
    return redactObject(val as Record<string, unknown>);
  }
  return val;
}

function redactObject(obj: Record<string, unknown>): Record<string, unknown> {
  const redactedObj: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (isSensitiveKey(k)) {
      redactedObj[k] = "[REDACTED]";
    } else {
      redactedObj[k] = redactValue(v);
    }
  }
  return redactedObj;
}

export function redactSensitiveData(val: unknown): unknown {
  return redactValue(val);
}
