import { db } from "@/lib/db";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/lib/errors";
import type {
  ApprovalAppliesTo,
  ApprovalRequestStatus,
  Prisma,
  PrismaClient,
} from "@prisma/client";
import type {
  DecideApprovalInput,
  UpsertApprovalPolicyInput,
} from "../schemas/transaction-schemas";
import type { ApprovalPolicyItem, ApprovalRequestItem } from "../types";
import { runRepeatableReadTx } from "./ledger-sequence";
import { mapApprovalRequest } from "./transaction-mapper";

function resolveNextApprovalStatus(
  decision: "APPROVE" | "REJECT",
  stepNo: number,
  stepsRequired: number
): ApprovalRequestStatus {
  if (decision === "REJECT") return "REJECTED";
  return stepNo >= stepsRequired ? "APPROVED" : "PENDING";
}

export class ApprovalRepository {
  constructor(private readonly client: PrismaClient = db) {}

  async listRoles(): Promise<{ id: string; code: string; name: string }[]> {
    return this.client.role.findMany({
      orderBy: [{ name: "asc" }],
      select: { id: true, code: true, name: true },
    });
  }

  async listPolicies(): Promise<ApprovalPolicyItem[]> {
    const rows = await this.client.approvalPolicy.findMany({
      include: { requiredRole: { select: { code: true, name: true } } },
      orderBy: [{ appliesTo: "asc" }, { priority: "desc" }, { minAmount: "asc" }],
    });
    return rows.map((p) => ({
      id: p.id,
      name: p.name,
      appliesTo: p.appliesTo,
      minAmount: p.minAmount.toString(),
      maxAmount: p.maxAmount !== null ? p.maxAmount.toString() : null,
      requiredRoleId: p.requiredRoleId,
      requiredRoleCode: p.requiredRole.code,
      requiredRoleName: p.requiredRole.name,
      stepsRequired: p.stepsRequired,
      forbidSelfApproval: p.forbidSelfApproval,
      priority: p.priority,
      isActive: p.isActive,
    }));
  }

  async upsertPolicy(input: UpsertApprovalPolicyInput): Promise<ApprovalPolicyItem> {
    const role = await this.client.role.findUnique({
      where: { id: input.requiredRoleId },
      select: { id: true },
    });
    if (!role) throw new ValidationError("Peran penyetuju tidak ditemukan.");

    const data = {
      name: input.name,
      appliesTo: input.appliesTo,
      minAmount: input.minAmount,
      maxAmount: input.maxAmount ?? null,
      requiredRoleId: input.requiredRoleId,
      stepsRequired: input.stepsRequired,
      forbidSelfApproval: input.forbidSelfApproval,
      priority: input.priority,
      isActive: input.isActive,
    };
    const row = input.id
      ? await this.client.approvalPolicy.update({
          where: { id: input.id },
          data,
          include: { requiredRole: { select: { code: true, name: true } } },
        })
      : await this.client.approvalPolicy.create({
          data,
          include: { requiredRole: { select: { code: true, name: true } } },
        });
    return {
      id: row.id,
      name: row.name,
      appliesTo: row.appliesTo,
      minAmount: row.minAmount.toString(),
      maxAmount: row.maxAmount !== null ? row.maxAmount.toString() : null,
      requiredRoleId: row.requiredRoleId,
      requiredRoleCode: row.requiredRole.code,
      requiredRoleName: row.requiredRole.name,
      stepsRequired: row.stepsRequired,
      forbidSelfApproval: row.forbidSelfApproval,
      priority: row.priority,
      isActive: row.isActive,
    };
  }

  async findMatchingPolicyTx(
    tx: Prisma.TransactionClient,
    appliesTo: ApprovalAppliesTo,
    amount: bigint
  ) {
    return tx.approvalPolicy.findFirst({
      where: {
        appliesTo,
        isActive: true,
        minAmount: { lte: amount },
        OR: [{ maxAmount: null }, { maxAmount: { gte: amount } }],
      },
      orderBy: [{ priority: "desc" }, { minAmount: "desc" }, { createdAt: "asc" }],
    });
  }

  async listRequests(status?: ApprovalRequestStatus): Promise<ApprovalRequestItem[]> {
    const rows = await this.client.approvalRequest.findMany({
      where: status ? { status } : {},
      orderBy: [{ requestedAt: "desc" }],
      take: 100,
      include: {
        policy: {
          select: {
            name: true,
            requiredRoleId: true,
            stepsRequired: true,
            forbidSelfApproval: true,
            requiredRole: { select: { name: true } },
          },
        },
        requester: { select: { name: true } },
        actions: {
          orderBy: [{ stepNo: "asc" }, { decidedAt: "asc" }],
          include: { actor: { select: { name: true } } },
        },
        transaction: {
          select: { type: true, txnDate: true, amount: true, description: true },
        },
      },
    });
    return rows.map((r) => mapApprovalRequest(r));
  }

  private async assertActorEligible(
    tx: Prisma.TransactionClient,
    req: {
      status: ApprovalRequestStatus;
      requestedBy: string;
      policy: { forbidSelfApproval: boolean; requiredRoleId: string };
    },
    actorUserId: string
  ): Promise<void> {
    if (req.status !== "PENDING") {
      throw new ConflictError("Permintaan persetujuan sudah diproses sebelumnya.");
    }
    if (req.policy.forbidSelfApproval && req.requestedBy === actorUserId) {
      throw new ForbiddenError(
        "Pelanggaran pemisahan tugas: pemohon tidak boleh menyetujui pengajuannya sendiri."
      );
    }
    const actorRoles = await tx.userRole.findMany({
      where: { userId: actorUserId },
      include: { role: { select: { code: true } } },
    });
    const ok = actorRoles.some(
      (ur) => ur.roleId === req.policy.requiredRoleId || ur.role.code === "SUPER_ADMIN"
    );
    if (!ok) {
      throw new ForbiddenError(
        "Peran Anda tidak berwenang memberikan keputusan untuk kebijakan ini."
      );
    }
  }

  async recordDecision(
    input: DecideApprovalInput & { actorUserId: string }
  ): Promise<{ requestStatus: ApprovalRequestStatus; transactionId: string | null }> {
    return runRepeatableReadTx(this.client, async (tx) => {
      await tx.$queryRaw`SELECT id FROM "approval_requests" WHERE id = ${input.requestId}::uuid FOR UPDATE`;
      const req = await tx.approvalRequest.findUnique({
        where: { id: input.requestId },
        include: {
          policy: true,
          actions: { select: { decision: true, actorUserId: true } },
        },
      });
      if (!req) throw new NotFoundError("Permintaan persetujuan tidak ditemukan.");
      await this.assertActorEligible(tx, req, input.actorUserId);

      const stepNo = req.actions.filter((a) => a.decision === "APPROVE").length + 1;
      await tx.approvalAction.create({
        data: {
          requestId: req.id,
          stepNo,
          actorUserId: input.actorUserId,
          decision: input.decision,
          comment: input.comment ?? null,
        },
      });

      const nextStatus = resolveNextApprovalStatus(
        input.decision,
        stepNo,
        req.policy.stepsRequired
      );
      if (nextStatus !== "PENDING") {
        await tx.approvalRequest.update({
          where: { id: req.id },
          data: { status: nextStatus, decidedAt: new Date() },
        });
        if (
          req.transactionId &&
          (nextStatus === "APPROVED" || nextStatus === "REJECTED")
        ) {
          await tx.financialTransaction.update({
            where: { id: req.transactionId },
            data: { status: nextStatus, version: { increment: 1 } },
          });
        }
      }
      return { requestStatus: nextStatus, transactionId: req.transactionId };
    });
  }
}

export const approvalRepository = new ApprovalRepository();
