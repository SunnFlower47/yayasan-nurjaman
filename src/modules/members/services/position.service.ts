import { writeAudit } from "@/modules/audit";
import { memberWriteRepository } from "../repositories/member-write.repository";
import { positionRepository } from "../repositories/position.repository";
import type { UpsertPositionInput } from "../schemas/member-schemas";
import type { MemberActorContext, MemberPositionItem } from "../types";

export class PositionService {
  async listPositions(activeOnly = false): Promise<MemberPositionItem[]> {
    return positionRepository.listPositions(activeOnly);
  }

  async upsertPosition(
    input: UpsertPositionInput,
    actor: MemberActorContext
  ): Promise<MemberPositionItem> {
    const before = input.id ? await positionRepository.findById(input.id) : null;
    const saved = await positionRepository.upsertPosition(input);

    await writeAudit({
      actorUserId: actor.actorUserId,
      action: input.id ? "positions.update" : "positions.create",
      entityType: "member_positions",
      entityId: saved.id,
      before: before ? { ...before } : null,
      after: { ...saved },
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });

    return saved;
  }

  async addMemberPositionHistory(
    params: {
      memberId: string;
      positionId: string;
      startDate: string;
      endDate: string | null;
      decreeRef: string | null;
      notes: string | null;
    },
    actor: MemberActorContext
  ): Promise<{ id: string }> {
    const created = await memberWriteRepository.addPositionHistory(params);

    await writeAudit({
      actorUserId: actor.actorUserId,
      action: "members.position_assign",
      entityType: "member_position_history",
      entityId: created.id,
      after: {
        memberId: params.memberId,
        positionId: params.positionId,
        startDate: params.startDate,
        endDate: params.endDate,
        decreeRef: params.decreeRef,
      },
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });

    return created;
  }

  async endMemberPositionHistory(
    params: { historyId: string; memberId: string; endDate: string },
    actor: MemberActorContext
  ): Promise<void> {
    await memberWriteRepository.endPositionHistory(params);

    await writeAudit({
      actorUserId: actor.actorUserId,
      action: "members.position_end",
      entityType: "member_position_history",
      entityId: params.historyId,
      after: { memberId: params.memberId, endDate: params.endDate },
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });
  }
}

export const positionService = new PositionService();
