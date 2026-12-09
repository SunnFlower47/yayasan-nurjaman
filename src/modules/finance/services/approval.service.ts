import { writeAudit } from "@/modules/audit";
import type { ApprovalRequestStatus } from "@prisma/client";
import {
  approvalRepository,
  ApprovalRepository,
} from "../repositories/approval.repository";
import {
  decideApprovalSchema,
  upsertApprovalPolicySchema,
} from "../schemas/transaction-schemas";
import type {
  ApprovalPolicyItem,
  ApprovalRequestItem,
  FinanceActorContext,
} from "../types";

export class ApprovalService {
  constructor(private readonly repo: ApprovalRepository = approvalRepository) {}

  listRoles() {
    return this.repo.listRoles();
  }

  listPolicies(): Promise<ApprovalPolicyItem[]> {
    return this.repo.listPolicies();
  }

  listRequests(status?: ApprovalRequestStatus): Promise<ApprovalRequestItem[]> {
    return this.repo.listRequests(status);
  }

  async upsertPolicy(
    raw: unknown,
    actor: FinanceActorContext
  ): Promise<ApprovalPolicyItem> {
    const parsed = upsertApprovalPolicySchema.parse(raw);
    const saved = await this.repo.upsertPolicy(parsed);
    await writeAudit({
      actorUserId: actor.actorUserId,
      action: parsed.id
        ? "finance.approval_policy.update"
        : "finance.approval_policy.create",
      entityType: "approval_policies",
      entityId: saved.id,
      after: {
        name: saved.name,
        appliesTo: saved.appliesTo,
        minAmount: saved.minAmount,
        maxAmount: saved.maxAmount,
        requiredRoleCode: saved.requiredRoleCode,
        stepsRequired: saved.stepsRequired,
        forbidSelfApproval: saved.forbidSelfApproval,
        isActive: saved.isActive,
      },
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });
    return saved;
  }

  async decideRequest(
    raw: unknown,
    actor: FinanceActorContext
  ): Promise<{ requestStatus: ApprovalRequestStatus; transactionId: string | null }> {
    const parsed = decideApprovalSchema.parse(raw);
    const res = await this.repo.recordDecision({
      ...parsed,
      actorUserId: actor.actorUserId,
    });
    await writeAudit({
      actorUserId: actor.actorUserId,
      action:
        parsed.decision === "APPROVE"
          ? "finance.approval.approve"
          : "finance.approval.reject",
      entityType: "approval_requests",
      entityId: parsed.requestId,
      after: {
        decision: parsed.decision,
        requestStatus: res.requestStatus,
        transactionId: res.transactionId,
        comment: parsed.comment ?? null,
      },
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });
    return res;
  }
}

export const approvalService = new ApprovalService();
