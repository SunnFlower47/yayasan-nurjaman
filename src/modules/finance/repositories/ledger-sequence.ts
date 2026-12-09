import { Prisma, type PrismaClient, type SequenceScope } from "@prisma/client";
import { db } from "@/lib/db";

interface SequenceRow {
  id: string;
  prefix: string | null;
  next_value: bigint;
  pad_length: number;
}

const SCOPE_PREFIX_MAP: Record<SequenceScope, string> = {
  JOURNAL: "JRN",
  TRANSACTION: "TRX",
  MEMBER: "ANG",
  KTA: "KTA",
  WHT_SLIP: "BUP",
};

export async function allocateGaplessLedgerNo(
  tx: Prisma.TransactionClient,
  scope: SequenceScope,
  year: number
): Promise<string> {
  const defaultPrefix = `${SCOPE_PREFIX_MAP[scope]}-${year}-`;
  let rows = await tx.$queryRaw<SequenceRow[]>`
    SELECT id, prefix, next_value, pad_length
    FROM number_sequences
    WHERE scope = ${scope}::sequence_scope AND year = ${year}
    FOR UPDATE
  `;

  if (rows.length === 0) {
    await tx.$executeRaw`
      INSERT INTO number_sequences (scope, year, prefix, next_value, pad_length)
      VALUES (${scope}::sequence_scope, ${year}, ${defaultPrefix}, 1, 5)
      ON CONFLICT DO NOTHING
    `;
    rows = await tx.$queryRaw<SequenceRow[]>`
      SELECT id, prefix, next_value, pad_length
      FROM number_sequences
      WHERE scope = ${scope}::sequence_scope AND year = ${year}
      FOR UPDATE
    `;
  }

  const seq = rows[0];
  if (!seq) throw new Error("Gagal mengunci sekuens penomoran dokumen.");

  const nextVal = BigInt(seq.next_value);
  const formatted = `${seq.prefix ?? defaultPrefix}${String(nextVal).padStart(seq.pad_length, "0")}`;
  await tx.numberSequence.update({
    where: { id: seq.id },
    data: { nextValue: nextVal + BigInt(1) },
  });
  return formatted;
}

function isRetryableSerializationError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { code?: string; message?: string };
  if (e.code === "P2034" || e.code === "40001") return true;
  const msg = e.message ?? "";
  return (
    msg.includes("40001") ||
    msg.includes("could not serialize") ||
    msg.includes("write conflict") ||
    msg.includes("deadlock")
  );
}

export async function runRepeatableReadTx<T>(
  client: PrismaClient = db,
  fn: (tx: Prisma.TransactionClient) => Promise<T>
): Promise<T> {
  const maxAttempts = 25;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await client.$transaction(fn, {
        isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
        maxWait: 10000,
        timeout: 15000,
      });
    } catch (err: unknown) {
      if (isRetryableSerializationError(err) && attempt < maxAttempts) {
        const delayMs = 10 + Math.floor(Math.random() * 35);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        continue;
      }
      throw err;
    }
  }
  throw new Error(
    "Transaksi paralel melebihi batas pengulangan isolasi REPEATABLE READ."
  );
}
