import type { Prisma } from "@prisma/client";
import { computeNikBlindIndex, encryptNik } from "@/lib/crypto";
import { ConflictError } from "@/lib/errors";

export class OptimisticMemberConcurrencyError extends ConflictError {
  constructor() {
    super(
      "Data anggota telah diubah oleh pengurus lain. Muat ulang halaman sebelum menyimpan."
    );
  }
}

export class DuplicateNikError extends ConflictError {
  constructor() {
    super("NIK yang dimasukkan sudah terdaftar pada anggota aktif lain.");
  }
}

export class OverlappingPositionError extends ConflictError {
  constructor() {
    super(
      "Periode jabatan bertabrakan dengan riwayat jabatan yang sama untuk anggota ini."
    );
  }
}

interface SequenceRow {
  id: string;
  prefix: string | null;
  next_value: bigint;
  pad_length: number;
}

export async function allocateGaplessMemberNo(
  tx: Prisma.TransactionClient
): Promise<string> {
  let rows = await tx.$queryRaw<SequenceRow[]>`
    SELECT id, prefix, next_value, pad_length
    FROM number_sequences
    WHERE scope = 'MEMBER'::sequence_scope AND year IS NULL
    FOR UPDATE
  `;

  if (rows.length === 0) {
    await tx.$executeRaw`
      INSERT INTO number_sequences (scope, year, prefix, next_value, pad_length)
      VALUES ('MEMBER'::sequence_scope, NULL, 'ANG-', 1, 5)
      ON CONFLICT DO NOTHING
    `;
    rows = await tx.$queryRaw<SequenceRow[]>`
      SELECT id, prefix, next_value, pad_length
      FROM number_sequences
      WHERE scope = 'MEMBER'::sequence_scope AND year IS NULL
      FOR UPDATE
    `;
  }

  const seq = rows[0];
  if (!seq) throw new Error("Gagal mengunci sekuens nomor anggota.");

  const nextVal = BigInt(seq.next_value);
  const formatted = `${seq.prefix ?? "ANG-"}${String(nextVal).padStart(seq.pad_length, "0")}`;

  await tx.numberSequence.update({
    where: { id: seq.id },
    data: { nextValue: nextVal + BigInt(1) },
  });

  return formatted;
}

export function resolveNikColumns(
  memberId: string,
  nik: string | null,
  mode: "KEEP" | "SET" | "CLEAR"
): { nikEnc?: Uint8Array<ArrayBuffer> | null; nikBlindIndex?: string | null } {
  if (mode === "CLEAR") return { nikEnc: null, nikBlindIndex: null };
  if (mode === "KEEP" || !nik) return {};
  const encBuf = encryptNik(nik, memberId);
  const nikEnc = new Uint8Array(encBuf.length);
  nikEnc.set(encBuf);
  return {
    nikEnc,
    nikBlindIndex: computeNikBlindIndex(nik),
  };
}

export function rethrowMemberWriteError(err: unknown): never {
  if (!err || typeof err !== "object") throw err;
  const errObj = err as { code?: string; message?: string };
  const code = errObj.code ?? "";
  const msg = errObj.message ?? "";

  if (code === "P2002") {
    if (msg.includes("nik_blind_index")) throw new DuplicateNikError();
    if (msg.includes("kta_no")) {
      throw new ConflictError("Nomor KTA sudah digunakan oleh anggota aktif lain.");
    }
  }
  if (msg.includes("23P01") || msg.includes("no_overlap")) {
    throw new OverlappingPositionError();
  }
  throw err;
}
