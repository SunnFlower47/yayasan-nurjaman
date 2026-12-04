import { randomInt } from "node:crypto";
import { validatePasswordPolicy } from "@/modules/auth";

const UPPER_POOL = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const LOWER_POOL = "abcdefghijkmnopqrstuvwxyz";
const DIGIT_POOL = "23456789";
const SYMBOL_POOL = "!@#$%^&*-_=+?";
const ALL_POOLS = `${UPPER_POOL}${LOWER_POOL}${DIGIT_POOL}${SYMBOL_POOL}`;

function pickChar(pool: string): string {
  return pool.charAt(randomInt(0, pool.length));
}

function shuffleChars(chars: string[]): string {
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(0, i + 1);
    const tmp = chars[i] ?? "";
    chars[i] = chars[j] ?? "";
    chars[j] = tmp;
  }
  return chars.join("");
}

/**
 * Menghasilkan kata sandi sementara berentropi tinggi (>= 16 karakter CSPRNG)
 * yang memenuhi kebijakan keamanan sandi dan tidak pernah ditulis ke log.
 */
export function generateTemporaryPassword(userContext: {
  username: string;
  email: string;
}): string {
  for (let attempt = 0; attempt < 15; attempt++) {
    const required = [
      pickChar(UPPER_POOL),
      pickChar(UPPER_POOL),
      pickChar(LOWER_POOL),
      pickChar(LOWER_POOL),
      pickChar(DIGIT_POOL),
      pickChar(DIGIT_POOL),
      pickChar(SYMBOL_POOL),
      pickChar(SYMBOL_POOL),
    ];
    while (required.length < 16) {
      required.push(pickChar(ALL_POOLS));
    }
    const candidate = shuffleChars(required);
    const check = validatePasswordPolicy(candidate, userContext);
    if (check.valid) {
      return candidate;
    }
  }
  throw new Error("Gagal membangkitkan kata sandi sementara yang memenuhi kebijakan.");
}
