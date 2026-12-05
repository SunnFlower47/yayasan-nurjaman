import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";
import type { PrismaClient } from "@prisma/client";
import { parseIsoDateOnly } from "../lib/member-helpers";
import { allocateGaplessMemberNo, resolveNikColumns } from "./member-sequence";

export interface PreparedImportMemberRow {
  rowNumber: number;
  fullName: string;
  gender: "L" | "P" | null;
  birthPlace: string | null;
  birthDate: string | null;
  nik: string | null;
  nikBlindIndex: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  joinedOn: string;
  ktaNo: string | null;
  notes: string | null;
}

export interface SanitizedImportIssue {
  rowNumber: number;
  field: string | null;
  message: string;
}

export interface ExecutedImportResult {
  batchId: string;
  totalRows: number;
  successRows: number;
  failedRows: number;
  errors: SanitizedImportIssue[];
}

export class MemberImportRepository {
  constructor(private readonly client: PrismaClient = db) {}

  async findExistingConflicts(params: {
    blindIndexes: string[];
    ktaNos: string[];
  }): Promise<{ existingNikHashes: Set<string>; existingKtaNos: Set<string> }> {
    const [nikRows, ktaRows] = await Promise.all([
      params.blindIndexes.length > 0
        ? this.client.member.findMany({
            where: { nikBlindIndex: { in: params.blindIndexes }, deletedAt: null },
            select: { nikBlindIndex: true },
          })
        : Promise.resolve([]),
      params.ktaNos.length > 0
        ? this.client.member.findMany({
            where: { ktaNo: { in: params.ktaNos }, deletedAt: null },
            select: { ktaNo: true },
          })
        : Promise.resolve([]),
    ]);

    return {
      existingNikHashes: new Set(
        nikRows.map((r) => r.nikBlindIndex).filter((v): v is string => Boolean(v))
      ),
      existingKtaNos: new Set(
        ktaRows.map((r) => r.ktaNo).filter((v): v is string => Boolean(v))
      ),
    };
  }

  async executeImportBatch(params: {
    fileName: string;
    actorUserId: string;
    totalRows: number;
    validRows: PreparedImportMemberRow[];
    initialErrors: SanitizedImportIssue[];
  }): Promise<ExecutedImportResult> {
    return this.client.$transaction(
      async (tx) => {
        const batch = await tx.memberImportBatch.create({
          data: {
            fileName: params.fileName.slice(0, 255),
            totalRows: params.totalRows,
            successRows: 0,
            failedRows: params.initialErrors.length,
            status: "RUNNING",
            createdBy: params.actorUserId,
          },
          select: { id: true },
        });

        const errors: SanitizedImportIssue[] = [...params.initialErrors];
        let successRows = 0;

        for (const row of params.validRows) {
          const conflict = await this.checkTxRowConflict(tx, row);
          if (conflict) {
            errors.push(conflict);
            continue;
          }

          const memberId = randomUUID();
          const nikCols = row.nik
            ? resolveNikColumns(memberId, row.nik, "SET")
            : { nikEnc: null, nikBlindIndex: null };
          const memberNo = await allocateGaplessMemberNo(tx);

          await tx.member.create({
            data: {
              id: memberId,
              memberNo,
              fullName: row.fullName,
              gender: row.gender,
              birthPlace: row.birthPlace,
              birthDate: row.birthDate ? parseIsoDateOnly(row.birthDate) : null,
              nikEnc: nikCols.nikEnc ?? null,
              nikBlindIndex: nikCols.nikBlindIndex ?? null,
              address: row.address,
              phone: row.phone,
              email: row.email,
              ktaNo: row.ktaNo,
              joinedOn: parseIsoDateOnly(row.joinedOn),
              showPublic: false,
              notes: row.notes,
            },
          });
          successRows += 1;
        }

        if (errors.length > 0) {
          await tx.memberImportError.createMany({
            data: errors.map((e) => ({
              batchId: batch.id,
              rowNumber: e.rowNumber,
              field: e.field,
              message: e.message.slice(0, 500),
            })),
          });
        }

        await tx.memberImportBatch.update({
          where: { id: batch.id },
          data: {
            status: "DONE",
            successRows,
            failedRows: errors.length,
            finishedAt: new Date(),
          },
        });

        return {
          batchId: batch.id,
          totalRows: params.totalRows,
          successRows,
          failedRows: errors.length,
          errors,
        };
      },
      { maxWait: 15000, timeout: 30000 }
    );
  }

  private async checkTxRowConflict(
    tx: Pick<PrismaClient, "member">,
    row: PreparedImportMemberRow
  ): Promise<SanitizedImportIssue | null> {
    if (row.nikBlindIndex) {
      const dupNik = await tx.member.findFirst({
        where: { nikBlindIndex: row.nikBlindIndex, deletedAt: null },
        select: { id: true },
      });
      if (dupNik) {
        return {
          rowNumber: row.rowNumber,
          field: "nik",
          message: "NIK sudah terdaftar pada anggota aktif lain (tidak ditimpa).",
        };
      }
    }
    if (row.ktaNo) {
      const dupKta = await tx.member.findFirst({
        where: { ktaNo: row.ktaNo, deletedAt: null },
        select: { id: true },
      });
      if (dupKta) {
        return {
          rowNumber: row.rowNumber,
          field: "kta_no",
          message: "Nomor KTA sudah digunakan anggota aktif lain.",
        };
      }
    }
    return null;
  }
}

export const memberImportRepository = new MemberImportRepository();
