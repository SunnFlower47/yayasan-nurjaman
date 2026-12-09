import type { Prisma } from "@prisma/client";
import { computeNikBlindIndex, encryptNik } from "@/lib/crypto";
import { ConflictError } from "@/lib/errors";
import {
  KTA_NUMBER_FORMAT_KEY,
  formatKtaNumber,
  parseKtaFormatJson,
} from "@/modules/settings";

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

export async function allocateGaplessKtaNo(
  tx: Prisma.TransactionClient,
  issueDate: Date
): Promise<string> {
  const settingRow = await tx.appSetting.findUnique({
    where: { key: KTA_NUMBER_FORMAT_KEY },
    select: { value: true },
  });
  const config = parseKtaFormatJson(settingRow?.value);
  const seqYear = config.resetYearly ? issueDate.getUTCFullYear() : null;

  let rows = await tx.$queryRaw<SequenceRow[]>`
    SELECT id, prefix, next_value, pad_length
    FROM number_sequences
    WHERE scope = 'KTA'::sequence_scope AND year IS NOT DISTINCT FROM ${seqYear}::integer
    FOR UPDATE
  `;

  if (rows.length === 0) {
    await tx.$executeRaw`
      INSERT INTO number_sequences (scope, year, prefix, next_value, pad_length)
      VALUES ('KTA'::sequence_scope, ${seqYear}::integer, ${config.prefix}, 1, ${config.padLength})
      ON CONFLICT DO NOTHING
    `;
    rows = await tx.$queryRaw<SequenceRow[]>`
      SELECT id, prefix, next_value, pad_length
      FROM number_sequences
      WHERE scope = 'KTA'::sequence_scope AND year IS NOT DISTINCT FROM ${seqYear}::integer
      FOR UPDATE
    `;
  }

  const seq = rows[0];
  if (!seq) throw new Error("Gagal mengunci sekuens nomor KTA.");

  let nextVal = BigInt(seq.next_value);
  let candidate = formatKtaNumber(config, nextVal, issueDate);
  while (
    await tx.member.findFirst({
      where: { ktaNo: candidate, deletedAt: null },
      select: { id: true },
    })
  ) {
    nextVal += BigInt(1);
    candidate = formatKtaNumber(config, nextVal, issueDate);
  }

  await tx.numberSequence.update({
    where: { id: seq.id },
    data: {
      nextValue: nextVal + BigInt(1),
      prefix: config.prefix,
      padLength: config.padLength,
    },
  });

  return candidate;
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
  const errObj = err as { code?: string; message?: string; meta?: unknown };
  const targetStr = `${errObj.message ?? ""} ${errObj.meta ? JSON.stringify(errObj.meta) : ""}`;

  if (errObj.code === "P2002") {
    if (targetStr.includes("nik_blind_index")) throw new DuplicateNikError();
    if (targetStr.includes("kta_no")) {
      throw new ConflictError("Nomor KTA sudah digunakan oleh anggota aktif lain.");
    }
  }
  if (targetStr.includes("23P01") || targetStr.includes("no_overlap")) {
    throw new OverlappingPositionError();
  }
  throw err;
}
